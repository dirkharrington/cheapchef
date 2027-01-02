import type {
  BogoItem,
  DayRecipe,
  MealCostBreakdown,
  PriceSource,
  PublixBogoRule,
  RecipeIngredient,
  ShoppingAisle,
  WeeklyCostSummary
} from "../../shared/types.js";

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Florida Publix stores require buying 2 units for BOGO (true-bogo),
 * whereas stores in GA, NC, SC, TN, AL, VA, and KY generally ring up
 * single units at 50% off (half-price-singles).
 */
export function inferPublixBogoRuleFromZip(zipCode?: string): PublixBogoRule {
  if (!zipCode) return "true-bogo";
  const cleaned = zipCode.trim();
  if (!/^\d{5}$/.test(cleaned)) return "true-bogo";
  const num = Number(cleaned);
  if (num >= 32000 && num <= 34999) {
    return "true-bogo";
  }
  return "half-price-singles";
}

export function estimatePortionFraction(quantityNum: number, unit: string): number {
  const u = unit.toLowerCase().trim();

  if (
    u.includes("jar") ||
    u.includes("box") ||
    u.includes("package") ||
    u.includes("carton") ||
    u.includes("can") ||
    u.includes("bag") ||
    u.includes("pouch")
  ) {
    if (u.includes("pouch") && quantityNum >= 4) return 1;
    if (u.includes("jar") || u.includes("box") || u.includes("package") || u.includes("carton") || u.includes("bag")) {
      return 1;
    }
    if (u.includes("can")) {
      return Math.max(1, quantityNum);
    }
  }

  if (u === "lb" || u === "lbs") {
    return quantityNum <= 1.1 ? 1 : quantityNum <= 1.6 ? 1.2 : roundCurrency(quantityNum / 1.25);
  }

  if (u === "oz") {
    if (quantityNum >= 20) return 1;
    if (quantityNum >= 12) return 1;
    if (quantityNum >= 7) return 1;
    return roundCurrency(Math.max(0.25, quantityNum / 8));
  }

  if (u === "cup" || u === "cups") {
    if (quantityNum <= 0.5) return 0.25;
    if (quantityNum <= 1) return 0.5;
    if (quantityNum <= 1.5) return 0.75;
    if (quantityNum <= 2) return 0.85;
    return 1;
  }

  if (u === "tbsp") {
    return roundCurrency(Math.min(1, Math.max(0.15, quantityNum * 0.08)));
  }

  if (u === "medium") {
    if (quantityNum <= 1) return 0.35;
    if (quantityNum <= 2) return 0.7;
    return 1;
  }

  if (u === "large") {
    return roundCurrency(Math.max(0.5, quantityNum * 0.25));
  }

  if (u === "tortillas") {
    return roundCurrency(Math.max(0.4, quantityNum / 10));
  }

  if (u.includes("slice")) {
    return roundCurrency(Math.max(0.25, quantityNum / 10));
  }

  if (u.includes("bun")) {
    return roundCurrency(Math.max(0.5, quantityNum / 8));
  }

  if (u === "eggs") {
    return roundCurrency(Math.max(0.25, quantityNum / 12));
  }

  return 1;
}

const FALLBACK_PRICE_RULES: Array<{ pattern: RegExp; price: number }> = [
  { pattern: /\bsalmon\b/i, price: 11.49 },
  { pattern: /\bshrimp\b/i, price: 9.99 },
  { pattern: /\bchicken\b/i, price: 7.99 },
  { pattern: /\bmeatball/i, price: 7.99 },
  { pattern: /\bsausage|kielbasa\b/i, price: 6.49 },
  { pattern: /\bground\s+turkey\b/i, price: 5.99 },
  { pattern: /\bmarinara|pasta\s+sauce\b/i, price: 5.99 },
  { pattern: /\balfredo\b/i, price: 4.29 },
  { pattern: /\bgnocchi\b/i, price: 3.99 },
  { pattern: /\bpasta|spaghetti|penne|rigatoni|linguine|fettuccine\b/i, price: 2.19 },
  { pattern: /\bjasmine\s+rice|rice\b/i, price: 4.49 },
  { pattern: /\bblack\s+beans|chickpeas|beans\b/i, price: 1.89 },
  { pattern: /\bbroth|stock\b/i, price: 3.49 },
  { pattern: /\btortilla\b/i, price: 3.79 },
  { pattern: /\bsalsa|picante\b/i, price: 3.69 },
  { pattern: /\bmashed\s+potato|idahoan\b/i, price: 1.99 },
  { pattern: /\bore[\s-]*ida|frozen.*potato|tater\s*tot|french\s*fr/i, price: 4.99 },
  { pattern: /\bmozzarella|cheddar|cheese\b/i, price: 4.79 },
  { pattern: /\bbutter|kerrygold\b/i, price: 4.89 },
  { pattern: /\bsour\s+cream\b/i, price: 3.29 },
  { pattern: /\bspinach\b/i, price: 3.99 },
  { pattern: /\bbell\s+pepper/i, price: 4.49 },
  { pattern: /\btomato/i, price: 3.99 },
  { pattern: /\bmushroom/i, price: 2.99 },
  { pattern: /\bsalad\b/i, price: 4.79 },
  { pattern: /\brusset\s+potato|potatoes\b/i, price: 4.99 },
  { pattern: /\bbroccoli\b/i, price: 2.99 },
  { pattern: /\bsourdough|brioche|bread|buns\b/i, price: 4.49 },
  { pattern: /\begg/i, price: 3.99 },
  { pattern: /\bolive\s+oil\b/i, price: 8.99 }
];

