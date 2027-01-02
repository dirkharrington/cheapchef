import { describe, expect, it } from "vitest";
import {
  combineIngredientAmounts,
  formatFriendlyNumber,
  scaleIngredientAmount
} from "../server/services/quantityMath.js";

describe("quantityMath", () => {
  it("sums identical volume units and converts tsp/tbsp/cups cleanly", () => {
    expect(combineIngredientAmounts(["1 cup", "1 cup"])).toBe("2 cups");
    expect(combineIngredientAmounts(["1/2 cup", "3/4 cup"])).toBe("1 1/4 cups");
    expect(combineIngredientAmounts(["8 tbsp", "1/2 cup"])).toBe("1 cup");
    expect(combineIngredientAmounts(["3 tsp", "1 tbsp"])).toBe("2 tbsp");
  });

  it("sums weight units and converts ounces to pounds when >= 16 oz", () => {
    expect(combineIngredientAmounts(["8 oz", "8 oz"])).toBe("1 lb");
    expect(combineIngredientAmounts(["1 lb", "8 oz"])).toBe("1 1/2 lbs");
    expect(combineIngredientAmounts(["4 oz", "6 oz"])).toBe("10 oz");
  });

  it("sums pack multipliers and singular/plural counts", () => {
    expect(combineIngredientAmounts(["15 oz can", "15 oz can"])).toBe("2 × 15 oz cans");
    expect(combineIngredientAmounts(["24 oz jar", "2 × 24 oz jar"])).toBe("3 × 24 oz jars");
    expect(combineIngredientAmounts(["1 medium", "2 medium"])).toBe("3 medium");
    expect(combineIngredientAmounts(["4 eggs", "2 eggs"])).toBe("6 eggs");
  });

  it("falls back cleanly with '+' for incompatible units and formats single items unchanged", () => {
    expect(combineIngredientAmounts(["1 cup", "2 medium"])).toBe("1 cup + 2 medium");
    expect(combineIngredientAmounts(["1 1/2 lbs"])).toBe("1 1/2 lbs");
    expect(formatFriendlyNumber(2.5)).toBe("2 1/2");
    expect(formatFriendlyNumber(0.75)).toBe("3/4");
  });

  it("scales pack, weight, volume, and unknown amounts accurately without drift from baseAmount", () => {
    expect(scaleIngredientAmount("15 oz can", 2)).toBe("2 × 15 oz cans");
    expect(scaleIngredientAmount("24 oz jar", 1)).toBe("24 oz jar");
    expect(scaleIngredientAmount("1.5 lbs", 1.5)).toBe("2 1/4 lbs");
    expect(scaleIngredientAmount("1/2 cup", 2)).toBe("1 cup");
    expect(scaleIngredientAmount("8 oz", 2)).toBe("1 lb");
    expect(scaleIngredientAmount("2 tbsp", 1.5)).toBe("3 tbsp");
    expect(scaleIngredientAmount("pinch to taste", 2)).toBe("pinch to taste (2×)");
  });
});
