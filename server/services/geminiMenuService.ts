import { randomUUID } from "node:crypto";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { DayRecipeSchema, WeeklyMenuOutputSchema } from "../../shared/schemas.js";
import {
  DAYS_OF_WEEK,
  type BogoItem,
  type DayOfWeek,
  type DayRecipe,
  type MealPlanPreferences,
  type ShoppingAisle,
  type WeeklyMenu
} from "../../shared/types.js";
import {
  applyAutoLeftoverPlan,
  inferIngredientAisle,
  rebuildWeeklyMenuDerivedState,
  resolveBogoItemForIngredient
} from "./menuEditorService.js";
import { RECIPE_CATALOG } from "../data/recipeCatalog.js";
import { estimateRecipeNutrition } from "./nutritionService.js";
import {
  estimateFallbackRegularUnitPrice,
  roundCurrency,
  summarizeDayCost,
  summarizeWeeklyCost
} from "./pricingService.js";

const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

const SHOPPING_AISLES: ShoppingAisle[] = [
  "Produce",
  "Meat & Seafood",
  "Dairy & Eggs",
  "Pantry & Pasta",
  "Frozen",
  "Bakery",
  "Spices & Condiments",
  "Other"
];

function buildDayRecipeGeminiSchema(dayEnum: DayOfWeek[]) {
  return {
    type: Type.OBJECT,
    properties: {
      day: {
        type: Type.STRING,
        enum: dayEnum
      },
      title: { type: Type.STRING },
      summary: { type: Type.STRING },
      prepMinutes: { type: Type.INTEGER },
      cookMinutes: { type: Type.INTEGER },
      totalMinutes: { type: Type.INTEGER },
      servings: { type: Type.INTEGER },
      cookingMethods: {
        type: Type.ARRAY,
        items: {
          type: Type.STRING,
          enum: ["one-pot", "sheet-pan", "skillet", "baked", "slow-cooker", "air-fryer", "no-cook"]
        }
      },
      nutrition: {
        type: Type.OBJECT,
        properties: {
          calories: { type: Type.NUMBER },
          proteinG: { type: Type.NUMBER },
          carbsG: { type: Type.NUMBER },
          fatG: { type: Type.NUMBER }
        }
      },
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
              enum: ["circular", "estimated", "pantry", "fridge"]
            },
            aisle: {
              type: Type.STRING,
              enum: SHOPPING_AISLES
            },
            bogoItemName: { type: Type.STRING }
          },
          required: [
            "name",
            "amount",
            "isBogo",
            "isPantryStaple",
            "regularCost",
            "finalCost",
            "bogoSavings",
            "priceSource",
            "aisle"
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
  };
}

function buildShoppingItemGeminiSchema(kind: "bogo" | "filler" | "pantry") {
  const baseProps = {
    name: { type: Type.STRING },
    quantity: { type: Type.STRING },
    aisle: {
      type: Type.STRING,
      enum: SHOPPING_AISLES
    },
    kind: { type: Type.STRING, enum: [kind] },
    usedInDays: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: DAYS_OF_WEEK
      }
    }
  };
  return {
    type: Type.OBJECT,
    properties:
      kind === "bogo"
        ? { ...baseProps, dealNote: { type: Type.STRING } }
        : baseProps,
    required: ["name", "quantity", "aisle", "kind", "usedInDays"]
  };
}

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
      items: buildDayRecipeGeminiSchema(DAYS_OF_WEEK)
    },
    shoppingList: {
      type: Type.OBJECT,
      properties: {
        bogo: { type: Type.ARRAY, items: buildShoppingItemGeminiSchema("bogo") },
        filler: { type: Type.ARRAY, items: buildShoppingItemGeminiSchema("filler") },
        pantry: { type: Type.ARRAY, items: buildShoppingItemGeminiSchema("pantry") }
      },
      required: ["bogo", "filler", "pantry"]
    }
  },
  required: ["summary", "days", "shoppingList"]
};

