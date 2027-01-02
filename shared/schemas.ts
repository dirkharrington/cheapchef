import { z } from "zod";

export const DayOfWeekSchema = z.enum([
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
]);

export const BogoCategorySchema = z.enum([
  "protein",
  "produce",
  "pantry",
  "dairy",
  "bakery",
  "frozen",
  "snacks",
  "beverage",
  "household",
  "other"
]);

export const ShoppingAisleSchema = z.enum([
  "Produce",
  "Meat & Seafood",
  "Dairy & Eggs",
  "Pantry & Pasta",
  "Frozen",
  "Bakery",
  "Spices & Condiments",
  "Other"
]);

export const BogoItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  saleStory: z.string().optional(),
  price: z.number().nullable().optional(),
  priceText: z.string().optional(),
  category: BogoCategorySchema,
  isCookingIngredient: z.boolean(),
  imageUrl: z.string().optional(),
  validFrom: z.string().optional(),
  validTo: z.string().optional(),
  source: z.enum(["flipp", "manual", "sample"]),
  selected: z.boolean()
});

export const PublixBogoRuleSchema = z.enum(["true-bogo", "half-price-singles"]);

export const CookingMethodSchema = z.enum([
  "one-pot",
  "sheet-pan",
  "skillet",
  "baked",
  "slow-cooker",
  "air-fryer",
  "no-cook"
]);

export const NutritionEstimateSchema = z.object({
  calories: z.number().nonnegative(),
  proteinG: z.number().nonnegative(),
  carbsG: z.number().nonnegative(),
  fatG: z.number().nonnegative()
});

export const CustomRecipeIngredientSchema = z.object({
  name: z.string().trim().min(1),
  quantityNum: z.number().positive(),
  unit: z.string().trim().min(1),
  aisle: ShoppingAisleSchema,
  isPantryStaple: z.boolean()
});

export const CustomRecipeSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(1).max(320),
  cuisine: z.string().trim().min(1).max(40),
  primaryProtein: z.string().trim().min(1).max(40),
  baseServings: z.number().int().min(1).max(12).default(4),
  prepMinutes: z.number().int().min(0).max(240),
  cookMinutes: z.number().int().min(0).max(600),
  dietaryTags: z.array(z.string().min(1)).default([]),
  ingredients: z.array(CustomRecipeIngredientSchema).min(1).max(30),
  steps: z.array(z.string().trim().min(1)).min(1).max(20),
  chefTip: z.string().trim().max(300).optional(),
  cookingMethods: z.array(CookingMethodSchema).optional(),
  nutrition: NutritionEstimateSchema.optional()
});

export const NutritionGoalSchema = z.enum(["high-protein", "light"]);

export const WeeklyPresetSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(40),
  servings: z.number().int().min(1).max(12).optional(),
  cookNights: z.union([z.literal(4), z.literal(5), z.literal(7)]).optional(),
  maxPrepMinutes: z.number().int().min(10).max(180).optional(),
  dietaryTags: z.array(z.string().min(1)).default([]),
  cookingMethods: z.array(CookingMethodSchema).default([]),
  nutritionGoals: z.array(NutritionGoalSchema).default([]),
  weeklyBudget: z.number().positive().max(1000).optional(),
  avoidLastWeekRepeats: z.boolean().optional(),
  builtIn: z.boolean().optional()
});

export const MealPlanPreferencesSchema = z.object({
  servings: z.number().int().min(1).max(12).default(4),
  dietaryTags: z.array(z.string().min(1)).default([]),
  maxPrepMinutes: z.number().int().min(10).max(180).optional(),
  pantryStaples: z.array(z.string().min(1)).default([]),
  fridgeItems: z.array(z.string().min(1)).max(25).optional().default([]),
  cookingMethods: z.array(CookingMethodSchema).optional().default([]),
  cookNights: z.number().int().min(4).max(7).optional(),
  nutritionGoals: z.array(NutritionGoalSchema).optional().default([]),
  mustUseBogoIds: z.array(z.string().min(1)).max(20).optional().default([]),
  avoidLastWeekRepeats: z.boolean().optional().default(false),
  excludedIngredients: z.array(z.string().min(1)).optional().default([]),
  weeklyBudget: z.number().positive().max(1000).optional(),
  favoriteRecipeIds: z.array(z.string().min(1)).optional().default([]),
  hiddenRecipeIds: z.array(z.string().min(1)).optional().default([]),
  recipeRatings: z
    .record(z.string().min(1), z.number().int().min(1).max(5))
    .refine((r) => Object.keys(r).length <= 200, "Maximum 200 recipe ratings")
    .optional(),
  bogoRule: PublixBogoRuleSchema.optional(),
  customRecipes: z.array(CustomRecipeSchema).max(50).optional().default([])
});

