import {
  DAYS_OF_WEEK,
  type BogoItem,
  type CustomShoppingItem,
  type DayOfWeek,
  type DayRecipe,
  type PublixBogoRule,
  type RecipeIngredient,
  type ShoppingAisle,
  type ShoppingListItem,
  type SkipReason,
  type WeeklyMenu
} from "../../shared/types.js";
import { classifyBogoItem, normalizeItemKey } from "./bogoParser.js";
import {
  estimatePortionFraction,
  roundCurrency,
  summarizeDayCost,
  summarizeWeeklyCost
} from "./pricingService.js";
import { combineIngredientAmounts, parseSingleAmount, scaleIngredientAmount } from "./quantityMath.js";

export const AISLE_ORDER: ShoppingAisle[] = [
  "Meat & Seafood",
  "Produce",
  "Dairy & Eggs",
  "Bakery",
  "Pantry & Pasta",
  "Frozen",
  "Spices & Condiments",
  "Other"
];

const SPICE_CONDIMENT_REGEX =
  /\b(salt|pepper|garlic powder|onion powder|paprika|cumin|chili powder|oregano|basil|thyme|italian seasoning|seasoning|soy sauce|vinegar|hot sauce|mustard|mayo|ketchup|honey|worcestershire|red pepper flakes)\b/i;

export function mapCategoryToAisle(category: BogoItem["category"]): ShoppingAisle {
  switch (category) {
    case "protein":
      return "Meat & Seafood";
    case "produce":
      return "Produce";
    case "dairy":
      return "Dairy & Eggs";
    case "bakery":
      return "Bakery";
    case "frozen":
      return "Frozen";
    case "pantry":
      return "Pantry & Pasta";
    default:
      return "Other";
  }
}

export function stripPrepNote(name: string): string {
  return name.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

export function inferIngredientAisle(name: string): ShoppingAisle {
  const cleaned = stripPrepNote(name);
  if (SPICE_CONDIMENT_REGEX.test(cleaned)) {
    return "Spices & Condiments";
  }
  const { category } = classifyBogoItem(cleaned);
  return mapCategoryToAisle(category);
}

export function resolveBogoItemForIngredient(
  ing: RecipeIngredient,
  bogoItems: BogoItem[]
): BogoItem | undefined {
  if (bogoItems.length === 0) return undefined;

  if (ing.bogoItemId) {
    const byId = bogoItems.find((item) => item.id === ing.bogoItemId);
    if (byId) return byId;
  }

  const candidateNames = [ing.bogoItemName, stripPrepNote(ing.name), ing.name]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => normalizeItemKey(v));

  for (const cand of candidateNames) {
    const exact = bogoItems.find((item) => normalizeItemKey(item.name) === cand);
    if (exact) return exact;
  }

  let bestMatch: BogoItem | undefined;
  let bestLen = 0;
  for (const cand of candidateNames) {
    if (!cand) continue;
    for (const item of bogoItems) {
      const normItem = normalizeItemKey(item.name);
      if (!normItem) continue;
      if (cand.startsWith(normItem) || normItem.startsWith(cand)) {
        const matchLen = Math.min(cand.length, normItem.length);
        if (matchLen > bestLen) {
          bestLen = matchLen;
          bestMatch = item;
        }
      }
    }
  }

  return bestMatch;
}

function estimatePortionFromAmount(amount: string): number {
  const parsed = parseSingleAmount(amount);
  if (parsed.kind === "pack") {
    return estimatePortionFraction(parsed.count, parsed.baseLabel);
  }
  if (parsed.kind === "scalar") {
    return estimatePortionFraction(parsed.value, parsed.unit);
  }
  return 1;
}

function getDayScaleFactor(day: DayRecipe, batchMultiplier: number): number {
  const baseServings = Math.max(1, day.baseServings ?? day.servings);
  return (Math.max(1, day.servings) * Math.max(1, batchMultiplier)) / baseServings;
}

