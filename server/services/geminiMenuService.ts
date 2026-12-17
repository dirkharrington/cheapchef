import { randomUUID } from "node:crypto";
import { GoogleGenAI, Type } from "@google/genai";
import { WeeklyMenuOutputSchema } from "../../shared/schemas.js";
import type { BogoItem, MealPlanPreferences, WeeklyMenu } from "../../shared/types.js";
import {
  estimateFallbackRegularUnitPrice,
  roundCurrency,
  summarizeDayCost,
  summarizeWeeklyCost
} from "./pricingService.js";

const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

const MENU_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "A 1-2 sentence overview highlighting how the BOGO deals anchor the week's dinners."
    },
    days: {
      type: Type.ARRAY,
      description: "Exactly 7 dinner recipes ordered Monday through Sunday.",
      items: {
        type: Type.OBJECT,
        properties: {
          day: {
            type: Type.STRING,
            enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
          },
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          prepMinutes: { type: Type.INTEGER },
          cookMinutes: { type: Type.INTEGER },
          totalMinutes: { type: Type.INTEGER },
          servings: { type: Type.INTEGER },
          bogoItemsUsed: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          ingredients: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                amount: { type: Type.STRING },
                isBogo: { type: Type.BOOLEAN },
                isPantryStaple: { type: Type.BOOLEAN },
                regularCost: { type: Type.NUMBER },
                finalCost: { type: Type.NUMBER },
                bogoSavings: { type: Type.NUMBER },
                priceSource: {
                  type: Type.STRING,
                  enum: ["circular", "estimated", "pantry"]
                }
              },
              required: [
                "name",
                "amount",
                "isBogo",
                "isPantryStaple",
                "regularCost",
                "finalCost",
                "bogoSavings",
                "priceSource"
              ]
            }
          },
          steps: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          chefTip: { type: Type.STRING }
        },
        required: [
          "day",
          "title",
          "summary",
          "prepMinutes",
          "cookMinutes",
          "totalMinutes",
          "servings",
          "bogoItemsUsed",
          "ingredients",
          "steps"
        ]
      }
    },
    shoppingList: {
      type: Type.OBJECT,
      properties: {
        bogo: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              quantity: { type: Type.STRING },
              aisle: {
                type: Type.STRING,
                enum: [
                  "Produce",
                  "Meat & Seafood",
                  "Dairy & Eggs",
                  "Pantry & Pasta",
                  "Frozen",
                  "Bakery",
                  "Spices & Condiments",
                  "Other"
                ]
              },
              kind: { type: Type.STRING, enum: ["bogo"] },
              usedInDays: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                  enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
                }
              },
              dealNote: { type: Type.STRING }
            },
            required: ["name", "quantity", "aisle", "kind", "usedInDays"]
          }
        },
        filler: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              quantity: { type: Type.STRING },
              aisle: {
                type: Type.STRING,
                enum: [
                  "Produce",
                  "Meat & Seafood",
                  "Dairy & Eggs",
                  "Pantry & Pasta",
                  "Frozen",
                  "Bakery",
                  "Spices & Condiments",
                  "Other"
                ]
              },
              kind: { type: Type.STRING, enum: ["filler"] },
              usedInDays: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                  enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
                }
              }
            },
            required: ["name", "quantity", "aisle", "kind", "usedInDays"]
          }
        },
        pantry: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              quantity: { type: Type.STRING },
              aisle: {
                type: Type.STRING,
                enum: [
                  "Produce",
                  "Meat & Seafood",
                  "Dairy & Eggs",
                  "Pantry & Pasta",
                  "Frozen",
                  "Bakery",
                  "Spices & Condiments",
                  "Other"
                ]
              },
              kind: { type: Type.STRING, enum: ["pantry"] },
              usedInDays: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                  enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
                }
              }
            },
            required: ["name", "quantity", "aisle", "kind", "usedInDays"]
          }
        }
      },
      required: ["bogo", "filler", "pantry"]
    }
  },
  required: ["summary", "days", "shoppingList"]
};

