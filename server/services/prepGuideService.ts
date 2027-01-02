import {
  DAYS_OF_WEEK,
  type DayOfWeek,
  type PublixBogoRule,
  type ShoppingAisle,
  type WeeklyMenu
} from "../../shared/types.js";

export interface PrepSplitItem {
  name: string;
  aisle: ShoppingAisle;
  usedInDays: DayOfWeek[];
  strategy: string;
  needsThaw: boolean;
  thawDay?: DayOfWeek;
}

export interface BonusStockpileItem {
  name: string;
  aisle: ShoppingAisle;
  usedInDay: DayOfWeek;
  storageTip: string;
}

export interface BatchCookPrepItem {
  day: DayOfWeek;
  title: string;
  batchMultiplier: number;
  feedsDays: DayOfWeek[];
}

export interface FridgeUsePrepItem {
  name: string;
  usedInDays: DayOfWeek[];
}

export interface WeeklyPrepTimelineItem {
  id: string;
  day: DayOfWeek | "Shop Day";
  label: string;
  detail: string;
  kind: "freeze" | "thaw" | "chop" | "batch" | "fridge";
}

export interface WeeklyPrepGuide {
  bogoRule: PublixBogoRule;
  activeDinnerCount: number;
  splitItems: PrepSplitItem[];
  bonusPacks: BonusStockpileItem[];
  batchCookItems: BatchCookPrepItem[];
  fridgeUseItems: FridgeUsePrepItem[];
  prepTasks: WeeklyPrepTimelineItem[];
}

const KNOWN_BRAND_PREFIXES =
  /^(?:perdue|greenwise|publix|fresh attitude|fresh express|rao'?s|barilla|idaho(?:an)?|tillamook|sargento|bush'?s|pace|johnsonville|tyson|hormel|oscar mayer|kraft|birds eye|kerrygold|nature'?s own|dave'?s killer|swanson|classico|banza|tostitos|sabra|buitoni|aidells|hillshire farm|heinz|hunt'?s|progresso|goya|old el paso|mission|tyson|smithfield|boar'?s head)\s+/i;

const DESCRIPTOR_WORDS =
  /\b(?:organic|all[- ]natural|natural|boneless|skinless|homemade|best|original|sliced|shredded|chopped|diced|minced|fresh|extra virgin|low[- ]sodium|fat[- ]free|reduced[- ]fat|thick[- ]cut|grade a|wild[- ]caught|farm[- ]raised)\b/gi;

