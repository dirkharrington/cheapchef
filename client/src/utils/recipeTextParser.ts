import type { CookingMethod, CustomRecipeIngredient } from "../../../shared/types";
import { inferIngredientAisle } from "../../../server/services/menuEditorService";
import { inferCookingMethodsFromText } from "../../../server/services/nutritionService";
import { parseSingleAmount } from "../../../server/services/quantityMath";

export interface ParsedCustomRecipeDraft {
  title: string;
  summary: string;
  cuisine: string;
  primaryProtein: string;
  baseServings: number;
  prepMinutes: number;
  cookMinutes: number;
  dietaryTags: string[];
  cookingMethods: CookingMethod[];
  ingredients: CustomRecipeIngredient[];
  steps: string[];
  chefTip?: string;
  warnings: string[];
}

const PANTRY_KEYWORDS =
  /\b(olive oil|vegetable oil|canola oil|cooking spray|salt|black pepper|peppercorns|garlic powder|onion powder|paprika|cumin|oregano|italian seasoning|chili powder|thyme|basil|soy sauce|vinegar|water)\b/i;

function parseIsoDurationMinutes(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined;
  const match = value.trim().match(/^PT(?:(\d+)H)?(?:(\d+)M)?$/i);
  if (!match) return undefined;
  const hours = match[1] ? Number(match[1]) : 0;
  const mins = match[2] ? Number(match[2]) : 0;
  const total = hours * 60 + mins;
  return total > 0 ? total : undefined;
}

function parseYieldServings(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 1) {
    return Math.min(12, Math.round(raw));
  }
  const text = Array.isArray(raw) ? String(raw[0] ?? "") : String(raw ?? "");
  const match = text.match(/(\d+)/);
  if (!match) return undefined;
  const n = Number(match[1]);
  return Number.isFinite(n) && n >= 1 ? Math.min(12, n) : undefined;
}

function detectProtein(text: string): string {
  const lower = text.toLowerCase();
  if (/\bsalmon\b/.test(lower)) return "salmon";
  if (/\bshrimp\b/.test(lower)) return "shrimp";
  if (/\bchicken\b/.test(lower)) return "chicken";
  if (/\bturkey\b/.test(lower)) return "turkey";
  if (/\bmeatball/.test(lower)) return "meatballs";
  if (/\bsausage|kielbasa\b/.test(lower)) return "sausage";
  if (/\bbeef|steak\b/.test(lower)) return "beef";
  if (/\bpork\b/.test(lower)) return "pork";
  return "vegetarian";
}

function detectDietaryTags(text: string, protein: string): string[] {
  const lower = text.toLowerCase();
  const tags: string[] = [];
  if (protein === "vegetarian") tags.push("vegetarian");
  if (!/\b(milk|cheese|mozzarella|cheddar|parmesan|butter|cream|alfredo|yogurt|sour cream)\b/.test(lower)) {
    tags.push("dairy-free");
  }
  if (!/\b(pasta|penne|spaghetti|linguine|fettuccine|flour|bread|sourdough|brioche|bun|tortilla|breadcrumbs|gnocchi)\b/.test(lower)) {
    tags.push("gluten-free");
  }
  return tags;
}

const KNOWN_UNITS = new Set([
  "lb", "lbs", "pound", "pounds",
  "oz", "ounce", "ounces",
  "cup", "cups",
  "tbsp", "tbsps", "tablespoon", "tablespoons",
  "tsp", "tsps", "teaspoon", "teaspoons",
  "clove", "cloves",
  "slice", "slices",
  "tortilla", "tortillas",
  "bun", "buns",
  "egg", "eggs",
  "can", "cans",
  "jar", "jars",
  "box", "boxes",
  "bag", "bags",
  "package", "packages",
  "pouch", "pouches",
  "carton", "cartons",
  "bunch", "bunches",
  "head", "heads",
  "large", "medium", "small", "whole"
]);

