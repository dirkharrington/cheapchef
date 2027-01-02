export type SubstitutionTag = "dairy-free" | "gluten-free" | "vegetarian" | "pantry";

export interface IngredientSubstitution {
  substitute: string;
  ratio: string;
  note: string;
  tags?: SubstitutionTag[];
}

interface SubstitutionRule {
  pattern: RegExp;
  exclude?: RegExp;
  options: IngredientSubstitution[];
}

const SUBSTITUTION_RULES: SubstitutionRule[] = [
  {
    pattern: /\b(?:heavy\s+cream|whipping\s+cream)\b/i,
    options: [
      { substitute: "Half-and-half + melted butter", ratio: "1:1 (⅞ cup + ⅛ cup)", note: "Rich texture for pan sauces and pastas." },
      { substitute: "Full-fat canned coconut milk", ratio: "1:1", note: "Creamy dairy-free finish for curries and soups.", tags: ["dairy-free"] },
      { substitute: "Evaporated milk", ratio: "1:1", note: "Lighter body without splitting when simmered.", tags: ["pantry"] }
    ]
  },
  {
    pattern: /\bsour\s+cream\b/i,
    options: [
      { substitute: "Plain Greek yogurt", ratio: "1:1", note: "Same tang with extra protein and less fat." },
      { substitute: "Cottage cheese (blended smooth)", ratio: "1:1", note: "Adds creamy body in baked dishes and dips." }
    ]
  },
  {
    pattern: /\bcottage\s+cheese\b/i,
    options: [
      { substitute: "Part-skim ricotta cheese", ratio: "1:1", note: "Classic mild Italian swap for baked pastas." },
      { substitute: "Plain Greek yogurt", ratio: "¾ cup per 1 cup", note: "Keeps sauces tangy and protein-rich." }
    ]
  },
  {
    pattern: /\bcream\s+cheese\b/i,
    options: [
      { substitute: "Neufchâtel or Greek yogurt + butter", ratio: "1:1", note: "Lighter melt for creamy skillets." },
      { substitute: "Mascarpone or ricotta", ratio: "1:1", note: "Slightly sweeter, silky pasta finish." }
    ]
  },
  {
    pattern: /\b(?:butter|kerrygold)\b/i,
    exclude: /\b(?:peanut\s+butter|almond\s+butter|cashew\s+butter|apple\s+butter|butternut)\b/i,
    options: [
      { substitute: "Extra-virgin olive oil", ratio: "¾ tbsp per 1 tbsp", note: "Great for sautéing and roasting.", tags: ["dairy-free", "pantry"] },
      { substitute: "Plant-based butter", ratio: "1:1", note: "Best swap for finishing sauces or garlic bread.", tags: ["dairy-free"] }
    ]
  },
  {
    pattern: /\bparmesan\b/i,
    options: [
      { substitute: "Pecorino Romano or Asiago", ratio: "1:1", note: "Slightly sharper salty bite." },
      { substitute: "Nutritional yeast", ratio: "2 tbsp per ¼ cup", note: "Savory dairy-free umami sprinkle.", tags: ["dairy-free", "vegetarian"] }
    ]
  },
  {
    pattern: /\bfeta\b/i,
    options: [
      { substitute: "Crumbled goat cheese (chèvre)", ratio: "1:1", note: "Creamier tang over bowls and salads." },
      { substitute: "Queso fresco", ratio: "1:1", note: "Mild crumbly texture for wraps and grain bowls." }
    ]
  },
  {
    pattern: /\bmozzarella\b/i,
    options: [
      { substitute: "Provolone or Monterey Jack", ratio: "1:1", note: "Melts evenly with mild stretch." },
      { substitute: "White cheddar", ratio: "1:1", note: "Adds sharper flavor for baked dishes." }
    ]
  },
  {
    pattern: /\bcheddar\b/i,
    options: [
      { substitute: "Colby Jack or Monterey Jack", ratio: "1:1", note: "Smooth melt for tacos, chili, and quesadillas." },
      { substitute: "Gouda or Swiss", ratio: "1:1", note: "Nutty richness over potatoes and bowls." }
    ]
  },
  {
    pattern: /\b(?:chicken\s+broth|chicken\s+stock)\b/i,
    options: [
      { substitute: "Vegetable broth", ratio: "1:1", note: "Keeps soups and grains light and meatless.", tags: ["vegetarian", "pantry"] },
      { substitute: "Water + 1 tsp bouillon per cup", ratio: "1:1", note: "Fast pantry backup with bold seasoning.", tags: ["pantry"] }
    ]
  },
  {
    pattern: /\b(?:vegetable\s+broth|beef\s+broth|broth|stock)\b/i,
    exclude: /\b(?:chicken\s+broth|chicken\s+stock)\b/i,
    options: [
      { substitute: "Water + bouillon cube or paste", ratio: "1 cup + 1 tsp", note: "Zero-waste pantry staple.", tags: ["pantry"] },
      { substitute: "Miso paste + hot water", ratio: "1 tbsp per cup", note: "Deep savory depth for Asian or bean dishes.", tags: ["vegetarian", "pantry"] }
    ]
  },
  {
    pattern: /\b(?:soy\s+sauce|teriyaki)\b/i,
    options: [
      { substitute: "Tamari (gluten-free)", ratio: "1:1", note: "Richer umami without wheat.", tags: ["gluten-free", "dairy-free"] },
      { substitute: "Coconut aminos", ratio: "1:1 (+ pinch salt)", note: "Slightly sweeter, soy- and gluten-free.", tags: ["gluten-free", "dairy-free"] }
    ]
  },
  {
    pattern: /\b(?:marinara|pasta\s+sauce|tomato\s+sauce)\b/i,
    options: [
      { substitute: "Crushed tomatoes + garlic & oregano", ratio: "1:1", note: "Simmer 8 minutes for fresh homemade flavor.", tags: ["pantry"] },
      { substitute: "Fire-roasted diced tomatoes (blended)", ratio: "1:1", note: "Smoky quick substitute from the pantry.", tags: ["pantry"] }
    ]
  },
  {
    pattern: /\balfredo\b/i,
    options: [
      { substitute: "Cream cheese + milk + Parmesan", ratio: "4 oz + ¾ cup + ½ cup", note: "Stovetop cream sauce in 5 minutes." },
      { substitute: "Blended cottage cheese + garlic + Parmesan", ratio: "1:1", note: "High-protein lighter twist." }
    ]
  },
  {
    pattern: /\b(?:salsa|picante)\b/i,
    options: [
      { substitute: "Rotel (diced tomatoes & green chilies)", ratio: "1:1", note: "Great for slow-cooker bowls and tacos.", tags: ["pantry"] },
      { substitute: "Diced fresh tomatoes + lime + cumin", ratio: "1:1", note: "Bright pico-style finish.", tags: ["gluten-free", "dairy-free"] }
    ]
  },
  {
    pattern: /\b(?:penne|rigatoni|spaghetti|linguine|fettuccine|pasta)\b/i,
    exclude: /\bpasta\s+sauce\b/i,
    options: [
      { substitute: "Chickpea or lentil pasta", ratio: "1:1", note: "Boosts protein and makes the dish gluten-free.", tags: ["gluten-free", "vegetarian"] },
      { substitute: "Any short pasta (rotini, shells, elbows)", ratio: "1:1", note: "Match cook time on package directions.", tags: ["pantry"] }
    ]
  },
  {
    pattern: /\bgnocchi\b/i,
    options: [
      { substitute: "Small pasta shells or rigatoni", ratio: "1:1", note: "Boil separately if pan-searing recipe." },
      { substitute: "Diced roasted baby potatoes", ratio: "1½ lbs per 16 oz", note: "Hearty gluten-free comfort base.", tags: ["gluten-free"] }
    ]
  },
  {
    pattern: /\b(?:jasmine\s+rice|white\s+rice|brown\s+rice|\brice)\b/i,
    exclude: /\b(?:rice\s+vinegar|rice\s+noodle)\b/i,
    options: [
      { substitute: "Quinoa", ratio: "1:1 dry (2:1 water)", note: "Extra plant protein and nutty texture.", tags: ["gluten-free", "vegetarian"] },
      { substitute: "Microwave cauliflower rice", ratio: "1½ cups per cup", note: "Light low-carb swap ready in 4 minutes.", tags: ["gluten-free", "dairy-free"] },
      { substitute: "Farro or couscous", ratio: "1:1 cooked", note: "Fast chewy grain alternative.", tags: ["vegetarian"] }
    ]
  },
  {
    pattern: /\btortillas?\b/i,
    options: [
      { substitute: "Corn tortillas (warmed)", ratio: "2 small per 1 large", note: "Naturally gluten-free taco option.", tags: ["gluten-free"] },
      { substitute: "Pita bread or flatbread", ratio: "1:1", note: "Sturdy base for Mediterranean wraps." },
      { substitute: "Crisp romaine or butter lettuce cups", ratio: "2 leaves per wrap", note: "Fresh low-carb crunch.", tags: ["gluten-free", "dairy-free"] }
    ]
  },
  {
    pattern: /\b(?:chicken\s+breast|chicken\s+thigh|rotisserie|cooked\s+chicken|\bchicken)\b/i,
    exclude: /\b(?:chicken\s+broth|chicken\s+stock|chicken\s+bouillon)\b/i,
    options: [
      { substitute: "Boneless skinless turkey tenderloin", ratio: "1:1", note: "Lean protein with identical cook time.", tags: ["gluten-free", "dairy-free"] },
      { substitute: "Extra-firm tofu (pressed & seared)", ratio: "14 oz per 1 lb", note: "Easy plant-based protein swap.", tags: ["vegetarian", "gluten-free", "dairy-free"] },
      { substitute: "Chickpeas or white beans", ratio: "2 cans per 1 lb", note: "Budget pantry swap for bowls and stews.", tags: ["vegetarian", "pantry"] }
    ]
  },
  {
    pattern: /\b(?:ground\s+turkey|ground\s+beef|\bbeef\b|\bsteak)\b/i,
    exclude: /\b(?:beef\s+broth|beef\s+stock)\b/i,
    options: [
      { substitute: "Lean ground turkey or ground chicken", ratio: "1:1", note: "Lighter swap that absorbs taco/Asian sauces cleanly.", tags: ["gluten-free", "dairy-free"] },
      { substitute: "Brown lentils (cooked)", ratio: "2½ cups per 1 lb", note: "Hearty meatless crumble for chili, tacos, or bowls.", tags: ["vegetarian", "pantry"] }
    ]
  },
  {
    pattern: /\b(?:sausage|kielbasa)\b/i,
    options: [
      { substitute: "Turkey or chicken Italian sausage", ratio: "1:1", note: "Lower fat with identical seasoning." },
      { substitute: "Plant-based sausage links", ratio: "1:1", note: "Easy vegetarian swap in skillets and bakes.", tags: ["vegetarian"] }
    ]
  },
  {
    pattern: /\b(?:tilapia|cod|mahi|white\s+fish|halibut|snapper|salmon|\btuna)\b/i,
    options: [
      { substitute: "Peeled large shrimp", ratio: "1:1", note: "Cooks even faster in skillets or air fryer.", tags: ["gluten-free", "dairy-free"] },
      { substitute: "Other firm white fish (cod, pollock, snapper)", ratio: "1:1", note: "Swap freely based on this week's Publix BOGO.", tags: ["gluten-free", "dairy-free"] }
    ]
  },
  {
    pattern: /\bshrimp\b/i,
    options: [
      { substitute: "Flaky cod or tilapia (cubed)", ratio: "1:1", note: "Roasts or sautés in 5–7 minutes.", tags: ["gluten-free", "dairy-free"] },
      { substitute: "Thinly sliced chicken breast", ratio: "1:1", note: "Cook an extra 2–3 minutes until 165°F.", tags: ["gluten-free", "dairy-free"] }
    ]
  },
  {
    pattern: /\btofu\b/i,
    options: [
      { substitute: "Shelled edamame or chickpeas", ratio: "2 cups per 14 oz", note: "No pressing needed for quick stir-fries.", tags: ["vegetarian", "gluten-free"] },
      { substitute: "Tempeh (steamed & cubed)", ratio: "1:1", note: "Firmer texture with slightly higher protein.", tags: ["vegetarian", "dairy-free"] }
    ]
  },
  {
    pattern: /\b(?:baby\s+spinach|\bspinach\b|arugula|kale)\b/i,
    options: [
      { substitute: "Frozen chopped spinach (thawed & squeezed)", ratio: "10 oz per 5 oz fresh", note: "Budget staple for pastas, bakes, and soups.", tags: ["pantry", "vegetarian"] },
      { substitute: "Kale or Swiss chard (stemmed)", ratio: "1:1", note: "Sauté 2 extra minutes to soften.", tags: ["vegetarian", "gluten-free"] }
    ]
  },
  {
    pattern: /\b(?:broccoli|green\s+beans?)\b/i,
    options: [
      { substitute: "Frozen steamable florets/cut beans", ratio: "1:1 by weight", note: "Saves chopping time with identical nutrition.", tags: ["pantry", "vegetarian"] },
      { substitute: "Zucchini or asparagus", ratio: "1:1", note: "Roast slightly shorter so veggies stay crisp.", tags: ["vegetarian", "gluten-free"] }
    ]
  },
  {
    pattern: /\b(?:black\s+beans?|chickpeas?|garbanzo|white\s+beans?|cannellini|lentils?)\b/i,
    options: [
      { substitute: "Pinto or kidney beans", ratio: "1:1", note: "Any tender canned bean works cleanly in bowls and chili.", tags: ["pantry", "vegetarian", "gluten-free"] },
      { substitute: "Shelled edamame", ratio: "1 cup per can", note: "Boosts protein and adds a bright green pop.", tags: ["vegetarian", "gluten-free"] }
    ]
  },
  {
    pattern: /\b(?:bell\s+peppers?|sweet\s+peppers?)\b/i,
    options: [
      { substitute: "Frozen pepper & onion blend", ratio: "2 cups per 2 peppers", note: "Zero chopping, straight from freezer to skillet.", tags: ["pantry", "vegetarian"] },
      { substitute: "Zucchini or yellow squash", ratio: "1:1", note: "Mild sweetness in sheet-pan and pasta dishes.", tags: ["vegetarian", "gluten-free"] }
    ]
  },
  {
    pattern: /\b(?:potato(?:es)?|russet)\b/i,
    exclude: /\bsweet\s+potato\b/i,
    options: [
      { substitute: "Sweet potatoes (diced)", ratio: "1:1", note: "Adds fiber and subtle sweetness when roasted.", tags: ["gluten-free", "dairy-free"] },
      { substitute: "Cauliflower florets", ratio: "1:1", note: "Lighter roasted or mashed base.", tags: ["gluten-free", "vegetarian"] }
    ]
  },
  {
    pattern: /\bgarlic\b/i,
    exclude: /\bgarlic\s+powder\b/i,
    options: [
      { substitute: "Garlic powder", ratio: "¼ tsp per clove", note: "Mix into oils or sauces with zero chopping.", tags: ["pantry", "gluten-free"] },
      { substitute: "Jarred minced garlic", ratio: "½ tsp per clove", note: "Convenient fridge shortcut.", tags: ["pantry"] }
    ]
  }
];

export function getIngredientSubstitutions(ingredientName: string): IngredientSubstitution[] {
  const cleaned = ingredientName.trim();
  if (!cleaned) return [];
  for (const rule of SUBSTITUTION_RULES) {
    if (rule.exclude && rule.exclude.test(cleaned)) continue;
    if (rule.pattern.test(cleaned)) {
      return rule.options.slice(0, 3);
    }
  }
  return [];
}