export async function generateGeminiWeeklyMenu(input: {
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  zipCode?: string;
  validRange?: string;
}): Promise<WeeklyMenu> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const ai = new GoogleGenAI({ apiKey });

  const selectedBogos = input.bogoItems
    .filter((item) => item.selected)
    .map((item) => `- ${item.name} (${item.category}${item.priceText ? `, ${item.priceText}` : ""})`);

  const constraints = [
    `Servings per dinner: ${input.preferences.servings}`,
    input.preferences.dietaryTags.length > 0
      ? `Strict dietary requirements: ${input.preferences.dietaryTags.join(", ")}`
      : "Dietary requirements: None",
    input.preferences.maxPrepMinutes
      ? `Target total time per meal: ${input.preferences.maxPrepMinutes} minutes or less`
      : "Target total time per meal: Practical weeknight cooking (20–45 minutes)",
    input.preferences.pantryStaples.length > 0
      ? `Assumed pantry staples at home: ${input.preferences.pantryStaples.join(", ")}`
      : "Assumed pantry staples at home: olive oil, salt, black pepper, garlic, basic dried herbs"
  ].join("\n");

  const prompt = [
    "You are CheapChef, an expert budget meal planner specializing in Publix Buy-One-Get-One (BOGO) weekly circulars.",
    "Create a delicious, cohesive 7-day dinner menu (Monday through Sunday) built primarily around these Publix BOGO deals:",
    selectedBogos.join("\n"),
    "",
    "Planning rules:",
    constraints,
    "- STRICT PRODUCT-FORM FIDELITY: Every BOGO item in bogoItemsUsed MUST actually be used in its exact product form in that day's ingredients (isBogo: true) and steps. For example, if Idahoan Mashed Potatoes is on BOGO, write a recipe using instant mashed potato flakes/pouches—NEVER peel or boil whole russet potatoes; if Ore-Ida frozen potatoes are on BOGO, cook frozen potatoes; do NOT substitute fresh chicken breasts for breaded sliders or raw tomatoes for ketchup.",
    "- Every item listed in a day's bogoItemsUsed array must appear in that day's ingredients array with isBogo: true and be explicitly referenced in that day's steps.",
    "- Maximize BOGO value: because BOGO gives 2 units for the price of 1, thoughtfully reuse key BOGO ingredients across 2 different cuisines/dishes in the week so nothing spoils.",
    "- Keep non-BOGO 'filler' ingredients minimal, practical, and shared across multiple recipes where possible.",
    "- Avoid repeating the exact same protein or flavor profile on consecutive nights.",
    "- Each day must include accurate prepMinutes, cookMinutes, totalMinutes, clear step-by-step instructions, and a concise chefTip about BOGO reuse.",
    "- Estimate ingredient costs in USD for the portion used in that meal: set regularCost (retail price before BOGO), bogoSavings (50% of regularCost when isBogo is true, 0 otherwise), finalCost (regularCost - bogoSavings, or 0 for pantry staples), and priceSource ('circular' if using a listed BOGO price, 'pantry' for pantry staples, or 'estimated' for typical Publix retail estimates).",
    "- Group the consolidated weekly shopping list cleanly into shoppingList.bogo (BOGO items used), shoppingList.filler (non-BOGO groceries to buy), and shoppingList.pantry (pantry staples to check)."
  ].join("\n");

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: MENU_RESPONSE_SCHEMA,
      temperature: 0.5
    }
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = WeeklyMenuOutputSchema.parse(JSON.parse(response.text));

  const reconciledDays = parsed.days.map((day) => {
    const reconciledIngredients = day.ingredients.map((ing) => {
      if (ing.isPantryStaple) {
        return {
          ...ing,
          regularCost: 0,
          finalCost: 0,
          bogoSavings: 0,
          priceSource: "pantry" as const
        };
      }
      const regularCost =
        ing.regularCost > 0
          ? roundCurrency(ing.regularCost)
          : estimateFallbackRegularUnitPrice(ing.name, "Other");
      const bogoSavings = ing.isBogo ? roundCurrency(regularCost * 0.5) : 0;
      const finalCost = roundCurrency(Math.max(0, regularCost - bogoSavings));
      return {
        ...ing,
        regularCost,
        finalCost,
        bogoSavings
      };
    });

    const bogoIngredients = reconciledIngredients.filter((ing) => ing.isBogo);
    const verifiedUsed = day.bogoItemsUsed.filter((usedName) => {
      const normUsed = usedName.toLowerCase();
      return bogoIngredients.some((ing) => {
        const normIng = ing.name.toLowerCase();
        return normIng.includes(normUsed) || normUsed.includes(normIng);
      });
    });

    return {
      ...day,
      ingredients: reconciledIngredients,
      bogoItemsUsed:
        verifiedUsed.length > 0
          ? verifiedUsed
          : bogoIngredients.map((ing) => ing.name),
      costBreakdown: summarizeDayCost(reconciledIngredients, day.servings)
    };
  });

  return {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    zipCode: input.zipCode,
    validRange: input.validRange,
    generator: "gemini",
    modelUsed: model,
    summary: parsed.summary,
    estimatedBogoCount: parsed.shoppingList.bogo.length,
    days: reconciledDays,
    costSummary: summarizeWeeklyCost(reconciledDays),
    shoppingList: parsed.shoppingList
  };
}