function parseIngredientLine(rawLine: string): CustomRecipeIngredient {
  const cleaned = rawLine
    .replace(/^[-*•·–—]\s*/, "")
    .replace(/^\d+[.)]\s+/, "")
    .trim();

  // Check leading pack pattern like "15 oz can black beans" or "24 oz jar marinara"
  const packPrefixMatch = cleaned.match(
    /^(?:(\d+)\s*[×x]\s*)?(\d+(?:\.\d+)?)\s*(oz|fl oz|lb|lbs)?\s*(jar|box|package|carton|can|bag|pouch)(?:e?s)?\s+(?:of\s+)?(.+)$/i
  );
  if (packPrefixMatch) {
    const count = packPrefixMatch[1] ? Number(packPrefixMatch[1]) : 1;
    const size = packPrefixMatch[2];
    const sizeUnit = packPrefixMatch[3] ? `${packPrefixMatch[3].toLowerCase()} ` : "";
    const container = packPrefixMatch[4].toLowerCase();
    const name = packPrefixMatch[5].trim();
    return {
      name,
      quantityNum: Math.max(0.1, count),
      unit: `${size} ${sizeUnit}${container}`.trim(),
      aisle: inferIngredientAisle(name),
      isPantryStaple: PANTRY_KEYWORDS.test(name)
    };
  }

  // Standard leading number + optional unit + name
  const match = cleaned.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s+(.+)$/);
  if (match) {
    const amountRaw = match[1];
    const rest = match[2].trim();
    const tokens = rest.split(/\s+/);
    const firstWord = tokens[0]?.toLowerCase().replace(/[.,]$/, "") ?? "";

    const parsedNum = parseSingleAmount(amountRaw);
    const qty = parsedNum.kind === "scalar" ? parsedNum.value : 1;

    if (KNOWN_UNITS.has(firstWord) && tokens.length >= 2) {
      let name = tokens.slice(1).join(" ").replace(/^of\s+/i, "").trim();
      const unitParsed = parseSingleAmount(`${amountRaw} ${firstWord}`);
      const unit = unitParsed.kind === "scalar" && unitParsed.unit ? unitParsed.unit : firstWord;
      if (!name) name = rest;
      return {
        name,
        quantityNum: Math.max(0.1, qty),
        unit,
        aisle: inferIngredientAisle(name),
        isPantryStaple: PANTRY_KEYWORDS.test(name)
      };
    }

    return {
      name: rest,
      quantityNum: Math.max(0.1, qty),
      unit: "unit",
      aisle: inferIngredientAisle(rest),
      isPantryStaple: PANTRY_KEYWORDS.test(rest)
    };
  }

  return {
    name: cleaned,
    quantityNum: 1,
    unit: "unit",
    aisle: inferIngredientAisle(cleaned),
    isPantryStaple: PANTRY_KEYWORDS.test(cleaned)
  };
}

function tryParseJsonLd(rawText: string): ParsedCustomRecipeDraft | null {
  const trimmed = rawText.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return null;

  try {
    const parsed = JSON.parse(trimmed);
    const candidates = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.["@graph"])
        ? parsed["@graph"]
        : [parsed];
    const recipeObj = candidates.find((item) => {
      if (!item || typeof item !== "object") return false;
      const typeVal = (item as Record<string, unknown>)["@type"];
      if (typeVal === "Recipe") return true;
      if (Array.isArray(typeVal) && typeVal.includes("Recipe")) return true;
      return Array.isArray((item as Record<string, unknown>).recipeIngredient);
    }) as Record<string, unknown> | undefined;

    if (!recipeObj) return null;

    const title = String(recipeObj.name ?? "Imported Recipe").trim().slice(0, 120);
    const summary = String(
      recipeObj.description ?? `Imported family recipe for ${title}.`
    )
      .trim()
      .slice(0, 320);

    const rawIngredients = Array.isArray(recipeObj.recipeIngredient)
      ? recipeObj.recipeIngredient.map((i) => String(i)).filter((s) => s.trim())
      : [];
    const ingredients = rawIngredients.slice(0, 30).map(parseIngredientLine);

    const rawInstructions = recipeObj.recipeInstructions;
    const steps: string[] = [];
    if (typeof rawInstructions === "string") {
      steps.push(
        ...rawInstructions
          .split(/\r?\n/)
          .map((s) => s.replace(/^\d+[.)]\s*/, "").trim())
          .filter(Boolean)
      );
    } else if (Array.isArray(rawInstructions)) {
      for (const entry of rawInstructions) {
        if (typeof entry === "string" && entry.trim()) {
          steps.push(entry.trim());
        } else if (entry && typeof entry === "object") {
          const text = String((entry as Record<string, unknown>).text ?? "").trim();
          if (text) steps.push(text);
        }
      }
    }

    const prepMinutes = parseIsoDurationMinutes(recipeObj.prepTime) ?? 10;
    const cookMinutes = parseIsoDurationMinutes(recipeObj.cookTime) ?? 20;
    const baseServings = parseYieldServings(recipeObj.recipeYield) ?? 4;
    const cuisineVal = Array.isArray(recipeObj.recipeCuisine)
      ? String(recipeObj.recipeCuisine[0] ?? "")
      : String(recipeObj.recipeCuisine ?? "");
    const combinedText = `${title} ${summary} ${ingredients.map((i) => i.name).join(" ")} ${steps.join(" ")}`;
    const primaryProtein = detectProtein(combinedText);
    const warnings: string[] = [];
    if (ingredients.length === 0) warnings.push("No ingredients found — add at least one row before saving.");
    if (steps.length === 0) warnings.push("No cooking steps found — add steps before saving.");

    return {
      title,
      summary,
      cuisine: cuisineVal.trim().slice(0, 40) || "American",
      primaryProtein,
      baseServings,
      prepMinutes,
      cookMinutes,
      dietaryTags: detectDietaryTags(combinedText, primaryProtein),
      cookingMethods: inferCookingMethodsFromText(combinedText),
      ingredients,
      steps: steps.slice(0, 20),
      warnings
    };
  } catch {
    return null;
  }
}