export const PriceSourceSchema = z.enum(["circular", "estimated", "pantry", "fridge"]);

export const SkipReasonSchema = z.enum(["leftovers", "eating-out", "skipped"]);

export const RecipeIngredientSchema = z.object({
  name: z.string().min(1),
  amount: z.string().min(1),
  isBogo: z.boolean(),
  isPantryStaple: z.boolean(),
  isFridgeItem: z.boolean().optional(),
  regularCost: z.number().nonnegative(),
  finalCost: z.number().nonnegative(),
  bogoSavings: z.number().nonnegative(),
  priceSource: PriceSourceSchema,
  aisle: ShoppingAisleSchema.optional(),
  bogoItemId: z.string().min(1).optional(),
  bogoItemName: z.string().min(1).optional(),
  baseAmount: z.string().min(1).optional(),
  baseRegularCost: z.number().nonnegative().optional(),
  baseFinalCost: z.number().nonnegative().optional(),
  baseBogoSavings: z.number().nonnegative().optional()
});

export const MealCostBreakdownSchema = z.object({
  estimatedCost: z.number().nonnegative(),
  regularCost: z.number().nonnegative(),
  bogoSavings: z.number().nonnegative(),
  costPerServing: z.number().nonnegative(),
  hasEstimatedPrices: z.boolean()
});

export const DayRecipeSchema = z.object({
  day: DayOfWeekSchema,
  recipeId: z.string().min(1).optional(),
  title: z.string().min(1),
  summary: z.string().min(1),
  prepMinutes: z.number().int().nonnegative(),
  cookMinutes: z.number().int().nonnegative(),
  totalMinutes: z.number().int().nonnegative(),
  servings: z.number().int().min(1),
  baseServings: z.number().int().min(1).optional(),
  batchMultiplier: z.number().int().min(1).max(7).optional(),
  leftoversFromDay: DayOfWeekSchema.optional(),
  fridgeItemsUsed: z.array(z.string()).optional(),
  cookingMethods: z.array(CookingMethodSchema).optional(),
  nutrition: NutritionEstimateSchema.optional(),
  bogoItemsUsed: z.array(z.string()),
  ingredients: z.array(RecipeIngredientSchema).min(1),
  steps: z.array(z.string().min(1)).min(1),
  chefTip: z.string().optional(),
  costBreakdown: MealCostBreakdownSchema.optional(),
  locked: z.boolean().optional(),
  cooked: z.boolean().optional(),
  skipped: z.boolean().optional(),
  skipReason: SkipReasonSchema.optional(),
  isCustom: z.boolean().optional()
});

export const ShoppingListItemSchema = z.object({
  name: z.string().min(1),
  quantity: z.string().min(1),
  aisle: ShoppingAisleSchema,
  kind: z.enum(["bogo", "filler", "pantry"]),
  usedInDays: z.array(DayOfWeekSchema).min(1),
  dealNote: z.string().optional(),
  estimatedCost: z.number().nonnegative().optional(),
  bogoSavings: z.number().nonnegative().optional()
});

export const CustomShoppingItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  quantity: z.string().min(1),
  aisle: ShoppingAisleSchema,
  estimatedCost: z.number().nonnegative().optional(),
  isBogo: z.boolean().optional(),
  dealNote: z.string().optional()
});

