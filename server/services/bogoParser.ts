import type { BogoCategory, BogoItem } from "../../shared/types.js";

const BOGO_POSITIVE_REGEX =
  /\b(bogo|b1g1|buy\s*(?:1|one)\s*,?\s*get\s*(?:1|one)(?:\s*free)?)\b/i;

const BOGO_NEGATIVE_REGEX =
  /\b(buy\s*(?:2|two|3|three)\s*get\s*(?:1|one)|50%\s*off|half\s*off|get\s*(?:1|one)\s*50%|save\s*\$?\d+(?:\.\d{2})?\s*on\s*(?:2|two))\b/i;

const HOUSEHOLD_KEYWORDS = [
  "detergent",
  "tide",
  "gain",
  "downy",
  "fabric softener",
  "paper towel",
  "bounty",
  "toilet paper",
  "charmin",
  "scott",
  "kleenex",
  "tissue",
  "trash bag",
  "hefty",
  "glad",
  "dish soap",
  "dawn",
  "cascade",
  "bleach",
  "lysol",
  "clorox",
  "cleaner",
  "sponge",
  "foil",
  "ziploc",
  "shampoo",
  "conditioner",
  "body wash",
  "toothpaste",
  "deodorant",
  "razor",
  "lotion",
  "vitamin",
  "supplement",
  "ibuprofen",
  "allergy",
  "cat litter",
  "dog food",
  "cat food",
  "pet treats",
  "diaper",
  "battery",
  "candle",
  "charcoal"
];

const BEVERAGE_KEYWORDS = [
  "coca-cola",
  "coke",
  "pepsi",
  "sprite",
  "dr pepper",
  "mountain dew",
  "soda",
  "seltzer",
  "sparkling water",
  "la croix",
  "gatorade",
  "powerade",
  "energy drink",
  "red bull",
  "monster",
  "k-cup",
  "coffee pods",
  "ground coffee",
  "tea bags",
  "lemonade",
  "fruit punch",
  "beer",
  "wine",
  "hard seltzer",
  "cocktail",
  "tequila",
  "vodka",
  "whiskey",
  "rum",
  "nectar",
  "juice"
];

const SNACK_DESSERT_KEYWORDS = [
  "potato chips",
  "tortilla chips",
  "doritos",
  "lays",
  "cheetos",
  "pringles",
  "pretzels",
  "popcorn",
  "cheez-it",
  "goldfish",
  "crackers",
  "oreo",
  "cookies",
  "cookie mix",
  "cake mix",
  "pound cake",
  "pie",
  "macaron",
  "marshmallow",
  "brownie",
  "candy",
  "chocolate bar",
  "gummy",
  "ice cream",
  "gelato",
  "sorbet",
  "popsicle",
  "frozen yogurt",
  "granola bar",
  "protein bar",
  "cereal",
  "snack sticks",
  "summer sausage",
  "dip mix",
  "buffalo-style chicken",
  "chicken breast dip",
  "sliders",
  "nuggets",
  "popcorn shrimp"
];

const PROTEIN_KEYWORDS = [
  "chicken",
  "turkey",
  "beef",
  "steak",
  "pork",
  "sausage",
  "bacon",
  "ham",
  "shrimp",
  "salmon",
  "tilapia",
  "cod",
  "tuna",
  "crab",
  "lobster",
  "scallop",
  "fish",
  "meatball",
  "tofu",
  "tempeh",
  "chorizo",
  "lamb",
  "ground chuck",
  "ground round",
  "roast"
];

const PRODUCE_KEYWORDS = [
  "spinach",
  "kale",
  "lettuce",
  "arugula",
  "greens",
  "salad",
  "broccoli",
  "cauliflower",
  "pepper",
  "tomato",
  "tomatoes",
  "mushroom",
  "onion",
  "garlic",
  "potato",
  "potatoes",
  "sweet potato",
  "carrot",
  "celery",
  "cucumber",
  "zucchini",
  "squash",
  "asparagus",
  "green bean",
  "corn",
  "avocado",
  "lemon",
  "lime",
  "apple",
  "berry",
  "berries",
  "strawberr",
  "blueberr",
  "cilantro",
  "basil",
  "cabbage",
  "brussels"
];

