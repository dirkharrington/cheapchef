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

export const MealPlanPreferencesSchema = z.object({
  servings: z.number().int().min(1).max(12).default(4),
  dietaryTags: z.array(z.string().min(1)).default([]),
  maxPrepMinutes: z.number().int().min(10).max(180).optional(),
  pantryStaples: z.array(z.string().min(1)).default([])
});

export const GenerateMenuRequestSchema = z.object({
  bogoItems: z.array(BogoItemSchema).min(1),
  preferences: MealPlanPreferencesSchema,
  zipCode: z.string().regex(/^\d{5}$/).optional(),
  validRange: z.string().optional(),
  mode: z.enum(["auto", "gemini", "local"]).optional().default("auto")
});

export const ParseBogosRequestSchema = z.object({
  rawText: z.string().trim().min(2, "Please paste at least one Publix BOGO item.")
});

export const PriceSourceSchema = z.enum(["circular", "estimated", "pantry"]);

export const RecipeIngredientSchema = z.object({
  name: z.string().min(1),
  amount: z.string().min(1),
  isBogo: z.boolean(),
  isPantryStaple: z.boolean(),
  regularCost: z.number().nonnegative(),
  finalCost: z.number().nonnegative(),
  bogoSavings: z.number().nonnegative(),
  priceSource: PriceSourceSchema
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
  title: z.string().min(1),
  summary: z.string().min(1),
  prepMinutes: z.number().int().nonnegative(),
  cookMinutes: z.number().int().nonnegative(),
  totalMinutes: z.number().int().nonnegative(),
  servings: z.number().int().min(1),
  bogoItemsUsed: z.array(z.string()),
  ingredients: z.array(RecipeIngredientSchema).min(1),
  steps: z.array(z.string().min(1)).min(1),
  chefTip: z.string().optional(),
  costBreakdown: MealCostBreakdownSchema.optional()
});

export const ShoppingListItemSchema = z.object({
  name: z.string().min(1),
  quantity: z.string().min(1),
  aisle: ShoppingAisleSchema,
  kind: z.enum(["bogo", "filler", "pantry"]),
  usedInDays: z.array(DayOfWeekSchema).min(1),
  dealNote: z.string().optional()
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

export const ExportAppleNotesRequestSchema = z.object({
  title: z.string().trim().min(1, "Note title is required.").max(200),
  htmlBody: z.string().trim().min(1, "Note body is required.").max(100000)
});
