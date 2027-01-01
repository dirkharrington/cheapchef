import {
  DAYS_OF_WEEK,
  type BogoItem,
  type DayOfWeek,
  type DayRecipe,
  type RecipeIngredient,
  type ShoppingAisle,
  type ShoppingListItem,
  type SkipReason,
  type WeeklyMenu
} from "../../shared/types.js";
import { classifyBogoItem, normalizeItemKey } from "./bogoParser.js";
import { summarizeDayCost, summarizeWeeklyCost } from "./pricingService.js";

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

function summarizeQuantities(quantities: string[]): string {
  if (quantities.length === 1) return quantities[0];
  return `${quantities.length} recipes (${quantities.slice(0, 2).join(" + ")}${quantities.length > 2 ? "…" : ""})`;
}

export function rebuildWeeklyMenuDerivedState(
  menu: WeeklyMenu,
  bogoItems: BogoItem[],
  options: { preserveSummary?: boolean } = {}
): WeeklyMenu {
  const byDay = new Map<DayOfWeek, DayRecipe>();
  for (const entry of menu.days) {
    byDay.set(entry.day, entry);
  }

  const normalizedDays: DayRecipe[] = DAYS_OF_WEEK.map((day, index) => {
    const source = byDay.get(day) ?? menu.days[index];
    const costBreakdown =
      source.costBreakdown ?? summarizeDayCost(source.ingredients, source.servings);
    return {
      ...source,
      day,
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
    }
  >();
  const fillerMap = new Map<
    string,
    {
      name: string;
      aisle: ShoppingAisle;
      usedInDays: Set<DayOfWeek>;
      quantities: string[];
    }
  >();
  const pantryMap = new Map<
    string,
    {
      name: string;
      aisle: ShoppingAisle;
      usedInDays: Set<DayOfWeek>;
      quantities: string[];
    }
  >();

  for (const dayEntry of normalizedDays) {
    if (dayEntry.skipped) continue;

    for (const ing of dayEntry.ingredients) {
      if (ing.isBogo) {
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
          usedInDays: new Set<DayOfWeek>()
        };
        existing.usedInDays.add(dayEntry.day);
        bogoShoppingMap.set(mapKey, existing);
      } else if (ing.isPantryStaple) {
        const displayName = stripPrepNote(ing.name) || ing.name;
        const key = normalizeItemKey(displayName) || normalizeItemKey(ing.name);
        const existing = pantryMap.get(key) ?? {
          name: displayName,
          aisle: ing.aisle ?? inferIngredientAisle(displayName),
          usedInDays: new Set<DayOfWeek>(),
          quantities: []
        };
        existing.usedInDays.add(dayEntry.day);
        existing.quantities.push(ing.amount);
        pantryMap.set(key, existing);
      } else {
        const displayName = stripPrepNote(ing.name) || ing.name;
        const key = normalizeItemKey(displayName) || normalizeItemKey(ing.name);
        const existing = fillerMap.get(key) ?? {
          name: displayName,
          aisle: ing.aisle ?? inferIngredientAisle(displayName),
          usedInDays: new Set<DayOfWeek>(),
          quantities: []
        };
        existing.usedInDays.add(dayEntry.day);
        existing.quantities.push(ing.amount);
        fillerMap.set(key, existing);
      }
    }
  }

  const orderDays = (daySet: Set<DayOfWeek>): DayOfWeek[] =>
    DAYS_OF_WEEK.filter((d) => daySet.has(d));

  const bogoList: ShoppingListItem[] = Array.from(bogoShoppingMap.values())
    .map((entry) => {
      const usedDays = orderDays(entry.usedInDays);
      return {
        name: entry.name,
        quantity:
          usedDays.length >= 2
            ? "2 packs/units (BOGO 1+1)"
            : "1 deal (Get 2nd free)",
        aisle: entry.aisle,
        kind: "bogo" as const,
        usedInDays: usedDays,
        dealNote:
          usedDays.length >= 2
            ? `BOGO · used across ${usedDays.length} dinners`
            : entry.priceText || "Buy 1 Get 1 Free"
      };
    })
    .sort((a, b) => b.usedInDays.length - a.usedInDays.length);

  const fillerList: ShoppingListItem[] = Array.from(fillerMap.values())
    .map((entry) => ({
      name: entry.name,
      quantity: summarizeQuantities(entry.quantities),
      aisle: entry.aisle,
      kind: "filler" as const,
      usedInDays: orderDays(entry.usedInDays)
    }))
    .sort((a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle));

  const pantryList: ShoppingListItem[] = Array.from(pantryMap.values())
    .map((entry) => ({
      name: entry.name,
      quantity: summarizeQuantities(entry.quantities),
      aisle: entry.aisle,
      kind: "pantry" as const,
      usedInDays: orderDays(entry.usedInDays)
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
    } else {
      summary = `Planned ${activeDays.length} ${activeDays.length === 1 ? "dinner" : "dinners"} (${skippedCount} ${skippedCount === 1 ? "night" : "nights"} skipped) for ${activeDays[0].servings} using ${bogoList.length} Publix BOGO deals, keeping extra filler groceries down to ${fillerList.length} items.`;
    }
  }

  return {
    ...menu,
    summary,
    estimatedBogoCount: bogoList.length,
    days: normalizedDays,
    costSummary,
    shoppingList: {
      bogo: bogoList,
      filler: fillerList,
      pantry: pantryList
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
        return { ...d, skipped: false, skipReason: undefined };
      }
      return { ...d, skipped: true, skipReason, locked: false };
    })
  };
  return rebuildWeeklyMenuDerivedState(updated, bogoItems);
}

export function setSkipReason(
  menu: WeeklyMenu,
  day: DayOfWeek,
  skipReason: SkipReason
): WeeklyMenu {
  const target = menu.days.find((d) => d.day === day);
  if (!target || !target.skipped) return menu;
  return {
    ...menu,
    days: menu.days.map((d) =>
      d.day === day ? { ...d, skipReason } : d
    )
  };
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

  return rebuildWeeklyMenuDerivedState(
    { ...menu, days: nextDays },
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
      d.skipped ? { ...d, skipped: false, skipReason: undefined } : d
    )
  };
  return rebuildWeeklyMenuDerivedState(updated, bogoItems);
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

  const next: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(checkedKeys)) {
    if (value && validKeys.has(key)) {
      next[key] = true;
    }
  }
  return next;
}
