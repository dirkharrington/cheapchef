import { describe, expect, it } from "vitest";
import { DAYS_OF_WEEK } from "../shared/types.js";
import { getSampleBogos } from "../server/data/sampleBogos.js";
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
});
