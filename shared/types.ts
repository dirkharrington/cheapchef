export type DayOfWeek =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

export const DAYS_OF_WEEK: DayOfWeek[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

export type BogoCategory =
  | "protein"
  | "produce"
  | "pantry"
  | "dairy"
  | "bakery"
  | "frozen"
  | "snacks"
  | "beverage"
  | "household"
  | "other";

export type ShoppingAisle =
  | "Produce"
  | "Meat & Seafood"
  | "Dairy & Eggs"
  | "Pantry & Pasta"
  | "Frozen"
  | "Bakery"
  | "Spices & Condiments"
  | "Other";

export type BogoSource = "flipp" | "manual" | "sample";

export interface BogoItem {
  id: string;
  name: string;
  description?: string;
  saleStory?: string;
  price?: number | null;
  priceText?: string;
  category: BogoCategory;
  isCookingIngredient: boolean;
  imageUrl?: string;
  validFrom?: string;
  validTo?: string;
  source: BogoSource;
  selected: boolean;
}

export interface PublixFlyerSummary {
  id: string;
  name: string;
  validRange?: string;
  isSneakPeek?: boolean;
}

export interface BogoFetchResponse {
  zipCode?: string;
  storeName?: string;
  validRange?: string;
  activeFlyerId?: string;
  availableFlyers?: PublixFlyerSummary[];
  source: BogoSource;
  notice?: string;
  items: BogoItem[];
}

export type PublixBogoRule = "true-bogo" | "half-price-singles";

export type CookingMethod =
  | "one-pot"
  | "sheet-pan"
  | "skillet"
  | "baked"
  | "slow-cooker"
  | "air-fryer"
  | "no-cook";

export const COOKING_METHODS: Array<{ id: CookingMethod; label: string }> = [
  { id: "one-pot", label: "One-Pot" },
  { id: "sheet-pan", label: "Sheet-Pan" },
  { id: "skillet", label: "Skillet" },
  { id: "baked", label: "Baked" },
  { id: "slow-cooker", label: "Slow-Cooker" },
  { id: "air-fryer", label: "Air-Fryer" },
  { id: "no-cook", label: "No-Cook" }
];

export interface NutritionEstimate {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface CustomRecipeIngredient {
  name: string;
  quantityNum: number;
  unit: string;
  aisle: ShoppingAisle;
  isPantryStaple: boolean;
}

export interface CustomRecipe {
  id: string;
  title: string;
  summary: string;
  cuisine: string;
  primaryProtein: string;
  baseServings: number;
  prepMinutes: number;
  cookMinutes: number;
  dietaryTags: string[];
  ingredients: CustomRecipeIngredient[];
  steps: string[];
  chefTip?: string;
  cookingMethods?: CookingMethod[];
  nutrition?: NutritionEstimate;
}

export type CookNightsPerWeek = 4 | 5 | 7;

export type NutritionGoal = "high-protein" | "light";

export const NUTRITION_GOALS: Array<{
  id: NutritionGoal;
  label: string;
  description: string;
}> = [
  {
    id: "high-protein",
    label: "High-Protein (35g+)",
    description: "At least 35g protein per serving"
  },
  {
    id: "light",
    label: "Light (≤550 kcal)",
    description: "550 calories or fewer per serving"
  }
];

export interface WeeklyPreset {
  id: string;
  name: string;
  servings?: number;
  cookNights?: CookNightsPerWeek;
  maxPrepMinutes?: number;
  dietaryTags: string[];
  cookingMethods: CookingMethod[];
  nutritionGoals: NutritionGoal[];
  weeklyBudget?: number;
  avoidLastWeekRepeats?: boolean;
  builtIn?: boolean;
}

export interface MealPlanPreferences {
  servings: number;
  dietaryTags: string[];
  maxPrepMinutes?: number;
  pantryStaples: string[];
  fridgeItems?: string[];
  cookingMethods?: CookingMethod[];
  cookNights?: number;
  nutritionGoals?: NutritionGoal[];
  mustUseBogoIds?: string[];
  avoidLastWeekRepeats?: boolean;
  excludedIngredients?: string[];
  weeklyBudget?: number;
  favoriteRecipeIds?: string[];
  hiddenRecipeIds?: string[];
  recipeRatings?: Record<string, number>;
  bogoRule?: PublixBogoRule;
  customRecipes?: CustomRecipe[];
}

export type PriceSource = "circular" | "estimated" | "pantry" | "fridge";

export type SkipReason = "leftovers" | "eating-out" | "skipped";

export interface RecipeIngredient {
  name: string;
  amount: string;
  isBogo: boolean;
  isPantryStaple: boolean;
  isFridgeItem?: boolean;
  regularCost: number;
  finalCost: number;
  bogoSavings: number;
  priceSource: PriceSource;
  aisle?: ShoppingAisle;
  bogoItemId?: string;
  bogoItemName?: string;
  baseAmount?: string;
  baseRegularCost?: number;
  baseFinalCost?: number;
  baseBogoSavings?: number;
}

export interface MealCostBreakdown {
  estimatedCost: number;
  regularCost: number;
  bogoSavings: number;
  costPerServing: number;
  hasEstimatedPrices: boolean;
}

export interface DayRecipe {
  day: DayOfWeek;
  recipeId?: string;
  title: string;
  summary: string;
  prepMinutes: number;
  cookMinutes: number;
  totalMinutes: number;
  servings: number;
  baseServings?: number;
  batchMultiplier?: number;
  leftoversFromDay?: DayOfWeek;
  fridgeItemsUsed?: string[];
  cookingMethods?: CookingMethod[];
  nutrition?: NutritionEstimate;
  bogoItemsUsed: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
  chefTip?: string;
  costBreakdown: MealCostBreakdown;
  locked?: boolean;
  cooked?: boolean;
  skipped?: boolean;
  skipReason?: SkipReason;
  isCustom?: boolean;
}

export interface SwapCandidate {
  recipe: DayRecipe;
  cuisine: string;
  primaryProtein: string;
  matchScore: number;
  reusedBogoNames: string[];
  fridgeItemsUsed?: string[];
  cookingMethods?: CookingMethod[];
  matchesPreferences: boolean;
  isCustom?: boolean;
}

export interface ShoppingListItem {
  name: string;
  quantity: string;
  aisle: ShoppingAisle;
  kind: "bogo" | "filler" | "pantry";
  usedInDays: DayOfWeek[];
  dealNote?: string;
  estimatedCost?: number;
  bogoSavings?: number;
}

export interface CustomShoppingItem {
  id: string;
  name: string;
  quantity: string;
  aisle: ShoppingAisle;
  estimatedCost?: number;
  isBogo?: boolean;
  dealNote?: string;
}

export interface WeeklyCostSummary {
  totalEstimatedCost: number;
  totalRegularCost: number;
  totalBogoSavings: number;
  averageCostPerMeal: number;
  averageCostPerServing: number;
}

export interface WeeklyMenu {
  id: string;
  createdAt: string;
  zipCode?: string;
  validRange?: string;
  bogoRule?: PublixBogoRule;
  generator: "gemini" | "local";
  modelUsed?: string;
  summary: string;
  estimatedBogoCount: number;
  days: DayRecipe[];
  costSummary: WeeklyCostSummary;
  couponSavings?: number;
  actualReceiptTotal?: number;
  shoppingList: {
    bogo: ShoppingListItem[];
    filler: ShoppingListItem[];
    pantry: ShoppingListItem[];
    custom?: CustomShoppingItem[];
  };
}

export interface GenerateMenuResponse {
  menu: WeeklyMenu;
  fallbackNotice?: string;
}

export interface SwapDayResponse {
  menu: WeeklyMenu;
  swappedDay: DayRecipe;
  fallbackNotice?: string;
}

export interface HealthResponse {
  status: "ok";
  geminiAvailable: boolean;
  appleNotesAvailable: boolean;
  defaultModel: string;
}
