import { describe, expect, it } from "vitest";
import type { BogoItem, DayRecipe, RecipeIngredient } from "../shared/types.js";
import {
  calculateIngredientPricing,
  inferPublixBogoRuleFromZip,
  roundCurrency,
  summarizeDayCost,
  summarizeWeeklyCost
} from "../server/services/pricingService.js";

describe("pricingService", () => {
  it("computes 50% BOGO savings using circular price when present", () => {
    const bogo: BogoItem = {
      id: "b1",
      name: "Rao's Homemade Marinara Sauce",
      price: 8.99,
      category: "pantry",
      isCookingIngredient: true,
      source: "sample",
      selected: true
    };

    const result = calculateIngredientPricing({
      name: bogo.name,
      quantityNum: 24,
      unit: "oz jar",
      aisle: "Pantry & Pasta",
      scaleFactor: 1,
      matchedBogo: bogo,
      isPantryStaple: false
    });

    expect(result.priceSource).toBe("circular");
    expect(result.regularCost).toBe(8.99);
    expect(result.bogoSavings).toBe(4.5);
    expect(result.finalCost).toBe(4.49);
    expect(roundCurrency(result.finalCost + result.bogoSavings)).toBe(result.regularCost);
  });

  it("uses estimated retail prices for filler items and $0 for pantry staples", () => {
    const filler = calculateIngredientPricing({
      name: "Atlantic salmon fillets",
      quantityNum: 1.5,
      unit: "lbs",
      aisle: "Meat & Seafood",
      scaleFactor: 1,
      isPantryStaple: false
    });
    expect(filler.priceSource).toBe("estimated");
    expect(filler.bogoSavings).toBe(0);
    expect(filler.finalCost).toBe(filler.regularCost);
    expect(filler.finalCost).toBeGreaterThan(10);

    const pantry = calculateIngredientPricing({
      name: "Olive oil",
      quantityNum: 2,
      unit: "tbsp",
      aisle: "Pantry & Pasta",
      scaleFactor: 1,
      isPantryStaple: true
    });
    expect(pantry).toEqual({
      regularCost: 0,
      finalCost: 0,
      bogoSavings: 0,
      priceSource: "pantry"
    });
  });

  it("scales costs with servings and summarizes day and week totals accurately", () => {
    const ingBase = calculateIngredientPricing({
      name: "Penne pasta",
      quantityNum: 16,
      unit: "oz box",
      aisle: "Pantry & Pasta",
      scaleFactor: 1,
      isPantryStaple: false
    });
    const ingScaled = calculateIngredientPricing({
      name: "Penne pasta",
      quantityNum: 16,
      unit: "oz box",
      aisle: "Pantry & Pasta",
      scaleFactor: 1.5,
      isPantryStaple: false
    });
    expect(ingScaled.finalCost).toBeGreaterThan(ingBase.finalCost);

    const ingredients: RecipeIngredient[] = [
      {
        name: "Rao's Marinara",
        amount: "24 oz jar",
        isBogo: true,
        isPantryStaple: false,
        regularCost: 8.99,
        finalCost: 4.49,
        bogoSavings: 4.5,
        priceSource: "circular"
      },
      {
        name: "Barilla Pasta",
        amount: "16 oz box",
        isBogo: false,
        isPantryStaple: false,
        regularCost: 2.19,
        finalCost: 2.19,
        bogoSavings: 0,
        priceSource: "estimated"
      }
    ];

    const dayCost = summarizeDayCost(ingredients, 4);
    expect(dayCost).toEqual({
      estimatedCost: 6.68,
      regularCost: 11.18,
      bogoSavings: 4.5,
      costPerServing: 1.67,
      hasEstimatedPrices: true
    });

    const mockDay = {
      day: "Monday",
      title: "Test Pasta",
      summary: "Test",
      prepMinutes: 10,
      cookMinutes: 15,
      totalMinutes: 25,
      servings: 4,
      bogoItemsUsed: ["Rao's Marinara"],
      ingredients,
      steps: ["Cook"],
      costBreakdown: dayCost
    } satisfies DayRecipe;

    const weekSummary = summarizeWeeklyCost([mockDay, { ...mockDay, day: "Tuesday" }]);
    expect(weekSummary).toEqual({
      totalEstimatedCost: 13.36,
      totalRegularCost: 22.36,
      totalBogoSavings: 9,
      averageCostPerMeal: 6.68,
      averageCostPerServing: 1.67
    });
  });

  it("infers FL true-bogo vs non-FL half-price-singles from Publix ZIP codes", () => {
    expect(inferPublixBogoRuleFromZip("33101")).toBe("true-bogo");
    expect(inferPublixBogoRuleFromZip("32801")).toBe("true-bogo");
    expect(inferPublixBogoRuleFromZip("34747")).toBe("true-bogo");
    expect(inferPublixBogoRuleFromZip("30301")).toBe("half-price-singles");
    expect(inferPublixBogoRuleFromZip("28201")).toBe("half-price-singles");
    expect(inferPublixBogoRuleFromZip("29401")).toBe("half-price-singles");
    expect(inferPublixBogoRuleFromZip("37201")).toBe("half-price-singles");
    expect(inferPublixBogoRuleFromZip("35201")).toBe("half-price-singles");
    expect(inferPublixBogoRuleFromZip("23220")).toBe("half-price-singles");
    expect(inferPublixBogoRuleFromZip("40202")).toBe("half-price-singles");
    expect(inferPublixBogoRuleFromZip(undefined)).toBe("true-bogo");
    expect(inferPublixBogoRuleFromZip("bad")).toBe("true-bogo");
  });
});
