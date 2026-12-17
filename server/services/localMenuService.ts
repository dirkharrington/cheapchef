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
        isPantryStaple: isPantry
      });

      return {
        name: displayName,
        amount,
        isBogo,
        isPantryStaple: isPantry,
        ...pricing
      };
    });

    const costBreakdown = summarizeDayCost(ingredients, input.preferences.servings);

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
      chefTip: recipe.chefTip,
      costBreakdown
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

  return {
    id: createId(),
    createdAt: new Date().toISOString(),
    zipCode: input.zipCode,
    validRange: input.validRange,
    generator: "local",
    summary: `Built a 7-night dinner menu for ${input.preferences.servings} using ${bogoList.length} Publix BOGO deals, keeping extra filler groceries down to ${fillerList.length} items.`,
    estimatedBogoCount: bogoList.length,
    days,
    costSummary: summarizeWeeklyCost(days),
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