export function parsePastedRecipeText(rawText: string): ParsedCustomRecipeDraft {
  const jsonLdResult = tryParseJsonLd(rawText);
  if (jsonLdResult) return jsonLdResult;

  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let title = "";
  let baseServings = 4;
  let prepMinutes = 10;
  let cookMinutes = 20;
  let section: "meta" | "ingredients" | "steps" = "meta";
  const ingredientLines: string[] = [];
  const stepLines: string[] = [];
  const warnings: string[] = [];

  for (const line of lines) {
    if (/^(?:ingredients?|what you need)\s*:?\s*$/i.test(line)) {
      section = "ingredients";
      continue;
    }
    if (/^(?:steps?|instructions?|directions?|method|preparation)\s*:?\s*$/i.test(line)) {
      section = "steps";
      continue;
    }

    const servesMatch = line.match(/\b(?:serves?|servings?|yield)\s*:?\s*(\d+)/i);
    if (servesMatch && section === "meta") {
      baseServings = Math.max(1, Math.min(12, Number(servesMatch[1]) || 4));
      continue;
    }

    const prepMatch = line.match(/\bprep(?:\s*time)?\s*:?\s*(\d+)\s*(?:m|min|mins|minutes?)\b/i);
    const cookMatch = line.match(/\bcook(?:\s*time)?\s*:?\s*(\d+)\s*(?:m|min|mins|minutes?)\b/i);
    if ((prepMatch || cookMatch) && section === "meta") {
      if (prepMatch) prepMinutes = Math.min(240, Number(prepMatch[1]) || 10);
      if (cookMatch) cookMinutes = Math.min(600, Number(cookMatch[1]) || 20);
      continue;
    }

    if (section === "ingredients") {
      ingredientLines.push(line);
      continue;
    }

    if (section === "steps") {
      const cleanedStep = line.replace(/^\d+[.)]\s*/, "").replace(/^[-*•]\s*/, "").trim();
      if (cleanedStep) stepLines.push(cleanedStep);
      continue;
    }

    // Heuristic classification when headers are omitted
    if (!title && line.length <= 100 && !/^[-*•\d]/.test(line)) {
      title = line;
    } else if (/^[-*•]\s+/.test(line) || /^\d+(?:\.\d+|\/\d+)?\s+[a-z]/i.test(line)) {
      ingredientLines.push(line);
    } else if (/^\d+[.)]\s+/.test(line) || line.length > 48) {
      stepLines.push(line.replace(/^\d+[.)]\s*/, "").trim());
    } else {
      ingredientLines.push(line);
    }
  }

  const finalTitle = (title || "Pasted Recipe").slice(0, 120);
  const ingredients = ingredientLines.slice(0, 30).map(parseIngredientLine);
  const steps = stepLines.slice(0, 20);
  const combinedText = `${finalTitle} ${ingredients.map((i) => i.name).join(" ")} ${steps.join(" ")}`;
  const primaryProtein = detectProtein(combinedText);

  if (ingredients.length === 0) {
    warnings.push("Could not detect ingredients — add an 'Ingredients:' heading or paste one per line.");
  }
  if (steps.length === 0) {
    warnings.push("Could not detect cooking steps — add a 'Steps:' heading or numbered lines.");
  }

  const summary =
    ingredients.length > 0
      ? `Homemade ${finalTitle} with ${ingredients.slice(0, 3).map((i) => i.name).join(", ")}.`.slice(0, 320)
      : `Quick family recipe for ${finalTitle}.`.slice(0, 320);

  return {
    title: finalTitle,
    summary,
    cuisine: "American",
    primaryProtein,
    baseServings,
    prepMinutes,
    cookMinutes,
    dietaryTags: detectDietaryTags(combinedText, primaryProtein),
    cookingMethods: inferCookingMethodsFromText(combinedText),
    ingredients,
    steps,
    warnings
  };
}