export function rebuildWeeklyMenuDerivedState(
  menu: WeeklyMenu,
  bogoItems: BogoItem[],
  options: { preserveSummary?: boolean; bogoRule?: PublixBogoRule } = {}
): WeeklyMenu {
  const bogoRule: PublixBogoRule = options.bogoRule ?? menu.bogoRule ?? "true-bogo";
  const byDay = new Map<DayOfWeek, DayRecipe>();
  for (const entry of menu.days) {
    byDay.set(entry.day, entry);
  }

  // First pass: validate leftoversFromDay links (must point to an earlier non-skipped day).
  const initialDays: DayRecipe[] = DAYS_OF_WEEK.map((day, index) => {
    const source = byDay.get(day) ?? menu.days[index];
    return {
      ...source,
      day
    };
  });

  const activeByDay = new Map<DayOfWeek, DayRecipe>();
  for (const entry of initialDays) {
    if (!entry.skipped) {
      activeByDay.set(entry.day, entry);
    }
  }

  const linkedCounts = new Map<DayOfWeek, number>();
  let linkedLeftoverCount = 0;

  const validatedDays: DayRecipe[] = initialDays.map((entry, idx) => {
    if (!entry.skipped || entry.skipReason !== "leftovers" || !entry.leftoversFromDay) {
      if (entry.leftoversFromDay) {
        return { ...entry, leftoversFromDay: undefined };
      }
      return entry;
    }
    const sourceIdx = DAYS_OF_WEEK.indexOf(entry.leftoversFromDay);
    if (sourceIdx === -1 || sourceIdx >= idx || !activeByDay.has(entry.leftoversFromDay)) {
      return { ...entry, leftoversFromDay: undefined };
    }
    linkedCounts.set(
      entry.leftoversFromDay,
      (linkedCounts.get(entry.leftoversFromDay) ?? 0) + 1
    );
    linkedLeftoverCount += 1;
    return entry;
  });

  // Second pass: deterministically rescale ingredients and costs from base snapshots.
  const normalizedDays: DayRecipe[] = validatedDays.map((source) => {
    if (source.skipped) {
      const costBreakdown =
        source.costBreakdown ?? summarizeDayCost(source.ingredients, source.servings);
      return {
        ...source,
        batchMultiplier: 1,
        costBreakdown
      };
    }

    const baseServings = Math.max(1, source.baseServings ?? source.servings);
    const batchMultiplier = 1 + (linkedCounts.get(source.day) ?? 0);
    const totalScale = (Math.max(1, source.servings) * batchMultiplier) / baseServings;

    const scaledIngredients: RecipeIngredient[] = source.ingredients.map((ing) => {
      const baseAmount = ing.baseAmount ?? ing.amount;
      const baseRegularCost = ing.baseRegularCost ?? ing.regularCost ?? 0;
      const baseFinalCost = ing.baseFinalCost ?? ing.finalCost ?? 0;
      const baseBogoSavings = ing.baseBogoSavings ?? ing.bogoSavings ?? 0;

      const isZeroCost = ing.isPantryStaple || Boolean(ing.isFridgeItem);
      const amount = scaleIngredientAmount(baseAmount, totalScale);
      const regularCost = isZeroCost ? 0 : roundCurrency(baseRegularCost * totalScale);
      const finalCost = isZeroCost ? 0 : roundCurrency(baseFinalCost * totalScale);
      const bogoSavings = isZeroCost ? 0 : roundCurrency(baseBogoSavings * totalScale);

      return {
        ...ing,
        amount,
        regularCost,
        finalCost,
        bogoSavings,
        baseAmount,
        baseRegularCost: isZeroCost ? 0 : baseRegularCost,
        baseFinalCost: isZeroCost ? 0 : baseFinalCost,
        baseBogoSavings: isZeroCost ? 0 : baseBogoSavings
      };
    });

    const costBreakdown = summarizeDayCost(
      scaledIngredients,
      Math.max(1, source.servings) * batchMultiplier
    );

    return {
      ...source,
      baseServings,
      batchMultiplier,
      ingredients: scaledIngredients,
      costBreakdown
    };
  });

  const bogoShoppingMap = new Map<
    string,
    {
      name: string;
      aisle: ShoppingAisle;
      priceText?: string;
      usedInDays: Set<DayOfWeek>;
      totalBatchPacks: number;
      estimatedCost: number;
      bogoSavings: number;
    }
  >();
  const fillerMap = new Map<
    string,
    {
      name: string;
      aisle: ShoppingAisle;
      usedInDays: Set<DayOfWeek>;
      quantities: string[];
      estimatedCost: number;
      bogoSavings: number;
    }
  >();
  const pantryMap = new Map<
    string,
    {
      name: string;
      aisle: ShoppingAisle;
      usedInDays: Set<DayOfWeek>;
      quantities: string[];
      estimatedCost: number;
      bogoSavings: number;
      isFridge: boolean;
    }
  >();

  for (const dayEntry of normalizedDays) {
    if (dayEntry.skipped) continue;
    const dayBatch = dayEntry.batchMultiplier ?? 1;

    for (const ing of dayEntry.ingredients) {
      if (ing.isFridgeItem) {
        const displayName = stripPrepNote(ing.name) || ing.name;
        const key = normalizeItemKey(displayName) || normalizeItemKey(ing.name);
        const existing = pantryMap.get(key) ?? {
          name: displayName,
          aisle: ing.aisle ?? inferIngredientAisle(displayName),
          usedInDays: new Set<DayOfWeek>(),
          quantities: [],
          estimatedCost: 0,
          bogoSavings: 0,
          isFridge: true
        };
        existing.usedInDays.add(dayEntry.day);
        existing.quantities.push(ing.amount);
        existing.isFridge = true;
        pantryMap.set(key, existing);
      } else if (ing.isBogo) {
        const matchedBogo = resolveBogoItemForIngredient(ing, bogoItems);
        const canonicalName =
          matchedBogo?.name || ing.bogoItemName || stripPrepNote(ing.name) || ing.name;
        const mapKey = matchedBogo?.id || `bogo:${normalizeItemKey(canonicalName)}`;
        const existing = bogoShoppingMap.get(mapKey) ?? {
          name: canonicalName,
          aisle: matchedBogo
            ? mapCategoryToAisle(matchedBogo.category)
            : (ing.aisle ?? inferIngredientAisle(canonicalName)),
          priceText: matchedBogo?.priceText,
          usedInDays: new Set<DayOfWeek>(),
          totalBatchPacks: 0,
          estimatedCost: 0,
          bogoSavings: 0
        };
        if (!existing.usedInDays.has(dayEntry.day)) {
          existing.totalBatchPacks += dayBatch;
        }
        existing.usedInDays.add(dayEntry.day);
        existing.estimatedCost += ing.finalCost ?? 0;
        existing.bogoSavings += ing.bogoSavings ?? 0;
        bogoShoppingMap.set(mapKey, existing);
      } else if (ing.isPantryStaple) {
        const displayName = stripPrepNote(ing.name) || ing.name;
        const key = normalizeItemKey(displayName) || normalizeItemKey(ing.name);
        const existing = pantryMap.get(key) ?? {
          name: displayName,
          aisle: ing.aisle ?? inferIngredientAisle(displayName),
          usedInDays: new Set<DayOfWeek>(),
          quantities: [],
          estimatedCost: 0,
          bogoSavings: 0,
          isFridge: false
        };
        existing.usedInDays.add(dayEntry.day);
        existing.quantities.push(ing.amount);
        existing.estimatedCost += ing.finalCost ?? 0;
        existing.bogoSavings += ing.bogoSavings ?? 0;
        pantryMap.set(key, existing);
      } else {
        const displayName = stripPrepNote(ing.name) || ing.name;
        const key = normalizeItemKey(displayName) || normalizeItemKey(ing.name);
        const existing = fillerMap.get(key) ?? {
          name: displayName,
          aisle: ing.aisle ?? inferIngredientAisle(displayName),
          usedInDays: new Set<DayOfWeek>(),
          quantities: [],
          estimatedCost: 0,
          bogoSavings: 0
        };
        existing.usedInDays.add(dayEntry.day);
        existing.quantities.push(ing.amount);
        existing.estimatedCost += ing.finalCost ?? 0;
        existing.bogoSavings += ing.bogoSavings ?? 0;
        fillerMap.set(key, existing);
      }
    }
  }

  const orderDays = (daySet: Set<DayOfWeek>): DayOfWeek[] =>
    DAYS_OF_WEEK.filter((d) => daySet.has(d));

  const bogoList: ShoppingListItem[] = Array.from(bogoShoppingMap.values())
    .map((entry) => {
      const usedDays = orderDays(entry.usedInDays);
      const isHalfOff = bogoRule === "half-price-singles";
      const needsMultiPack = usedDays.length >= 2 || entry.totalBatchPacks >= 2;
      return {
        name: entry.name,
        quantity: isHalfOff
          ? needsMultiPack
            ? "2 packs/units (50% off each)"
            : "1 pack/unit (50% off single)"
          : needsMultiPack
            ? "2 packs/units (BOGO 1+1)"
            : "1 deal (Get 2nd free)",
        aisle: entry.aisle,
        kind: "bogo" as const,
        usedInDays: usedDays,
        dealNote: isHalfOff
          ? usedDays.length >= 2
            ? `50% off · used across ${usedDays.length} dinners`
            : entry.totalBatchPacks >= 2
              ? `50% off · ${entry.totalBatchPacks}× batch`
              : "50% off single · no 2nd pack required"
          : usedDays.length >= 2
            ? `BOGO · used across ${usedDays.length} dinners`
            : entry.totalBatchPacks >= 2
              ? `BOGO · ${entry.totalBatchPacks}× batch`
              : entry.priceText || "Buy 1 Get 1 Free",
        estimatedCost: roundCurrency(entry.estimatedCost),
        bogoSavings: roundCurrency(entry.bogoSavings)
      };
    })
    .sort((a, b) => b.usedInDays.length - a.usedInDays.length);

  const fillerList: ShoppingListItem[] = Array.from(fillerMap.values())
    .map((entry) => ({
      name: entry.name,
      quantity: combineIngredientAmounts(entry.quantities),
      aisle: entry.aisle,
      kind: "filler" as const,
      usedInDays: orderDays(entry.usedInDays),
      estimatedCost: roundCurrency(entry.estimatedCost),
      bogoSavings: roundCurrency(entry.bogoSavings)
    }))
    .sort((a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle));

  const pantryList: ShoppingListItem[] = Array.from(pantryMap.values())
    .map((entry) => ({
      name: entry.name,
      quantity: combineIngredientAmounts(entry.quantities),
      aisle: entry.aisle,
      kind: "pantry" as const,
      usedInDays: orderDays(entry.usedInDays),
      ...(entry.isFridge ? { dealNote: "Fridge clearance ($0)" } : {}),
      estimatedCost: roundCurrency(entry.estimatedCost),
      bogoSavings: roundCurrency(entry.bogoSavings)
    }))
    .sort((a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle));

  const costSummary = summarizeWeeklyCost(normalizedDays);
  const activeDays = normalizedDays.filter((d) => !d.skipped);
  const skippedCount = normalizedDays.length - activeDays.length;

  let summary = menu.summary;
  if (!options.preserveSummary) {
    if (activeDays.length === 0) {
      summary =
        "All 7 nights are currently skipped — restore any night to rebuild your dinner plan and grocery list.";
    } else if (skippedCount === 0) {
      summary = `Built a 7-night dinner menu for ${activeDays[0].servings} using ${bogoList.length} Publix BOGO deals, keeping extra filler groceries down to ${fillerList.length} items.`;
    } else if (linkedLeftoverCount > 0) {
      const otherSkipped = skippedCount - linkedLeftoverCount;
      const otherPart =
        otherSkipped > 0
          ? `, ${otherSkipped} skipped`
          : "";
      summary = `Planned ${activeDays.length} cooked ${activeDays.length === 1 ? "dinner" : "dinners"} + ${linkedLeftoverCount} leftover ${linkedLeftoverCount === 1 ? "night" : "nights"}${otherPart} using ${bogoList.length} Publix BOGO deals, keeping extra filler groceries down to ${fillerList.length} items.`;
    } else {
      summary = `Planned ${activeDays.length} ${activeDays.length === 1 ? "dinner" : "dinners"} (${skippedCount} ${skippedCount === 1 ? "night" : "nights"} skipped) for ${activeDays[0].servings} using ${bogoList.length} Publix BOGO deals, keeping extra filler groceries down to ${fillerList.length} items.`;
    }
  }

  return {
    ...menu,
    bogoRule,
    summary,
    estimatedBogoCount: bogoList.length,
    days: normalizedDays,
    costSummary,
    shoppingList: {
      bogo: bogoList,
      filler: fillerList,
      pantry: pantryList,
      custom: menu.shoppingList.custom ?? []
    }
  };
}

