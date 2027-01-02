import type { CookingMethod, DayRecipe, NutritionEstimate, NutritionGoal, ShoppingAisle } from "../../shared/types.js";
import { parseSingleAmount } from "./quantityMath.js";

export interface NutritionIngredientInput {
  name: string;
  quantityNum?: number;
  unit?: string;
  amount?: string;
  aisle?: ShoppingAisle;
}

interface MacroProfile {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

function estimateBaseUnitUnits(ing: NutritionIngredientInput): number {
  let value = ing.quantityNum;
  let unit = (ing.unit ?? "").toLowerCase().trim();

  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    if (ing.amount) {
      const parsed = parseSingleAmount(ing.amount);
      if (parsed.kind === "scalar") {
        value = parsed.value;
        unit = parsed.unit;
      } else if (parsed.kind === "pack") {
        value = parsed.count;
        unit = parsed.baseLabel;
      } else {
        return 1;
      }
    } else {
      return 1;
    }
  }

  // Handle units like "oz box", "oz jar", "oz carton", "oz (2 cartons)", "oz package", "oz bag", "oz pouch"
  if (unit === "oz" || /^oz\b/.test(unit)) return value;
  const embeddedOz = unit.match(/^(\d+(?:\.\d+)?)\s*oz\b/);
  if (embeddedOz) {
    const perContainerOz = Number.parseFloat(embeddedOz[1]);
    if (Number.isFinite(perContainerOz) && perContainerOz > 0) {
      // Drained canned goods weigh ~65% of net label weight.
      const multiplier = /\bcan|cans\b/.test(unit) ? 0.65 : 1;
      return value * perContainerOz * multiplier;
    }
  }
  if (unit === "lb" || unit === "lbs") return value * 16; // oz equivalent
  if (unit === "cup" || unit === "cups") return value * 4;
  if (unit.startsWith("tbsp")) return value * 0.5;
  if (unit.startsWith("tsp")) return value * 0.15;
  if (unit.includes("clove")) return value * 0.5;
  if (unit.includes("pint")) return value * 10;
  if (unit.includes("jar") || unit.includes("box") || unit.includes("carton") || unit.includes("package")) {
    return value * 12;
  }
  if (unit.includes("can") || unit.includes("bag") || unit.includes("pouch")) {
    return value * 10;
  }
  if (unit === "egg" || unit === "eggs") return value * 1.8;
  if (unit === "tortilla" || unit === "tortillas" || unit.includes("bun") || unit.includes("slice")) {
    return value * 1.5;
  }
  return Math.max(0.5, Math.min(8, value * 2));
}

