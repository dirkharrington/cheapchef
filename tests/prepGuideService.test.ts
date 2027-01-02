import { describe, expect, it } from "vitest";
import { getSampleBogos } from "../server/data/sampleBogos.js";
import { generateLocalWeeklyMenu } from "../server/services/localMenuService.js";
import { toggleSkipDay } from "../server/services/menuEditorService.js";
import { buildWeeklyPrepGuide } from "../server/services/prepGuideService.js";
import { DAYS_OF_WEEK } from "../shared/types.js";

describe("prepGuideService", () => {
  it("builds 2-for-1 split plans, bonus pack tips, and chronological prep timeline", () => {
    const bogos = getSampleBogos();
    const menu = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: { servings: 4, dietaryTags: [], pantryStaples: ["olive oil"] }
    });

    const guide = buildWeeklyPrepGuide(menu);
    expect(guide.activeDinnerCount).toBe(7);
    expect(guide.splitItems.length + guide.bonusPacks.length).toBe(
      menu.shoppingList.bogo.length
    );

    for (const split of guide.splitItems) {
      expect(split.usedInDays.length).toBeGreaterThanOrEqual(2);
      expect(split.strategy.length).toBeGreaterThan(10);
    }

    for (const bonus of guide.bonusPacks) {
      expect(bonus.storageTip.length).toBeGreaterThan(10);
    }
  });

  it("emits thaw cues for Meat & Seafood split 3+ days apart and handles all-skipped weeks", () => {
    const bogos = getSampleBogos();
    let menu = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: { servings: 4, dietaryTags: [], pantryStaples: ["olive oil"] }
    });

    // Inject a Mon + Fri Meat & Seafood BOGO split to assert thaw cue deterministically
    menu = {
      ...menu,
      shoppingList: {
        ...menu.shoppingList,
        bogo: [
          {
            name: "Perdue Chicken Breasts",
            quantity: "2 packs/units (BOGO 1+1)",
            aisle: "Meat & Seafood",
            kind: "bogo",
            usedInDays: ["Monday", "Friday"]
          }
        ]
      }
    };
    const guide = buildWeeklyPrepGuide(menu);
    expect(guide.splitItems[0].needsThaw).toBe(true);
    expect(guide.splitItems[0].thawDay).toBe("Thursday");
    expect(guide.prepTasks.some((t) => t.kind === "freeze")).toBe(true);
    expect(guide.prepTasks.some((t) => t.kind === "thaw" && t.day === "Thursday")).toBe(true);

    let allSkipped = menu;
    for (const day of DAYS_OF_WEEK) {
      allSkipped = toggleSkipDay(allSkipped, day, bogos, "skipped");
    }
    const emptyGuide = buildWeeklyPrepGuide(allSkipped);
    expect(emptyGuide.activeDinnerCount).toBe(0);
    expect(emptyGuide.splitItems).toEqual([]);
    expect(emptyGuide.prepTasks).toEqual([]);
  });

  it("omits bonus 2nd-pack stockpile tips under half-price-singles while preserving splits and thaw cues", () => {
    const bogos = getSampleBogos();
    const menu = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        bogoRule: "half-price-singles"
      }
    });

    const halfOffMenu = {
      ...menu,
      bogoRule: "half-price-singles" as const,
      shoppingList: {
        ...menu.shoppingList,
        bogo: [
          {
            name: "Perdue Chicken Breasts",
            quantity: "2 packs/units (50% off each)",
            aisle: "Meat & Seafood" as const,
            kind: "bogo" as const,
            usedInDays: ["Monday", "Friday"] as const
          },
          {
            name: "Atlantic Salmon Fillets",
            quantity: "1 pack/unit (50% off single)",
            aisle: "Meat & Seafood" as const,
            kind: "bogo" as const,
            usedInDays: ["Saturday"] as const
          }
        ].map((i) => ({ ...i, usedInDays: [...i.usedInDays] }))
      }
    };

    const guide = buildWeeklyPrepGuide(halfOffMenu);
    expect(guide.bogoRule).toBe("half-price-singles");
    expect(guide.bonusPacks).toEqual([]);
    expect(guide.splitItems).toHaveLength(1);
    expect(guide.splitItems[0].needsThaw).toBe(true);
    expect(guide.prepTasks.some((t) => t.kind === "thaw" && t.day === "Friday")).toBe(true);
  });

  it("surfaces cook-once batch leftover tasks and fridge clearance reminders", () => {
    const bogos = getSampleBogos();
    const base = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        fridgeItems: ["spinach"]
      }
    });

    const batched = {
      ...base,
      days: base.days.map((d) => {
        if (d.day === "Monday") {
          return { ...d, batchMultiplier: 2, fridgeItemsUsed: ["spinach"] };
        }
        if (d.day === "Wednesday") {
          return {
            ...d,
            skipped: true,
            skipReason: "leftovers" as const,
            leftoversFromDay: "Monday" as const
          };
        }
        return d;
      })
    };

    const guide = buildWeeklyPrepGuide(batched);
    expect(guide.batchCookItems).toHaveLength(1);
    expect(guide.batchCookItems[0].day).toBe("Monday");
    expect(guide.batchCookItems[0].feedsDays).toEqual(["Wednesday"]);
    expect(guide.prepTasks.some((t) => t.kind === "batch" && t.day === "Monday")).toBe(true);
    expect(guide.fridgeUseItems.some((f) => f.name === "spinach")).toBe(true);
    expect(guide.prepTasks.some((t) => t.kind === "fridge")).toBe(true);
  });
});
