import type {
  BogoItem,
  CustomRecipe,
  MealPlanPreferences
} from "../../shared/types.js";
import { RECIPE_CATALOG, type CatalogIngredient, type CatalogRecipe } from "../data/recipeCatalog.js";
import { stripPrepNote } from "./menuEditorService.js";
import {
  estimateRecipeNutrition,
  inferCookingMethodsFromText
} from "./nutritionService.js";

export const SYNONYM_GROUPS: string[][] = [
  ["marinara", "tomato sauce", "red pasta sauce"],
  ["bell pepper", "bell peppers", "sweet pepper", "sweet peppers"],
  ["pasta", "penne", "spaghetti", "rigatoni", "linguine", "fettuccine"],
  ["tortilla", "tortillas", "taco shell", "taco shells"],
  ["chicken breast", "chicken breasts", "chicken tenderloin", "chicken tenderloins", "chicken thigh", "chicken thighs"],
  ["ground turkey"],
  ["italian sausage", "italian pork sausage"],
  ["smoked sausage", "kielbasa"],
  ["russet potato", "russet potatoes", "idaho potato", "idaho potatoes", "yukon gold", "red potatoes", "potatoes"],
  ["mashed potatoes", "idahoan", "instant mashed potatoes", "instant potatoes"],
  ["ore ida", "frozen potatoes", "tater tots", "french fries"],
  ["meatball", "meatballs"],
  ["broccoli", "broccoli florets", "broccoli crowns", "steamfresh broccoli"],
  ["grape tomatoes", "cherry tomatoes"],
  ["cheddar", "sharp cheddar", "mexican blend", "colby jack"],
  ["mozzarella", "italian blend", "italian cheese", "provolone"],
  ["chopped salad", "salad kit", "salad kits"],
  ["black bean", "black beans"],
  ["chickpea", "chickpeas", "garbanzo"],
  ["mushroom", "mushrooms", "baby bella"],
  ["egg", "eggs"],
  ["gnocchi", "potato gnocchi"],
  ["brioche", "brioche buns", "hamburger buns"],
  ["sourdough", "sourdough bread", "sourdough loaf"],
  ["jasmine rice", "rice"]
];

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function matchesKeywordBoundary(text: string, variant: string): boolean {
  if (!variant) return false;
  return new RegExp(`(?:^|\\s)${escapeRegex(variant)}(?:$|\\s)`).test(text);
}