const AISLE_FALLBACK_PRICES: Record<ShoppingAisle, number> = {
  "Meat & Seafood": 7.99,
  Produce: 3.49,
  "Dairy & Eggs": 4.29,
  "Pantry & Pasta": 3.49,
  Frozen: 3.99,
  Bakery: 4.29,
  "Spices & Condiments": 2.99,
  Other: 3.99
};

export function estimateFallbackRegularUnitPrice(
  name: string,
  aisle: ShoppingAisle
): number {
  for (const rule of FALLBACK_PRICE_RULES) {
    if (rule.pattern.test(name)) {
      return rule.price;
    }
  }
  return AISLE_FALLBACK_PRICES[aisle] ?? 3.99;
}

export function calculateIngredientPricing(params: {
  name: string;
  quantityNum: number;
  unit: string;
  aisle: ShoppingAisle;
  scaleFactor: number;
  matchedBogo?: BogoItem;
  isPantryStaple: boolean;
  isFridgeItem?: boolean;
}): {
  regularCost: number;
  finalCost: number;
  bogoSavings: number;
  priceSource: PriceSource;
} {
  if (params.isFridgeItem) {
    return {
      regularCost: 0,
      finalCost: 0,
      bogoSavings: 0,
      priceSource: "fridge"
    };
  }

  if (params.isPantryStaple) {
    return {
      regularCost: 0,
      finalCost: 0,
      bogoSavings: 0,
      priceSource: "pantry"
    };
  }

  const portion = estimatePortionFraction(params.quantityNum, params.unit) * params.scaleFactor;

  if (params.matchedBogo) {
    const hasCircularPrice =
      typeof params.matchedBogo.price === "number" &&
      Number.isFinite(params.matchedBogo.price) &&
      params.matchedBogo.price > 0;
    const unitPrice = hasCircularPrice
      ? params.matchedBogo.price!
      : estimateFallbackRegularUnitPrice(params.matchedBogo.name, params.aisle);
    const regularCost = roundCurrency(unitPrice * portion);
    const bogoSavings = roundCurrency(regularCost * 0.5);
    const finalCost = roundCurrency(Math.max(0, regularCost - bogoSavings));
    return {
      regularCost,
      finalCost,
      bogoSavings,
      priceSource: hasCircularPrice ? "circular" : "estimated"
    };
  }

  const unitPrice = estimateFallbackRegularUnitPrice(params.name, params.aisle);
  const regularCost = roundCurrency(unitPrice * portion);
  return {
    regularCost,
    finalCost: regularCost,
    bogoSavings: 0,
    priceSource: "estimated"
  };
}

export function summarizeDayCost(
  ingredients: RecipeIngredient[],
  servings: number
): MealCostBreakdown {
  const regularCost = roundCurrency(
    ingredients.reduce((sum, ing) => sum + ing.regularCost, 0)
  );
  const estimatedCost = roundCurrency(
    ingredients.reduce((sum, ing) => sum + ing.finalCost, 0)
  );
  const bogoSavings = roundCurrency(
    ingredients.reduce((sum, ing) => sum + ing.bogoSavings, 0)
  );
  const safeServings = Math.max(1, servings);
  const costPerServing = roundCurrency(estimatedCost / safeServings);
  const hasEstimatedPrices = ingredients.some((ing) => ing.priceSource === "estimated");

  return {
    estimatedCost,
    regularCost,
    bogoSavings,
    costPerServing,
    hasEstimatedPrices
  };
}

export function summarizeWeeklyCost(days: DayRecipe[]): WeeklyCostSummary {
  const activeDays = days.filter((d) => !d.skipped);
  const activeDayNames = new Set(activeDays.map((d) => d.day));
  const linkedLeftoverDays = days.filter(
    (d) =>
      d.skipped &&
      d.skipReason === "leftovers" &&
      d.leftoversFromDay &&
      activeDayNames.has(d.leftoversFromDay)
  );
  const totalEstimatedCost = roundCurrency(
    activeDays.reduce((sum, d) => sum + d.costBreakdown.estimatedCost, 0)
  );
  const totalRegularCost = roundCurrency(
    activeDays.reduce((sum, d) => sum + d.costBreakdown.regularCost, 0)
  );
  const totalBogoSavings = roundCurrency(
    activeDays.reduce((sum, d) => sum + d.costBreakdown.bogoSavings, 0)
  );
  const mealCount = activeDays.length + linkedLeftoverDays.length;
  const totalServings = activeDays.reduce(
    (sum, d) => sum + d.servings * (d.batchMultiplier ?? 1),
    0
  );

  return {
    totalEstimatedCost,
    totalRegularCost,
    totalBogoSavings,
    averageCostPerMeal: mealCount > 0 ? roundCurrency(totalEstimatedCost / mealCount) : 0,
    averageCostPerServing: totalServings > 0 ? roundCurrency(totalEstimatedCost / totalServings) : 0
  };
}
