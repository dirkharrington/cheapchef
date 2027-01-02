import { describe, expect, it } from "vitest";
import { DAYS_OF_WEEK, type BogoItem, type WeeklyMenu } from "../shared/types.js";
import { getSampleBogos } from "../server/data/sampleBogos.js";
import { generateLocalWeeklyMenu, getSwapCandidatesForDay } from "../server/services/localMenuService.js";
import {
  addCustomShoppingItem,
  applyBogoRuleToMenu,
  markIngredientAsPantry,
  moveDayByOffset,
  pruneCheckedKeys,
  rebuildWeeklyMenuDerivedState,
  removeCustomShoppingItem,
  replaceDayRecipe,
  repriceMenuWithBogos,
  restoreAllSkippedDays,
  setDayServings,
  setLeftoversSource,
  setSkipReason,
  swapDaySlots,
  toggleLockDay,
  toggleSkipDay,
  unlockAllDays
} from "../server/services/menuEditorService.js";

function makeBaseMenu(bogoItems: BogoItem[] = getSampleBogos()): WeeklyMenu {
  return generateLocalWeeklyMenu({
    bogoItems,
    preferences: {
      servings: 4,
      dietaryTags: [],
      pantryStaples: ["olive oil", "garlic", "salt", "pepper"]
    },
    zipCode: "33101"
  });
}