export function extractFridgeNameFromBogo(bogoName: string): string {
  let cleaned = bogoName
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b\d+(?:\.\d+)?\s*(?:oz|ounces?|lb|lbs|pounds?|g|kg|ml|l|ct|count|pack|pk|qt|pint|pt|gal)\b/gi, " ")
    .replace(/\b\d+\s*-\s*pack\b/gi, " ")
    .replace(/\s+or\s+.*$/i, " ")
    .replace(/[^a-zA-Z0-9\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Strip up to two leading brand words (e.g., "Publix GreenWise ...")
  for (let i = 0; i < 2; i++) {
    const next = cleaned.replace(KNOWN_BRAND_PREFIXES, "").trim();
    if (next === cleaned || !next) break;
    cleaned = next;
  }

  const withoutDescriptors = cleaned.replace(DESCRIPTOR_WORDS, " ").replace(/\s+/g, " ").trim();
  const finalText = (withoutDescriptors.length >= 3 ? withoutDescriptors : cleaned)
    .toLowerCase()
    .replace(/^['-]+|['-]+$/g, "")
    .slice(0, 40)
    .trim();

  return finalText || bogoName.toLowerCase().slice(0, 40).trim();
}

function makeTaskId(
  day: DayOfWeek | "Shop Day",
  kind: WeeklyPrepTimelineItem["kind"],
  label: string,
  seen: Map<string, number>
): string {
  const base = `${day}:${kind}:${label}`
    .toLowerCase()
    .replace(/[^a-z0-9:]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const count = seen.get(base) ?? 0;
  seen.set(base, count + 1);
  return count === 0 ? base : `${base}-${count}`;
}

function getStorageTipForAisle(aisle: ShoppingAisle): string {
  switch (aisle) {
    case "Meat & Seafood":
      return "Freeze the free 2nd pack right after shopping for an easy future dinner.";
    case "Frozen":
      return "Store the free 2nd bag straight in the freezer — zero rush to use.";
    case "Bakery":
      return "Freeze the 2nd loaf or pack of buns; toast or thaw on the counter when needed.";
    case "Pantry & Pasta":
    case "Spices & Condiments":
      return "Stockpile the free 2nd unit in your pantry for a future BOGO week.";
    case "Dairy & Eggs":
      return "Keep sealed in the back of the fridge; unopened shredded cheese freezes well up to 3 months.";
    case "Produce":
      return "Store unwashed in crisper drawers and use in lunches, salads, or roasted sides.";
    default:
      return "Save the free 2nd unit for next week's menu or everyday use.";
  }
}

export function buildWeeklyPrepGuide(menu: WeeklyMenu): WeeklyPrepGuide {
  const bogoRule: PublixBogoRule = menu.bogoRule ?? "true-bogo";
  const activeDays = menu.days.filter((d) => !d.skipped);
  if (activeDays.length === 0) {
    return {
      bogoRule,
      activeDinnerCount: 0,
      splitItems: [],
      bonusPacks: [],
      batchCookItems: [],
      fridgeUseItems: [],
      prepTasks: []
    };
  }

  const splitItems: PrepSplitItem[] = [];
  const bonusPacks: BonusStockpileItem[] = [];
  const batchCookItems: BatchCookPrepItem[] = [];
  const fridgeMap = new Map<string, Set<DayOfWeek>>();
  const prepTasks: WeeklyPrepTimelineItem[] = [];
  const seenIds = new Map<string, number>();

  const pushTask = (task: Omit<WeeklyPrepTimelineItem, "id">) => {
    prepTasks.push({
      ...task,
      id: makeTaskId(task.day, task.kind, task.label, seenIds)
    });
  };

  // Cook-once / eat-twice batch items & fridge clearance items
  const feedsBySource = new Map<DayOfWeek, DayOfWeek[]>();
  for (const day of menu.days) {
    if (day.skipped && day.skipReason === "leftovers" && day.leftoversFromDay) {
      const list = feedsBySource.get(day.leftoversFromDay) ?? [];
      list.push(day.day);
      feedsBySource.set(day.leftoversFromDay, list);
    }
  }

  for (const day of activeDays) {
    const feedsDays = feedsBySource.get(day.day) ?? [];
    const batchMultiplier = day.batchMultiplier ?? 1 + feedsDays.length;
    if (batchMultiplier >= 2 && feedsDays.length > 0) {
      batchCookItems.push({
        day: day.day,
        title: day.title,
        batchMultiplier,
        feedsDays
      });
      pushTask({
        day: day.day,
        label: `Cook ${batchMultiplier}× batch of ${day.title}`,
        detail: `Portion extra right after dinner to cover ${feedsDays.join(" & ")} leftovers.`,
        kind: "batch"
      });
    }

    for (const fridgeName of day.fridgeItemsUsed ?? []) {
      const existing = fridgeMap.get(fridgeName) ?? new Set<DayOfWeek>();
      existing.add(day.day);
      fridgeMap.set(fridgeName, existing);
    }
  }

  const fridgeUseItems: FridgeUsePrepItem[] = Array.from(fridgeMap.entries()).map(
    ([name, daySet]) => {
      const usedInDays = DAYS_OF_WEEK.filter((d) => daySet.has(d));
      pushTask({
        day: usedInDays[0] ?? "Shop Day",
        label: `Use fridge item: ${name}`,
        detail: `Planned into ${usedInDays.map((d) => d.slice(0, 3)).join(" & ")} ($0.00 clearance).`,
        kind: "fridge"
      });
      return { name, usedInDays };
    }
  );

  for (const item of menu.shoppingList.bogo) {
    const orderedDays = DAYS_OF_WEEK.filter((d) => item.usedInDays.includes(d));
    if (orderedDays.length >= 2) {
      const firstDay = orderedDays[0];
      const secondDay = orderedDays[1];
      const firstIdx = DAYS_OF_WEEK.indexOf(firstDay);
      const secondIdx = DAYS_OF_WEEK.indexOf(secondDay);
      const gap = secondIdx - firstIdx;

      const isPerishableProtein = item.aisle === "Meat & Seafood";
      const needsThaw = isPerishableProtein && gap >= 3;
      const thawDay = needsThaw ? DAYS_OF_WEEK[Math.max(0, secondIdx - 1)] : undefined;

      let strategy: string;
      if (needsThaw && thawDay) {
        strategy = `Cook Pack 1 on ${firstDay.slice(0, 3)}. Freeze Pack 2 on shop day, then move to the fridge ${thawDay} night for ${secondDay}.`;
        pushTask({
          day: "Shop Day",
          label: `Freeze Pack 2 of ${item.name}`,
          detail: `Keep Pack 1 in the fridge for ${firstDay}; freeze the 2nd pack until ${thawDay}.`,
          kind: "freeze"
        });
        pushTask({
          day: thawDay,
          label: `Thaw ${item.name}`,
          detail: `Move Pack 2 from freezer to fridge overnight for ${secondDay}'s dinner.`,
          kind: "thaw"
        });
      } else if (item.aisle === "Produce") {
        strategy = `Split across ${orderedDays.map((d) => d.slice(0, 3)).join(" & ")}. Wash & dry thoroughly so the second portion stays crisp.`;
        pushTask({
          day: "Shop Day",
          label: `Batch-prep ${item.name}`,
          detail: `Chop or portion for ${orderedDays.map((d) => d.slice(0, 3)).join(" and ")} in airtight containers.`,
          kind: "chop"
        });
      } else if (item.aisle === "Pantry & Pasta") {
        strategy = `Open 1 unit on ${firstDay.slice(0, 3)} and keep the 2nd sealed for ${secondDay.slice(0, 3)}${orderedDays.length > 2 ? ` (+${orderedDays.length - 2} more)` : ""}.`;
      } else {
        strategy = `Use across ${orderedDays.map((d) => d.slice(0, 3)).join(", ")} — keeps both ${bogoRule === "half-price-singles" ? "half-off" : "BOGO"} units out of the trash.`;
      }

      splitItems.push({
        name: item.name,
        aisle: item.aisle,
        usedInDays: orderedDays,
        strategy,
        needsThaw,
        thawDay
      });
    } else if (orderedDays.length === 1) {
      const onlyDay = orderedDays[0];
      const onlyIdx = DAYS_OF_WEEK.indexOf(onlyDay);
      if (bogoRule === "true-bogo") {
        bonusPacks.push({
          name: item.name,
          aisle: item.aisle,
          usedInDay: onlyDay,
          storageTip: getStorageTipForAisle(item.aisle)
        });
      }

      if (item.aisle === "Meat & Seafood" && onlyIdx >= 3) {
        const thawDay = DAYS_OF_WEEK[onlyIdx - 1];
        pushTask({
          day: thawDay,
          label: `Thaw ${item.name}`,
          detail: `Only needed on ${onlyDay} — freezing early keeps it fresh until ${thawDay} night.`,
          kind: "thaw"
        });
      }
    }
  }

  for (const filler of menu.shoppingList.filler) {
    if (filler.aisle === "Produce" && filler.usedInDays.length >= 2) {
      pushTask({
        day: "Shop Day",
        label: `Pre-chop ${filler.name}`,
        detail: `Shared across ${filler.usedInDays.map((d) => d.slice(0, 3)).join(" & ")} — chop once to cut weeknight prep.`,
        kind: "chop"
      });
    }
  }

  const orderWeight = (day: DayOfWeek | "Shop Day") =>
    day === "Shop Day" ? -1 : DAYS_OF_WEEK.indexOf(day);

  prepTasks.sort((a, b) => orderWeight(a.day) - orderWeight(b.day));

  return {
    bogoRule,
    activeDinnerCount: activeDays.length,
    splitItems,
    bonusPacks,
    batchCookItems,
    fridgeUseItems,
    prepTasks
  };
}