function buildPartialMenuResponseSchema(openDays: DayOfWeek[]) {
  return {
    type: Type.OBJECT,
    properties: {
      summary: {
        type: Type.STRING,
        description: "A 1-2 sentence overview highlighting how the BOGO deals anchor the week's dinners."
      },
      days: {
        type: Type.ARRAY,
        description: `Exactly ${openDays.length} dinner recipes for: ${openDays.join(", ")}.`,
        items: buildDayRecipeGeminiSchema(openDays)
      }
    },
    required: ["summary", "days"]
  };
}

function findFridgeMatch(name: string, fridgeItems: string[]): string | undefined {
  const lower = name.toLowerCase();
  for (const item of fridgeItems) {
    const cleaned = item.trim();
    if (cleaned.length >= 3 && lower.includes(cleaned.toLowerCase())) {
      return cleaned;
    }
  }
  return undefined;
}

function reconcileGeminiDay(
  day: z.infer<typeof DayRecipeSchema>,
  bogoItems: BogoItem[],
  preferences: MealPlanPreferences,
  forcedDay?: DayOfWeek
): DayRecipe {
  const fridgeItems = preferences.fridgeItems ?? [];
  const fridgeUsed = new Set<string>();

  const reconciledIngredients = day.ingredients.map((ing) => {
    const aisle = ing.aisle ?? inferIngredientAisle(ing.name);
    const fridgeMatch = findFridgeMatch(ing.name, fridgeItems);
    if (fridgeMatch) {
      fridgeUsed.add(fridgeMatch);
      return {
        ...ing,
        aisle,
        isBogo: false,
        isFridgeItem: true,
        bogoItemId: undefined,
        bogoItemName: undefined,
        regularCost: 0,
        finalCost: 0,
        bogoSavings: 0,
        baseAmount: ing.amount,
        baseRegularCost: 0,
        baseFinalCost: 0,
        baseBogoSavings: 0,
        priceSource: "fridge" as const
      };
    }

    const matchedBogo = ing.isBogo
      ? resolveBogoItemForIngredient(ing, bogoItems)
      : undefined;

    if (ing.isPantryStaple) {
      return {
        ...ing,
        aisle,
        bogoItemId: undefined,
        bogoItemName: undefined,
        regularCost: 0,
        finalCost: 0,
        bogoSavings: 0,
        baseAmount: ing.amount,
        baseRegularCost: 0,
        baseFinalCost: 0,
        baseBogoSavings: 0,
        priceSource: "pantry" as const
      };
    }

    const regularCost =
      ing.regularCost > 0
        ? roundCurrency(ing.regularCost)
        : estimateFallbackRegularUnitPrice(ing.name, aisle);
    const bogoSavings = ing.isBogo ? roundCurrency(regularCost * 0.5) : 0;
    const finalCost = roundCurrency(Math.max(0, regularCost - bogoSavings));
    return {
      ...ing,
      aisle,
      bogoItemId: matchedBogo?.id ?? ing.bogoItemId,
      bogoItemName: matchedBogo?.name ?? ing.bogoItemName,
      regularCost,
      finalCost,
      bogoSavings,
      baseAmount: ing.amount,
      baseRegularCost: regularCost,
      baseFinalCost: finalCost,
      baseBogoSavings: bogoSavings
    };
  });

  const bogoIngredients = reconciledIngredients.filter((ing) => ing.isBogo);
  const verifiedUsed = day.bogoItemsUsed.filter((usedName) => {
    const normUsed = usedName.toLowerCase();
    return bogoIngredients.some((ing) => {
      const normIng = ing.name.toLowerCase();
      const normCanonical = (ing.bogoItemName ?? "").toLowerCase();
      return (
        normIng.includes(normUsed) ||
        normUsed.includes(normIng) ||
        (normCanonical &&
          (normCanonical.includes(normUsed) || normUsed.includes(normCanonical)))
      );
    });
  });

  const nutrition =
    day.nutrition && day.nutrition.calories > 0
      ? day.nutrition
      : estimateRecipeNutrition(reconciledIngredients, day.servings);

  return {
    ...day,
    day: forcedDay ?? day.day,
    baseServings: day.servings,
    batchMultiplier: 1,
    locked: false,
    skipped: false,
    skipReason: undefined,
    fridgeItemsUsed: Array.from(fridgeUsed),
    nutrition,
    ingredients: reconciledIngredients,
    bogoItemsUsed:
      verifiedUsed.length > 0
        ? verifiedUsed
        : Array.from(
            new Set(bogoIngredients.map((ing) => ing.bogoItemName || ing.name))
          ),
    costBreakdown: summarizeDayCost(reconciledIngredients, day.servings)
  };
}

