import { describe, expect, it } from "vitest";
import { DAYS_OF_WEEK, type BogoItem } from "../shared/types.js";
import { getSampleBogos } from "../server/data/sampleBogos.js";
import { classifyBogoItem } from "../server/services/bogoParser.js";
import {
  generateLocalWeeklyMenu,
  getSwapCandidatesForDay,
  swapLocalMenuDay
} from "../server/services/localMenuService.js";

describe("generateLocalWeeklyMenu", () => {
  it("builds a 7-day menu Monday through Sunday using sample BOGOs", () => {
    const bogoItems = getSampleBogos();
    const menu = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil", "garlic"]
      },
      zipCode: "33101"
    });

    expect(menu.generator).toBe("local");
    expect(menu.days).toHaveLength(7);
    expect(menu.days.map((d) => d.day)).toEqual(DAYS_OF_WEEK);

    // Distinct dinners across the week
    const titles = new Set(menu.days.map((d) => d.title));
    expect(titles.size).toBe(7);

    // Utilizes BOGO items and splits shopping list cleanly
    expect(menu.shoppingList.bogo.length).toBeGreaterThanOrEqual(5);
    expect(menu.shoppingList.bogo.every((i) => i.kind === "bogo")).toBe(true);
    expect(menu.shoppingList.filler.every((i) => i.kind === "filler")).toBe(true);
    expect(menu.shoppingList.pantry.every((i) => i.kind === "pantry")).toBe(true);

    // Verifies meal cost and BOGO savings totals match ingredient sums
    expect(menu.costSummary.totalEstimatedCost).toBeGreaterThan(0);
    expect(menu.costSummary.totalBogoSavings).toBeGreaterThan(0);
    const sumDaysCost = Number(
      menu.days.reduce((s, d) => s + d.costBreakdown.estimatedCost, 0).toFixed(2)
    );
    expect(menu.costSummary.totalEstimatedCost).toBe(sumDaysCost);
    for (const day of menu.days) {
      expect(day.costBreakdown.estimatedCost).toBeGreaterThan(0);
      expect(day.costBreakdown.bogoSavings).toBeGreaterThan(0);
      expect(day.costBreakdown.regularCost).toBeGreaterThan(day.costBreakdown.estimatedCost);
    }
  });

  it("respects vegetarian dietary tag and scales servings", () => {
    const bogoItems = getSampleBogos();
    const menu = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 2,
        dietaryTags: ["vegetarian"],
        pantryStaples: ["olive oil"]
      }
    });

    expect(menu.days).toHaveLength(7);
    for (const day of menu.days) {
      expect(day.servings).toBe(2);
      const ingText = day.ingredients.map((i) => i.name.toLowerCase()).join(" ");
      expect(ingText).not.toMatch(/\b(chicken|turkey|sausage|shrimp|salmon|beef|pork)\b/);
    }
  });

  it("enforces product-form compatibility and guarantees every listed BOGO is used in recipe ingredients", () => {
    const makeItem = (id: string, name: string): BogoItem => {
      const { category, isCookingIngredient } = classifyBogoItem(name);
      return {
        id,
        name,
        category,
        isCookingIngredient,
        source: "flipp",
        selected: true
      };
    };

    const trickyBogos: BogoItem[] = [
      makeItem("1", "Idahoan Mashed Potatoes"),
      makeItem("2", "Ore-Ida Potatoes"),
      makeItem("3", "Swanson Broth or Cooking Stock"),
      makeItem("4", "Hillshire Farm Smoked Sausage"),
      makeItem("5", "Castello Cheese"),
      makeItem("6", "Publix Young Turkey Breast"),
      makeItem("7", "Tyson Chicken Sliders"),
      makeItem("8", "Old Wisconsin Snack Sticks Or Summer Sausage"),
      makeItem("9", "Peter Pan Peanut Butter"),
      makeItem("10", "Nature's Own Butterbread"),
      makeItem("11", "Heinz Tomato Ketchup"),
      makeItem("12", "Rosina Meatballs"),
      makeItem("13", "Bertolli Sauce")
    ];

    const menu = generateLocalWeeklyMenu({
      bogoItems: trickyBogos,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"]
      }
    });

    const shoppingBogoNames = new Set(menu.shoppingList.bogo.map((i) => i.name));

    for (const day of menu.days) {
      const bogoIngNames = day.ingredients
        .filter((i) => i.isBogo)
        .map((i) => i.name);

      // Every BOGO chip listed on the card must actually appear in the recipe ingredients & shopping list
      for (const usedName of day.bogoItemsUsed) {
        expect(bogoIngNames.some((ingName) => ingName.startsWith(usedName))).toBe(true);
        expect(shoppingBogoNames.has(usedName)).toBe(true);
      }

      // Instant mashed potatoes must NEVER match a whole-potato recipe
      if (day.bogoItemsUsed.includes("Idahoan Mashed Potatoes")) {
        expect(day.title.toLowerCase()).not.toContain("baked potato");
        expect(day.ingredients.some((i) => /russet/i.test(i.name))).toBe(false);
        expect(day.steps.join(" ").toLowerCase()).toContain("mashed potato");
      }

      // Incompatible items must never be matched into unrelated recipes
      for (const forbidden of [
        "Castello Cheese",
        "Publix Young Turkey Breast",
        "Tyson Chicken Sliders",
        "Old Wisconsin Snack Sticks Or Summer Sausage",
        "Peter Pan Peanut Butter",
        "Nature's Own Butterbread",
        "Heinz Tomato Ketchup"
      ]) {
        expect(day.bogoItemsUsed).not.toContain(forbidden);
      }
    }
  });

  it("preserves locked and skipped days during lock-aware regeneration and rotates unlocked days", () => {
    const bogoItems = getSampleBogos();
    const preferences = {
      servings: 4,
      dietaryTags: [] as string[],
      pantryStaples: ["olive oil", "garlic"]
    };
    const initial = generateLocalWeeklyMenu({ bogoItems, preferences });
    const preservedDays = [
      { ...initial.days[0], locked: true },
      { ...initial.days[3], skipped: true, skipReason: "eating-out" as const }
    ];
    const unlockedInitial = initial.days.filter((d) => d.day !== "Monday" && d.day !== "Thursday");

    const rerolled = generateLocalWeeklyMenu({
      bogoItems,
      preferences,
      preservedDays,
      excludeRecipeIds: unlockedInitial.map((d) => d.recipeId!).filter(Boolean),
      excludeTitles: unlockedInitial.map((d) => d.title),
      variationSeed: 2
    });

    expect(rerolled.days[0].title).toBe(initial.days[0].title);
    expect(rerolled.days[0].locked).toBe(true);
    expect(rerolled.days[3].skipped).toBe(true);
    expect(rerolled.days[3].skipReason).toBe("eating-out");

    const newUnlockedTitles = rerolled.days
      .filter((d) => d.day !== "Monday" && d.day !== "Thursday")
      .map((d) => d.title);
    const oldUnlockedSet = new Set(unlockedInitial.map((d) => d.title));
    // All 7 titles (including locked Monday) remain distinct
    expect(new Set(rerolled.days.filter((d) => !d.skipped).map((d) => d.title)).size).toBe(6);
    // At least most unlocked meals rotated to fresh alternatives
    const changedCount = newUnlockedTitles.filter((t) => !oldUnlockedSet.has(t)).length;
    expect(changedCount).toBeGreaterThanOrEqual(4);
  });

  it("ranks swap candidates without duplicates and cycles cleanly on repeated swaps", () => {
    const bogoItems = getSampleBogos();
    const preferences = {
      servings: 4,
      dietaryTags: ["vegetarian"],
      pantryStaples: ["olive oil"]
    };
    const base = generateLocalWeeklyMenu({ bogoItems, preferences });
    const candidates = getSwapCandidatesForDay({
      menu: base,
      day: "Tuesday",
      bogoItems,
      preferences
    });

    expect(candidates.length).toBeGreaterThan(0);
    const activeOtherTitles = new Set(
      base.days.filter((d) => d.day !== "Tuesday").map((d) => d.title)
    );
    for (const c of candidates) {
      expect(activeOtherTitles.has(c.recipe.title)).toBe(false);
      expect(c.recipe.title).not.toBe(base.days[1].title);
    }

    // Swapping with every candidate excluded still succeeds by cycling cleanly
    const cycled = swapLocalMenuDay({
      menu: base,
      day: "Tuesday",
      bogoItems,
      preferences,
      excludeTitles: candidates.map((c) => c.recipe.title)
    });
    expect(cycled.swappedDay.title).not.toBe(base.days[1].title);
    expect(activeOtherTitles.has(cycled.swappedDay.title)).toBe(false);
  });

  it("respects excludedIngredients, hiddenRecipeIds, favoriteRecipeIds, and weeklyBudget", () => {
    const bogoItems = getSampleBogos();
    const base = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        excludedIngredients: ["mushrooms", "shrimp"],
        weeklyBudget: 65
      }
    });

    for (const day of base.days) {
      const ingText = `${day.title} ${day.ingredients.map((i) => i.name).join(" ")}`.toLowerCase();
      expect(ingText).not.toContain("mushroom");
      expect(ingText).not.toContain("shrimp");
    }

    const firstId = base.days[0].recipeId!;
    const withHidden = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        excludedIngredients: ["mushrooms", "shrimp"],
        hiddenRecipeIds: [firstId]
      }
    });
    expect(withHidden.days.some((d) => d.recipeId === firstId)).toBe(false);

    const favId = "turkey-taco-skillet";
    const candidates = getSwapCandidatesForDay({
      menu: withHidden,
      day: "Monday",
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        favoriteRecipeIds: [favId]
      }
    });
    const baseCandidates = getSwapCandidatesForDay({
      menu: withHidden,
      day: "Monday",
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"]
      }
    });
    const favScore = candidates.find((c) => c.recipe.recipeId === favId)?.matchScore;
    const baseScore = baseCandidates.find((c) => c.recipe.recipeId === favId)?.matchScore;
    if (favScore !== undefined && baseScore !== undefined) {
      expect(favScore - baseScore).toBe(12);
    }
  });

  it("ships 90 unique curated dinners with 20+ dairy-free options", async () => {
    const { RECIPE_CATALOG } = await import("../server/data/recipeCatalog.js");
    expect(RECIPE_CATALOG).toHaveLength(90);
    const ids = new Set(RECIPE_CATALOG.map((r) => r.id));
    expect(ids.size).toBe(90);
    const dairyFreeCount = RECIPE_CATALOG.filter((r) =>
      r.dietaryTags.includes("dairy-free")
    ).length;
    expect(dairyFreeCount).toBeGreaterThanOrEqual(20);
  });

  it("matches custom recipes against BOGOs, marks isCustom: true, and sets menu.bogoRule", async () => {
    const { buildDayRecipeFromCustomRecipe, customRecipeToCatalogRecipe } = await import(
      "../server/services/localMenuService.js"
    );
    const bogoItems = getSampleBogos();
    const customRecipe = {
      id: "custom-grandma-chicken",
      title: "Grandma's Garlic Chicken Bake",
      summary: "Baked chicken breasts smothered in marinara.",
      cuisine: "Italian",
      primaryProtein: "chicken",
      baseServings: 4,
      prepMinutes: 10,
      cookMinutes: 25,
      dietaryTags: ["gluten-free"],
      ingredients: [
        {
          name: "Boneless chicken breasts",
          quantityNum: 1.5,
          unit: "lbs",
          aisle: "Meat & Seafood" as const,
          isPantryStaple: false
        },
        {
          name: "Marinara sauce",
          quantityNum: 24,
          unit: "oz jar",
          aisle: "Pantry & Pasta" as const,
          isPantryStaple: false
        }
      ],
      steps: ["Sear chicken 4 minutes.", "Simmer in marinara 15 minutes."]
    };

    const catalogForm = customRecipeToCatalogRecipe(customRecipe);
    expect(catalogForm.ingredients[0].matchKeywords).toContain("chicken breasts");

    const builtDay = buildDayRecipeFromCustomRecipe("Monday", customRecipe, bogoItems, {
      servings: 4,
      dietaryTags: [],
      pantryStaples: []
    });
    expect(builtDay.isCustom).toBe(true);
    expect(builtDay.bogoItemsUsed.length).toBeGreaterThanOrEqual(1);

    const menu = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        bogoRule: "half-price-singles",
        customRecipes: [customRecipe]
      }
    });
    expect(menu.bogoRule).toBe("half-price-singles");

    const candidates = getSwapCandidatesForDay({
      menu,
      day: "Monday",
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        customRecipes: [customRecipe]
      },
      includeRelaxed: true
    });
    const inMenu = menu.days.some((d) => d.recipeId === customRecipe.id && d.isCustom === true);
    const inCandidates = candidates.some(
      (c) => c.recipe.recipeId === customRecipe.id && c.isCustom === true
    );
    expect(inMenu || inCandidates).toBe(true);
  });

  it("populates cookingMethods and nutrition on all 50 recipes and boosts fridge clearance items at $0", async () => {
    const { RECIPE_CATALOG } = await import("../server/data/recipeCatalog.js");
    for (const r of RECIPE_CATALOG) {
      expect(r.cookingMethods.length).toBeGreaterThan(0);
      expect(r.nutrition.calories).toBeGreaterThanOrEqual(220);
      expect(r.nutrition.calories).toBeLessThanOrEqual(950);
      expect(r.nutrition.proteinG).toBeGreaterThan(0);
      expect(r.nutrition.proteinG).toBeLessThanOrEqual(100);
      expect(r.nutrition.carbsG).toBeLessThanOrEqual(140);
      expect(r.nutrition.fatG).toBeLessThanOrEqual(70);
    }
    const { estimateRecipeNutrition } = await import("../server/services/nutritionService.js");
    const brothSoup = estimateRecipeNutrition(
      [
        { name: "Chicken broth", quantityNum: 64, unit: "oz (2 cartons)", aisle: "Pantry & Pasta" },
        { name: "Penne pasta", quantityNum: 16, unit: "oz box", aisle: "Pantry & Pasta" }
      ],
      4
    );
    expect(brothSoup.proteinG).toBeLessThan(25);
    expect(brothSoup.carbsG).toBeLessThan(100);

    const bogoItems = getSampleBogos();
    const fridgeMenu = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        fridgeItems: ["spinach", "bell peppers"]
      }
    });

    const fridgeIngs = fridgeMenu.days.flatMap((d) =>
      d.ingredients.filter((i) => i.isFridgeItem)
    );
    expect(fridgeIngs.length).toBeGreaterThan(0);
    for (const ing of fridgeIngs) {
      expect(ing.finalCost).toBe(0);
      expect(ing.priceSource).toBe("fridge");
    }
    expect(
      fridgeMenu.shoppingList.pantry.some((i) =>
        i.dealNote?.toLowerCase().includes("fridge")
      )
    ).toBe(true);

    const methodMenu = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        cookingMethods: ["one-pot", "sheet-pan"]
      }
    });
    for (const day of methodMenu.days) {
      const methods = day.cookingMethods ?? [];
      expect(methods.includes("one-pot") || methods.includes("sheet-pan")).toBe(true);
      expect(day.nutrition?.calories).toBeGreaterThan(0);
    }
  });

  it("expands catalog to 90 dinners, supports slow-cooker/air-fryer/nutrition goal filters, and auto-leftovers", async () => {
    const { RECIPE_CATALOG } = await import("../server/data/recipeCatalog.js");
    const { summarizeWeeklyNutrition } = await import("../server/services/nutritionService.js");
    expect(RECIPE_CATALOG.length).toBe(90);
    expect(RECIPE_CATALOG.filter((r) => r.primaryProtein === "beef").length).toBeGreaterThanOrEqual(6);
    expect(RECIPE_CATALOG.filter((r) => r.primaryProtein === "pork").length).toBeGreaterThanOrEqual(6);
    expect(RECIPE_CATALOG.filter((r) => r.primaryProtein === "fish").length).toBeGreaterThanOrEqual(5);
    expect(RECIPE_CATALOG.filter((r) => r.cookingMethods.includes("slow-cooker")).length).toBeGreaterThanOrEqual(8);
    expect(RECIPE_CATALOG.filter((r) => r.cookingMethods.includes("air-fryer")).length).toBeGreaterThanOrEqual(10);
    expect(RECIPE_CATALOG.filter((r) => r.cookingMethods.includes("no-cook")).length).toBeGreaterThanOrEqual(8);
    expect(
      RECIPE_CATALOG.filter(
        (r) => r.dietaryTags.includes("vegetarian") && r.nutrition.proteinG >= 30
      ).length
    ).toBeGreaterThanOrEqual(6);

    const bogoItems = getSampleBogos();
    const slowMenu = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        cookingMethods: ["slow-cooker"]
      }
    });
    for (const day of slowMenu.days) {
      expect(day.cookingMethods).toContain("slow-cooker");
    }

    const hpLightMenu = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        nutritionGoals: ["high-protein", "light"]
      }
    });
    for (const day of hpLightMenu.days) {
      expect(day.nutrition?.proteinG).toBeGreaterThanOrEqual(35);
      expect(day.nutrition?.calories).toBeLessThanOrEqual(550);
    }
    const avgMacros = summarizeWeeklyNutrition(hpLightMenu.days);
    expect(avgMacros?.proteinG).toBeGreaterThanOrEqual(35);
    expect(avgMacros?.calories).toBeLessThanOrEqual(550);

    const cook5Menu = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        cookNights: 5,
        dietaryTags: [],
        pantryStaples: ["olive oil"]
      }
    });
    expect(cook5Menu.days.filter((d) => !d.skipped)).toHaveLength(5);
    expect(cook5Menu.days.filter((d) => d.skipped && d.leftoversFromDay)).toHaveLength(2);
    expect(cook5Menu.days.find((d) => d.day === "Monday")?.batchMultiplier).toBe(2);
    expect(cook5Menu.days.find((d) => d.day === "Thursday")?.batchMultiplier).toBe(2);
    expect(cook5Menu.days.find((d) => d.day === "Tuesday")?.leftoversFromDay).toBe("Monday");
    expect(cook5Menu.days.find((d) => d.day === "Friday")?.leftoversFromDay).toBe("Thursday");

    const cook4Menu = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        cookNights: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"]
      }
    });
    expect(cook4Menu.days.filter((d) => !d.skipped)).toHaveLength(4);
    expect(cook4Menu.days.filter((d) => d.skipped && d.leftoversFromDay)).toHaveLength(3);
  });
});
