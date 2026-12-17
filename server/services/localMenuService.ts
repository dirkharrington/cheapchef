import {
  DAYS_OF_WEEK,
  type BogoItem,
  type DayOfWeek,
  type DayRecipe,
  type MealPlanPreferences,
  type RecipeIngredient,
  type ShoppingAisle,
  type ShoppingListItem,
  type WeeklyMenu
} from "../../shared/types.js";
import { RECIPE_CATALOG, type CatalogIngredient, type CatalogRecipe } from "../data/recipeCatalog.js";

const SYNONYM_GROUPS: string[][] = [
  ["marinara", "tomato sauce"],
  ["bell pepper", "peppers", "sweet pepper"],
  ["pasta", "penne", "spaghetti", "rigatoni", "linguine", "fettuccine"],
  ["tortilla", "taco"],
  ["chicken breast", "chicken tenderloin", "chicken thigh"],
  ["ground turkey", "turkey"],
  ["italian sausage", "pork sausage", "sausage"],
  ["russet potatoes", "potatoes", "potato"],
  ["broccoli", "steamfresh"],
  ["grape tomatoes", "tomato", "tomatoes"],
  ["cheddar", "sharp cheddar"],
  ["mozzarella", "italian cheese"],
  ["chopped salad", "salad kit", "salad"],
  ["black beans", "beans"],
  ["jasmine rice", "rice"]
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function expandKeywordVariants(keyword: string): string[] {
  const norm = normalizeText(keyword);
  const variants = new Set<string>([norm]);
  for (const group of SYNONYM_GROUPS) {
    if (group.includes(norm)) {
      for (const term of group) {
        variants.add(term);
      }
    }
  }
  return Array.from(variants);
}

function findMatchingBogo(
  ingredient: CatalogIngredient,
  selectedBogos: BogoItem[]
): BogoItem | undefined {
  if (ingredient.matchKeywords.length === 0) return undefined;

  let bestMatch: BogoItem | undefined;
  let bestScore = 0;

  for (const bogo of selectedBogos) {
    const bogoText = normalizeText(`${bogo.name} ${bogo.description ?? ""}`);
    // Avoid false-positive substring matches on prepared dips/condiments for fresh meats or produce
    if (
      ingredient.aisle === "Meat & Seafood" &&
      /\b(dip|broth|stock|seasoning|flavor|soup|crackers|chips)\b/.test(bogoText)
    ) {
      continue;
    }
    if (
      ingredient.aisle === "Produce" &&
      /\b(ketchup|soup|juice|chips|dip|sauce|jam|jelly)\b/.test(bogoText)
    ) {
      continue;
    }
    if (
      ingredient.matchKeywords.includes("marinara") &&
      /\balfredo\b/.test(bogoText)
    ) {
      continue;
    }
    for (const rawKw of ingredient.matchKeywords) {
      const variants = expandKeywordVariants(rawKw);
      for (const variant of variants) {
        if (!variant) continue;
        if (bogoText.includes(variant)) {
          const score = variant.length;
          if (score > bestScore) {
            bestScore = score;
            bestMatch = bogo;
          }
        }
      }
    }
  }

  return bestMatch;
}

function formatScaledQuantity(quantityNum: number, unit: string, scaleFactor: number): string {
  const scaled = quantityNum * scaleFactor;
  if (unit === "oz jar" || unit === "oz box" || unit === "oz package" || unit === "oz carton" || unit === "15 oz can" || unit === "15 oz cans") {
    const packs = Math.max(1, Math.round(scaleFactor));
    if (packs === 1) return `${quantityNum} ${unit}`;
    return `${packs} × ${quantityNum} ${unit}`;
  }

  const rounded = Math.round(scaled * 4) / 4;
  const displayNum =
    rounded <= 0.25
      ? "1/4"
      : rounded === 0.5
        ? "1/2"
        : rounded === 0.75
          ? "3/4"
          : Number.isInteger(rounded)
            ? String(rounded)
            : String(Number(rounded.toFixed(2)));

  return `${displayNum} ${unit}`.trim();
}

function isUserPantryStaple(name: string, pantryStaples: string[]): boolean {
  const norm = normalizeText(name);
  return pantryStaples.some((staple) => {
    const s = normalizeText(staple);
    return s.length >= 3 && norm.includes(s);
  });
}

function matchesDietaryTags(recipe: CatalogRecipe, tags: string[]): boolean {
  if (tags.length === 0) return true;
  const recipeTags = new Set(recipe.dietaryTags.map((t) => t.toLowerCase()));
  return tags.every((tag) => recipeTags.has(tag.toLowerCase()));
}

interface EvaluatedRecipe {
  recipe: CatalogRecipe;
  baseScore: number;
  matchedBogoIds: string[];
  matchedBogoNames: string[];
  ingredientMatches: Map<string, BogoItem>;
}

function evaluateCatalog(
  recipes: CatalogRecipe[],
  selectedBogos: BogoItem[]
): EvaluatedRecipe[] {
  return recipes.map((recipe) => {
    let baseScore = 0;
    const matchedIds = new Set<string>();
    const matchedNames = new Set<string>();
    const ingredientMatches = new Map<string, BogoItem>();

    for (const ing of recipe.ingredients) {
      const bogo = findMatchingBogo(ing, selectedBogos);
      if (bogo) {
        ingredientMatches.set(ing.name, bogo);
        if (!matchedIds.has(bogo.id)) {
          matchedIds.add(bogo.id);
          matchedNames.add(bogo.name);
          baseScore += ing.weight * 10;
        } else {
          baseScore += ing.weight * 2;
        }
      }
    }

    return {
      recipe,
      baseScore,
      matchedBogoIds: Array.from(matchedIds),
      matchedBogoNames: Array.from(matchedNames),
      ingredientMatches
    };
  });
}

function selectSevenRecipes(
  evaluated: EvaluatedRecipe[]
): EvaluatedRecipe[] {
  const remaining = [...evaluated];
  const chosen: EvaluatedRecipe[] = [];
  const bogoUseCount = new Map<string, number>();

  while (chosen.length < 7 && remaining.length > 0) {
    const prev = chosen[chosen.length - 1];
    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i];
      let score = candidate.baseScore;

      // Encourage reusing a BOGO item up to 2 nights so both packs get used
      for (const bogoId of candidate.matchedBogoIds) {
        const uses = bogoUseCount.get(bogoId) ?? 0;
        if (uses === 1) score += 8;
        if (uses >= 2) score -= 4;
      }

      // Encourage protein and cuisine variety across consecutive days
      if (prev) {
        if (candidate.recipe.primaryProtein === prev.recipe.primaryProtein) {
          score -= 18;
        }
        if (candidate.recipe.cuisine === prev.recipe.cuisine) {
          score -= 8;
        }
      }

      // Mild penalty if same protein appears more than twice all week
      const proteinCount = chosen.filter(
        (c) => c.recipe.primaryProtein === candidate.recipe.primaryProtein
      ).length;
      if (proteinCount >= 2) score -= 12;

      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    const [picked] = remaining.splice(bestIdx, 1);
    chosen.push(picked);
    for (const bogoId of picked.matchedBogoIds) {
      bogoUseCount.set(bogoId, (bogoUseCount.get(bogoId) ?? 0) + 1);
    }
  }

  return chosen;
}