const DAIRY_KEYWORDS = [
  "cheese",
  "mozzarella",
  "cheddar",
  "parmesan",
  "feta",
  "ricotta",
  "cream cheese",
  "butter",
  "sour cream",
  "greek yogurt",
  "yogurt",
  "milk",
  "half & half",
  "heavy cream",
  "eggs",
  "egg"
];

const BAKERY_KEYWORDS = [
  "bread",
  "bun",
  "buns",
  "roll",
  "rolls",
  "baguette",
  "sourdough",
  "brioche",
  "ciabatta",
  "pita",
  "naan",
  "bagel",
  "english muffin",
  "croissant"
];

const FROZEN_COOKING_KEYWORDS = [
  "steamfresh",
  "frozen broccoli",
  "frozen peas",
  "frozen corn",
  "frozen spinach",
  "frozen vegetable",
  "frozen veggies",
  "edamame",
  "ravioli",
  "tortellini",
  "pierogi",
  "potsticker",
  "dumpling",
  "ore-ida",
  "french fries",
  "tater tots",
  "hash brown",
  "frozen potatoes",
  "meatball"
];

const PANTRY_PRIORITY_KEYWORDS = [
  "mashed potatoes",
  "idahoan",
  "instant potato",
  "scalloped potato",
  "au gratin",
  "peanut butter",
  "almond butter",
  "ketchup"
];

const PANTRY_KEYWORDS = [
  "pasta",
  "spaghetti",
  "penne",
  "rigatoni",
  "linguine",
  "fettuccine",
  "macaroni",
  "orzo",
  "gnocchi",
  "rice",
  "quinoa",
  "couscous",
  "beans",
  "chickpeas",
  "lentil",
  "marinara",
  "pasta sauce",
  "alfredo",
  "pesto",
  "tomato sauce",
  "diced tomatoes",
  "crushed tomatoes",
  "tomato paste",
  "broth",
  "stock",
  "tortilla",
  "taco shell",
  "salsa",
  "enchilada",
  "olive oil",
  "vegetable oil",
  "canola oil",
  "vinegar",
  "soy sauce",
  "teriyaki",
  "coconut milk",
  "curry",
  "bbq sauce",
  "barbecue sauce",
  "ketchup",
  "mustard",
  "mayo",
  "mayonnaise",
  "peanut butter",
  "flour",
  "sugar",
  "seasoning",
  "spice",
  "breadcrumbs",
  "panko"
];