export function toggleLockDay(menu: WeeklyMenu, day: DayOfWeek): WeeklyMenu {
  const target = menu.days.find((d) => d.day === day);
  if (!target || target.skipped) return menu;
  return {
    ...menu,
    days: menu.days.map((d) =>
      d.day === day ? { ...d, locked: !d.locked } : d
    )
  };
}

export function toggleSkipDay(
  menu: WeeklyMenu,
  day: DayOfWeek,
  bogoItems: BogoItem[],
  skipReason: SkipReason = "eating-out"
): WeeklyMenu {
  const updated: WeeklyMenu = {
    ...menu,
    days: menu.days.map((d) => {
      if (d.day !== day) return d;
      if (d.skipped) {
        return { ...d, skipped: false, skipReason: undefined, leftoversFromDay: undefined };
      }
      return { ...d, skipped: true, skipReason, leftoversFromDay: undefined, locked: false };
    })
  };
  return rebuildWeeklyMenuDerivedState(updated, bogoItems);
}

export function setSkipReason(
  menu: WeeklyMenu,
  day: DayOfWeek,
  skipReason: SkipReason,
  bogoItems?: BogoItem[]
): WeeklyMenu {
  const target = menu.days.find((d) => d.day === day);
  if (!target || !target.skipped) return menu;
  const updated: WeeklyMenu = {
    ...menu,
    days: menu.days.map((d) =>
      d.day === day
        ? {
            ...d,
            skipReason,
            ...(skipReason !== "leftovers" ? { leftoversFromDay: undefined } : {})
          }
        : d
    )
  };
  if (bogoItems && target.leftoversFromDay && skipReason !== "leftovers") {
    return rebuildWeeklyMenuDerivedState(updated, bogoItems);
  }
  return updated;
}