describe("menuEditorService", () => {
  it("toggles lock on active days and unlocks all cleanly without changing costs", () => {
    const base = makeBaseMenu();
    const locked = toggleLockDay(base, "Monday");
    expect(locked.days[0].locked).toBe(true);
    expect(locked.costSummary).toEqual(base.costSummary);

    const toggledOff = toggleLockDay(locked, "Monday");
    expect(toggledOff.days[0].locked).toBe(false);

    const multiLocked = toggleLockDay(toggleLockDay(base, "Monday"), "Thursday");
    const unlocked = unlockAllDays(multiLocked);
    expect(unlocked.days.every((d) => !d.locked)).toBe(true);
  });

  it("skips a night, updates shopping list and costs, preserves paused meal, and restores identically", () => {
    const bogos = getSampleBogos();
    const base = makeBaseMenu(bogos);
    const monCost = base.days[0].costBreakdown.estimatedCost;
    const monSavings = base.days[0].costBreakdown.bogoSavings;
    const monTitle = base.days[0].title;

    // Lock Monday first to ensure skipping clears locked
    const lockedMon = toggleLockDay(base, "Monday");
    const skippedMon = toggleSkipDay(lockedMon, "Monday", bogos, "eating-out");
    expect(skippedMon.days[0].skipped).toBe(true);
    expect(skippedMon.days[0].locked).toBe(false);
    expect(skippedMon.days[0].skipReason).toBe("eating-out");
    expect(skippedMon.days[0].title).toBe(monTitle);
    expect(skippedMon.costSummary.totalEstimatedCost).toBe(
      Number((base.costSummary.totalEstimatedCost - monCost).toFixed(2))
    );
    expect(skippedMon.costSummary.totalBogoSavings).toBe(
      Number((base.costSummary.totalBogoSavings - monSavings).toFixed(2))
    );
    expect(skippedMon.summary).toContain("6 dinners (1 night skipped)");

    // No shopping list item should reference Monday
    for (const item of [
      ...skippedMon.shoppingList.bogo,
      ...skippedMon.shoppingList.filler,
      ...skippedMon.shoppingList.pantry
    ]) {
      expect(item.usedInDays).not.toContain("Monday");
    }

    // Shared BOGO dropping from 2 days to 1 should revert deal quantity copy
    const sharedBogo = base.shoppingList.bogo.find(
      (i) => i.usedInDays.length === 2 && i.usedInDays.includes("Monday")
    );
    if (sharedBogo) {
      const afterShared = skippedMon.shoppingList.bogo.find(
        (i) => i.name === sharedBogo.name
      );
      expect(afterShared?.usedInDays).toHaveLength(1);
      expect(afterShared?.quantity).toBe("1 deal (Get 2nd free)");
    }

    // Changing skip reason preserves skipped status and shopping exclusion
    const leftovers = setSkipReason(skippedMon, "Monday", "leftovers");
    expect(leftovers.days[0].skipReason).toBe("leftovers");

    // Restoring Monday brings cost and shopping list right back
    const restored = restoreAllSkippedDays(leftovers, bogos);
    expect(restored.days[0].skipped).toBe(false);
    expect(restored.costSummary.totalEstimatedCost).toBe(base.costSummary.totalEstimatedCost);
    expect(restored.estimatedBogoCount).toBe(base.estimatedBogoCount);
  });

  it("handles skipping all 7 nights without NaN totals or empty-day errors", () => {
    const bogos = getSampleBogos();
    let menu = makeBaseMenu(bogos);
    for (const day of DAYS_OF_WEEK) {
      menu = toggleSkipDay(menu, day, bogos, "skipped");
    }

    expect(menu.costSummary).toEqual({
      totalEstimatedCost: 0,
      totalRegularCost: 0,
      totalBogoSavings: 0,
      averageCostPerMeal: 0,
      averageCostPerServing: 0
    });
    expect(menu.shoppingList.bogo).toEqual([]);
    expect(menu.shoppingList.filler).toEqual([]);
    expect(menu.shoppingList.pantry).toEqual([]);
    expect(menu.estimatedBogoCount).toBe(0);
    expect(menu.summary).toContain("All 7 nights are currently skipped");
  });

  it("swaps and moves day slots while keeping Monday-Sunday fixed and updating usedInDays", () => {
    const bogos = getSampleBogos();
    const base = makeBaseMenu(bogos);
    const monTitle = base.days[0].title;
    const tueTitle = base.days[1].title;

    const lockedMon = toggleLockDay(base, "Monday");
    const moved = moveDayByOffset(lockedMon, "Monday", 1, bogos);
    expect(moved.days.map((d) => d.day)).toEqual(DAYS_OF_WEEK);
    expect(moved.days[0].title).toBe(tueTitle);
    expect(moved.days[1].title).toBe(monTitle);
    expect(moved.days[1].locked).toBe(true);

    // Clamping at boundaries is a no-op
    expect(moveDayByOffset(base, "Monday", -1, bogos)).toBe(base);
    expect(moveDayByOffset(base, "Sunday", 1, bogos)).toBe(base);

    const swapped = swapDaySlots(base, "Monday", "Friday", bogos);
    expect(swapped.days[0].title).toBe(base.days[4].title);
    expect(swapped.days[4].title).toBe(base.days[0].title);
    expect(swapped.costSummary.totalEstimatedCost).toBe(base.costSummary.totalEstimatedCost);
  });

  it("replaces a single day recipe and updates totals and shopping list", () => {
    const bogos = getSampleBogos();
    const base = makeBaseMenu(bogos);
    const candidates = getSwapCandidatesForDay({
      menu: base,
      day: "Wednesday",
      bogoItems: bogos,
      preferences: { servings: 4, dietaryTags: [], pantryStaples: ["olive oil"] }
    });
    expect(candidates.length).toBeGreaterThan(0);

    const skippedWed = toggleSkipDay(base, "Wednesday", bogos, "eating-out");
    const replaced = replaceDayRecipe(skippedWed, "Wednesday", candidates[0].recipe, bogos);
    expect(replaced.days[2].title).toBe(candidates[0].recipe.title);
    expect(replaced.days[2].skipped).toBe(false);
    expect(replaced.days[2].locked).toBe(false);
    expect(replaced.costSummary.totalEstimatedCost).toBeGreaterThan(
      skippedWed.costSummary.totalEstimatedCost
    );
  });

  it("rebuilds legacy cached menus lacking aisle, bogoItemId, or recipeId metadata", () => {
    const bogos = getSampleBogos();
    const base = makeBaseMenu(bogos);
    const legacyMenu: WeeklyMenu = {
      ...base,
      days: base.days.map((d) => ({
        ...d,
        recipeId: undefined,
        ingredients: d.ingredients.map(({ aisle: _a, bogoItemId: _id, bogoItemName: _n, ...rest }) => rest)
      }))
    };

    const rebuilt = rebuildWeeklyMenuDerivedState(legacyMenu, bogos);
    expect(rebuilt.days).toHaveLength(7);
    expect(rebuilt.shoppingList.bogo.length).toBeGreaterThan(0);
    expect(rebuilt.costSummary.totalEstimatedCost).toBe(base.costSummary.totalEstimatedCost);
  });

  it("prunes stale checkedKeys while preserving checks for surviving items", () => {
    const bogos = getSampleBogos();
    const base = makeBaseMenu(bogos);
    const firstBogo = base.shoppingList.bogo[0];
    const survivorKey = `${firstBogo.kind}:${firstBogo.name.toLowerCase()}`;
    const staleKey = "filler:nonexistent ingredient";

    const pruned = pruneCheckedKeys(
      { [survivorKey]: true, [staleKey]: true },
      base
    );
    expect(pruned).toEqual({ [survivorKey]: true });
  });

  it("marks filler items as pantry staples, reprices BOGOs with shelf overrides, and preserves custom items", () => {
    const bogos = getSampleBogos();
    const base = makeBaseMenu(bogos);

    const withCustom = addCustomShoppingItem(base, {
      id: "c1",
      name: "Whole Milk",
      quantity: "1 gal",
      aisle: "Dairy & Eggs",
      estimatedCost: 4.5
    });
    expect(withCustom.shoppingList.custom).toHaveLength(1);

    // Custom item survives skip/rebuild edits and contributes valid shopping key
    const skippedWithCustom = toggleSkipDay(withCustom, "Monday", bogos, "eating-out");
    expect(skippedWithCustom.shoppingList.custom).toHaveLength(1);
    expect(
      pruneCheckedKeys({ "custom:whole milk": true }, skippedWithCustom)
    ).toEqual({ "custom:whole milk": true });

    const removedCustom = removeCustomShoppingItem(skippedWithCustom, "c1");
    expect(removedCustom.shoppingList.custom).toHaveLength(0);

    // Mark a filler ingredient as pantry (if present) and verify cost drops & moves to pantry
    const targetFiller = base.shoppingList.filler[0];
    if (targetFiller) {
      const moved = markIngredientAsPantry(base, targetFiller.name, bogos);
      expect(moved.shoppingList.filler.some((i) => i.name === targetFiller.name)).toBe(false);
      expect(
        moved.shoppingList.pantry.some(
          (i) => i.name.toLowerCase() === targetFiller.name.toLowerCase()
        )
      ).toBe(true);
      expect(moved.costSummary.totalEstimatedCost).toBeLessThanOrEqual(
        base.costSummary.totalEstimatedCost
      );
    }

    // Override shelf price on the first BOGO used in the menu
    const firstBogoUsedName = base.shoppingList.bogo[0].name;
    const overriddenBogos = bogos.map((item) =>
      item.name === firstBogoUsedName
        ? { ...item, price: 20, priceText: "BOGO · $20.00" }
        : item
    );
    const repriced = repriceMenuWithBogos(base, overriddenBogos);
    const shoppingEntry = repriced.shoppingList.bogo.find((i) => i.name === firstBogoUsedName);
    expect(shoppingEntry?.estimatedCost).toBeGreaterThan(0);
    expect(repriced.costSummary.totalEstimatedCost).not.toBe(
      base.costSummary.totalEstimatedCost
    );
  });

  it("switches active menus between true-bogo and half-price-singles via applyBogoRuleToMenu", () => {
    const bogos = getSampleBogos();
    const base = makeBaseMenu(bogos);
    const halfOff = applyBogoRuleToMenu(base, bogos, "half-price-singles");
    expect(halfOff.bogoRule).toBe("half-price-singles");

    const singleHalfOff = halfOff.shoppingList.bogo.find((i) => i.usedInDays.length === 1);
    if (singleHalfOff) {
      expect(singleHalfOff.quantity).toBe("1 pack/unit (50% off single)");
      expect(singleHalfOff.dealNote).toBe("50% off single · no 2nd pack required");
    }
    const multiHalfOff = halfOff.shoppingList.bogo.find((i) => i.usedInDays.length >= 2);
    if (multiHalfOff) {
      expect(multiHalfOff.quantity).toBe("2 packs/units (50% off each)");
    }

    const backToFl = applyBogoRuleToMenu(halfOff, bogos, "true-bogo");
    expect(backToFl.bogoRule).toBe("true-bogo");
    const singleFl = backToFl.shoppingList.bogo.find((i) => i.usedInDays.length === 1);
    if (singleFl) {
      expect(singleFl.quantity).toBe("1 deal (Get 2nd free)");
    }
  });

  it("scales per-day servings without drift, batches linked leftovers, and remaps links on swap", () => {
    const bogos = getSampleBogos();
    const base = makeBaseMenu(bogos);
    const initialMonCost = base.days[0].costBreakdown.estimatedCost;

    // Scale Monday from 4 -> 6 (1.5x), then back to 4 (1.0x) with zero drift
    const monSix = setDayServings(base, "Monday", 6, bogos);
    expect(monSix.days[0].servings).toBe(6);
    expect(monSix.days[0].costBreakdown.estimatedCost).toBeGreaterThan(initialMonCost);

    const monFourAgain = setDayServings(monSix, "Monday", 4, bogos);
    expect(monFourAgain.days[0].servings).toBe(4);
    expect(monFourAgain.days[0].costBreakdown.estimatedCost).toBeCloseTo(initialMonCost, 2);

    // Link Wednesday as leftovers from Monday -> Monday becomes 2x batch, averageCostPerMeal counts 7 meals
    const withLeftovers = setLeftoversSource(base, "Wednesday", "Monday", bogos);
    const monAfter = withLeftovers.days.find((d) => d.day === "Monday")!;
    const wedAfter = withLeftovers.days.find((d) => d.day === "Wednesday")!;
    expect(monAfter.batchMultiplier).toBe(2);
    expect(wedAfter.skipped).toBe(true);
    expect(wedAfter.skipReason).toBe("leftovers");
    expect(wedAfter.leftoversFromDay).toBe("Monday");
    expect(monAfter.costBreakdown.estimatedCost).toBeCloseTo(initialMonCost * 2, 1);
    expect(withLeftovers.summary).toContain("leftover night");

    // Reprice Monday's BOGO item while batched 2x, then unlink Wednesday -> preserves updated unit price!
    const monBogoIng = monAfter.ingredients.find((i) => i.isBogo && i.bogoItemId);
    if (monBogoIng?.bogoItemId) {
      const overriddenBogos = bogos.map((b) =>
        b.id === monBogoIng.bogoItemId ? { ...b, price: 24, priceText: "BOGO · $24.00" } : b
      );
      const repricedBatched = repriceMenuWithBogos(withLeftovers, overriddenBogos);
      const batchedPrice = repricedBatched.days[0].ingredients.find(
        (i) => i.bogoItemId === monBogoIng.bogoItemId
      )!.finalCost;
      const unlinked = setLeftoversSource(repricedBatched, "Wednesday", undefined, overriddenBogos);
      const singlePrice = unlinked.days[0].ingredients.find(
        (i) => i.bogoItemId === monBogoIng.bogoItemId
      )!.finalCost;
      expect(singlePrice).toBeCloseTo(batchedPrice / 2, 1);
    }

    // Swapping Monday and Friday moves Monday's cooked meal AFTER Wednesday -> link auto-clears!
    const swappedOutOfOrder = swapDaySlots(withLeftovers, "Monday", "Friday", bogos);
    expect(
      swappedOutOfOrder.days.find((d) => d.day === "Wednesday")?.leftoversFromDay
    ).toBeUndefined();
    expect(
      swappedOutOfOrder.days.find((d) => d.day === "Friday")?.batchMultiplier
    ).toBe(1);

    // Swapping Monday and Tuesday keeps source (Tuesday) before Wednesday -> link remaps to Tuesday!
    const swappedStillBefore = swapDaySlots(withLeftovers, "Monday", "Tuesday", bogos);
    expect(
      swappedStillBefore.days.find((d) => d.day === "Wednesday")?.leftoversFromDay
    ).toBe("Tuesday");
    expect(
      swappedStillBefore.days.find((d) => d.day === "Tuesday")?.batchMultiplier
    ).toBe(2);
  });

  it("applyAutoLeftoverPlan schedules pairs while preserving locked days", async () => {
    const { applyAutoLeftoverPlan } = await import("../server/services/menuEditorService.js");
    const bogos = getSampleBogos();
    const base = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: { servings: 4, dietaryTags: [], pantryStaples: ["olive oil"] }
    });
    const withLockedTue = toggleLockDay(base, "Tuesday");
    const planned = applyAutoLeftoverPlan(withLockedTue, bogos, 5);
    // Tuesday was locked so it stays cooked; Thursday->Friday still pairs!
    expect(planned.days.find((d) => d.day === "Tuesday")?.skipped).toBe(false);
    expect(planned.days.find((d) => d.day === "Monday")?.batchMultiplier).toBe(1);
    expect(planned.days.find((d) => d.day === "Friday")?.leftoversFromDay).toBe("Thursday");
    expect(planned.days.find((d) => d.day === "Thursday")?.batchMultiplier).toBe(2);
  });
});