function includesKeyword(haystack: string, keywords: string[]): boolean {
  return keywords.some((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}`, "i").test(haystack);
  });
}

export function isBogoText(text: string): boolean {
  if (!text || !text.trim()) return false;
  if (BOGO_NEGATIVE_REGEX.test(text)) return false;
  return BOGO_POSITIVE_REGEX.test(text);
}

export function classifyBogoItem(
  name: string,
  description = ""
): { category: BogoCategory; isCookingIngredient: boolean } {
  const combined = `${name} ${description}`.toLowerCase();

  if (includesKeyword(combined, HOUSEHOLD_KEYWORDS)) {
    return { category: "household", isCookingIngredient: false };
  }

  if (includesKeyword(combined, BEVERAGE_KEYWORDS)) {
    return { category: "beverage", isCookingIngredient: false };
  }

  if (includesKeyword(combined, SNACK_DESSERT_KEYWORDS)) {
    return { category: "snacks", isCookingIngredient: false };
  }

  if (includesKeyword(combined, FROZEN_COOKING_KEYWORDS)) {
    return { category: "frozen", isCookingIngredient: true };
  }

  if (includesKeyword(combined, PANTRY_PRIORITY_KEYWORDS)) {
    return { category: "pantry", isCookingIngredient: true };
  }

  if (includesKeyword(combined, PROTEIN_KEYWORDS)) {
    return { category: "protein", isCookingIngredient: true };
  }

  if (includesKeyword(combined, PRODUCE_KEYWORDS)) {
    return { category: "produce", isCookingIngredient: true };
  }

  if (includesKeyword(combined, DAIRY_KEYWORDS)) {
    return { category: "dairy", isCookingIngredient: true };
  }

  if (includesKeyword(combined, BAKERY_KEYWORDS)) {
    return { category: "bakery", isCookingIngredient: true };
  }

  if (includesKeyword(combined, PANTRY_KEYWORDS)) {
    return { category: "pantry", isCookingIngredient: true };
  }

  if (/\bfrozen\b/i.test(combined)) {
    return { category: "frozen", isCookingIngredient: false };
  }

  return { category: "other", isCookingIngredient: true };
}

export function normalizeItemKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugifyId(prefix: string, name: string, index: number): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${prefix}-${slug || "item"}-${index}`;
}

const BOILERPLATE_LINE_REGEX =
  /^(add to list|added to list|remove from list|view details|see details|buy\s*1\s*,?\s*get\s*1\s*(free)?|buy\s*one\s*,?\s*get\s*one(\s*free)?|bogo|b1g1|publix|weekly ad|valid\s+.*|limit\s+\d+.*|in[-\s]?store.*|online.*|clip coupon.*)$/i;

const PRICE_ONLY_LINE_REGEX =
  /^(save\s+up\s+to\s+)?\$?\d+(?:\.\d{2})?(?:\s*(?:each|ea|\/lb|per lb|or\s+\d+\s+for\s+\$\d+(?:\.\d{2})?))?$/i;

const SIZE_ONLY_LINE_REGEX =
  /^\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?\s*(?:oz|fl oz|lb|lbs|g|kg|ct|count|pk|pack|qt|gal|ml|l)\.?(\s+(?:bag|box|jar|can|pack|pkg|package|bottle|carton|tub|tray|pouch|roll|rolls))?$/i;

export function parsePastedBogos(rawText: string): BogoItem[] {
  const lines = rawText
    .split(/\r?\n|•/)
    .map((line) => line.trim())
    .filter(Boolean);

  const items: BogoItem[] = [];
  const seen = new Set<string>();

  for (const rawLine of lines) {
    // Support comma-separated single line if user pasted e.g. "Chicken breast, Marinara, Pasta"
    const subParts =
      lines.length === 1 && rawLine.includes(",") && !/buy\s*1\s*,\s*get\s*1/i.test(rawLine)
        ? rawLine.split(",").map((p) => p.trim()).filter(Boolean)
        : [rawLine];

    for (const part of subParts) {
      if (BOILERPLATE_LINE_REGEX.test(part)) continue;

      if (PRICE_ONLY_LINE_REGEX.test(part)) {
        const last = items[items.length - 1];
        if (last) {
          const match = part.match(/\$(\d+(?:\.\d{2})?)/);
          if (match) {
            last.price = Number(match[1]);
          }
          last.priceText = part.startsWith("BOGO") ? part : `BOGO · ${part}`;
        }
        continue;
      }

      if (SIZE_ONLY_LINE_REGEX.test(part)) {
        const last = items[items.length - 1];
        if (last && !last.description) {
          last.description = part;
        }
        continue;
      }

      // Extract trailing price/BOGO tag if inline
      let cleanName = part
        .replace(/\b(buy\s*1\s*,?\s*get\s*1(\s*free)?|buy\s*one\s*,?\s*get\s*one(\s*free)?|bogo|b1g1)\b/gi, "")
        .replace(/\s*[-–|·]\s*$/g, "")
        .trim();

      let extractedPrice: number | null = null;
      let priceText = "BOGO";

      const inlineSaveMatch = cleanName.match(/(?:save\s+up\s+to\s+)?\$(\d+(?:\.\d{2})?)/i);
      if (inlineSaveMatch) {
        extractedPrice = Number(inlineSaveMatch[1]);
        priceText = `BOGO · $${inlineSaveMatch[1]}`;
        cleanName = cleanName
          .replace(/(?:[-–|·]\s*)?(?:save\s+up\s+to\s+)?\$\d+(?:\.\d{2})?.*$/i, "")
          .trim();
      }

      cleanName = cleanName.replace(/^[-–*•\d.)\s]+/, "").trim();
      if (cleanName.length < 2) continue;

      const key = normalizeItemKey(cleanName);
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const { category, isCookingIngredient } = classifyBogoItem(cleanName);
      items.push({
        id: slugifyId("manual", cleanName, items.length + 1),
        name: cleanName,
        price: extractedPrice,
        priceText,
        saleStory: "Buy 1 Get 1 Free",
        category,
        isCookingIngredient,
        source: "manual",
        selected: isCookingIngredient
      });
    }
  }

  return items;
}
