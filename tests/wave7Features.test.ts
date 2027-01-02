import { describe, expect, it } from "vitest";
import type { MealPlanPreferences } from "../shared/types.js";
import { getSampleBogos } from "../server/data/sampleBogos.js";
import {
  generateLocalWeeklyMenu,
  getSwapCandidatesForDay
} from "../server/services/localMenuService.js";
import { AISLE_ORDER, toggleCookedDay } from "../server/services/menuEditorService.js";
import { estimateRecipeNutrition } from "../server/services/nutritionService.js";
import { getIngredientSubstitutions } from "../client/src/utils/ingredientSubstitutions.js";
import {
  buildProfileBackup,
  mergeProfileBackup,
  parseProfileBackup,
  summarizeProfileBackup,
  type CheapChefProfileData
} from "../client/src/utils/profileBackup.js";
import {
  buildShoppingExportTitle,
  formatForAppleNotesHtml,
  formatForAppleNotesText,
  formatForGoogleKeep,
  formatForMarkdown
} from "../client/src/utils/shoppingExport.js";
import { isLateFreshItem, itemMatchesTrip } from "../client/src/utils/shoppingTrip.js";

describe("Wave 7 features", () => {
  it("matches ingredient substitutions and prevents substring false positives", () => {
    const butterSubs = getIngredientSubstitutions("Unsalted butter");
    expect(butterSubs.length).toBeGreaterThan(0);
    expect(butterSubs.length).toBeLessThanOrEqual(3);

    // False-positive guards
    expect(getIngredientSubstitutions("Peanut butter").some((s) => /ghee|olive oil/i.test(s.substitute))).toBe(false);
    expect(getIngredientSubstitutions("Butterball 93% Lean Ground Turkey").some((s) => /olive oil|plant-based butter/i.test(s.substitute))).toBe(false);
    expect(getIngredientSubstitutions("Fresh avocado").some((s) => /salmon|cod|tilapia/i.test(s.substitute))).toBe(false);
    expect(getIngredientSubstitutions("Chicken broth").some((s) => /turkey breast|tofu/i.test(s.substitute))).toBe(false);
    expect(getIngredientSubstitutions("Pasta sauce").some((s) => /zucchini noodles|chickpea pasta/i.test(s.substitute))).toBe(false);

    expect(getIngredientSubstitutions("Sour cream").length).toBeGreaterThan(0);
    expect(getIngredientSubstitutions("Heavy cream").length).toBeGreaterThan(0);
    expect(getIngredientSubstitutions("Fresh garlic").length).toBeGreaterThan(0);
  });

  it("toggles cooked state immutably and ignores skipped nights", () => {
    const menu = generateLocalWeeklyMenu({
      bogoItems: getSampleBogos(),
      preferences: {
        servings: 4,
        cookNights: 5,
        dietaryTags: [],
        pantryStaples: ["olive oil"]
      }
    });
    const activeDay = menu.days.find((d) => !d.skipped)!;
    const skippedDay = menu.days.find((d) => d.skipped)!;

    const marked = toggleCookedDay(menu, activeDay.day);
    expect(marked.days.find((d) => d.day === activeDay.day)?.cooked).toBe(true);
    expect(menu.days.find((d) => d.day === activeDay.day)?.cooked).toBeFalsy();

    const unmarked = toggleCookedDay(marked, activeDay.day);
    expect(unmarked.days.find((d) => d.day === activeDay.day)?.cooked).toBe(false);

    const skippedUnchanged = toggleCookedDay(menu, skippedDay.day);
    expect(skippedUnchanged.days.find((d) => d.day === skippedDay.day)?.cooked).toBeFalsy();
  });

  it("boosts 5-star rated recipes and penalizes 1-star rated recipes in local menu scoring", () => {
    const bogos = getSampleBogos();
    const basePrefs: MealPlanPreferences = {
      servings: 4,
      dietaryTags: [],
      pantryStaples: ["olive oil"]
    };
    const baseMenu = generateLocalWeeklyMenu({ bogoItems: bogos, preferences: basePrefs });
    const firstId = baseMenu.days[0].recipeId!;
    expect(firstId).toBeTruthy();

    const ratedDownMenu = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: {
        ...basePrefs,
        recipeRatings: { [firstId]: 1 }
      }
    });
    expect(ratedDownMenu.days.some((d) => d.recipeId === firstId)).toBe(false);

    const baseCandidates = getSwapCandidatesForDay({
      menu: baseMenu,
      day: "Monday",
      bogoItems: bogos,
      preferences: basePrefs
    });
    const pickTarget = baseCandidates[0].recipe.recipeId!;
    const baseScore = baseCandidates[0].matchScore;

    const checkDelta = (stars: number, expectedDelta: number) => {
      const rated = getSwapCandidatesForDay({
        menu: baseMenu,
        day: "Monday",
        bogoItems: bogos,
        preferences: { ...basePrefs, recipeRatings: { [pickTarget]: stars } }
      });
      const entry = rated.find((c) => c.recipe.recipeId === pickTarget);
      expect(entry).toBeDefined();
      expect(entry!.matchScore - baseScore).toBe(expectedDelta);
    };

    checkDelta(5, 16);
    checkDelta(4, 8);
    checkDelta(2, -18);
  });

  it("splits shopping lists into Mon-Wed vs Thu-Sun trips and omits custom extras on Trip 2", () => {
    expect(itemMatchesTrip(["Monday", "Tuesday"], "early")).toBe(true);
    expect(itemMatchesTrip(["Monday", "Tuesday"], "late")).toBe(false);
    expect(itemMatchesTrip(["Friday"], "early")).toBe(false);
    expect(itemMatchesTrip(["Friday"], "late")).toBe(true);
    expect(isLateFreshItem({ aisle: "Produce", usedInDays: ["Friday"] })).toBe(true);
    expect(isLateFreshItem({ aisle: "Pantry & Pasta", usedInDays: ["Friday"] })).toBe(false);
    expect(isLateFreshItem({ aisle: "Meat & Seafood", usedInDays: ["Monday", "Friday"] })).toBe(false);

    const menu = generateLocalWeeklyMenu({
      bogoItems: getSampleBogos(),
      preferences: { servings: 4, dietaryTags: [], pantryStaples: ["olive oil"] }
    });
    menu.shoppingList.custom = [
      { id: "c-milk", name: "Milk (1 gal)", quantity: "1", aisle: "Dairy & Eggs", isBogo: false, estimatedCost: 4.5 }
    ];
    menu.shoppingList.bogo = [
      {
        name: "Early Chicken",
        quantity: "1 lb",
        aisle: "Meat & Seafood",
        kind: "bogo",
        usedInDays: ["Monday"]
      },
      {
        name: "Late Salmon",
        quantity: "1 lb",
        aisle: "Meat & Seafood",
        kind: "bogo",
        usedInDays: ["Friday"]
      }
    ];

    expect(buildShoppingExportTitle(menu, "early")).toContain("Mon–Wed");
    expect(buildShoppingExportTitle(menu, "late")).toContain("Thu–Sun");

    const mdEarly = formatForMarkdown(menu, {}, false, undefined, "early");
    expect(mdEarly).toContain("Early Chicken");
    expect(mdEarly).not.toContain("Late Salmon");
    expect(mdEarly).toContain("Milk (1 gal)");

    const mdLate = formatForMarkdown(menu, {}, false, undefined, "late");
    expect(mdLate).toContain("Late Salmon");
    expect(mdLate).not.toContain("Early Chicken");
    expect(mdLate).not.toContain("Milk (1 gal)");

    const keepLate = formatForGoogleKeep(menu, {}, false, undefined, "late");
    expect(keepLate).toContain("Late Salmon");
    expect(keepLate).not.toContain("Milk (1 gal)");

    const appleTextLate = formatForAppleNotesText(menu, {}, false, undefined, "late");
    expect(appleTextLate).toContain("Late Salmon");
    expect(appleTextLate).not.toContain("Milk (1 gal)");

    const appleHtmlEarly = formatForAppleNotesHtml(menu, {}, false, undefined, "early");
    expect(appleHtmlEarly).toContain("Early Chicken");
    expect(appleHtmlEarly).not.toContain("Late Salmon");
  });

  it("round-trips, merges, and replaces recipeRatings and cookedRecipeIds in profile backups", () => {
    const baseProfile: CheapChefProfileData = {
      zipCode: "33101",
      bogoRulePinned: false,
      preferences: { servings: 4, dietaryTags: [], pantryStaples: ["olive oil"] },
      aisleOrder: [...AISLE_ORDER],
      customRecipes: [],
      savedMenus: [],
      activeMenu: null,
      themeOverride: null,
      recipeRatings: { "sheet-pan-lemon-garlic-cod-green-beans": 4 },
      cookedRecipeIds: ["sheet-pan-lemon-garlic-cod-green-beans"]
    };

    const incomingProfile: CheapChefProfileData = {
      ...baseProfile,
      recipeRatings: {
        "sheet-pan-lemon-garlic-cod-green-beans": 5,
        "air-fryer-crispy-tofu-peanut-noodles": 4
      },
      cookedRecipeIds: [
        "air-fryer-crispy-tofu-peanut-noodles",
        "sheet-pan-lemon-garlic-cod-green-beans"
      ]
    };

    const backup = buildProfileBackup(incomingProfile);
    const parsed = parseProfileBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const summary = summarizeProfileBackup(parsed.backup);
    expect(summary.ratingsCount).toBe(2);
    expect(summary.cookedCount).toBe(2);

    // Merge preserves existing local rating on conflict and imports new keys
    const merged = mergeProfileBackup(baseProfile, parsed.backup, "merge");
    expect(merged.recipeRatings).toEqual({
      "sheet-pan-lemon-garlic-cod-green-beans": 4,
      "air-fryer-crispy-tofu-peanut-noodles": 4
    });
    expect(new Set(merged.cookedRecipeIds)).toEqual(
      new Set([
        "sheet-pan-lemon-garlic-cod-green-beans",
        "air-fryer-crispy-tofu-peanut-noodles"
      ])
    );

    const replaced = mergeProfileBackup(
      { ...baseProfile, recipeRatings: { "old-dish": 2 }, cookedRecipeIds: ["old-dish"] },
      parsed.backup,
      "replace"
    );
    expect(replaced.recipeRatings).toEqual({
      "sheet-pan-lemon-garlic-cod-green-beans": 5,
      "air-fryer-crispy-tofu-peanut-noodles": 4
    });
    expect(replaced.cookedRecipeIds).not.toContain("old-dish");
  });

  it("estimates nutrition accurately for Wave 7 fish and high-protein vegetarian ingredients", () => {
    const cod = estimateRecipeNutrition(
      [{ name: "Cod fillets", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood" }],
      4
    );
    expect(cod.proteinG).toBeGreaterThanOrEqual(25);
    expect(cod.calories).toBeLessThanOrEqual(500);

    const tofu = estimateRecipeNutrition(
      [
        { name: "Extra-firm tofu", quantityNum: 14, unit: "oz block", aisle: "Produce" },
        { name: "Shelled edamame", quantityNum: 12, unit: "oz bag", aisle: "Frozen" }
      ],
      4
    );
    expect(tofu.proteinG).toBeGreaterThanOrEqual(15);

    const lentilBowl = estimateRecipeNutrition(
      [
        { name: "Red lentils", quantityNum: 2, unit: "cups", aisle: "Pantry & Pasta" },
        { name: "Cottage cheese", quantityNum: 16, unit: "oz", aisle: "Dairy & Eggs" }
      ],
      4
    );
    expect(lentilBowl.proteinG).toBeGreaterThanOrEqual(18);
  });
});