export function expandKeywordVariants(keyword: string): string[] {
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

export function isCompatibleBogoMatch(
  ingredient: CatalogIngredient,
  bogo: BogoItem
): boolean {
  const rawBogoText = `${bogo.name} ${bogo.description ?? ""}`;
  const kws = ingredient.matchKeywords.map((k) => normalizeText(k));
  const hasKw = (...targets: string[]) => targets.some((t) => kws.includes(t));

  // Fresh/whole potatoes on Produce aisle must never match instant, frozen, or processed potatoes
  if (
    ingredient.aisle === "Produce" &&
    hasKw("russet potato", "russet potatoes", "potato", "potatoes")
  ) {
    if (bogo.category !== "produce") return false;
    if (
      /\b(mashed|instant|idahoan|ore[\s-]*ida|fries|french fries|tater|tots|hash\s*brown|hashbrown|au gratin|scalloped|chips|salad|gnocchi|sweet potato|frozen|flake|mix)\b/i.test(
        rawBogoText
      )
    ) {
      return false;
    }
  }

  // Instant mashed potatoes only match instant/mashed potato products
  if (hasKw("mashed potatoes", "idahoan", "instant mashed potatoes", "instant potatoes")) {
    if (!/\b(mashed|idahoan|instant\s+potato)\b/i.test(rawBogoText)) {
      return false;
    }
  }

  // Frozen potatoes only match frozen potato products
  if (hasKw("ore ida", "frozen potatoes", "tater tots", "french fries")) {
    if (
      bogo.category !== "frozen" &&
      !/\b(ore[\s-]*ida|fries|tater|tots|hash\s*brown|frozen\s+potato)\b/i.test(rawBogoText)
    ) {
      return false;
    }
  }

  // Fresh chicken breasts / thighs
  if (hasKw("chicken breast", "chicken breasts", "chicken")) {
    if (
      /\b(slider|sliders|nugget|nuggets|tender|tenders|wing|wings|patty|patties|dip|broth|stock|soup|salad|deli|rotisserie|burrito|pot pie|taquito|canned|buffalo|breaded|frozen)\b/i.test(
        rawBogoText
      )
    ) {
      return false;
    }
  }

  // Ground turkey must actually be ground turkey (not whole young turkey or deli turkey)
  if (hasKw("ground turkey")) {
    if (!/\bground\s+turkey\b/i.test(rawBogoText)) {
      return false;
    }
  }

  // Dinner sausage checks
  if (hasKw("italian sausage", "pork sausage", "smoked sausage", "sausage")) {
    if (
      /\b(summer sausage|snack stick|breakfast|brown\s*n\s*serve|vienna|biscuit|pigs in a blanket|dip)\b/i.test(
        rawBogoText
      )
    ) {
      return false;
    }
    if (hasKw("italian sausage") && !hasKw("smoked sausage") && /\bsmoked\s+sausage\b/i.test(rawBogoText)) {
      return false;
    }
    if (hasKw("smoked sausage") && !hasKw("italian sausage") && /\bitalian\b/i.test(rawBogoText)) {
      return false;
    }
  }

  // Frozen meatballs
  if (hasKw("meatball", "meatballs")) {
    if (!/\bmeatball/i.test(rawBogoText)) {
      return false;
    }
  }

  // Fresh shrimp / salmon
  if (hasKw("shrimp", "salmon")) {
    if (
      /\b(ramen|noodle|chips|crackers|dip|sauce|breaded|popcorn|canned|pouch|lox|smoked salmon|cat|dog)\b/i.test(
        rawBogoText
      )
    ) {
      return false;
    }
  }

  // Fresh produce exclusions
  if (ingredient.aisle === "Produce") {
    if (
      /\b(ketchup|soup|juice|chips|dip|sauce|paste|salsa|jam|jelly|canned|pie|cake|cookie|mix|bread|dressing|potato salad|chicken salad|macaroni salad|pepperoni|pepperidge|pepper jack|black pepper|red pepper|cayenne|jalapeno)\b/i.test(
        rawBogoText
      )
    ) {
      return false;
    }
  }

  // Butter
  if (hasKw("butter", "kerrygold")) {
    if (
      /\b(peanut butter|almond butter|apple butter|cashew butter|sunflower butter|butterbread|buttermilk|butterscotch|butterball|cookie|cracker|popcorn)\b/i.test(
        rawBogoText
      )
    ) {
      return false;
    }
  }

  // Dry pasta
  if (hasKw("pasta", "penne", "spaghetti", "rigatoni", "linguine", "fettuccine")) {
    if (
      /\b(pasta sauce|marinara|alfredo|velveeta|mac and cheese|macaroni and cheese|ravioli|gnocchi|salad|canned|soup)\b/i.test(
        rawBogoText
      )
    ) {
      return false;
    }
  }

  // Broth / stock
  if (hasKw("broth", "chicken broth", "vegetable broth", "stock")) {
    if (/\b(breast|thigh|wing|slider|nugget|dip)\b/i.test(rawBogoText)) {
      return false;
    }
  }

  // Marinara / tomato sauce
  if (hasKw("marinara", "tomato sauce")) {
    if (
      /\b(alfredo|bbq|barbecue|soy|worcestershire|hot sauce|tartar|teriyaki|dipping|wing|apple|ketchup|salsa)\b/i.test(
        rawBogoText
      )
    ) {
      return false;
    }
  }

  // Black beans
  if (hasKw("black bean", "black beans", "beans")) {
    if (/\b(green bean|jelly bean|coffee bean|vanilla bean|baked bean)\b/i.test(rawBogoText)) {
      return false;
    }
  }

  // Flour tortillas
  if (hasKw("tortilla", "tortillas")) {
    if (/\b(tortilla chip|chips|soup)\b/i.test(rawBogoText)) {
      return false;
    }
  }

  // Bread / buns
  if (hasKw("sourdough", "brioche", "buns", "bread")) {
    if (
      /\b(breadcrumb|breadstick|gingerbread|cornbread|banana bread|pound cake|cookie|mix)\b/i.test(
        rawBogoText
      )
    ) {
      return false;
    }
  }

  // Olive oil
  if (hasKw("olive oil")) {
    if (/\b(spray|olives|oil free)\b/i.test(rawBogoText)) {
      return false;
    }
  }

  return true;
}

export function findMatchingBogo(
  ingredient: CatalogIngredient,
  selectedBogos: BogoItem[]
): BogoItem | undefined {
  if (ingredient.matchKeywords.length === 0) return undefined;

  let bestMatch: BogoItem | undefined;
  let bestScore = 0;

  for (const bogo of selectedBogos) {
    if (!isCompatibleBogoMatch(ingredient, bogo)) continue;
    const bogoText = normalizeText(`${bogo.name} ${bogo.description ?? ""}`);
    for (const rawKw of ingredient.matchKeywords) {
      const variants = expandKeywordVariants(rawKw);
      for (const variant of variants) {
        if (matchesKeywordBoundary(bogoText, variant)) {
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

export function formatScaledQuantity(quantityNum: number, unit: string, scaleFactor: number): string {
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

export function isUserPantryStaple(name: string, pantryStaples: string[]): boolean {
  const norm = normalizeText(name);
  return pantryStaples.some((staple) => {
    const s = normalizeText(staple);
    return s.length >= 3 && norm.includes(s);
  });
}

export function findMatchingFridgeItem(
  ingredient: CatalogIngredient,
  fridgeItems: string[]
): string | undefined {
  if (fridgeItems.length === 0) return undefined;
  const ingText = normalizeText(`${stripPrepNote(ingredient.name)} ${ingredient.matchKeywords.join(" ")}`);
  const ingNameNorm = normalizeText(stripPrepNote(ingredient.name));
  if (!ingText) return undefined;

  for (const rawFridge of fridgeItems) {
    const cleaned = rawFridge.trim();
    if (!cleaned) continue;
    const normFridge = normalizeText(cleaned);
    if (normFridge.length < 2) continue;
    const variants = expandKeywordVariants(normFridge);
    for (const variant of variants) {
      if (
        variant.length >= 3 &&
        (matchesKeywordBoundary(ingNameNorm, variant) || matchesKeywordBoundary(ingText, variant))
      ) {
        return cleaned;
      }
    }
  }
  return undefined;
}

export interface EvaluatedRecipe {
  recipe: CatalogRecipe;
  baseScore: number;
  matchedBogoIds: string[];
  matchedBogoNames: string[];
  matchedFridgeItems: string[];
  ingredientMatches: Map<string, BogoItem>;
  fridgeMatches: Map<string, string>;
}

export function evaluateCatalog(
  recipes: CatalogRecipe[],
  selectedBogos: BogoItem[],
  fridgeItems: string[] = []
): EvaluatedRecipe[] {
  return recipes.map((recipe) => {
    let baseScore = 0;
    const matchedIds = new Set<string>();
    const matchedNames = new Set<string>();
    const matchedFridge = new Set<string>();
    const ingredientMatches = new Map<string, BogoItem>();
    const fridgeMatches = new Map<string, string>();

    for (const ing of recipe.ingredients) {
      const fridgeMatch = findMatchingFridgeItem(ing, fridgeItems);
      if (fridgeMatch) {
        fridgeMatches.set(ing.name, fridgeMatch);
        const normKey = normalizeText(fridgeMatch);
        if (!matchedFridge.has(normKey)) {
          matchedFridge.add(normKey);
          baseScore += Math.max(1, ing.weight) * 9;
        }
        // Fridge clearance takes priority over BOGO & filler so shoppers use perishables first.
        continue;
      }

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
      matchedFridgeItems: Array.from(new Set(fridgeMatches.values())),
      ingredientMatches,
      fridgeMatches
    };
  });
}

export function formatMatchedIngredientName(baseName: string, bogoName: string): string {
  const prepMatch = baseName.match(/\(([^)]+)\)\s*$/);
  if (!prepMatch) return bogoName;
  const prepNote = prepMatch[1].trim();
  if (bogoName.toLowerCase().includes(prepNote.toLowerCase())) {
    return bogoName;
  }
  return `${bogoName} (${prepNote})`;
}

const KEYWORD_STOP_WORDS = new Set([
  "fresh",
  "boneless",
  "skinless",
  "sliced",
  "diced",
  "chopped",
  "minced",
  "shredded",
  "large",
  "small",
  "medium",
  "lean",
  "sweet",
  "baby",
  "extra",
  "virgin",
  "whole",
  "raw",
  "cooked",
  "canned",
  "dried",
  "drained",
  "rinsed",
  "with",
  "and",
  "for",
  "the",
  "of",
  "or"
]);

export function deriveMatchKeywords(name: string): string[] {
  const cleaned = stripPrepNote(name);
  const normFull = normalizeText(cleaned);
  if (!normFull) return [];

  const keywords = new Set<string>([normFull]);
  const tokens = normFull
    .split(" ")
    .filter((tok) => tok.length >= 3 && !KEYWORD_STOP_WORDS.has(tok));

  if (tokens.length >= 2) {
    keywords.add(tokens.join(" "));
    for (let i = 0; i < tokens.length - 1; i++) {
      keywords.add(`${tokens[i]} ${tokens[i + 1]}`);
    }
  }
  for (const tok of tokens) {
    if (tok.length >= 4) {
      keywords.add(tok);
    }
  }
  return Array.from(keywords);
}

export function customRecipeToCatalogRecipe(recipe: CustomRecipe): CatalogRecipe {
  const normProtein = normalizeText(recipe.primaryProtein);
  const cookingMethods =
    recipe.cookingMethods && recipe.cookingMethods.length > 0
      ? recipe.cookingMethods
      : inferCookingMethodsFromText(`${recipe.title} ${recipe.summary} ${recipe.steps.join(" ")}`);
  const nutrition =
    recipe.nutrition && recipe.nutrition.calories > 0
      ? recipe.nutrition
      : estimateRecipeNutrition(recipe.ingredients, recipe.baseServings || 4);

  return {
    id: recipe.id,
    title: recipe.title,
    summary: recipe.summary,
    cuisine: recipe.cuisine,
    primaryProtein: recipe.primaryProtein,
    baseServings: recipe.baseServings || 4,
    prepMinutes: recipe.prepMinutes,
    cookMinutes: recipe.cookMinutes,
    dietaryTags: recipe.dietaryTags ?? [],
    cookingMethods,
    nutrition,
    ingredients: recipe.ingredients.map((ing) => {
      const matchKeywords = deriveMatchKeywords(ing.name);
      const isProtein =
        ing.aisle === "Meat & Seafood" ||
        (normProtein.length >= 3 && normalizeText(ing.name).includes(normProtein));
      const weight = ing.isPantryStaple
        ? 1
        : isProtein
          ? 5
          : ing.aisle === "Pantry & Pasta" || ing.aisle === "Frozen"
            ? 4
            : ing.aisle === "Spices & Condiments"
              ? 1
              : 3;
      return {
        name: ing.name,
        quantityNum: ing.quantityNum,
        unit: ing.unit,
        aisle: ing.aisle,
        isPantryStaple: ing.isPantryStaple,
        matchKeywords,
        weight
      };
    }),
    steps: recipe.steps,
    chefTip: recipe.chefTip ?? "Custom family favorite — swap or lock it anytime."
  };
}

export function getCombinedCatalog(preferences: MealPlanPreferences): {
  catalog: CatalogRecipe[];
  customIds: Set<string>;
} {
  const customList = preferences.customRecipes ?? [];
  const customIds = new Set<string>();
  const seen = new Set<string>();
  const catalog: CatalogRecipe[] = [];

  for (const custom of customList) {
    if (!custom.id || seen.has(custom.id)) continue;
    seen.add(custom.id);
    customIds.add(custom.id);
    catalog.push(customRecipeToCatalogRecipe(custom));
  }
  for (const builtin of RECIPE_CATALOG) {
    if (seen.has(builtin.id)) continue;
    seen.add(builtin.id);
    catalog.push(builtin);
  }
  return { catalog, customIds };
}

export function countCatalogMatchesByBogo(
  bogoItems: BogoItem[],
  customRecipes: CustomRecipe[] = []
): Record<string, number> {
  const counts: Record<string, number> = {};
  if (bogoItems.length === 0) return counts;

  const { catalog } = getCombinedCatalog({
    servings: 4,
    dietaryTags: [],
    pantryStaples: [],
    customRecipes
  });

  const normalizedBogos = bogoItems.map((bogo) => ({
    bogo,
    text: normalizeText(`${bogo.name} ${bogo.description ?? ""}`)
  }));

  for (const entry of normalizedBogos) {
    let matchedRecipes = 0;
    if (!entry.bogo.isCookingIngredient) {
      counts[entry.bogo.id] = 0;
      continue;
    }

    for (const recipe of catalog) {
      let recipeMatched = false;
      for (const ing of recipe.ingredients) {
        if (ing.matchKeywords.length === 0) continue;
        if (!isCompatibleBogoMatch(ing, entry.bogo)) continue;
        for (const rawKw of ing.matchKeywords) {
          const variants = expandKeywordVariants(rawKw);
          if (variants.some((v) => matchesKeywordBoundary(entry.text, v))) {
            recipeMatched = true;
            break;
          }
        }
        if (recipeMatched) break;
      }
      if (recipeMatched) matchedRecipes += 1;
    }

    counts[entry.bogo.id] = matchedRecipes;
  }

  return counts;
}
