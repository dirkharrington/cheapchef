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

export interface WeeklyPrepTimelineItem {
  day: DayOfWeek | "Shop Day";
  label: string;
  detail: string;
  kind: "freeze" | "thaw" | "chop";
}

export interface WeeklyPrepGuide {
  bogoRule: PublixBogoRule;
  activeDinnerCount: number;
  splitItems: PrepSplitItem[];
  bonusPacks: BonusStockpileItem[];
  prepTasks: WeeklyPrepTimelineItem[];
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
      prepTasks: []
    };
  }

  const splitItems: PrepSplitItem[] = [];
  const bonusPacks: BonusStockpileItem[] = [];
  const prepTasks: WeeklyPrepTimelineItem[] = [];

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
        prepTasks.push({
          day: "Shop Day",
          label: `Freeze Pack 2 of ${item.name}`,
          detail: `Keep Pack 1 in the fridge for ${firstDay}; freeze the 2nd pack until ${thawDay}.`,
          kind: "freeze"
        });
        prepTasks.push({
          day: thawDay,
          label: `Thaw ${item.name}`,
          detail: `Move Pack 2 from freezer to fridge overnight for ${secondDay}'s dinner.`,
          kind: "thaw"
        });
      } else if (item.aisle === "Produce") {
        strategy = `Split across ${orderedDays.map((d) => d.slice(0, 3)).join(" & ")}. Wash & dry thoroughly so the second portion stays crisp.`;
        prepTasks.push({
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
        prepTasks.push({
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
      prepTasks.push({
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
    prepTasks
  };
}