function formatConstraints(preferences: MealPlanPreferences, bogoItems: BogoItem[] = []): string {
  const excluded = preferences.excludedIngredients ?? [];
  const fridgeItems = preferences.fridgeItems ?? [];
  const cookingMethods = preferences.cookingMethods ?? [];
  const nutritionGoals = preferences.nutritionGoals ?? [];
  const customTitles = (preferences.customRecipes ?? []).map((r) => r.title);
  const titleById = new Map<string, string>();
  for (const r of RECIPE_CATALOG) titleById.set(r.id, r.title);
  for (const r of preferences.customRecipes ?? []) titleById.set(r.id, r.title);
  const ratingEntries = Object.entries(preferences.recipeRatings ?? {});
  const lovedTitles = ratingEntries
    .filter(([, stars]) => stars >= 4)
    .map(([id]) => titleById.get(id) ?? id.replace(/^title:/, "").replace(/-/g, " "));
  const dislikedTitles = ratingEntries
    .filter(([, stars]) => stars <= 2)
    .map(([id]) => titleById.get(id) ?? id.replace(/^title:/, "").replace(/-/g, " "));
  const mustUseSet = new Set(preferences.mustUseBogoIds ?? []);
  const mustUseNames = bogoItems
    .filter((item) => item.selected && mustUseSet.has(item.id))
    .map((item) => item.name);
  const bogoRuleText =
    preferences.bogoRule === "half-price-singles"
      ? "Publix pricing rule: Non-FL Half-Off Singles (single units ring up 50% off, so prioritize variety without forcing 2nd-pack reuse)"
      : "Publix pricing rule: FL True BOGO (must buy 2 to get 2nd free, so favor reusing key BOGO items across 2 dinners)";
  return [
    bogoRuleText,
    mustUseNames.length > 0
      ? `MUST-USE ANCHOR BOGO DEALS (include each in at least 1 dinner): ${mustUseNames.join(", ")}`
      : "",
    `Servings per dinner: ${preferences.servings}`,
    preferences.cookNights && preferences.cookNights < 7
      ? `Cook-once / eat-twice plan: Cook ${preferences.cookNights} nights to cover 7 nights (favor batch-friendly dinners on earlier cook nights like Monday, Wednesday, Thursday, Friday).`
      : "",
    preferences.dietaryTags.length > 0
      ? `Strict dietary requirements: ${preferences.dietaryTags.join(", ")}`
      : "Dietary requirements: None",
    cookingMethods.length > 0
      ? `Preferred cooking methods: ${cookingMethods.join(", ")}`
      : "",
    nutritionGoals.length > 0
      ? `Nutrition goals per serving: ${nutritionGoals.map((g) => (g === "high-protein" ? "High-Protein (>=35g protein)" : "Light (<=550 kcal)")).join(", ")}`
      : "",
    fridgeItems.length > 0
      ? `Use up these perishable items already in the user's fridge first (mark them priceSource='fridge', cost $0): ${fridgeItems.join(", ")}`
      : "",
    excluded.length > 0
      ? `Ingredients to strictly avoid / exclude: ${excluded.join(", ")}`
      : "Ingredients to avoid: None",
    lovedTitles.length > 0
      ? `Family top-rated favorites (4–5 stars, draw inspiration from): ${lovedTitles.slice(0, 12).join(", ")}`
      : "",
    dislikedTitles.length > 0
      ? `Low-rated meals to avoid repeating (1–2 stars): ${dislikedTitles.slice(0, 12).join(", ")}`
      : "",
    preferences.weeklyBudget
      ? `Target weekly grocery budget (total for active meals): under $${preferences.weeklyBudget.toFixed(2)}`
      : "Weekly budget target: Optimize for high BOGO value",
    preferences.maxPrepMinutes
      ? `Target total time per meal: ${preferences.maxPrepMinutes} minutes or less`
      : "Target total time per meal: Practical weeknight cooking (20–45 minutes)",
    preferences.pantryStaples.length > 0
      ? `Assumed pantry staples at home: ${preferences.pantryStaples.join(", ")}`
      : "Assumed pantry staples at home: olive oil, salt, black pepper, garlic, basic dried herbs",
    customTitles.length > 0
      ? `User's favorite household recipes for optional inspiration: ${customTitles.join(", ")}`
      : ""
  ]
    .filter(Boolean)
    .join("\n");
}