export const WeeklyCostSummarySchema = z.object({
  totalEstimatedCost: z.number().nonnegative(),
  totalRegularCost: z.number().nonnegative(),
  totalBogoSavings: z.number().nonnegative(),
  averageCostPerMeal: z.number().nonnegative(),
  averageCostPerServing: z.number().nonnegative()
});

export const WeeklyMenuOutputSchema = z.object({
  summary: z.string().min(1),
  days: z.array(DayRecipeSchema).length(7),
  shoppingList: z.object({
    bogo: z.array(ShoppingListItemSchema),
    filler: z.array(ShoppingListItemSchema),
    pantry: z.array(ShoppingListItemSchema)
  })
});

export const WeeklyMenuSchema = z.object({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  zipCode: z.string().optional(),
  validRange: z.string().optional(),
  bogoRule: PublixBogoRuleSchema.optional(),
  generator: z.enum(["gemini", "local"]),
  modelUsed: z.string().optional(),
  summary: z.string().min(1),
  estimatedBogoCount: z.number().int().nonnegative(),
  days: z.array(DayRecipeSchema.extend({ costBreakdown: MealCostBreakdownSchema })).length(7),
  costSummary: WeeklyCostSummarySchema,
  couponSavings: z.number().nonnegative().max(2000).optional(),
  actualReceiptTotal: z.number().nonnegative().max(2000).optional(),
  shoppingList: z.object({
    bogo: z.array(ShoppingListItemSchema),
    filler: z.array(ShoppingListItemSchema),
    pantry: z.array(ShoppingListItemSchema),
    custom: z.array(CustomShoppingItemSchema).optional().default([])
  })
});

export const ProfileBackupSchema = z.object({
  schemaVersion: z.literal(1),
  app: z.literal("cheapchef"),
  exportedAt: z.string().min(1),
  data: z.object({
    zipCode: z.string().optional(),
    bogoRulePinned: z.boolean().optional(),
    preferences: MealPlanPreferencesSchema.partial().optional(),
    aisleOrder: z.array(ShoppingAisleSchema).optional(),
    customRecipes: z.array(CustomRecipeSchema).max(50).optional(),
    savedMenus: z.array(WeeklyMenuSchema).max(20).optional(),
    activeMenu: WeeklyMenuSchema.nullable().optional(),
    themeOverride: z.enum(["light", "dark"]).nullable().optional(),
    recipeNotes: z.record(z.string(), z.string().max(500)).optional(),
    recipeRatings: z
      .record(z.string().min(1), z.number().int().min(1).max(5))
      .refine((r) => Object.keys(r).length <= 200, "Maximum 200 recipe ratings")
      .optional(),
    cookedRecipeIds: z.array(z.string().min(1)).max(200).optional(),
    savedPresets: z.array(WeeklyPresetSchema).max(5).optional()
  })
});

export const GenerateMenuRequestSchema = z.object({
  bogoItems: z.array(BogoItemSchema).min(1),
  preferences: MealPlanPreferencesSchema,
  zipCode: z.string().regex(/^\d{5}$/).optional(),
  validRange: z.string().optional(),
  mode: z.enum(["auto", "gemini", "local"]).optional().default("auto"),
  preservedDays: z.array(DayRecipeSchema).optional().default([]),
  excludeRecipeIds: z.array(z.string()).optional().default([]),
  excludeTitles: z.array(z.string()).optional().default([]),
  variationSeed: z.number().int().optional()
});

export const SwapDayRequestSchema = z.object({
  menu: WeeklyMenuSchema,
  day: DayOfWeekSchema,
  bogoItems: z.array(BogoItemSchema).min(1),
  preferences: MealPlanPreferencesSchema,
  excludeRecipeIds: z.array(z.string()).optional().default([]),
  excludeTitles: z.array(z.string()).optional().default([]),
  mode: z.enum(["auto", "gemini", "local"]).optional().default("auto")
});

export const ParseBogosRequestSchema = z.object({
  rawText: z.string().trim().min(2, "Please paste at least one Publix BOGO item.")
});

export const ExportAppleNotesRequestSchema = z.object({
  title: z.string().trim().min(1, "Note title is required.").max(200),
  htmlBody: z.string().trim().min(1, "Note body is required.").max(100000)
});