export function setDayServings(
  menu: WeeklyMenu,
  day: DayOfWeek,
  nextServings: number,
  bogoItems: BogoItem[]
): WeeklyMenu {
  const clamped = Math.max(1, Math.min(12, Math.round(nextServings) || 4));
  const target = menu.days.find((d) => d.day === day);
  if (!target || target.skipped || target.servings === clamped) return menu;

  const updated: WeeklyMenu = {
    ...menu,
    days: menu.days.map((d) =>
      d.day === day
        ? {
            ...d,
            baseServings: d.baseServings ?? d.servings,
            servings: clamped
          }
        : d
    )
  };
  return rebuildWeeklyMenuDerivedState(updated, bogoItems, { preserveSummary: true });
}

export function setLeftoversSource(
  menu: WeeklyMenu,
  leftoverDay: DayOfWeek,
  sourceDay: DayOfWeek | undefined,
  bogoItems: BogoItem[]
): WeeklyMenu {
  const targetIdx = DAYS_OF_WEEK.indexOf(leftoverDay);
  if (targetIdx === -1) return menu;

  let validSource: DayOfWeek | undefined;
  if (sourceDay) {
    const sourceIdx = DAYS_OF_WEEK.indexOf(sourceDay);
    const sourceEntry = menu.days.find((d) => d.day === sourceDay);
    if (sourceIdx !== -1 && sourceIdx < targetIdx && sourceEntry && !sourceEntry.skipped) {
      validSource = sourceDay;
    }
  }

  const updated: WeeklyMenu = {
    ...menu,
    days: menu.days.map((d) =>
      d.day === leftoverDay
        ? {
            ...d,
            skipped: true,
            skipReason: "leftovers",
            leftoversFromDay: validSource,
            locked: false
          }
        : d
    )
  };
  return rebuildWeeklyMenuDerivedState(updated, bogoItems);
}