const MACRO_RULES: Array<{ pattern: RegExp; perUnit: MacroProfile }> = [
  { pattern: /\b(?:broth|stock)\b/i, perUnit: { calories: 1.5, proteinG: 0.2, carbsG: 0.1, fatG: 0 } },
  { pattern: /\b(?:vinegar|soy\s+sauce|mustard|lemon|lime|seasoning|salt|garlic\s+powder|onion\s+powder|paprika|cumin|oregano|thyme|basil|black\s+pepper|red\s+pepper\s+flakes|chili\s+powder)\b/i, perUnit: { calories: 6, proteinG: 0.3, carbsG: 1.0, fatG: 0.1 } },
  { pattern: /\b(?:marinara|tomato\s+sauce|salsa)\b/i, perUnit: { calories: 15, proteinG: 0.5, carbsG: 2.8, fatG: 0.3 } },
  { pattern: /\bgarlic\b/i, perUnit: { calories: 5, proteinG: 0.2, carbsG: 1.0, fatG: 0 } },
  { pattern: /\b(?:green\s+beans?|spinach|broccoli|bell\s+peppers?|sweet\s+peppers?|peppers?|tomato(?:es)?|mushrooms?|salad|onions?|greens|carrots?|zucchini)\b/i, perUnit: { calories: 10, proteinG: 0.7, carbsG: 2.0, fatG: 0.1 } },
  { pattern: /\b(?:sausage|kielbasa)\b/i, perUnit: { calories: 85, proteinG: 4.5, carbsG: 1.0, fatG: 7.0 } },
  { pattern: /\bmeatballs?\b/i, perUnit: { calories: 72, proteinG: 4.2, carbsG: 2.5, fatG: 5.0 } },
  { pattern: /\bsalmon\b/i, perUnit: { calories: 58, proteinG: 5.7, carbsG: 0, fatG: 3.7 } },
  { pattern: /\b(?:tilapia|cod|mahi|white\s+fish|halibut|snapper|tuna)\b/i, perUnit: { calories: 30, proteinG: 6.2, carbsG: 0, fatG: 0.6 } },
  { pattern: /\bshrimp\b/i, perUnit: { calories: 28, proteinG: 5.8, carbsG: 0.2, fatG: 0.3 } },
  { pattern: /\bchicken\b/i, perUnit: { calories: 46, proteinG: 8.6, carbsG: 0, fatG: 1.0 } },
  { pattern: /\bground\s+turkey\b/i, perUnit: { calories: 48, proteinG: 5.6, carbsG: 0, fatG: 2.8 } },
  { pattern: /\b(?:beef|steak)\b/i, perUnit: { calories: 68, proteinG: 6.0, carbsG: 0, fatG: 4.8 } },
  { pattern: /\bpork\b/i, perUnit: { calories: 60, proteinG: 6.2, carbsG: 0, fatG: 3.8 } },
  { pattern: /\btofu\b/i, perUnit: { calories: 28, proteinG: 3.2, carbsG: 0.6, fatG: 1.6 } },
  { pattern: /\blentils?\b/i, perUnit: { calories: 33, proteinG: 2.6, carbsG: 5.7, fatG: 0.1 } },
  { pattern: /\bedamame\b/i, perUnit: { calories: 34, proteinG: 3.3, carbsG: 2.6, fatG: 1.4 } },
  { pattern: /\bcottage\s+cheese\b/i, perUnit: { calories: 28, proteinG: 3.5, carbsG: 1.0, fatG: 1.0 } },
  { pattern: /\beggs?\b/i, perUnit: { calories: 42, proteinG: 3.5, carbsG: 0.3, fatG: 2.8 } },
  { pattern: /\b(?:olive\s+oil|sesame\s+oil|oil)\b/i, perUnit: { calories: 236, proteinG: 0, carbsG: 0, fatG: 27 } },
  { pattern: /\b(?:butter|kerrygold)\b/i, perUnit: { calories: 204, proteinG: 0.2, carbsG: 0, fatG: 23 } },
  { pattern: /\b(?:mozzarella|cheddar|parmesan|cheese)\b/i, perUnit: { calories: 88, proteinG: 5.5, carbsG: 0.8, fatG: 7.0 } },
  { pattern: /\balfredo\b/i, perUnit: { calories: 48, proteinG: 1.0, carbsG: 2.0, fatG: 4.2 } },
  { pattern: /\b(?:sour\s+cream|cream\s+cheese|heavy\s+cream|cream)\b/i, perUnit: { calories: 62, proteinG: 1.0, carbsG: 1.5, fatG: 5.8 } },
  { pattern: /\bgnocchi\b/i, perUnit: { calories: 48, proteinG: 1.4, carbsG: 9.8, fatG: 0.4 } },
  { pattern: /\b(?:pasta|penne|spaghetti|rigatoni|linguine|fettuccine)\b/i, perUnit: { calories: 95, proteinG: 3.5, carbsG: 19, fatG: 0.5 } },
  { pattern: /\b(?:rice|jasmine\s+rice)\b/i, perUnit: { calories: 92, proteinG: 2.0, carbsG: 20.5, fatG: 0.3 } },
  { pattern: /\b(?:tortillas?|brioche|sourdough|bread|buns?)\b/i, perUnit: { calories: 76, proteinG: 2.5, carbsG: 14, fatG: 1.3 } },
  { pattern: /\b(?:black\s+beans?|chickpeas?|white\s+beans?|beans)\b/i, perUnit: { calories: 34, proteinG: 2.3, carbsG: 6.2, fatG: 0.2 } },
  { pattern: /\b(?:potato(?:es)?|russet|idahoan|mashed|ore[\s-]*ida|fries|tater)\b/i, perUnit: { calories: 34, proteinG: 0.8, carbsG: 7.6, fatG: 0.3 } },
  { pattern: /\b(?:honey|teriyaki|maple)\b/i, perUnit: { calories: 64, proteinG: 0.2, carbsG: 17, fatG: 0 } },
  { pattern: /\bcoconut\s+milk\b/i, perUnit: { calories: 52, proteinG: 0.5, carbsG: 1.2, fatG: 5.0 } }
];