function formatSelectedBogos(bogoItems: BogoItem[]): string {
  return bogoItems
    .filter((item) => item.selected)
    .map(
      (item) =>
        `- ${item.name} (${item.category}${item.priceText ? `, ${item.priceText}` : ""})`
    )
    .join("\n");
}

export async function generateGeminiWeeklyMenu(input: {
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  zipCode?: string;
  validRange?: string;
  preservedDays?: DayRecipe[];
  excludeTitles?: string[];
}): Promise<WeeklyMenu> {
  const preservedMap = new Map<DayOfWeek, DayRecipe>();
  for (const day of input.preservedDays ?? []) {
    if (day.locked || day.skipped) {
      preservedMap.set(day.day, {
        ...day,
        costBreakdown:
          day.costBreakdown ?? summarizeDayCost(day.ingredients, day.servings)
      });
    }
  }

  const openDays = DAYS_OF_WEEK.filter((d) => !preservedMap.has(d));
  if (openDays.length === 0) {
    const allDays = DAYS_OF_WEEK.map((d) => preservedMap.get(d)!);
    const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
    const draftMenu: WeeklyMenu = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      zipCode: input.zipCode,
      validRange: input.validRange,
      generator: "gemini",
      modelUsed: model,
      summary: "All nights are locked or skipped.",
      estimatedBogoCount: 0,
      days: allDays,
      costSummary: summarizeWeeklyCost(allDays),
      shoppingList: { bogo: [], filler: [], pantry: [] }
    };
    return rebuildWeeklyMenuDerivedState(draftMenu, input.bogoItems, {
      bogoRule: input.preferences.bogoRule ?? "true-bogo"
    });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const ai = new GoogleGenAI({ apiKey });

  const selectedBogosText = formatSelectedBogos(input.bogoItems);
  const constraints = formatConstraints(input.preferences, input.bogoItems);

  if (preservedMap.size > 0) {
    const lockedContext = DAYS_OF_WEEK.filter((d) => preservedMap.has(d))
      .map((d) => {
        const entry = preservedMap.get(d)!;
        if (entry.skipped) {
          return `- ${d}: SKIPPED (${entry.skipReason ?? "night off"})`;
        }
        return `- ${d}: LOCKED — "${entry.title}" (BOGOs used: ${entry.bogoItemsUsed.join(", ") || "none"})`;
      })
      .join("\n");

    const excludeBlock =
      input.excludeTitles && input.excludeTitles.length > 0
        ? [
            "",
            "Avoid repeating these previously shown meals:",
            input.excludeTitles.map((t) => `- ${t}`).join("\n")
          ].join("\n")
        : "";

    const prompt = [
      "You are CheapChef, an expert budget meal planner specializing in Publix Buy-One-Get-One (BOGO) weekly circulars.",
      `Generate exactly ${openDays.length} fresh dinner recipes for ONLY these open days: ${openDays.join(", ")}.`,
      "Build them around these selected Publix BOGO deals:",
      selectedBogosText,
      "",
      "Existing locked/skipped days already on this week's calendar (do NOT return these days):",
      lockedContext,
      excludeBlock,
      "",
      "Planning rules:",
      constraints,
      "- STRICT PRODUCT-FORM FIDELITY: Every BOGO item in bogoItemsUsed MUST be used in its exact product form in ingredients (isBogo: true, bogoItemName matching the BOGO item name) and steps.",
      "- Include an accurate grocery 'aisle' for every ingredient.",
      "- Maximize BOGO value: thoughtfully reuse 2-for-1 BOGO packs already used in the locked days (and across your open days) so nothing spoils.",
      "- Do NOT repeat any locked day's meal title or the same main protein on adjacent nights.",
      "- Estimate ingredient costs in USD for the portion used (regularCost, bogoSavings = 50% of regularCost when isBogo is true, finalCost = regularCost - bogoSavings or 0 for pantry staples, priceSource = 'circular' | 'estimated' | 'pantry')."
    ]
      .filter(Boolean)
      .join("\n");

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: buildPartialMenuResponseSchema(openDays),
        temperature: 0.65
      }
    });

    if (!response.text) {
      throw new Error("Gemini returned an empty response.");
    }

    const PartialSchema = z.object({
      summary: z.string().min(1),
      days: z.array(DayRecipeSchema).length(openDays.length)
    });
    const parsed = PartialSchema.parse(JSON.parse(response.text));

    const openByDay = new Map<DayOfWeek, DayRecipe>();
    parsed.days.forEach((rawDay, idx) => {
      const assignedDay = openDays.includes(rawDay.day) && !openByDay.has(rawDay.day)
        ? rawDay.day
        : openDays[idx];
      openByDay.set(assignedDay, reconcileGeminiDay(rawDay, input.bogoItems, input.preferences, assignedDay));
    });

    const mergedDays = DAYS_OF_WEEK.map(
      (day) => preservedMap.get(day) ?? openByDay.get(day)!
    );

    const draftMenu: WeeklyMenu = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      zipCode: input.zipCode,
      validRange: input.validRange,
      bogoRule: input.preferences.bogoRule ?? "true-bogo",
      generator: "gemini",
      modelUsed: model,
      summary: parsed.summary,
      estimatedBogoCount: 0,
      days: mergedDays,
      costSummary: summarizeWeeklyCost(mergedDays),
      shoppingList: { bogo: [], filler: [], pantry: [] }
    };

    return rebuildWeeklyMenuDerivedState(draftMenu, input.bogoItems, {
      preserveSummary: true,
      bogoRule: input.preferences.bogoRule ?? "true-bogo"
    });
  }

  const freshExcludeBlock =
    input.excludeTitles && input.excludeTitles.length > 0
      ? [
          "",
          "Avoid repeating these meals from last week or prior plans:",
          input.excludeTitles.map((t) => `- ${t}`).join("\n")
        ].join("\n")
      : "";

  const prompt = [
    "You are CheapChef, an expert budget meal planner specializing in Publix Buy-One-Get-One (BOGO) weekly circulars.",
    "Create a delicious, cohesive 7-day dinner menu (Monday through Sunday) built primarily around these Publix BOGO deals:",
    selectedBogosText,
    freshExcludeBlock,
    "",
    "Planning rules:",
    constraints,
    "- STRICT PRODUCT-FORM FIDELITY: Every BOGO item in bogoItemsUsed MUST actually be used in its exact product form in that day's ingredients (isBogo: true, bogoItemName set to the exact BOGO name) and steps. For example, if Idahoan Mashed Potatoes is on BOGO, write a recipe using instant mashed potato flakes/pouches—NEVER peel or boil whole russet potatoes; if Ore-Ida frozen potatoes are on BOGO, cook frozen potatoes; do NOT substitute fresh chicken breasts for breaded sliders or raw tomatoes for ketchup.",
    "- Include an accurate grocery 'aisle' for every ingredient.",
    "- Every item listed in a day's bogoItemsUsed array must appear in that day's ingredients array with isBogo: true and be explicitly referenced in that day's steps.",
    "- Maximize BOGO value: because BOGO gives 2 units for the price of 1, thoughtfully reuse key BOGO ingredients across 2 different cuisines/dishes in the week so nothing spoils.",
    "- Keep non-BOGO 'filler' ingredients minimal, practical, and shared across multiple recipes where possible.",
    "- Avoid repeating the exact same protein or flavor profile on consecutive nights.",
    "- Each day must include accurate prepMinutes, cookMinutes, totalMinutes, clear step-by-step instructions, and a concise chefTip about BOGO reuse.",
    "- Estimate ingredient costs in USD for the portion used in that meal: set regularCost (retail price before BOGO), bogoSavings (50% of regularCost when isBogo is true, 0 otherwise), finalCost (regularCost - bogoSavings, or 0 for pantry staples), and priceSource ('circular' if using a listed BOGO price, 'pantry' for pantry staples, or 'estimated' for typical Publix retail estimates).",
    "- Group the consolidated weekly shopping list cleanly into shoppingList.bogo (BOGO items used), shoppingList.filler (non-BOGO groceries to buy), and shoppingList.pantry (pantry staples to check)."
  ]
    .filter(Boolean)
    .join("\n");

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
  const reconciledDays = parsed.days.map((day) =>
    reconcileGeminiDay(day, input.bogoItems, input.preferences)
  );

  const draftMenu: WeeklyMenu = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    zipCode: input.zipCode,
    validRange: input.validRange,
    bogoRule: input.preferences.bogoRule ?? "true-bogo",
    generator: "gemini",
    modelUsed: model,
    summary: parsed.summary,
    estimatedBogoCount: parsed.shoppingList.bogo.length,
    days: reconciledDays,
    costSummary: summarizeWeeklyCost(reconciledDays),
    shoppingList: parsed.shoppingList
  };

  const rebuilt = rebuildWeeklyMenuDerivedState(draftMenu, input.bogoItems, {
    preserveSummary: true,
    bogoRule: input.preferences.bogoRule ?? "true-bogo"
  });
  if (input.preferences.cookNights && input.preferences.cookNights < 7) {
    return applyAutoLeftoverPlan(rebuilt, input.bogoItems, input.preferences.cookNights, {
      bogoRule: input.preferences.bogoRule ?? "true-bogo"
    });
  }
  return rebuilt;
}