export function swapDaySlots(
  menu: WeeklyMenu,
  fromDay: DayOfWeek,
  toDay: DayOfWeek,
  bogoItems: BogoItem[]
): WeeklyMenu {
  if (fromDay === toDay) return menu;
  const fromIdx = menu.days.findIndex((d) => d.day === fromDay);
  const toIdx = menu.days.findIndex((d) => d.day === toDay);
  if (fromIdx === -1 || toIdx === -1) return menu;

  const nextDays = [...menu.days];
  const fromEntry = nextDays[fromIdx];
  const toEntry = nextDays[toIdx];
  nextDays[fromIdx] = { ...toEntry, day: fromDay };
  nextDays[toIdx] = { ...fromEntry, day: toDay };

  const remapDay = (ref?: DayOfWeek): DayOfWeek | undefined => {
    if (!ref) return undefined;
    if (ref === fromDay) return toDay;
    if (ref === toDay) return fromDay;
    return ref;
  };

  const remappedDays = nextDays.map((entry, idx) => {
    if (!entry.leftoversFromDay) return entry;
    const remapped = remapDay(entry.leftoversFromDay);
    if (!remapped || remapped === entry.day) {
      return { ...entry, leftoversFromDay: undefined };
    }
    const sourceIdx = DAYS_OF_WEEK.indexOf(remapped);
    if (sourceIdx === -1 || sourceIdx >= idx) {
      return { ...entry, leftoversFromDay: undefined };
    }
    return { ...entry, leftoversFromDay: remapped };
  });

  return rebuildWeeklyMenuDerivedState(
    { ...menu, days: remappedDays },
    bogoItems,
    { preserveSummary: true }
  );
}