const AISLE_FALLBACK_MACROS: Record<ShoppingAisle, MacroProfile> = {
  "Meat & Seafood": { calories: 48, proteinG: 6.2, carbsG: 0, fatG: 2.5 },
  Produce: { calories: 12, proteinG: 0.7, carbsG: 2.4, fatG: 0.1 },
  "Dairy & Eggs": { calories: 58, proteinG: 3.2, carbsG: 1.5, fatG: 4.5 },
  "Pantry & Pasta": { calories: 42, proteinG: 1.4, carbsG: 7.6, fatG: 0.7 },
  Frozen: { calories: 36, proteinG: 1.4, carbsG: 5.8, fatG: 0.9 },
  Bakery: { calories: 74, proteinG: 2.4, carbsG: 13.8, fatG: 1.2 },
  "Spices & Condiments": { calories: 12, proteinG: 0.3, carbsG: 2.0, fatG: 0.3 },
  Other: { calories: 25, proteinG: 1.0, carbsG: 3.5, fatG: 0.8 }
};

export function estimateRecipeNutrition(
  ingredients: NutritionIngredientInput[],
  servings: number
): NutritionEstimate {
  const safeServings = Math.max(1, servings || 4);
  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;

  for (const ing of ingredients) {
    const units = estimateBaseUnitUnits(ing);
    const matched = MACRO_RULES.find((rule) => rule.pattern.test(ing.name));
    const profile = matched?.perUnit ?? (ing.aisle ? AISLE_FALLBACK_MACROS[ing.aisle] : AISLE_FALLBACK_MACROS.Other);
    calories += profile.calories * units;
    proteinG += profile.proteinG * units;
    carbsG += profile.carbsG * units;
    fatG += profile.fatG * units;
  }

  const perServingCal = Math.min(950, Math.max(220, Math.round(calories / safeServings / 5) * 5));
  return {
    calories: perServingCal,
    proteinG: Math.max(4, Math.round(proteinG / safeServings)),
    carbsG: Math.max(4, Math.round(carbsG / safeServings)),
    fatG: Math.max(2, Math.round(fatG / safeServings))
  };
}

export function inferCookingMethodsFromText(text: string): CookingMethod[] {
  const methods: CookingMethod[] = [];
  if (/\bslow[\s-]*cooker|crock[\s-]*pot\b/i.test(text)) methods.push("slow-cooker");
  if (/\bair[\s-]*fry(?:er|ed)?\b/i.test(text)) methods.push("air-fryer");
  if (/\bsheet[\s-]*pan|baking\s+sheet\b/i.test(text)) methods.push("sheet-pan");
  if (/\bone[\s-]*pot|soup|chili|dutch\s+oven|simmer.*pasta\b/i.test(text)) methods.push("one-pot");
  if (/\bbak(?:e|ed|ing)|roast|broil|casserole|oven\b/i.test(text) && !methods.includes("sheet-pan")) {
    methods.push("baked");
  }
  if (/\bskillet|pan[\s-]*sear|stir[\s-]*fry|fried\s+rice|saut[eé]|quesadilla|taco\b/i.test(text)) {
    methods.push("skillet");
  }
  if (/\bno[\s-]*cook|salad\s+plate|cold\s+bowl\b/i.test(text) && methods.length === 0) {
    methods.push("no-cook");
  }
  if (methods.length === 0) methods.push("skillet");
  return Array.from(new Set(methods));
}

export function matchesNutritionGoals(
  nutrition: NutritionEstimate | undefined,
  goals?: NutritionGoal[]
): boolean {
  if (!goals || goals.length === 0) return true;
  if (!nutrition) return false;
  return goals.every((goal) => {
    if (goal === "high-protein") return nutrition.proteinG >= 35;
    if (goal === "light") return nutrition.calories <= 550;
    return true;
  });
}

export function summarizeWeeklyNutrition(days: DayRecipe[]): NutritionEstimate | null {
  let totalWeight = 0;
  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;

  for (const day of days) {
    if (day.skipped || !day.nutrition) continue;
    const weight = Math.max(1, day.batchMultiplier ?? 1);
    totalWeight += weight;
    calories += day.nutrition.calories * weight;
    proteinG += day.nutrition.proteinG * weight;
    carbsG += day.nutrition.carbsG * weight;
    fatG += day.nutrition.fatG * weight;
  }

  if (totalWeight === 0) return null;

  return {
    calories: Math.round(calories / totalWeight / 5) * 5,
    proteinG: Math.round(proteinG / totalWeight),
    carbsG: Math.round(carbsG / totalWeight),
    fatG: Math.round(fatG / totalWeight)
  };
}
