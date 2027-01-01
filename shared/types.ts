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

export interface MealPlanPreferences {
  servings: number;
  dietaryTags: string[];
  maxPrepMinutes?: number;
  pantryStaples: string[];
  excludedIngredients?: string[];
  weeklyBudget?: number;
  favoriteRecipeIds?: string[];
  hiddenRecipeIds?: string[];
}

export type PriceSource = "circular" | "estimated" | "pantry";

export type SkipReason = "leftovers" | "eating-out" | "skipped";

export interface RecipeIngredient {
  name: string;
  amount: string;
  isBogo: boolean;
  isPantryStaple: boolean;
  regularCost: number;
  finalCost: number;
  bogoSavings: number;
  priceSource: PriceSource;
  aisle?: ShoppingAisle;
  bogoItemId?: string;
  bogoItemName?: string;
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
  bogoItemsUsed: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
  chefTip?: string;
  costBreakdown: MealCostBreakdown;
  locked?: boolean;
  skipped?: boolean;
  skipReason?: SkipReason;
}

export interface SwapCandidate {
  recipe: DayRecipe;
  cuisine: string;
  primaryProtein: string;
  matchScore: number;
  reusedBogoNames: string[];
  matchesPreferences: boolean;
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
  generator: "gemini" | "local";
  modelUsed?: string;
  summary: string;
  estimatedBogoCount: number;
  days: DayRecipe[];
  costSummary: WeeklyCostSummary;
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
