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

export interface BogoFetchResponse {
  zipCode?: string;
  storeName?: string;
  validRange?: string;
  source: BogoSource;
  notice?: string;
  items: BogoItem[];
}

export interface MealPlanPreferences {
  servings: number;
  dietaryTags: string[];
  maxPrepMinutes?: number;
  pantryStaples: string[];
}

export interface RecipeIngredient {
  name: string;
  amount: string;
  isBogo: boolean;
  isPantryStaple: boolean;
}

export interface DayRecipe {
  day: DayOfWeek;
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
}

export interface ShoppingListItem {
  name: string;
  quantity: string;
  aisle: ShoppingAisle;
  kind: "bogo" | "filler" | "pantry";
  usedInDays: DayOfWeek[];
  dealNote?: string;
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
  shoppingList: {
    bogo: ShoppingListItem[];
    filler: ShoppingListItem[];
    pantry: ShoppingListItem[];
  };
}

export interface GenerateMenuResponse {
  menu: WeeklyMenu;
  fallbackNotice?: string;
}

export interface HealthResponse {
  status: "ok";
  geminiAvailable: boolean;
  defaultModel: string;
}
