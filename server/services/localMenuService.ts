import {
  DAYS_OF_WEEK,
  type BogoItem,
  type CookingMethod,
  type CustomRecipe,
  type DayOfWeek,
  type DayRecipe,
  type MealPlanPreferences,
  type RecipeIngredient,
  type SwapCandidate,
  type WeeklyMenu
} from "../../shared/types.js";
import { RECIPE_CATALOG, type CatalogIngredient, type CatalogRecipe } from "../data/recipeCatalog.js";
import {
  applyAutoLeftoverPlan,
  getAutoLeftoverPairs,
  rebuildWeeklyMenuDerivedState,
  replaceDayRecipe,
  resolveBogoItemForIngredient,
  stripPrepNote
} from "./menuEditorService.js";
import {
  estimateRecipeNutrition,
  inferCookingMethodsFromText,
  matchesNutritionGoals
} from "./nutritionService.js";
import {
  calculateIngredientPricing,
  summarizeDayCost,
  summarizeWeeklyCost
} from "./pricingService.js";

const SYNONYM_GROUPS: string[][] = [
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

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesKeywordBoundary(text: string, variant: string): boolean {
  if (!variant) return false;
  return new RegExp(`(?:^|\\s)${escapeRegex(variant)}(?:$|\\s)`).test(text);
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

function isCompatibleBogoMatch(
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

function findMatchingBogo(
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

function matchesCookingMethods(
  recipe: CatalogRecipe,
  methods?: CookingMethod[]
): boolean {
  if (!methods || methods.length === 0) return true;
  return methods.some((method) => recipe.cookingMethods.includes(method));
}

function findMatchingFridgeItem(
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

interface EvaluatedRecipe {
  recipe: CatalogRecipe;
  baseScore: number;
  matchedBogoIds: string[];
  matchedBogoNames: string[];
  matchedFridgeItems: string[];
  ingredientMatches: Map<string, BogoItem>;
  fridgeMatches: Map<string, string>;
}

function evaluateCatalog(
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

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `menu-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatMatchedIngredientName(baseName: string, bogoName: string): string {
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

function deriveMatchKeywords(name: string): string[] {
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

function getCombinedCatalog(preferences: MealPlanPreferences): {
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

function inferProteinFromDay(day: DayRecipe, catalog: CatalogRecipe[] = RECIPE_CATALOG): string {
  if (day.recipeId) {
    const found = catalog.find((r) => r.id === day.recipeId);
    if (found) return found.primaryProtein;
  }
  const haystack = `${day.title} ${day.ingredients.map((i) => i.name).join(" ")}`.toLowerCase();
  if (/\bsalmon\b/.test(haystack)) return "salmon";
  if (/\bshrimp\b/.test(haystack)) return "shrimp";
  if (/\bchicken\b/.test(haystack)) return "chicken";
  if (/\bturkey\b/.test(haystack)) return "turkey";
  if (/\bmeatball/.test(haystack)) return "meatballs";
  if (/\bsausage|kielbasa\b/.test(haystack)) return "sausage";
  if (/\bbeef|steak\b/.test(haystack)) return "beef";
  if (/\bpork\b/.test(haystack)) return "pork";
  return "vegetarian";
}

function inferCuisineFromDay(
  day: DayRecipe,
  catalog: CatalogRecipe[] = RECIPE_CATALOG
): string | undefined {
  if (!day.recipeId) return undefined;
  return catalog.find((r) => r.id === day.recipeId)?.cuisine;
}

function getMatchedBogoIdsForDay(day: DayRecipe, bogoPool: BogoItem[]): string[] {
  const ids = new Set<string>();
  for (const ing of day.ingredients) {
    if (!ing.isBogo) continue;
    const match = resolveBogoItemForIngredient(ing, bogoPool);
    if (match) ids.add(match.id);
  }
  if (ids.size === 0 && day.bogoItemsUsed.length > 0) {
    for (const usedName of day.bogoItemsUsed) {
      const normUsed = normalizeText(usedName);
      const found = bogoPool.find((item) => {
        const normItem = normalizeText(item.name);
        return normItem === normUsed || normItem.includes(normUsed) || normUsed.includes(normItem);
      });
      if (found) ids.add(found.id);
    }
  }
  return Array.from(ids);
}

function matchesExcludedIngredients(
  text: string,
  excludedIngredients: string[]
): boolean {
  if (excludedIngredients.length === 0) return false;
  const norm = normalizeText(text);
  return excludedIngredients.some((raw) => {
    const token = normalizeText(raw);
    return token.length >= 2 && (norm.includes(token) || matchesKeywordBoundary(norm, token));
  });
}

function recipeContainsExcludedIngredient(
  recipe: CatalogRecipe,
  excludedIngredients: string[]
): boolean {
  if (excludedIngredients.length === 0) return false;
  const haystack = [
    recipe.title,
    recipe.primaryProtein,
    ...recipe.ingredients.map((i) => i.name)
  ].join(" ");
  return matchesExcludedIngredients(haystack, excludedIngredients);
}

function doesRecipeMatchPreferences(
  recipe: CatalogRecipe,
  preferences: MealPlanPreferences
): boolean {
  if (!matchesDietaryTags(recipe, preferences.dietaryTags)) return false;
  if (!matchesCookingMethods(recipe, preferences.cookingMethods)) return false;
  if (!matchesNutritionGoals(recipe.nutrition, preferences.nutritionGoals)) return false;
  if (
    preferences.maxPrepMinutes &&
    recipe.prepMinutes + recipe.cookMinutes > preferences.maxPrepMinutes
  ) {
    return false;
  }
  const excluded = preferences.excludedIngredients ?? [];
  if (recipeContainsExcludedIngredient(recipe, excluded)) return false;
  const hidden = preferences.hiddenRecipeIds ?? [];
  if (hidden.includes(recipe.id)) return false;
  return true;
}

function getEligibleRecipesAndPool(
  bogoItems: BogoItem[],
  preferences: MealPlanPreferences
): {
  bogoPool: BogoItem[];
  allCatalog: CatalogRecipe[];
  customIds: Set<string>;
  strictEligible: CatalogRecipe[];
  dietaryEligible: CatalogRecipe[];
} {
  const { catalog: allCatalog, customIds } = getCombinedCatalog(preferences);
  const activeBogos = bogoItems.filter((item) => item.selected);
  const rawPool = activeBogos.length > 0 ? activeBogos : bogoItems;
  const isVegetarian = preferences.dietaryTags.some(
    (tag) => tag.toLowerCase() === "vegetarian"
  );
  const excluded = preferences.excludedIngredients ?? [];

  const bogoPool = rawPool.filter((item) => {
    const text = `${item.name} ${item.description ?? ""}`;
    if (
      isVegetarian &&
      (item.category === "protein" ||
        /\b(chicken|turkey|beef|pork|sausage|shrimp|salmon|bacon|ham|fish|meat)\b/i.test(text))
    ) {
      return false;
    }
    if (matchesExcludedIngredients(text, excluded)) {
      return false;
    }
    return true;
  });

  let dietaryEligible = allCatalog.filter((recipe) =>
    matchesDietaryTags(recipe, preferences.dietaryTags)
  );
  if (dietaryEligible.length < 7) {
    dietaryEligible = allCatalog;
  }

  let strictEligible = dietaryEligible;
  if (preferences.maxPrepMinutes) {
    const withinTime = dietaryEligible.filter(
      (r) => r.prepMinutes + r.cookMinutes <= preferences.maxPrepMinutes!
    );
    if (withinTime.length >= 7) {
      strictEligible = withinTime;
    }
  }

  if (preferences.cookingMethods && preferences.cookingMethods.length > 0) {
    const byMethod = strictEligible.filter((r) =>
      matchesCookingMethods(r, preferences.cookingMethods)
    );
    if (byMethod.length >= 7) {
      strictEligible = byMethod;
    }
  }

  if (preferences.nutritionGoals && preferences.nutritionGoals.length > 0) {
    const byNutrition = strictEligible.filter((r) =>
      matchesNutritionGoals(r.nutrition, preferences.nutritionGoals)
    );
    if (byNutrition.length >= 7) {
      strictEligible = byNutrition;
    }
  }

  const hidden = new Set(preferences.hiddenRecipeIds ?? []);
  if (hidden.size > 0) {
    const withoutHidden = strictEligible.filter((r) => !hidden.has(r.id));
    if (withoutHidden.length >= 7) {
      strictEligible = withoutHidden;
    }
  }

  if (excluded.length > 0) {
    const withoutExcluded = strictEligible.filter(
      (r) => !recipeContainsExcludedIngredient(r, excluded)
    );
    if (withoutExcluded.length >= 7) {
      strictEligible = withoutExcluded;
    }
  }

  return { bogoPool, allCatalog, customIds, strictEligible, dietaryEligible };
}

function buildDayRecipeFromCatalog(
  day: DayOfWeek,
  entry: EvaluatedRecipe,
  preferences: MealPlanPreferences,
  isCustom = false
): DayRecipe {
  const scaleFactor = preferences.servings / Math.max(1, entry.recipe.baseServings || 4);
  const recipe = entry.recipe;
  const bogoNamesForDay = new Set<string>();
  const fridgeNamesForDay = new Set<string>();

  const ingredients: RecipeIngredient[] = recipe.ingredients.map((ing) => {
    const matchedFridge = entry.fridgeMatches.get(ing.name);
    const isFridgeItem = Boolean(matchedFridge);
    const matchedBogo = isFridgeItem ? undefined : entry.ingredientMatches.get(ing.name);
    const isBogo = Boolean(matchedBogo);
    const isPantry =
      !isFridgeItem &&
      !isBogo &&
      (ing.isPantryStaple || isUserPantryStaple(ing.name, preferences.pantryStaples));
    const amount = formatScaledQuantity(ing.quantityNum, ing.unit, scaleFactor);

    if (matchedFridge) {
      fridgeNamesForDay.add(matchedFridge);
    }
    if (matchedBogo) {
      bogoNamesForDay.add(matchedBogo.name);
    }

    const displayName = matchedBogo
      ? formatMatchedIngredientName(ing.name, matchedBogo.name)
      : ing.name;

    const pricing = calculateIngredientPricing({
      name: displayName,
      quantityNum: ing.quantityNum,
      unit: ing.unit,
      aisle: ing.aisle,
      scaleFactor,
      matchedBogo,
      isPantryStaple: isPantry,
      isFridgeItem
    });

    return {
      name: displayName,
      amount,
      isBogo,
      isPantryStaple: isPantry,
      ...(isFridgeItem ? { isFridgeItem: true } : {}),
      aisle: ing.aisle,
      bogoItemId: matchedBogo?.id,
      bogoItemName: matchedBogo?.name,
      baseAmount: amount,
      baseRegularCost: pricing.regularCost,
      baseFinalCost: pricing.finalCost,
      baseBogoSavings: pricing.bogoSavings,
      ...pricing
    };
  });

  const costBreakdown = summarizeDayCost(ingredients, preferences.servings);

  return {
    day,
    recipeId: recipe.id,
    title: recipe.title,
    summary: recipe.summary,
    prepMinutes: recipe.prepMinutes,
    cookMinutes: recipe.cookMinutes,
    totalMinutes: recipe.prepMinutes + recipe.cookMinutes,
    servings: preferences.servings,
    baseServings: preferences.servings,
    batchMultiplier: 1,
    cookingMethods: recipe.cookingMethods,
    nutrition: recipe.nutrition,
    fridgeItemsUsed: Array.from(fridgeNamesForDay),
    bogoItemsUsed: Array.from(bogoNamesForDay),
    ingredients,
    steps: recipe.steps,
    chefTip: recipe.chefTip,
    costBreakdown,
    locked: false,
    skipped: false,
    ...(isCustom ? { isCustom: true } : {})
  };
}

export function buildDayRecipeFromCustomRecipe(
  day: DayOfWeek,
  customRecipe: CustomRecipe,
  bogoItems: BogoItem[],
  preferences: MealPlanPreferences
): DayRecipe {
  const { bogoPool } = getEligibleRecipesAndPool(bogoItems, preferences);
  const catalogRecipe = customRecipeToCatalogRecipe(customRecipe);
  const [evaluated] = evaluateCatalog([catalogRecipe], bogoPool, preferences.fridgeItems ?? []);
  return buildDayRecipeFromCatalog(day, evaluated, preferences, true);
}

function estimateCandidateMealCost(
  entry: EvaluatedRecipe,
  preferences: MealPlanPreferences
): number {
  const scaleFactor = preferences.servings / Math.max(1, entry.recipe.baseServings || 4);
  let total = 0;
  for (const ing of entry.recipe.ingredients) {
    const isFridgeItem = entry.fridgeMatches.has(ing.name);
    const matchedBogo = isFridgeItem ? undefined : entry.ingredientMatches.get(ing.name);
    const isPantry =
      !isFridgeItem &&
      !matchedBogo &&
      (ing.isPantryStaple || isUserPantryStaple(ing.name, preferences.pantryStaples));
    const pricing = calculateIngredientPricing({
      name: matchedBogo ? matchedBogo.name : ing.name,
      quantityNum: ing.quantityNum,
      unit: ing.unit,
      aisle: ing.aisle,
      scaleFactor,
      matchedBogo,
      isPantryStaple: isPantry,
      isFridgeItem
    });
    total += pricing.finalCost;
  }
  return total;
}

function scoreCandidateForSlot(params: {
  candidate: EvaluatedRecipe;
  slotIndex: number;
  day: DayOfWeek;
  preferences: MealPlanPreferences;
  estimatedMealCost: number;
  bogoUseCount: Map<string, number>;
  fridgeUseCount: Map<string, number>;
  proteinCount: Map<string, number>;
  dayProteinBySlot: Map<number, string>;
  dayCuisineBySlot: Map<number, string>;
  excludeIds: Set<string>;
  excludeTitlesNorm: Set<string>;
  isCustom?: boolean;
  variationSeed?: number;
  batchSourceDays?: Set<DayOfWeek>;
}): number {
  const {
    candidate,
    slotIndex,
    day,
    preferences,
    estimatedMealCost,
    bogoUseCount,
    fridgeUseCount,
    proteinCount,
    dayProteinBySlot,
    dayCuisineBySlot,
    excludeIds,
    excludeTitlesNorm,
    isCustom,
    variationSeed,
    batchSourceDays
  } = params;

  let score = candidate.baseScore;

  // Give user-created recipes a gentle nudge when they match at least one BOGO
  if (isCustom && candidate.matchedBogoIds.length > 0) {
    score += 6;
  }

  // Reward recipes matching preferred cooking methods
  if (
    preferences.cookingMethods &&
    preferences.cookingMethods.length > 0 &&
    matchesCookingMethods(candidate.recipe, preferences.cookingMethods)
  ) {
    score += 24;
  }

  // Reward recipes matching nutrition goals
  if (preferences.nutritionGoals && preferences.nutritionGoals.length > 0) {
    for (const goal of preferences.nutritionGoals) {
      if (matchesNutritionGoals(candidate.recipe.nutrition, [goal])) {
        score += 18;
      }
    }
  }

  // Gently favor batch-friendly meals on designated 2x batch source nights
  if (batchSourceDays?.has(day)) {
    const methods = candidate.recipe.cookingMethods ?? [];
    if (
      methods.includes("one-pot") ||
      methods.includes("slow-cooker") ||
      methods.includes("baked") ||
      methods.includes("skillet")
    ) {
      score += 6;
    }
  }

  // Strong first-use bonus for perishable fridge items the user wants to use up
  for (const fridgeName of candidate.matchedFridgeItems) {
    const key = normalizeText(fridgeName);
    if ((fridgeUseCount.get(key) ?? 0) === 0) {
      score += 10;
    }
  }

  // Favorite & hidden recipe preferences
  const favorites = preferences.favoriteRecipeIds ?? [];
  if (favorites.includes(candidate.recipe.id)) {
    score += 12;
  }
  const hidden = preferences.hiddenRecipeIds ?? [];
  if (hidden.includes(candidate.recipe.id)) {
    score -= 120;
  }
  const excludedIngredients = preferences.excludedIngredients ?? [];
  if (recipeContainsExcludedIngredient(candidate.recipe, excludedIngredients)) {
    score -= 80;
  }

  // Weekly budget guidance: favor meals under per-night budget, penalize over-budget meals
  if (typeof preferences.weeklyBudget === "number" && preferences.weeklyBudget > 0) {
    const targetPerMeal = preferences.weeklyBudget / 7;
    if (estimatedMealCost <= targetPerMeal) {
      score += Math.min(14, (targetPerMeal - estimatedMealCost) * 2);
    } else {
      score -= Math.min(35, (estimatedMealCost - targetPerMeal) * 2.5);
    }
  }

  // Encourage reusing a BOGO item up to 2 nights in FL true-BOGO states;
  // in half-price-singles states, soften the bonus to encourage meal variety.
  const reuseBonus = preferences.bogoRule === "half-price-singles" ? 2 : 8;
  for (const bogoId of candidate.matchedBogoIds) {
    const uses = bogoUseCount.get(bogoId) ?? 0;
    if (uses === 1) score += reuseBonus;
    if (uses >= 2) score -= 4;
  }

  // Encourage protein and cuisine variety against adjacent slots (prev and next locked)
  for (const neighborIdx of [slotIndex - 1, slotIndex + 1]) {
    const neighborProtein = dayProteinBySlot.get(neighborIdx);
    if (neighborProtein && neighborProtein === candidate.recipe.primaryProtein) {
      score -= 18;
    }
    const neighborCuisine = dayCuisineBySlot.get(neighborIdx);
    if (neighborCuisine && neighborCuisine === candidate.recipe.cuisine) {
      score -= 8;
    }
  }

  // Mild penalty if same protein appears more than twice all week
  const currentProteinUses = proteinCount.get(candidate.recipe.primaryProtein) ?? 0;
  if (currentProteinUses >= 2) score -= 12;

  // Strong soft penalty for previously shown unlocked meals when rerolling
  if (
    excludeIds.has(candidate.recipe.id) ||
    excludeTitlesNorm.has(normalizeText(candidate.recipe.title))
  ) {
    score -= 100;
  }

  // Deterministic tie-breaking jitter when user clicks Reroll Unlocked
  if (typeof variationSeed === "number") {
    score += hashString(`${candidate.recipe.id}:${variationSeed}:${day}`) % 6;
  }

  return score;
}

export function generateLocalWeeklyMenu(input: {
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  zipCode?: string;
  validRange?: string;
  preservedDays?: DayRecipe[];
  excludeRecipeIds?: string[];
  excludeTitles?: string[];
  variationSeed?: number;
}): WeeklyMenu {
  const { bogoPool, allCatalog, customIds, strictEligible } = getEligibleRecipesAndPool(
    input.bogoItems,
    input.preferences
  );

  const preservedByDay = new Map<DayOfWeek, DayRecipe>();
  for (const preserved of input.preservedDays ?? []) {
    if (preserved.locked || preserved.skipped) {
      preservedByDay.set(preserved.day, {
        ...preserved,
        costBreakdown:
          preserved.costBreakdown ??
          summarizeDayCost(preserved.ingredients, preserved.servings)
      });
    }
  }

  const lockedIds = new Set<string>();
  const lockedTitles = new Set<string>();
  const bogoUseCount = new Map<string, number>();
  const fridgeUseCount = new Map<string, number>();
  const proteinCount = new Map<string, number>();
  const dayProteinBySlot = new Map<number, string>();
  const dayCuisineBySlot = new Map<number, string>();
  const daysBySlot = new Map<DayOfWeek, DayRecipe>();

  DAYS_OF_WEEK.forEach((day, slotIndex) => {
    const preserved = preservedByDay.get(day);
    if (!preserved) return;
    daysBySlot.set(day, preserved);
    if (preserved.skipped) return;

    if (preserved.recipeId) lockedIds.add(preserved.recipeId);
    lockedTitles.add(normalizeText(preserved.title));

    const protein = inferProteinFromDay(preserved, allCatalog);
    dayProteinBySlot.set(slotIndex, protein);
    proteinCount.set(protein, (proteinCount.get(protein) ?? 0) + 1);

    const cuisine = inferCuisineFromDay(preserved, allCatalog);
    if (cuisine) dayCuisineBySlot.set(slotIndex, cuisine);

    for (const bogoId of getMatchedBogoIdsForDay(preserved, bogoPool)) {
      bogoUseCount.set(bogoId, (bogoUseCount.get(bogoId) ?? 0) + 1);
    }
    for (const fridgeName of preserved.fridgeItemsUsed ?? []) {
      const key = normalizeText(fridgeName);
      fridgeUseCount.set(key, (fridgeUseCount.get(key) ?? 0) + 1);
    }
  });

  const baseCandidates = strictEligible.filter(
    (r) => !lockedIds.has(r.id) && !lockedTitles.has(normalizeText(r.title))
  );
  const openSlotCount = DAYS_OF_WEEK.filter((d) => !daysBySlot.has(d)).length;
  const candidateRecipes =
    baseCandidates.length >= openSlotCount
      ? baseCandidates
      : allCatalog.filter(
          (r) => !lockedIds.has(r.id) && !lockedTitles.has(normalizeText(r.title))
        );

  const remaining = evaluateCatalog(
    candidateRecipes,
    bogoPool,
    input.preferences.fridgeItems ?? []
  );
  const estimatedCostByRecipe = new Map<string, number>();
  for (const entry of remaining) {
    estimatedCostByRecipe.set(
      entry.recipe.id,
      estimateCandidateMealCost(entry, input.preferences)
    );
  }
  const excludeIds = new Set(input.excludeRecipeIds ?? []);
  const excludeTitlesNorm = new Set(
    (input.excludeTitles ?? []).map((t) => normalizeText(t))
  );

  const isFreshAutoLeftover =
    (!input.preservedDays || input.preservedDays.length === 0) &&
    typeof input.preferences.cookNights === "number" &&
    input.preferences.cookNights < 7;
  const batchSourceDays = isFreshAutoLeftover
    ? new Set<DayOfWeek>(
        getAutoLeftoverPairs(input.preferences.cookNights!).map((p) => p.sourceDay)
      )
    : undefined;

  DAYS_OF_WEEK.forEach((day, slotIndex) => {
    if (daysBySlot.has(day) || remaining.length === 0) return;

    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i];
      const score = scoreCandidateForSlot({
        candidate,
        slotIndex,
        day,
        preferences: input.preferences,
        estimatedMealCost: estimatedCostByRecipe.get(candidate.recipe.id) ?? 0,
        bogoUseCount,
        fridgeUseCount,
        proteinCount,
        dayProteinBySlot,
        dayCuisineBySlot,
        excludeIds,
        excludeTitlesNorm,
        isCustom: customIds.has(candidate.recipe.id),
        variationSeed: input.variationSeed,
        batchSourceDays
      });
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    const [picked] = remaining.splice(bestIdx, 1);
    const built = buildDayRecipeFromCatalog(
      day,
      picked,
      input.preferences,
      customIds.has(picked.recipe.id)
    );
    daysBySlot.set(day, built);

    for (const bogoId of picked.matchedBogoIds) {
      bogoUseCount.set(bogoId, (bogoUseCount.get(bogoId) ?? 0) + 1);
    }
    for (const fridgeName of picked.matchedFridgeItems) {
      const key = normalizeText(fridgeName);
      fridgeUseCount.set(key, (fridgeUseCount.get(key) ?? 0) + 1);
    }
    const p = picked.recipe.primaryProtein;
    proteinCount.set(p, (proteinCount.get(p) ?? 0) + 1);
    dayProteinBySlot.set(slotIndex, p);
    dayCuisineBySlot.set(slotIndex, picked.recipe.cuisine);
  });

  const days = DAYS_OF_WEEK.map((day) => daysBySlot.get(day)!);
  const bogoRule = input.preferences.bogoRule ?? "true-bogo";

  const draftMenu: WeeklyMenu = {
    id: createId(),
    createdAt: new Date().toISOString(),
    zipCode: input.zipCode,
    validRange: input.validRange,
    bogoRule,
    generator: "local",
    summary: "",
    estimatedBogoCount: 0,
    days,
    costSummary: summarizeWeeklyCost(days),
    shoppingList: {
      bogo: [],
      filler: [],
      pantry: [],
      custom: []
    }
  };

  const rebuilt = rebuildWeeklyMenuDerivedState(draftMenu, input.bogoItems, { bogoRule });
  if (isFreshAutoLeftover) {
    return applyAutoLeftoverPlan(rebuilt, input.bogoItems, input.preferences.cookNights!, {
      bogoRule
    });
  }
  return rebuilt;
}

export function getSwapCandidatesForDay(input: {
  menu: WeeklyMenu;
  day: DayOfWeek;
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  includeRelaxed?: boolean;
}): SwapCandidate[] {
  const { bogoPool, allCatalog, customIds, strictEligible } = getEligibleRecipesAndPool(
    input.bogoItems,
    input.preferences
  );

  const targetIndex = DAYS_OF_WEEK.indexOf(input.day);
  const currentDay = input.menu.days.find((d) => d.day === input.day);
  const otherActiveDays = input.menu.days.filter(
    (d) => d.day !== input.day && !d.skipped
  );

  const disallowedIds = new Set<string>();
  const disallowedTitles = new Set<string>();
  const bogoUseCount = new Map<string, number>();
  const fridgeUseCount = new Map<string, number>();
  const proteinCount = new Map<string, number>();
  const dayProteinBySlot = new Map<number, string>();
  const dayCuisineBySlot = new Map<number, string>();

  for (const active of otherActiveDays) {
    if (active.recipeId) disallowedIds.add(active.recipeId);
    disallowedTitles.add(normalizeText(active.title));
    const slotIdx = DAYS_OF_WEEK.indexOf(active.day);
    const protein = inferProteinFromDay(active, allCatalog);
    proteinCount.set(protein, (proteinCount.get(protein) ?? 0) + 1);
    dayProteinBySlot.set(slotIdx, protein);
    const cuisine = inferCuisineFromDay(active, allCatalog);
    if (cuisine) dayCuisineBySlot.set(slotIdx, cuisine);
    for (const bogoId of getMatchedBogoIdsForDay(active, bogoPool)) {
      bogoUseCount.set(bogoId, (bogoUseCount.get(bogoId) ?? 0) + 1);
    }
    for (const fridgeName of active.fridgeItemsUsed ?? []) {
      const key = normalizeText(fridgeName);
      fridgeUseCount.set(key, (fridgeUseCount.get(key) ?? 0) + 1);
    }
  }

  if (currentDay && !currentDay.skipped) {
    if (currentDay.recipeId) disallowedIds.add(currentDay.recipeId);
    disallowedTitles.add(normalizeText(currentDay.title));
  }

  const strictIds = new Set(strictEligible.map((r) => r.id));
  const strictRecipes = strictEligible.filter(
    (r) => !disallowedIds.has(r.id) && !disallowedTitles.has(normalizeText(r.title))
  );

  const poolRecipes =
    input.includeRelaxed || strictRecipes.length < 6
      ? [
          ...strictRecipes,
          ...allCatalog.filter(
            (r) =>
              !strictIds.has(r.id) &&
              !disallowedIds.has(r.id) &&
              !disallowedTitles.has(normalizeText(r.title))
          )
        ]
      : strictRecipes;

  const evaluated = evaluateCatalog(
    poolRecipes,
    bogoPool,
    input.preferences.fridgeItems ?? []
  );
  const bogoById = new Map(bogoPool.map((item) => [item.id, item]));

  return evaluated
    .map((entry) => {
      const isCustom = customIds.has(entry.recipe.id);
      const builtRecipe = buildDayRecipeFromCatalog(
        input.day,
        entry,
        input.preferences,
        isCustom
      );
      const matchScore = scoreCandidateForSlot({
        candidate: entry,
        slotIndex: targetIndex,
        day: input.day,
        preferences: input.preferences,
        estimatedMealCost: builtRecipe.costBreakdown.estimatedCost,
        bogoUseCount,
        fridgeUseCount,
        proteinCount,
        dayProteinBySlot,
        dayCuisineBySlot,
        excludeIds: new Set(),
        excludeTitlesNorm: new Set(),
        isCustom
      });

      const reusedBogoNames = entry.matchedBogoIds
        .filter((id) => (bogoUseCount.get(id) ?? 0) === 1)
        .map((id) => bogoById.get(id)?.name)
        .filter((name): name is string => Boolean(name));

      return {
        recipe: builtRecipe,
        cuisine: entry.recipe.cuisine,
        primaryProtein: entry.recipe.primaryProtein,
        matchScore,
        reusedBogoNames,
        fridgeItemsUsed: entry.matchedFridgeItems,
        cookingMethods: entry.recipe.cookingMethods,
        matchesPreferences: doesRecipeMatchPreferences(entry.recipe, input.preferences),
        ...(isCustom ? { isCustom: true } : {})
      };
    })
    .sort((a, b) => {
      if (a.matchesPreferences !== b.matchesPreferences) {
        return Number(b.matchesPreferences) - Number(a.matchesPreferences);
      }
      return b.matchScore - a.matchScore;
    });
}

export function swapLocalMenuDay(input: {
  menu: WeeklyMenu;
  day: DayOfWeek;
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  excludeRecipeIds?: string[];
  excludeTitles?: string[];
}): { menu: WeeklyMenu; swappedDay: DayRecipe } {
  let candidates = getSwapCandidatesForDay({
    menu: input.menu,
    day: input.day,
    bogoItems: input.bogoItems,
    preferences: input.preferences,
    includeRelaxed: false
  });
  if (candidates.length === 0) {
    candidates = getSwapCandidatesForDay({
      menu: input.menu,
      day: input.day,
      bogoItems: input.bogoItems,
      preferences: input.preferences,
      includeRelaxed: true
    });
  }

  if (candidates.length === 0) {
    throw new Error(`No alternative recipes are available to swap for ${input.day}.`);
  }

  const excludeIds = new Set(input.excludeRecipeIds ?? []);
  const excludeTitlesNorm = new Set(
    (input.excludeTitles ?? []).map((t) => normalizeText(t))
  );

  const unseen = candidates.filter(
    (c) =>
      !(c.recipe.recipeId && excludeIds.has(c.recipe.recipeId)) &&
      !excludeTitlesNorm.has(normalizeText(c.recipe.title))
  );

  const chosen = (unseen.length > 0 ? unseen : candidates)[0].recipe;
  const menu = replaceDayRecipe(input.menu, input.day, chosen, input.bogoItems);
  const swappedDay = menu.days.find((d) => d.day === input.day) ?? chosen;

  return { menu, swappedDay };
}