export function moveDayByOffset(
  menu: WeeklyMenu,
  day: DayOfWeek,
  offset: -1 | 1,
  bogoItems: BogoItem[]
): WeeklyMenu {
  const idx = DAYS_OF_WEEK.indexOf(day);
  if (idx === -1) return menu;
  const targetIdx = idx + offset;
  if (targetIdx < 0 || targetIdx >= DAYS_OF_WEEK.length) return menu;
  return swapDaySlots(menu, day, DAYS_OF_WEEK[targetIdx], bogoItems);
}

export function replaceDayRecipe(
  menu: WeeklyMenu,
  day: DayOfWeek,
  replacement: DayRecipe,
  bogoItems: BogoItem[]
): WeeklyMenu {
  const nextDays = menu.days.map((d) =>
    d.day === day
      ? {
          ...replacement,
          day,
          skipped: false,
          skipReason: undefined,
          leftoversFromDay: undefined,
          locked: false
        }
      : d
  );
  return rebuildWeeklyMenuDerivedState({ ...menu, days: nextDays }, bogoItems);
}

export function unlockAllDays(menu: WeeklyMenu): WeeklyMenu {
  return {
    ...menu,
    days: menu.days.map((d) => (d.locked ? { ...d, locked: false } : d))
  };
}

export function restoreAllSkippedDays(
  menu: WeeklyMenu,
  bogoItems: BogoItem[]
): WeeklyMenu {
  const updated: WeeklyMenu = {
    ...menu,
    days: menu.days.map((d) =>
      d.skipped
        ? { ...d, skipped: false, skipReason: undefined, leftoversFromDay: undefined }
        : d
    )
  };
  return rebuildWeeklyMenuDerivedState(updated, bogoItems);
}

