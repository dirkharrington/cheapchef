import { describe, expect, it } from "vitest";
import { DAYS_OF_WEEK, type BogoItem } from "../shared/types.js";
import { getSampleBogos } from "../server/data/sampleBogos.js";
import { classifyBogoItem } from "../server/services/bogoParser.js";
import { generateLocalWeeklyMenu } from "../server/services/localMenuService.js";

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
});