const AISLE_ORDER: ShoppingAisle[] = [
  "Meat & Seafood",
  "Produce",
  "Dairy & Eggs",
  "Bakery",
  "Pantry & Pasta",
  "Frozen",
  "Spices & Condiments",
  "Other"
];

export function generateLocalWeeklyMenu(input: {
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  zipCode?: string;
  validRange?: string;
}): WeeklyMenu {
  const activeBogos = input.bogoItems.filter((item) => item.selected);
  const rawPool = activeBogos.length > 0 ? activeBogos : input.bogoItems;
  const isVegetarian = input.preferences.dietaryTags.some(
    (tag) => tag.toLowerCase() === "vegetarian"
  );
  const bogoPool = isVegetarian
    ? rawPool.filter(
        (item) =>
          item.category !== "protein" &&
          !/\b(chicken|turkey|beef|pork|sausage|shrimp|salmon|bacon|ham|fish|meat)\b/i.test(
            `${item.name} ${item.description ?? ""}`
          )
      )
    : rawPool;

  let eligible = RECIPE_CATALOG.filter((recipe) =>
    matchesDietaryTags(recipe, input.preferences.dietaryTags)
  );

  if (eligible.length < 7) {
    eligible = RECIPE_CATALOG;
  }

  if (input.preferences.maxPrepMinutes) {
    const withinTime = eligible.filter(
      (r) => r.prepMinutes + r.cookMinutes <= input.preferences.maxPrepMinutes!
    );
    if (withinTime.length >= 7) {
      eligible = withinTime;
    }
  }

  const evaluated = evaluateCatalog(eligible, bogoPool);
  const pickedSeven = selectSevenRecipes(evaluated);

  const scaleFactor = input.preferences.servings / 4;

  const bogoShoppingMap = new Map<
    string,
    { item: BogoItem; usedInDays: Set<DayOfWeek>; quantities: string[] }
  >();
  const fillerMap = new Map<
    string,
    { name: string; aisle: ShoppingAisle; usedInDays: Set<DayOfWeek>; quantities: string[] }
  >();
  const pantryMap = new Map<
    string,
    { name: string; aisle: ShoppingAisle; usedInDays: Set<DayOfWeek>; quantities: string[] }
  >();

  const days: DayRecipe[] = pickedSeven.map((entry, idx) => {
    const day = DAYS_OF_WEEK[idx];
    const recipe = entry.recipe;
    const bogoNamesForDay = new Set<string>();

    const ingredients: RecipeIngredient[] = recipe.ingredients.map((ing) => {
      const matchedBogo = entry.ingredientMatches.get(ing.name);
      const isBogo = Boolean(matchedBogo);
      const isPantry =
        !isBogo &&
        (ing.isPantryStaple || isUserPantryStaple(ing.name, input.preferences.pantryStaples));
      const amount = formatScaledQuantity(ing.quantityNum, ing.unit, scaleFactor);

      if (matchedBogo) {
        bogoNamesForDay.add(matchedBogo.name);
        const existing = bogoShoppingMap.get(matchedBogo.id) ?? {
          item: matchedBogo,
          usedInDays: new Set<DayOfWeek>(),
          quantities: []
        };
        existing.usedInDays.add(day);
        existing.quantities.push(`${amount} (${day.slice(0, 3)})`);
        bogoShoppingMap.set(matchedBogo.id, existing);
      } else if (isPantry) {
        const key = normalizeText(ing.name);
        const existing = pantryMap.get(key) ?? {
          name: ing.name,
          aisle: ing.aisle,
          usedInDays: new Set<DayOfWeek>(),
          quantities: []
        };
        existing.usedInDays.add(day);
        existing.quantities.push(amount);
        pantryMap.set(key, existing);
      } else {
        const key = normalizeText(ing.name);
        const existing = fillerMap.get(key) ?? {
          name: ing.name,
          aisle: ing.aisle,
          usedInDays: new Set<DayOfWeek>(),
          quantities: []
        };
        existing.usedInDays.add(day);
        existing.quantities.push(amount);
        fillerMap.set(key, existing);
      }

      return {
        name: ing.name,
        amount,
        isBogo,
        isPantryStaple: isPantry
      };
    });

    return {
      day,
      title: recipe.title,
      summary: recipe.summary,
      prepMinutes: recipe.prepMinutes,
      cookMinutes: recipe.cookMinutes,
      totalMinutes: recipe.prepMinutes + recipe.cookMinutes,
      servings: input.preferences.servings,
      bogoItemsUsed: Array.from(bogoNamesForDay),
      ingredients,
      steps: recipe.steps,
      chefTip: recipe.chefTip
    };
  });

  const bogoList: ShoppingListItem[] = Array.from(bogoShoppingMap.values())
    .map((entry) => {
      const usedDays = Array.from(entry.usedInDays);
      return {
        name: entry.item.name,
        quantity:
          usedDays.length >= 2
            ? "2 packs/units (BOGO 1+1)"
            : "1 deal (Get 2nd free)",
        aisle: mapCategoryToAisle(entry.item.category),
        kind: "bogo" as const,
        usedInDays: usedDays,
        dealNote:
          usedDays.length >= 2
            ? `BOGO · used across ${usedDays.length} dinners`
            : entry.item.priceText || "Buy 1 Get 1 Free"
      };
    })
    .sort((a, b) => b.usedInDays.length - a.usedInDays.length);

  const summarizeQuantities = (quantities: string[]) =>
    quantities.length === 1 ? quantities[0] : `${quantities.length} recipes (${quantities.slice(0, 2).join(" + ")}${quantities.length > 2 ? "…" : ""})`;

  const fillerList: ShoppingListItem[] = Array.from(fillerMap.values())
    .map((entry) => ({
      name: entry.name,
      quantity: summarizeQuantities(entry.quantities),
      aisle: entry.aisle,
      kind: "filler" as const,
      usedInDays: Array.from(entry.usedInDays)
    }))
    .sort(
      (a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle)
    );

  const pantryList: ShoppingListItem[] = Array.from(pantryMap.values())
    .map((entry) => ({
      name: entry.name,
      quantity: summarizeQuantities(entry.quantities),
      aisle: entry.aisle,
      kind: "pantry" as const,
      usedInDays: Array.from(entry.usedInDays)
    }))
    .sort(
      (a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle)
    );

function createId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `menu-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

  return {
    id: createId(),
    createdAt: new Date().toISOString(),
    zipCode: input.zipCode,
    validRange: input.validRange,
    generator: "local",
    summary: `Built a 7-night dinner menu for ${input.preferences.servings} using ${bogoList.length} Publix BOGO deals, keeping extra filler groceries down to ${fillerList.length} items.`,
    estimatedBogoCount: bogoList.length,
    days,
    shoppingList: {
      bogo: bogoList,
      filler: fillerList,
      pantry: pantryList
    }
  };
}

function mapCategoryToAisle(category: BogoItem["category"]): ShoppingAisle {
  switch (category) {
    case "protein":
      return "Meat & Seafood";
    case "produce":
      return "Produce";
    case "dairy":
      return "Dairy & Eggs";
    case "bakery":
      return "Bakery";
    case "frozen":
      return "Frozen";
    case "pantry":
      return "Pantry & Pasta";
    default:
      return "Other";
  }
}
