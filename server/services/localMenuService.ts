import {
  DAYS_OF_WEEK,
  type BogoItem,
  type CookingMethod,
  type CustomRecipe,
  type DayOfWeek,
  type DayRecipe,
  type MealPlanPreferences,
  type NutritionEstimate,
  type RecipeIngredient,
  type SwapCandidate,
  type WeeklyMenu
} from "../../shared/types.js";
import { RECIPE_CATALOG, type CatalogRecipe } from "../data/recipeCatalog.js";
import {
  countCatalogMatchesByBogo,
  customRecipeToCatalogRecipe,
  evaluateCatalog,
  formatMatchedIngredientName,
  formatScaledQuantity,
  getCombinedCatalog,
  isUserPantryStaple,
  matchesKeywordBoundary,
  normalizeText,
  type EvaluatedRecipe
} from "./bogoMatcher.js";
import {
  applyAutoLeftoverPlan,
  getAutoLeftoverPairs,
  rebuildWeeklyMenuDerivedState,
  replaceDayRecipe,
  resolveBogoItemForIngredient
} from "./menuEditorService.js";
import { matchesNutritionGoals } from "./nutritionService.js";
import {
  calculateIngredientPricing,
  summarizeDayCost,
  summarizeWeeklyCost
} from "./pricingService.js";

export { countCatalogMatchesByBogo, customRecipeToCatalogRecipe };

export interface CatalogExplorerEntry {
  id: string;
  title: string;
  summary: string;
  cuisine: string;
  primaryProtein: string;
  totalMinutes: number;
  dietaryTags: string[];
  cookingMethods: CookingMethod[];
  nutrition: NutritionEstimate;
  matchedBogoIds: string[];
  matchedBogoNames: string[];
  matchedFridgeItems: string[];
  matchScore: number;
  isCustom: boolean;
  preview: DayRecipe;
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

function inferProteinFromDay(day: DayRecipe, catalog: CatalogRecipe[] = RECIPE_CATALOG): string {
  if (day.recipeId) {
    const found = catalog.find((r) => r.id === day.recipeId);
    if (found) return found.primaryProtein;
  }
  const haystack = `${day.title} ${day.ingredients.map((i) => i.name).join(" ")}`.toLowerCase();
  if (/\bsalmon\b/.test(haystack)) return "salmon";
  if (/\bshrimp\b/.test(haystack)) return "shrimp";
  if (/\btilapia|cod|mahi|fish\b/.test(haystack)) return "fish";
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

export function buildDayRecipeFromCatalogId(
  day: DayOfWeek,
  recipeId: string,
  bogoItems: BogoItem[],
  preferences: MealPlanPreferences
): DayRecipe | null {
  const { bogoPool, allCatalog, customIds } = getEligibleRecipesAndPool(bogoItems, preferences);
  const target = allCatalog.find((r) => r.id === recipeId);
  if (!target) return null;
  const [evaluated] = evaluateCatalog([target], bogoPool, preferences.fridgeItems ?? []);
  return buildDayRecipeFromCatalog(day, evaluated, preferences, customIds.has(target.id));
}

export function getCatalogExplorerEntries(
  bogoItems: BogoItem[],
  preferences: MealPlanPreferences
): CatalogExplorerEntry[] {
  const { bogoPool, allCatalog, customIds } = getEligibleRecipesAndPool(bogoItems, preferences);
  const evaluated = evaluateCatalog(allCatalog, bogoPool, preferences.fridgeItems ?? []);

  return evaluated
    .map((entry) => {
      const isCustom = customIds.has(entry.recipe.id);
      const preview = buildDayRecipeFromCatalog("Monday", entry, preferences, isCustom);
      return {
        id: entry.recipe.id,
        title: entry.recipe.title,
        summary: entry.recipe.summary,
        cuisine: entry.recipe.cuisine,
        primaryProtein: entry.recipe.primaryProtein,
        totalMinutes: entry.recipe.prepMinutes + entry.recipe.cookMinutes,
        dietaryTags: entry.recipe.dietaryTags,
        cookingMethods: entry.recipe.cookingMethods,
        nutrition: entry.recipe.nutrition,
        matchedBogoIds: entry.matchedBogoIds,
        matchedBogoNames: entry.matchedBogoNames,
        matchedFridgeItems: entry.matchedFridgeItems,
        matchScore: entry.baseScore,
        isCustom,
        preview
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore || a.title.localeCompare(b.title));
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

  // Strongly prioritize starred Must-Use BOGO anchor deals until included at least once.
  const mustUseSet = new Set(preferences.mustUseBogoIds ?? []);
  if (mustUseSet.size > 0) {
    for (const bogoId of candidate.matchedBogoIds) {
      if (!mustUseSet.has(bogoId)) continue;
      const uses = bogoUseCount.get(bogoId) ?? 0;
      if (uses === 0) score += 45;
      else if (uses === 1 && preferences.bogoRule !== "half-price-singles") score += 6;
    }
  }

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

  // Favorite, hidden & family rating recipe preferences
  const favorites = preferences.favoriteRecipeIds ?? [];
  if (favorites.includes(candidate.recipe.id)) {
    score += 12;
  }
  const rating = preferences.recipeRatings?.[candidate.recipe.id];
  if (rating === 5) score += 16;
  else if (rating === 4) score += 8;
  else if (rating === 2) score -= 18;
  else if (rating === 1) score -= 45;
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

  // Strong soft penalty for previously shown unlocked meals when rerolling / avoiding repeats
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