export function applyBogoRuleToMenu(
  menu: WeeklyMenu,
  bogoItems: BogoItem[],
  bogoRule: PublixBogoRule
): WeeklyMenu {
  return rebuildWeeklyMenuDerivedState(menu, bogoItems, {
    preserveSummary: true,
    bogoRule
  });
}

export function markIngredientAsPantry(
  menu: WeeklyMenu,
  ingredientName: string,
  bogoItems: BogoItem[]
): WeeklyMenu {
  const targetKey = normalizeItemKey(stripPrepNote(ingredientName));
  if (!targetKey) return menu;

  const updatedDays = menu.days.map((day) => {
    let changed = false;
    const nextIngredients = day.ingredients.map((ing) => {
      if (ing.isBogo || ing.isPantryStaple || ing.isFridgeItem) return ing;
      const ingKey = normalizeItemKey(stripPrepNote(ing.name));
      if (ingKey === targetKey || ingKey.includes(targetKey)) {
        changed = true;
        return {
          ...ing,
          isPantryStaple: true,
          regularCost: 0,
          finalCost: 0,
          bogoSavings: 0,
          baseRegularCost: 0,
          baseFinalCost: 0,
          baseBogoSavings: 0,
          priceSource: "pantry" as const
        };
      }
      return ing;
    });
    if (!changed) return day;
    return {
      ...day,
      ingredients: nextIngredients,
      costBreakdown: summarizeDayCost(nextIngredients, day.servings * (day.batchMultiplier ?? 1))
    };
  });

  return rebuildWeeklyMenuDerivedState({ ...menu, days: updatedDays }, bogoItems);
}

export function repriceMenuWithBogos(
  menu: WeeklyMenu,
  bogoItems: BogoItem[]
): WeeklyMenu {
  const updatedDays = menu.days.map((day) => {
    let changed = false;
    const totalScale = getDayScaleFactor(day, day.batchMultiplier ?? 1);
    const safeScale = totalScale > 0 ? totalScale : 1;

    const nextIngredients = day.ingredients.map((ing) => {
      if (!ing.isBogo || ing.isPantryStaple || ing.isFridgeItem) return ing;
      const matchedBogo = resolveBogoItemForIngredient(ing, bogoItems);
      if (
        !matchedBogo ||
        typeof matchedBogo.price !== "number" ||
        !Number.isFinite(matchedBogo.price) ||
        matchedBogo.price <= 0
      ) {
        return ing;
      }
      const portion = estimatePortionFromAmount(ing.amount);
      const regularCost = roundCurrency(matchedBogo.price * portion);
      const bogoSavings = roundCurrency(regularCost * 0.5);
      const finalCost = roundCurrency(Math.max(0, regularCost - bogoSavings));
      const baseRegularCost = roundCurrency(regularCost / safeScale);
      const baseBogoSavings = roundCurrency(bogoSavings / safeScale);
      const baseFinalCost = roundCurrency(Math.max(0, baseRegularCost - baseBogoSavings));
      changed = true;
      return {
        ...ing,
        bogoItemId: matchedBogo.id,
        bogoItemName: matchedBogo.name,
        regularCost,
        finalCost,
        bogoSavings,
        baseRegularCost,
        baseFinalCost,
        baseBogoSavings,
        priceSource: "circular" as const
      };
    });
    if (!changed) return day;
    return {
      ...day,
      ingredients: nextIngredients,
      costBreakdown: summarizeDayCost(nextIngredients, day.servings * (day.batchMultiplier ?? 1))
    };
  });

  return rebuildWeeklyMenuDerivedState(
    { ...menu, days: updatedDays },
    bogoItems,
    { preserveSummary: true }
  );
}

