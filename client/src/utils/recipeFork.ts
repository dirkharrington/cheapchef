import type { CustomRecipe, CustomRecipeIngredient, DayRecipe } from "../../../shared/types";
import { inferIngredientAisle } from "../../../server/services/menuEditorService";
import { parseSingleAmount } from "../../../server/services/quantityMath";

export function getRecipeNoteKey(recipe: Pick<DayRecipe, "recipeId" | "title">): string {
  const id = recipe.recipeId?.trim();
  if (id) return id;
  const slug = recipe.title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `title:${slug || "dinner"}`;
}

function inferPrimaryProtein(recipe: DayRecipe): string {
  const text = `${recipe.title} ${recipe.ingredients.map((i) => i.name).join(" ")}`.toLowerCase();
  if (/\bchicken\b/.test(text)) return "chicken";
  if (/\bturkey\b/.test(text)) return "turkey";
  if (/\bsalmon\b/.test(text)) return "salmon";
  if (/\bshrimp\b/.test(text)) return "shrimp";
  if (/\bsausage|kielbasa\b/.test(text)) return "sausage";
  if (/\bbeef|steak\b/.test(text)) return "beef";
  if (/\bpork\b/.test(text)) return "pork";
  return "vegetarian";
}

export function dayRecipeToCustomDraft(recipe: DayRecipe): Omit<CustomRecipe, "id"> {
  const baseServings = Math.max(1, Math.min(12, recipe.baseServings ?? recipe.servings ?? 4));
  const title = recipe.title.endsWith("(My Version)")
    ? recipe.title
    : recipe.isCustom
      ? recipe.title
      : `${recipe.title} (My Version)`;

  const ingredients: CustomRecipeIngredient[] = recipe.ingredients.map((ing) => {
    const rawAmount = ing.baseAmount ?? ing.amount;
    const parsed = parseSingleAmount(rawAmount);
    let quantityNum = 1;
    let unit = "unit";
    if (parsed.kind === "scalar") {
      quantityNum = parsed.value > 0 ? parsed.value : 1;
      unit = parsed.unit || "unit";
    } else if (parsed.kind === "pack") {
      quantityNum = parsed.count > 0 ? parsed.count : 1;
      unit = parsed.baseLabel || "pack";
    } else {
      unit = rawAmount.trim() || "to taste";
    }

    return {
      name: ing.name,
      quantityNum: Number(quantityNum.toFixed(2)),
      unit,
      aisle: ing.aisle ?? inferIngredientAisle(ing.name),
      isPantryStaple: Boolean(ing.isPantryStaple)
    };
  });

  return {
    title: title.slice(0, 120),
    summary: recipe.summary.slice(0, 320),
    cuisine: "Homemade",
    primaryProtein: inferPrimaryProtein(recipe),
    baseServings,
    prepMinutes: Math.max(0, recipe.prepMinutes),
    cookMinutes: Math.max(0, recipe.cookMinutes),
    dietaryTags: [],
    cookingMethods: recipe.cookingMethods ? [...recipe.cookingMethods] : undefined,
    nutrition: recipe.nutrition ? { ...recipe.nutrition } : undefined,
    ingredients: ingredients.slice(0, 30),
    steps: recipe.steps.slice(0, 20),
    chefTip: recipe.chefTip?.slice(0, 300)
  };
}
