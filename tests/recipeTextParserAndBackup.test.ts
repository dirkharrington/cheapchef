import { describe, expect, it } from "vitest";
import { parsePastedRecipeText } from "../client/src/utils/recipeTextParser.js";
import {
  buildProfileBackup,
  mergeProfileBackup,
  parseProfileBackup,
  summarizeProfileBackup,
  type CheapChefProfileData
} from "../client/src/utils/profileBackup.js";
import { AISLE_ORDER } from "../server/services/menuEditorService.js";

describe("recipeTextParser", () => {
  it("parses plain-text recipes with servings, times, ingredients, and steps", () => {
    const draft = parsePastedRecipeText(`
      Garlic Butter Chicken Skillet
      Serves 6
      Prep: 15 min
      Cook: 20 min

      Ingredients:
      - 1.5 lbs chicken breasts
      - 24 oz jar marinara sauce
      - 2 tbsp olive oil

      Steps:
      1. Sear chicken breasts for 6 minutes per side.
      2. Pour in marinara and simmer 10 minutes.
    `);

    expect(draft.title).toBe("Garlic Butter Chicken Skillet");
    expect(draft.baseServings).toBe(6);
    expect(draft.prepMinutes).toBe(15);
    expect(draft.cookMinutes).toBe(20);
    expect(draft.primaryProtein).toBe("chicken");
    expect(draft.cookingMethods).toContain("skillet");
    expect(draft.ingredients).toHaveLength(3);
    expect(draft.ingredients[0].quantityNum).toBe(1.5);
    expect(draft.ingredients[0].unit).toBe("lb");
    expect(draft.ingredients[1].unit).toBe("24 oz jar");
    expect(draft.ingredients[2].isPantryStaple).toBe(true);
    expect(draft.steps).toHaveLength(2);
    expect(draft.warnings).toEqual([]);
  });

  it("parses Schema.org Recipe JSON-LD payloads", () => {
    const jsonLd = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Recipe",
      name: "Sheet-Pan Salmon & Broccoli",
      description: "Easy roasted salmon dinner.",
      recipeYield: "4 servings",
      prepTime: "PT10M",
      cookTime: "PT18M",
      recipeCuisine: "American",
      recipeIngredient: ["1.5 lbs salmon fillets", "4 cups broccoli florets"],
      recipeInstructions: [
        { "@type": "HowToStep", text: "Roast salmon and broccoli at 400F for 18 minutes." }
      ]
    });

    const draft = parsePastedRecipeText(jsonLd);
    expect(draft.title).toBe("Sheet-Pan Salmon & Broccoli");
    expect(draft.baseServings).toBe(4);
    expect(draft.prepMinutes).toBe(10);
    expect(draft.cookMinutes).toBe(18);
    expect(draft.primaryProtein).toBe("salmon");
    expect(draft.cookingMethods).toContain("sheet-pan");
    expect(draft.ingredients).toHaveLength(2);
    expect(draft.steps).toHaveLength(1);
    expect(draft.warnings).toEqual([]);
  });
});

describe("profileBackup", () => {
  const baseProfile: CheapChefProfileData = {
    zipCode: "33101",
    bogoRulePinned: false,
    preferences: {
      servings: 4,
      dietaryTags: ["gluten-free"],
      pantryStaples: ["olive oil", "salt"],
      fridgeItems: ["spinach"],
      cookingMethods: ["skillet"],
      excludedIngredients: ["olives"],
      favoriteRecipeIds: ["skillet-chicken-marinara"],
      hiddenRecipeIds: [],
      bogoRule: "true-bogo"
    },
    aisleOrder: [...AISLE_ORDER],
    customRecipes: [
      {
        id: "custom-1",
        title: "Family Chili",
        summary: "Hearty chili.",
        cuisine: "American",
        primaryProtein: "turkey",
        baseServings: 4,
        prepMinutes: 10,
        cookMinutes: 30,
        dietaryTags: ["gluten-free"],
        ingredients: [
          { name: "Ground turkey", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false }
        ],
        steps: ["Brown turkey and simmer."]
      }
    ],
    savedMenus: [],
    activeMenu: null,
    themeOverride: "dark"
  };

  it("round-trips valid backups and supports merge vs replace modes", () => {
    const backup = buildProfileBackup(baseProfile);
    const parsed = parseProfileBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const summary = summarizeProfileBackup(parsed.backup);
    expect(summary.customRecipesCount).toBe(1);
    expect(summary.fridgeCount).toBe(1);
    expect(summary.zipCode).toBe("33101");

    const current: CheapChefProfileData = {
      ...baseProfile,
      zipCode: "30301",
      preferences: {
        ...baseProfile.preferences,
        pantryStaples: ["butter"],
        fridgeItems: ["broccoli"],
        favoriteRecipeIds: ["turkey-taco-skillet"]
      },
      customRecipes: [
        {
          id: "custom-2",
          title: "Lemon Pasta",
          summary: "Bright pasta.",
          cuisine: "Italian",
          primaryProtein: "vegetarian",
          baseServings: 4,
          prepMinutes: 5,
          cookMinutes: 15,
          dietaryTags: ["vegetarian"],
          ingredients: [
            { name: "Pasta", quantityNum: 1, unit: "lb", aisle: "Pantry & Pasta", isPantryStaple: false }
          ],
          steps: ["Boil pasta."]
        }
      ],
      themeOverride: null
    };

    const merged = mergeProfileBackup(current, parsed.backup, "merge");
    expect(merged.customRecipes).toHaveLength(2);
    expect(merged.preferences.pantryStaples).toEqual(["butter", "olive oil", "salt"]);
    expect(merged.preferences.fridgeItems).toEqual(["broccoli", "spinach"]);
    expect(merged.zipCode).toBe("30301");

    const replaced = mergeProfileBackup(current, parsed.backup, "replace");
    expect(replaced.customRecipes).toHaveLength(1);
    expect(replaced.customRecipes[0].id).toBe("custom-1");
    expect(replaced.zipCode).toBe("33101");
    expect(replaced.themeOverride).toBe("dark");
  });

  it("rejects malformed backup JSON cleanly", () => {
    const bad = parseProfileBackup('{"hello":"world"}');
    expect(bad.ok).toBe(false);
    const broken = parseProfileBackup("{not-json");
    expect(broken.ok).toBe(false);
  });
});