export async function generateGeminiReplacementDay(input: {
  menu: WeeklyMenu;
  day: DayOfWeek;
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  excludeTitles?: string[];
}): Promise<DayRecipe> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const ai = new GoogleGenAI({ apiKey });

  const otherActiveDays = input.menu.days.filter(
    (d) => d.day !== input.day && !d.skipped
  );
  const currentDay = input.menu.days.find((d) => d.day === input.day);
  const avoidTitles = Array.from(
    new Set([
      ...(currentDay ? [currentDay.title] : []),
      ...otherActiveDays.map((d) => d.title),
      ...(input.excludeTitles ?? [])
    ])
  );

  const weekContext = otherActiveDays
    .map(
      (d) =>
        `- ${d.day}: "${d.title}" (BOGOs: ${d.bogoItemsUsed.join(", ") || "none"})`
    )
    .join("\n");

  const prompt = [
    `You are CheapChef, an expert budget meal planner specializing in Publix Buy-One-Get-One (BOGO) weekly circulars.`,
    `Generate exactly 1 fresh replacement dinner recipe for ${input.day}.`,
    "",
    "Available selected Publix BOGO deals:",
    formatSelectedBogos(input.bogoItems),
    "",
    "Other active dinners on this week's menu (aim to reuse a BOGO item already used once so 2-for-1 packs aren't wasted, and avoid adjacent protein/cuisine repeats):",
    weekContext || "- None",
    "",
    "Do NOT repeat any of these meal titles:",
    avoidTitles.map((t) => `- ${t}`).join("\n"),
    "",
    "Constraints:",
    formatConstraints(input.preferences),
    "- STRICT PRODUCT-FORM FIDELITY: Use every BOGO item in its exact product form and set bogoItemName to the exact BOGO name.",
    "- Include an accurate grocery 'aisle' for every ingredient.",
    "- Estimate ingredient costs accurately in USD (regularCost, bogoSavings = 50% when isBogo is true, finalCost = regularCost - bogoSavings or 0 for pantry staples, priceSource = 'circular' | 'estimated' | 'pantry' | 'fridge')."
  ].join("\n");

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: buildDayRecipeGeminiSchema([input.day]),
      temperature: 0.7
    }
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = DayRecipeSchema.parse(JSON.parse(response.text));
  return reconcileGeminiDay(parsed, input.bogoItems, input.preferences, input.day);
}