export function addCustomShoppingItem(
  menu: WeeklyMenu,
  item: CustomShoppingItem
): WeeklyMenu {
  const existing = menu.shoppingList.custom ?? [];
  return {
    ...menu,
    shoppingList: {
      ...menu.shoppingList,
      custom: [...existing, item]
    }
  };
}

export function removeCustomShoppingItem(
  menu: WeeklyMenu,
  itemId: string
): WeeklyMenu {
  const existing = menu.shoppingList.custom ?? [];
  return {
    ...menu,
    shoppingList: {
      ...menu.shoppingList,
      custom: existing.filter((i) => i.id !== itemId)
    }
  };
}

export function pruneCheckedKeys(
  checkedKeys: Record<string, boolean>,
  menu: WeeklyMenu
): Record<string, boolean> {
  const validKeys = new Set<string>();
  for (const item of [
    ...menu.shoppingList.bogo,
    ...menu.shoppingList.filler,
    ...menu.shoppingList.pantry
  ]) {
    validKeys.add(`${item.kind}:${item.name.toLowerCase()}`);
  }
  for (const custom of menu.shoppingList.custom ?? []) {
    validKeys.add(`custom:${custom.name.toLowerCase()}`);
  }

  const next: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(checkedKeys)) {
    if (value && validKeys.has(key)) {
      next[key] = true;
    }
  }
  return next;
}

export function getAutoLeftoverPairs(
  cookNights: number
): Array<{ sourceDay: DayOfWeek; leftoverDay: DayOfWeek }> {
  if (cookNights === 4) {
    return [
      { sourceDay: "Monday", leftoverDay: "Tuesday" },
      { sourceDay: "Wednesday", leftoverDay: "Thursday" },
      { sourceDay: "Friday", leftoverDay: "Saturday" }
    ];
  }
  if (cookNights === 5) {
    return [
      { sourceDay: "Monday", leftoverDay: "Tuesday" },
      { sourceDay: "Thursday", leftoverDay: "Friday" }
    ];
  }
  if (cookNights === 6) {
    return [{ sourceDay: "Monday", leftoverDay: "Tuesday" }];
  }
  return [];
}

export function applyAutoLeftoverPlan(
  menu: WeeklyMenu,
  bogoItems: BogoItem[],
  cookNights: number,
  options: { bogoRule?: PublixBogoRule } = {}
): WeeklyMenu {
  const pairs = getAutoLeftoverPairs(cookNights);
  if (pairs.length === 0) return menu;

  const byDay = new Map<DayOfWeek, DayRecipe>(menu.days.map((d) => [d.day, d]));
  let changed = false;

  for (const { sourceDay, leftoverDay } of pairs) {
    const source = byDay.get(sourceDay);
    const target = byDay.get(leftoverDay);
    if (!source || source.skipped) continue;
    if (!target || target.locked || target.skipped) continue;
    byDay.set(leftoverDay, {
      ...target,
      skipped: true,
      skipReason: "leftovers",
      leftoversFromDay: sourceDay,
      locked: false
    });
    changed = true;
  }

  if (!changed) return menu;

  const updatedDays = DAYS_OF_WEEK.map((d) => byDay.get(d)!);
  return rebuildWeeklyMenuDerivedState(
    { ...menu, days: updatedDays },
    bogoItems,
    { bogoRule: options.bogoRule ?? menu.bogoRule }
  );
}

export function toggleCookedDay(menu: WeeklyMenu, day: DayOfWeek): WeeklyMenu {
  const updatedDays = menu.days.map((d) => {
    if (d.day !== day || d.skipped) return d;
    return { ...d, cooked: !d.cooked };
  });
  return { ...menu, days: updatedDays };
}
