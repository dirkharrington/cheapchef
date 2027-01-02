import type { CookingMethod, NutritionEstimate, ShoppingAisle } from "../../shared/types.js";

export interface CatalogIngredient {
  name: string;
  quantityNum: number;
  unit: string;
  aisle: ShoppingAisle;
  isPantryStaple: boolean;
  matchKeywords: string[];
  weight: number;
}

export interface CatalogRecipe {
  id: string;
  title: string;
  summary: string;
  cuisine: string;
  primaryProtein: string;
  baseServings: number;
  prepMinutes: number;
  cookMinutes: number;
  dietaryTags: string[];
  cookingMethods: CookingMethod[];
  nutrition: NutritionEstimate;
  ingredients: CatalogIngredient[];
  steps: string[];
  chefTip: string;
}

export const RECIPE_CATALOG: CatalogRecipe[] = [
  {
    id: "skillet-chicken-marinara",
    title: "Skillet Chicken Parmigiana Bake",
    summary: "Pan-seared chicken breasts simmered in marinara and topped with melted mozzarella and fresh spinach.",
    cuisine: "Italian",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 22,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["skillet","baked"],
    nutrition: {"calories":575,"proteinG":64,"carbsG":22,"fatG":25},
    ingredients: [
      { name: "Boneless skinless chicken breasts", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Marinara sauce", quantityNum: 24, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce", "red pasta sauce"], weight: 4 },
      { name: "Shredded mozzarella cheese", quantityNum: 1.5, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["mozzarella", "italian blend", "italian cheese", "provolone"], weight: 3 },
      { name: "Baby spinach", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 2 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Italian seasoning & garlic powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["seasoning"], weight: 0 }
    ],
    steps: [
      "Pat chicken breasts dry, season with salt, pepper, and Italian seasoning, and sear in olive oil in an oven-safe skillet for 4 minutes per side.",
      "Pour marinara sauce around the chicken and tuck baby spinach into the simmering sauce until wilted.",
      "Scatter shredded mozzarella over the chicken, cover or broil 3–4 minutes until bubbly and chicken reaches 165°F."
    ],
    chefTip: "Save the second BOGO jar of marinara and extra chicken pack for baked penne or sheet-pan chicken later in the week."
  },
  {
    id: "sausage-pepper-penne",
    title: "Italian Sausage, Pepper & Spinach Penne",
    summary: "Hearty pasta tossed with browned Italian sausage, sweet bell peppers, mushrooms, and rich marinara.",
    cuisine: "Italian",
    primaryProtein: "sausage",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 20,
    dietaryTags: ["dairy-free", "kid-friendly"],
    cookingMethods: ["one-pot","skillet"],
    nutrition: {"calories":860,"proteinG":39,"carbsG":107,"fatG":32},
    ingredients: [
      { name: "Italian pork sausage links", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["italian sausage", "pork sausage", "sausage"], weight: 5 },
      { name: "Penne or rigatoni pasta", quantityNum: 16, unit: "oz box", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["penne", "rigatoni", "pasta"], weight: 4 },
      { name: "Sweet bell peppers", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Sliced mushrooms", quantityNum: 8, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["mushroom", "baby bella"], weight: 2 },
      { name: "Marinara sauce", quantityNum: 24, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce", "red pasta sauce"], weight: 4 },
      { name: "Baby spinach", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 2 }
    ],
    steps: [
      "Boil salted water and cook pasta until al dente; reserve 1/2 cup pasta water before draining.",
      "Slice Italian sausage and brown in a large skillet with sliced bell peppers and mushrooms for 8 minutes.",
      "Stir in marinara, spinach, and cooked pasta with a splash of pasta water until glossy and heated through."
    ],
    chefTip: "Uses up the second half of your BOGO marinara or spinach clamshell effortlessly."
  },
  {
    id: "turkey-taco-skillet",
    title: "15-Minute Ground Turkey & Black Bean Tacos",
    summary: "Spiced ground turkey simmered with salsa and black beans, served in warm flour tortillas with sharp cheddar.",
    cuisine: "Tex-Mex",
    primaryProtein: "turkey",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 14,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":635,"proteinG":42,"carbsG":62,"fatG":26},
    ingredients: [
      { name: "Lean ground turkey", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["ground turkey"], weight: 5 },
      { name: "Black beans (drained & rinsed)", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 3 },
      { name: "Chunky salsa", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 3 },
      { name: "Flour tortillas", quantityNum: 8, unit: "tortillas", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["tortilla", "taco"], weight: 4 },
      { name: "Shredded sharp cheddar", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "mexican blend", "colby jack"], weight: 3 },
      { name: "Sour cream", quantityNum: 0.5, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["sour cream"], weight: 2 },
      { name: "Cumin & chili powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["chili powder", "cumin"], weight: 0 }
    ],
    steps: [
      "Brown ground turkey in a skillet over medium-high heat with cumin, chili powder, and a pinch of salt.",
      "Stir in black beans and chunky salsa; simmer 4 minutes until thickened.",
      "Warm flour tortillas and fill with the turkey mixture, sharp cheddar, and a dollop of sour cream."
    ],
    chefTip: "Keep the second pack of tortillas and black beans on hand for veggie quesadillas later this week."
  },
  {
    id: "garlic-butter-shrimp-scampi",
    title: "Garlic Butter Shrimp & Spinach Pasta",
    summary: "Juicy white shrimp tossed with spaghetti, Irish butter, garlic, lemon, and wilted baby spinach.",
    cuisine: "Seafood",
    primaryProtein: "shrimp",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 12,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["skillet","one-pot"],
    nutrition: {"calories":600,"proteinG":48,"carbsG":67,"fatG":15},
    ingredients: [
      { name: "Large white shrimp (peeled & deveined)", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["shrimp"], weight: 5 },
      { name: "Spaghetti or linguine", quantityNum: 12, unit: "oz", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["spaghetti", "linguine", "pasta"], weight: 4 },
      { name: "Unsalted butter", quantityNum: 4, unit: "tbsp", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["butter", "kerrygold"], weight: 3 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 2 },
      { name: "Grape tomatoes (halved)", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["tomato", "grape tomatoes"], weight: 2 },
      { name: "Garlic & lemon", quantityNum: 4, unit: "cloves + 1 lemon", aisle: "Produce", isPantryStaple: true, matchKeywords: ["garlic", "lemon"], weight: 0 }
    ],
    steps: [
      "Cook spaghetti in salted water until al dente, reserving 1/2 cup cooking water.",
      "Melt butter in a large skillet, saute minced garlic 30 seconds, then sear shrimp 2 minutes per side until pink.",
      "Toss in halved tomatoes, spinach, cooked pasta, lemon juice, and a splash of pasta water."
    ],
    chefTip: "BOGO shrimp bags keep great in the freezer—thaw one overnight for tonight and save the second for shrimp rice bowls."
  },
  {
    id: "honey-butter-salmon-rice",
    title: "Sheet-Pan Herb Butter Salmon & Broccoli",
    summary: "Roasted Atlantic salmon fillets glazed with garlic herb butter alongside crispy broccoli and jasmine rice.",
    cuisine: "Seafood",
    primaryProtein: "salmon",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 16,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["sheet-pan","baked"],
    nutrition: {"calories":630,"proteinG":40,"carbsG":39,"fatG":35},
    ingredients: [
      { name: "Atlantic salmon fillets", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["salmon"], weight: 5 },
      { name: "Broccoli crowns or florets", quantityNum: 1, unit: "lb", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli"], weight: 3 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Irish butter", quantityNum: 3, unit: "tbsp", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["butter", "kerrygold"], weight: 3 },
      { name: "Olive oil", quantityNum: 1, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Garlic powder & lemon", quantityNum: 1, unit: "tsp + 1 lemon", aisle: "Produce", isPantryStaple: true, matchKeywords: ["lemon"], weight: 0 }
    ],
    steps: [
      "Cook jasmine rice according to package directions. Preheat oven to 425°F.",
      "Toss broccoli on a sheet pan with olive oil, salt, and pepper; push to the edges and place salmon fillets in the center.",
      "Top salmon with sliced butter, garlic powder, and lemon slices; roast 12–14 minutes until flaky."
    ],
    chefTip: "Cook an extra cup of jasmine rice tonight so you have chilled day-old rice ready for quick fried rice."
  },
  {
    id: "creamy-chicken-alfredo-broccoli",
    title: "Chicken & Broccoli Alfredo Skillet",
    summary: "Tender seared chicken and steamed broccoli tossed with penne pasta in velvety Alfredo sauce.",
    cuisine: "Comfort",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 18,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["one-pot","skillet"],
    nutrition: {"calories":755,"proteinG":59,"carbsG":71,"fatG":26},
    ingredients: [
      { name: "Chicken breasts (cubed)", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Alfredo pasta sauce", quantityNum: 15, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["alfredo"], weight: 4 },
      { name: "Penne or fettuccine pasta", quantityNum: 12, unit: "oz", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["pasta", "penne", "fettuccine"], weight: 4 },
      { name: "Frozen or fresh broccoli florets", quantityNum: 12, unit: "oz", aisle: "Frozen", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 3 },
      { name: "Olive oil", quantityNum: 1, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Boil pasta; add broccoli florets during the last 3 minutes of cooking, then drain.",
      "Meanwhile, sear seasoned chicken cubes in olive oil for 6–7 minutes until golden and cooked through.",
      "Stir Alfredo sauce into the chicken skillet, fold in pasta and broccoli, and simmer 2 minutes."
    ],
    chefTip: "Using frozen steam-in-bag broccoli saves prep time and guarantees zero spoilage later in the week."
  },
  {
    id: "sheet-pan-sausage-potatoes",
    title: "Sheet-Pan Sausage, Peppers & Roasted Potatoes",
    summary: "Crispy roasted russet potatoes, smoky Italian sausage, and sweet bell peppers caramelized on one pan.",
    cuisine: "American",
    primaryProtein: "sausage",
    baseServings: 4,
    prepMinutes: 12,
    cookMinutes: 28,
    dietaryTags: ["gluten-free", "dairy-free", "kid-friendly"],
    cookingMethods: ["sheet-pan","baked"],
    nutrition: {"calories":680,"proteinG":25,"carbsG":67,"fatG":37},
    ingredients: [
      { name: "Italian sausage links (sliced)", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["italian sausage", "sausage"], weight: 5 },
      { name: "Russet potatoes (diced)", quantityNum: 2, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potatoes", "potatoes", "potato"], weight: 4 },
      { name: "Sweet bell peppers (sliced)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Smoked paprika & garlic powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["paprika"], weight: 0 }
    ],
    steps: [
      "Heat oven to 425°F. Toss diced potatoes with olive oil, paprika, garlic powder, salt, and pepper on a large baking sheet.",
      "Roast potatoes 12 minutes first, then scatter sliced sausage and bell peppers across the pan.",
      "Roast another 15–18 minutes until sausage is browned and potatoes are crisp."
    ],
    chefTip: "A 5 lb BOGO bag of russet potatoes easily stretches across sheet-pan dinners and baked potato nights."
  },
  {
    id: "creamy-gnocchi-sausage-spinach",
    title: "One-Pan Tomato Gnocchi with Sausage & Spinach",
    summary: "Pillow-soft potato gnocchi simmered in marinara and chicken broth with browned sausage and melted mozzarella.",
    cuisine: "Italian",
    primaryProtein: "sausage",
    baseServings: 4,
    prepMinutes: 5,
    cookMinutes: 18,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["one-pot","skillet"],
    nutrition: {"calories":665,"proteinG":31,"carbsG":52,"fatG":37},
    ingredients: [
      { name: "Potato gnocchi", quantityNum: 16, unit: "oz package", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["gnocchi"], weight: 5 },
      { name: "Italian sausage (casings removed)", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["italian sausage", "sausage"], weight: 5 },
      { name: "Marinara sauce", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce", "red pasta sauce"], weight: 4 },
      { name: "Chicken broth", quantityNum: 0.75, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chicken broth", "broth", "stock"], weight: 2 },
      { name: "Baby spinach", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 2 },
      { name: "Shredded mozzarella", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["mozzarella", "italian blend", "italian cheese", "provolone"], weight: 3 }
    ],
    steps: [
      "Brown crumbled sausage in a deep skillet for 6 minutes; drain excess fat if needed.",
      "Stir in marinara, chicken broth, and uncooked gnocchi; cover and simmer 5–6 minutes until tender.",
      "Fold in spinach until wilted, top with mozzarella, cover 2 minutes to melt, and serve."
    ],
    chefTip: "No separate pasta pot needed—gnocchi cooks directly in the broth and marinara."
  },
  {
    id: "turkey-chili-baked-potatoes",
    title: "Loaded Turkey Chili Baked Potatoes",
    summary: "Fluffy baked russet potatoes piled high with smoky turkey-black bean chili, cheddar, and sour cream.",
    cuisine: "Comfort",
    primaryProtein: "turkey",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 35,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["one-pot","baked"],
    nutrition: {"calories":485,"proteinG":36,"carbsG":36,"fatG":23},
    ingredients: [
      { name: "Russet potatoes", quantityNum: 4, unit: "large", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potatoes", "potatoes", "potato"], weight: 4 },
      { name: "Ground turkey", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["ground turkey"], weight: 5 },
      { name: "Black beans", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 3 },
      { name: "Chunky salsa", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa"], weight: 3 },
      { name: "Shredded sharp cheddar", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "mexican blend", "colby jack"], weight: 3 },
      { name: "Sour cream", quantityNum: 0.5, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["sour cream"], weight: 2 }
    ],
    steps: [
      "Prick potatoes and microwave 8 minutes, then crisp in a 425°F oven for 15 minutes (or bake 45 minutes total).",
      "Meanwhile, brown ground turkey with chili powder, cumin, and salt; stir in black beans and salsa and simmer 10 minutes.",
      "Split baked potatoes open, fluff with a fork, and top with turkey chili, cheddar, and sour cream."
    ],
    chefTip: "Pairs the second pack of ground turkey and russet potatoes from your BOGO haul."
  },
  {
    id: "chopped-salad-crispy-chicken",
    title: "Loaded Chopped Salad Bowls with Seared Chicken",
    summary: "Quick weeknight salad bowls topped with herb-seared chicken breasts, grape tomatoes, and toasted sourdough.",
    cuisine: "American",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 12,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["skillet","no-cook"],
    nutrition: {"calories":325,"proteinG":48,"carbsG":14,"fatG":9},
    ingredients: [
      { name: "Chicken breasts", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Chopped salad kits", quantityNum: 2, unit: "bags", aisle: "Produce", isPantryStaple: false, matchKeywords: ["chopped salad", "salad kit", "salad"], weight: 5 },
      { name: "Grape tomatoes", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 2 },
      { name: "Sourdough bread (for garlic toast)", quantityNum: 4, unit: "slices", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["sourdough", "bread"], weight: 3 },
      { name: "Olive oil", quantityNum: 1, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Season sliced chicken breasts and sear in olive oil 5 minutes per side until golden and cooked through.",
      "Toss chopped salad kits with their included dressing and toppings, adding halved grape tomatoes.",
      "Slice chicken over the bowls and serve alongside toasted sourdough."
    ],
    chefTip: "BOGO salad kits give you zero-chop sides or main-dish bowls in under 20 minutes."
  },
  {
    id: "chicken-broccoli-rice-teriyaki",
    title: "Garlic Honey Chicken & Broccoli Rice Bowls",
    summary: "Golden seared chicken and tender-crisp broccoli glazed in sweet soy-garlic sauce over steamed jasmine rice.",
    cuisine: "Asian",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 15,
    dietaryTags: ["dairy-free", "kid-friendly"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":410,"proteinG":49,"carbsG":40,"fatG":6},
    ingredients: [
      { name: "Chicken breasts (bite-size)", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Broccoli crowns or florets", quantityNum: 1, unit: "lb", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 3 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Soy sauce & honey", quantityNum: 4, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["soy sauce", "teriyaki"], weight: 0 },
      { name: "Garlic & olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil", "garlic"], weight: 1 }
    ],
    steps: [
      "Steam jasmine rice. Whisk 3 tbsp soy sauce, 2 tbsp honey, minced garlic, and 2 tbsp water.",
      "Sear chicken pieces in hot oil 5–6 minutes; add broccoli florets and 2 tbsp water, cover 3 minutes to steam.",
      "Pour sauce into the skillet and simmer 2 minutes until glossy; serve over jasmine rice."
    ],
    chefTip: "Swap soy sauce for tamari to make this bowl 100% gluten-free."
  },
  {
    id: "shrimp-fajita-rice-bowls",
    title: "Sizzling Shrimp & Bell Pepper Fajita Bowls",
    summary: "Cumin-spiced white shrimp and caramelized bell peppers served over jasmine rice with black beans and salsa.",
    cuisine: "Tex-Mex",
    primaryProtein: "shrimp",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 12,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":415,"proteinG":33,"carbsG":51,"fatG":9},
    ingredients: [
      { name: "Large white shrimp", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["shrimp"], weight: 5 },
      { name: "Sweet bell peppers (sliced)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Black beans", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 3 },
      { name: "Chunky salsa", quantityNum: 0.75, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa"], weight: 3 },
      { name: "Olive oil & taco spices", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Cook jasmine rice and warm drained black beans in a small saucepan.",
      "Saute sliced bell peppers in olive oil 4 minutes until charred at the edges; add seasoned shrimp and cook 3 minutes.",
      "Assemble bowls with rice, black beans, shrimp and peppers, and chunky salsa."
    ],
    chefTip: "Uses the second pack of BOGO shrimp and bell peppers without repeating Monday's pasta."
  },
  {
    id: "turkey-brioche-burgers",
    title: "Cheddar Turkey Burgers on Brioche Buns",
    summary: "Juicy seasoned turkey burgers melted with sharp cheddar on toasted brioche buns with crispy roasted potatoes.",
    cuisine: "American",
    primaryProtein: "turkey",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 16,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["skillet","air-fryer"],
    nutrition: {"calories":610,"proteinG":37,"carbsG":69,"fatG":22},
    ingredients: [
      { name: "Ground turkey", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["ground turkey"], weight: 5 },
      { name: "Brioche hamburger buns", quantityNum: 4, unit: "buns", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["brioche", "buns", "bun"], weight: 4 },
      { name: "Shredded or sliced sharp cheddar", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "mexican blend", "colby jack"], weight: 3 },
      { name: "Russet potatoes (cut into wedges)", quantityNum: 1.5, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potatoes", "potatoes", "potato"], weight: 3 },
      { name: "Baby spinach (for topping)", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "lettuce"], weight: 1 }
    ],
    steps: [
      "Toss potato wedges with oil, salt, and pepper; roast at 425°F for 22–25 minutes.",
      "Form ground turkey into 4 patties, season well, and sear 5 minutes per side; top with cheddar to melt.",
      "Toast brioche buns lightly and build burgers with baby spinach and your favorite condiments."
    ],
    chefTip: "Extra brioche buns freeze cleanly or double for pulled-chicken sandwiches."
  },
  {
    id: "mushroom-spinach-gnocchi",
    title: "Brown Butter Mushroom & Spinach Gnocchi",
    summary: "Pan-crisped potato gnocchi tossed with caramelized baby bella mushrooms, Irish butter, and fresh spinach.",
    cuisine: "Vegetarian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 14,
    dietaryTags: ["vegetarian", "kid-friendly"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":385,"proteinG":13,"carbsG":50,"fatG":16},
    ingredients: [
      { name: "Potato gnocchi", quantityNum: 16, unit: "oz package", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["gnocchi"], weight: 5 },
      { name: "Sliced baby bella mushrooms", quantityNum: 8, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["mushroom", "baby bella"], weight: 4 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 3 },
      { name: "Irish butter", quantityNum: 3, unit: "tbsp", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["butter", "kerrygold"], weight: 3 },
      { name: "Shredded mozzarella or parmesan", quantityNum: 0.75, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["mozzarella", "parmesan", "italian cheese"], weight: 2 },
      { name: "Garlic & black pepper", quantityNum: 3, unit: "cloves", aisle: "Produce", isPantryStaple: true, matchKeywords: ["garlic"], weight: 0 }
    ],
    steps: [
      "Saute mushrooms in 1 tbsp butter over medium-high heat for 6 minutes until browned; transfer to a plate.",
      "In the same skillet, melt remaining butter until nutty and golden, then pan-sear gnocchi directly (no boiling!) for 5 minutes until crisp.",
      "Toss mushrooms, garlic, and spinach back in until wilted, then finish with cheese."
    ],
    chefTip: "Pan-searing shelf-stable gnocchi in butter gives crispy edges and chewy centers in 15 minutes."
  },
  {
    id: "black-bean-pepper-quesadillas",
    title: "Crispy Black Bean, Pepper & Cheddar Quesadillas",
    summary: "Skillet-toasted flour tortillas stuffed with spiced black beans, sweet bell peppers, spinach, and sharp cheddar.",
    cuisine: "Tex-Mex",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 12,
    dietaryTags: ["vegetarian", "kid-friendly"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":540,"proteinG":26,"carbsG":64,"fatG":22},
    ingredients: [
      { name: "Flour tortillas", quantityNum: 8, unit: "tortillas", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["tortilla"], weight: 5 },
      { name: "Black beans", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 4 },
      { name: "Sweet bell peppers (diced)", quantityNum: 1.5, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Shredded sharp cheddar", quantityNum: 2, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "mozzarella", "mexican blend"], weight: 4 },
      { name: "Chunky salsa", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa"], weight: 3 },
      { name: "Sour cream", quantityNum: 0.5, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["sour cream"], weight: 2 }
    ],
    steps: [
      "Saute diced bell peppers 3 minutes; stir in drained black beans and 1/4 cup salsa.",
      "Fill tortillas with cheddar and bean-pepper mixture; fold and griddle in a dry or lightly oiled skillet 2–3 minutes per side.",
      "Slice into wedges and serve with remaining salsa and sour cream."
    ],
    chefTip: "Meatless Tuesday/Wednesday staple that wipes out leftover tortillas, beans, salsa, and cheese."
  },
  {
    id: "tuscan-salmon-spinach-tomato",
    title: "Creamy Tuscan Salmon with Grape Tomatoes",
    summary: "Pan-seared salmon fillets in a light garlic, grape tomato, and spinach cream sauce.",
    cuisine: "Mediterranean",
    primaryProtein: "salmon",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 15,
    dietaryTags: ["gluten-free"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":445,"proteinG":38,"carbsG":9,"fatG":28},
    ingredients: [
      { name: "Atlantic salmon fillets", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["salmon"], weight: 5 },
      { name: "Grape tomatoes", quantityNum: 1.5, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 3 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 3 },
      { name: "Chicken or vegetable broth", quantityNum: 0.5, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["broth", "stock"], weight: 2 },
      { name: "Irish butter or cream", quantityNum: 2, unit: "tbsp", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["butter", "cream"], weight: 2 },
      { name: "Olive oil & garlic", quantityNum: 1, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Sear seasoned salmon fillets in olive oil 4 minutes per side; set aside on a plate.",
      "Saute garlic and grape tomatoes until tomatoes blister, then add broth and butter to create a pan sauce.",
      "Wilt spinach into the sauce and nestle salmon back in for 2 minutes."
    ],
    chefTip: "Serve with crusty sourdough slices from your bakery BOGO to soak up every drop of pan sauce."
  },
  {
    id: "sourdough-caprese-chicken-melts",
    title: "Sourdough Marinara Chicken & Mozzarella Melts",
    summary: "Grilled chicken and warm marinara layered on toasted Publix sourdough with melted mozzarella and side salad.",
    cuisine: "American",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 14,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["baked","air-fryer"],
    nutrition: {"calories":585,"proteinG":52,"carbsG":51,"fatG":19},
    ingredients: [
      { name: "Publix sourdough bread", quantityNum: 8, unit: "slices", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["sourdough", "bread"], weight: 4 },
      { name: "Chicken breasts (thinly sliced)", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Shredded mozzarella", quantityNum: 1.5, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["mozzarella", "italian blend", "italian cheese", "provolone"], weight: 3 },
      { name: "Marinara sauce", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce", "red pasta sauce"], weight: 3 },
      { name: "Chopped salad kit", quantityNum: 1, unit: "bag", aisle: "Produce", isPantryStaple: false, matchKeywords: ["chopped salad", "salad"], weight: 3 }
    ],
    steps: [
      "Season and sear thin chicken cutlets 3–4 minutes per side until cooked through.",
      "Butter sourdough slices, layer with chicken, warm marinara, and mozzarella, and toast in a skillet or broiler until melted.",
      "Toss the salad kit and serve alongside the hot melts."
    ],
    chefTip: "Perfect Friday night low-effort dinner using the second sourdough loaf and leftover marinara."
  },
  {
    id: "chicken-rice-soup-greens",
    title: "Cozy Lemon Chicken, Spinach & Rice Soup",
    summary: "Comforting one-pot chicken soup simmered with jasmine rice, sweet peppers, and fresh baby spinach.",
    cuisine: "Comfort",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 22,
    dietaryTags: ["gluten-free", "dairy-free", "kid-friendly"],
    cookingMethods: ["one-pot"],
    nutrition: {"calories":310,"proteinG":41,"carbsG":23,"fatG":5},
    ingredients: [
      { name: "Chicken broth", quantityNum: 64, unit: "oz (2 cartons)", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chicken broth", "broth", "stock"], weight: 5 },
      { name: "Chicken breasts (diced)", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Jasmine rice", quantityNum: 0.75, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 2 },
      { name: "Olive oil, onion & lemon", quantityNum: 1, unit: "tbsp + 1 onion", aisle: "Produce", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Saute diced onion and chicken in olive oil for 4 minutes in a Dutch oven.",
      "Pour in chicken broth and rinsed jasmine rice; bring to a boil, then simmer 15 minutes until rice is tender.",
      "Stir in baby spinach and a squeeze of fresh lemon juice before serving."
    ],
    chefTip: "Ideal way to use both cartons of BOGO Swanson chicken broth in one comforting batch."
  },
  {
    id: "veggie-marinara-baked-pasta",
    title: "Cheesy Roasted Veggie & Mushroom Baked Penne",
    summary: "Bubbling baked pasta packed with bell peppers, mushrooms, spinach, marinara, and golden mozzarella.",
    cuisine: "Italian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 12,
    cookMinutes: 22,
    dietaryTags: ["vegetarian", "kid-friendly"],
    cookingMethods: ["baked"],
    nutrition: {"calories":695,"proteinG":31,"carbsG":104,"fatG":18},
    ingredients: [
      { name: "Penne or rigatoni pasta", quantityNum: 16, unit: "oz box", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["pasta", "penne", "rigatoni"], weight: 4 },
      { name: "Marinara sauce", quantityNum: 24, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce", "red pasta sauce"], weight: 4 },
      { name: "Sliced mushrooms", quantityNum: 8, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["mushroom"], weight: 3 },
      { name: "Sweet bell peppers (diced)", quantityNum: 1.5, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Baby spinach", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 2 },
      { name: "Shredded mozzarella", quantityNum: 2, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["mozzarella", "italian blend", "italian cheese", "provolone"], weight: 3 }
    ],
    steps: [
      "Cook pasta 2 minutes shy of package time. Saute mushrooms and bell peppers in olive oil 6 minutes.",
      "Toss pasta with sautéed veggies, spinach, marinara, and half the mozzarella in a baking dish.",
      "Top with remaining mozzarella and bake at 400°F for 15 minutes until golden."
    ],
    chefTip: "Makes generous leftovers for next-day lunches using BOGO pasta and marinara."
  },
  {
    id: "garlic-shrimp-fried-rice",
    title: "15-Minute Shrimp & Broccoli Fried Rice",
    summary: "Quick takeout-style jasmine fried rice with plump shrimp, crisp broccoli florets, peppers, and scrambled eggs.",
    cuisine: "Asian",
    primaryProtein: "shrimp",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 12,
    dietaryTags: ["dairy-free", "kid-friendly"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":565,"proteinG":38,"carbsG":89,"fatG":6},
    ingredients: [
      { name: "Large white shrimp", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["shrimp"], weight: 5 },
      { name: "Cooked jasmine rice", quantityNum: 4, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Frozen or fresh broccoli", quantityNum: 2, unit: "cups", aisle: "Frozen", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 3 },
      { name: "Sweet bell pepper (diced)", quantityNum: 1, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 2 },
      { name: "Large eggs", quantityNum: 3, unit: "eggs", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["eggs", "egg"], weight: 2 },
      { name: "Soy sauce & sesame/olive oil", quantityNum: 3, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["olive oil", "soy sauce"], weight: 0 }
    ],
    steps: [
      "Sear seasoned shrimp 2–3 minutes in a hot wok or skillet; transfer out.",
      "Stir-fry diced pepper and broccoli 3 minutes, push aside, scramble eggs, then add rice and soy sauce.",
      "Toss rice over high heat for 3 minutes until lightly toasted, then fold shrimp back in."
    ],
    chefTip: "Day-old jasmine rice from earlier in the week makes the fluffiest fried rice."
  },
  {
    id: "vegetarian-burrito-bowls",
    title: "Loaded Black Bean & Pepper Fajita Rice Bowls",
    summary: "Colorful Tex-Mex bowls with cumin black beans, blistered peppers, jasmine rice, salsa, cheddar, and sour cream.",
    cuisine: "Tex-Mex",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 15,
    dietaryTags: ["vegetarian", "gluten-free", "kid-friendly"],
    cookingMethods: ["one-pot","skillet"],
    nutrition: {"calories":450,"proteinG":21,"carbsG":67,"fatG":12},
    ingredients: [
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Black beans", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 4 },
      { name: "Sweet bell peppers (sliced)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Chunky salsa", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa"], weight: 3 },
      { name: "Shredded sharp cheddar", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "mexican blend", "colby jack"], weight: 3 },
      { name: "Sour cream", quantityNum: 0.5, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["sour cream"], weight: 2 }
    ],
    steps: [
      "Cook jasmine rice. Warm black beans with cumin, garlic powder, and a pinch of salt.",
      "Saute sliced bell peppers in olive oil 5 minutes until tender-charred.",
      "Build bowls with rice, beans, peppers, salsa, cheddar, and sour cream."
    ],
    chefTip: "Doubles your BOGO black bean cans into a super budget-friendly vegetarian night."
  },
  {
    id: "mediterranean-chicken-potatoes",
    title: "Lemon Herb Chicken & Crispy Potato Skillet",
    summary: "Roasted chicken breasts, baby potatoes, grape tomatoes, and spinach finished with olive oil and oregano.",
    cuisine: "Mediterranean",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 12,
    cookMinutes: 25,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["skillet","sheet-pan"],
    nutrition: {"calories":600,"proteinG":58,"carbsG":52,"fatG":18},
    ingredients: [
      { name: "Chicken breasts", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Russet potatoes (1-inch cubes)", quantityNum: 1.5, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potatoes", "potatoes", "potato"], weight: 4 },
      { name: "Grape tomatoes", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 3 },
      { name: "Baby spinach", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 2 },
      { name: "Extra virgin olive oil", quantityNum: 3, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 2 }
    ],
    steps: [
      "Toss cubed potatoes with olive oil, oregano, salt, and pepper; roast at 425°F for 15 minutes.",
      "Add seasoned chicken breasts and grape tomatoes to the sheet pan and roast 15 more minutes.",
      "Toss hot pan juices with baby spinach right on the tray before serving."
    ],
    chefTip: "One-pan cleanup with zero dairy and high protein."
  },
  {
    id: "spinach-mushroom-alfredo-pasta",
    title: "Garlic Mushroom & Spinach Alfredo Pasta",
    summary: "Rich vegetarian pasta loaded with browned baby bella mushrooms, tender spinach, and creamy Alfredo sauce.",
    cuisine: "Vegetarian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 15,
    dietaryTags: ["vegetarian", "kid-friendly"],
    cookingMethods: ["one-pot"],
    nutrition: {"calories":635,"proteinG":21,"carbsG":94,"fatG":21},
    ingredients: [
      { name: "Fettuccine or penne pasta", quantityNum: 16, unit: "oz box", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["pasta", "penne", "spaghetti", "fettuccine"], weight: 4 },
      { name: "Alfredo pasta sauce", quantityNum: 15, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["alfredo"], weight: 5 },
      { name: "Sliced mushrooms", quantityNum: 8, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["mushroom"], weight: 4 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 3 },
      { name: "Irish butter", quantityNum: 1, unit: "tbsp", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["butter"], weight: 2 }
    ],
    steps: [
      "Boil pasta in salted water until al dente; reserve 1/3 cup pasta water.",
      "Saute mushrooms in butter 6 minutes until deeply browned; stir in Alfredo sauce and spinach.",
      "Toss cooked pasta with the mushroom cream sauce, thinning with pasta water as needed."
    ],
    chefTip: "Uses your second BOGO jar of Alfredo sauce for an effortless 20-minute dinner."
  },
  {
    id: "sausage-spinach-mushroom-skillet",
    title: "One-Pan Sausage, Mushrooms & Creamy Potatoes",
    summary: "Savory browned Italian sausage and mushrooms over pan-fried diced potatoes with a splash of broth.",
    cuisine: "Comfort",
    primaryProtein: "sausage",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 22,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["skillet","one-pot"],
    nutrition: {"calories":585,"proteinG":26,"carbsG":58,"fatG":30},
    ingredients: [
      { name: "Italian pork sausage", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["italian sausage", "sausage"], weight: 5 },
      { name: "Russet potatoes (small dice)", quantityNum: 1.5, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potatoes", "potatoes", "potato"], weight: 4 },
      { name: "Sliced mushrooms", quantityNum: 8, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["mushroom"], weight: 3 },
      { name: "Chicken broth", quantityNum: 0.5, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chicken broth", "broth"], weight: 2 },
      { name: "Baby spinach", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 2 }
    ],
    steps: [
      "Brown sliced sausage in a large skillet and remove to a bowl.",
      "Add diced potatoes to the pan with a splash of oil, cover and cook 10 minutes until tender.",
      "Add mushrooms for 4 minutes, deglaze with chicken broth, and fold sausage and spinach back in."
    ],
    chefTip: "Gluten-free and dairy-free skillet hash that uses BOGO potatoes and sausage."
  },
  {
    id: "turkey-pasta-primavera",
    title: "Ground Turkey & Garden Veggie Marinara",
    summary: "Lean ground turkey simmered in marinara with bell peppers, broccoli, and pasta.",
    cuisine: "Italian",
    primaryProtein: "turkey",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 18,
    dietaryTags: ["dairy-free", "kid-friendly"],
    cookingMethods: ["one-pot"],
    nutrition: {"calories":685,"proteinG":41,"carbsG":98,"fatG":15},
    ingredients: [
      { name: "Ground turkey", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["ground turkey"], weight: 5 },
      { name: "Spaghetti or penne pasta", quantityNum: 16, unit: "oz box", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["pasta", "spaghetti", "penne"], weight: 4 },
      { name: "Marinara sauce", quantityNum: 24, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce", "red pasta sauce"], weight: 4 },
      { name: "Sweet bell pepper (diced)", quantityNum: 1, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 2 },
      { name: "Broccoli florets (chopped)", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 2 }
    ],
    steps: [
      "Cook pasta until al dente. Brown ground turkey with diced bell pepper in a skillet.",
      "Pour in marinara and chopped broccoli; simmer covered 6 minutes until broccoli is tender.",
      "Toss with drained pasta and serve hot."
    ],
    chefTip: "Great way to stretch 1 lb of lean BOGO ground turkey across a big family pasta pot."
  },
  {
    id: "grilled-salmon-chopped-salad",
    title: "Herb-Seared Salmon & Chopped Salad Plates",
    summary: "Crispy-skinned Atlantic salmon served atop a crisp chopped salad with toasted sourdough croutons.",
    cuisine: "Seafood",
    primaryProtein: "salmon",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 10,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["skillet","air-fryer"],
    nutrition: {"calories":495,"proteinG":36,"carbsG":33,"fatG":24},
    ingredients: [
      { name: "Atlantic salmon fillets", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["salmon"], weight: 5 },
      { name: "Chopped salad kits", quantityNum: 2, unit: "bags", aisle: "Produce", isPantryStaple: false, matchKeywords: ["chopped salad", "salad"], weight: 5 },
      { name: "Grape tomatoes", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 2 },
      { name: "Sourdough bread", quantityNum: 4, unit: "slices", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["sourdough", "bread"], weight: 3 },
      { name: "Olive oil", quantityNum: 1, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Season salmon with salt, pepper, and garlic powder; sear in olive oil 4 minutes per side.",
      "Toss chopped salad kits with halved grape tomatoes.",
      "Serve salmon right over the greens with toasted sourdough."
    ],
    chefTip: "18-minute dinner from fridge to table using your second BOGO salad kit."
  },
  {
    id: "coconut-chickpea-spinach-curry",
    title: "15-Minute Chickpea & Pepper Skillet over Rice",
    summary: "Warm spiced black beans or chickpeas simmered with sweet peppers, tomatoes, and spinach over jasmine rice.",
    cuisine: "Vegetarian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 15,
    dietaryTags: ["vegetarian", "gluten-free", "dairy-free"],
    cookingMethods: ["one-pot","skillet"],
    nutrition: {"calories":355,"proteinG":18,"carbsG":71,"fatG":2},
    ingredients: [
      { name: "Black beans or chickpeas", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "chickpeas", "beans"], weight: 4 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Sweet bell peppers (diced)", quantityNum: 1.5, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Grape tomatoes", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 2 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 3 },
      { name: "Olive oil & curry/cumin spices", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Cook jasmine rice. Saute diced bell peppers and halved tomatoes in olive oil with curry powder or cumin.",
      "Add drained beans and 1/2 cup water; simmer 6 minutes, lightly mashing a few beans to thicken.",
      "Stir in spinach to wilt and serve over warm jasmine rice."
    ],
    chefTip: "Hearty plant-based dinner that fits vegan, vegetarian, and gluten-free preferences."
  },
  {
    id: "garlic-shrimp-sourdough-toast",
    title: "Crispy Garlic Shrimp & Tomato Sourdough Toasts",
    summary: "Buttery garlic shrimp and blistered grape tomatoes spooned over thick toasted sourdough with fresh greens.",
    cuisine: "Mediterranean",
    primaryProtein: "shrimp",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 10,
    dietaryTags: [],
    cookingMethods: ["skillet"],
    nutrition: {"calories":485,"proteinG":39,"carbsG":51,"fatG":14},
    ingredients: [
      { name: "Large white shrimp", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["shrimp"], weight: 5 },
      { name: "Publix sourdough loaf", quantityNum: 8, unit: "thick slices", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["sourdough", "bread"], weight: 4 },
      { name: "Grape tomatoes", quantityNum: 1.5, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 3 },
      { name: "Irish butter", quantityNum: 3, unit: "tbsp", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["butter"], weight: 3 },
      { name: "Chopped salad kit or baby spinach", quantityNum: 1, unit: "bag", aisle: "Produce", isPantryStaple: false, matchKeywords: ["salad", "spinach"], weight: 2 }
    ],
    steps: [
      "Toast sourdough slices with a thin swipe of butter until golden and crisp.",
      "In a skillet, melt remaining butter with garlic, blister tomatoes 3 minutes, then cook shrimp 3 minutes.",
      "Spoon shrimp and pan butter onto the toasts and serve with a crisp salad."
    ],
    chefTip: "Feels like bistro tapas on a Wednesday night using BOGO sourdough and shrimp."
  },
  {
    id: "sheet-pan-gnocchi-peppers",
    title: "Sheet-Pan Pesto/Marinara Gnocchi & Peppers",
    summary: "Roasted potato gnocchi, sweet bell peppers, mushrooms, and grape tomatoes baked with melted mozzarella.",
    cuisine: "Vegetarian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 20,
    dietaryTags: ["vegetarian", "kid-friendly"],
    cookingMethods: ["sheet-pan","baked"],
    nutrition: {"calories":440,"proteinG":18,"carbsG":51,"fatG":19},
    ingredients: [
      { name: "Potato gnocchi", quantityNum: 16, unit: "oz package", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["gnocchi"], weight: 5 },
      { name: "Sweet bell peppers (chopped)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Grape tomatoes", quantityNum: 1, unit: "pint", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 3 },
      { name: "Sliced mushrooms", quantityNum: 8, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["mushroom"], weight: 2 },
      { name: "Shredded mozzarella", quantityNum: 1.5, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["mozzarella", "italian blend", "italian cheese", "provolone"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Heat oven to 425°F. Toss uncooked gnocchi, peppers, tomatoes, and mushrooms on a sheet pan with olive oil and Italian seasoning.",
      "Roast 16 minutes until veggies blister and gnocchi puffs up.",
      "Scatter mozzarella over the tray and roast 3 more minutes until melted."
    ],
    chefTip: "Zero boiling required—everything roasts together on one sheet pan."
  },
  {
    id: "turkey-stuffed-pepper-skillet",
    title: "Unstuffed Turkey & Jasmine Rice Pepper Skillet",
    summary: "All the flavor of stuffed bell peppers in a single skillet with ground turkey, rice, salsa, and cheddar.",
    cuisine: "American",
    primaryProtein: "turkey",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 20,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["one-pot","skillet"],
    nutrition: {"calories":405,"proteinG":32,"carbsG":27,"fatG":19},
    ingredients: [
      { name: "Ground turkey", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["ground turkey"], weight: 5 },
      { name: "Sweet bell peppers (diced)", quantityNum: 3, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 4 },
      { name: "Jasmine rice", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Chicken broth", quantityNum: 2, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chicken broth", "broth"], weight: 3 },
      { name: "Chunky salsa or marinara", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "marinara"], weight: 3 },
      { name: "Shredded cheddar or mozzarella", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "mozzarella", "mexican blend"], weight: 3 }
    ],
    steps: [
      "Brown ground turkey and diced bell peppers in a deep skillet for 6 minutes.",
      "Stir in uncooked rice, chicken broth, and salsa; cover and simmer 15 minutes until rice is tender.",
      "Top with shredded cheese, cover 2 minutes to melt, and serve."
    ],
    chefTip: "Uses a full 3-pack of BOGO bell peppers and cleans up in a single pan."
  },
  {
    id: "chicken-salsa-baked-potatoes",
    title: "BBQ/Salsa Shredded Chicken Stuffed Potatoes",
    summary: "Tender salsa-simmered chicken piled onto crisp baked potatoes with sharp cheddar and sour cream.",
    cuisine: "Tex-Mex",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 30,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["slow-cooker","baked"],
    nutrition: {"calories":440,"proteinG":51,"carbsG":21,"fatG":16},
    ingredients: [
      { name: "Chicken breasts", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Russet potatoes", quantityNum: 4, unit: "large", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potatoes", "potatoes", "potato"], weight: 4 },
      { name: "Chunky salsa", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa"], weight: 3 },
      { name: "Shredded sharp cheddar", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "mexican blend", "colby jack"], weight: 3 },
      { name: "Sour cream", quantityNum: 0.5, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["sour cream"], weight: 2 }
    ],
    steps: [
      "Bake or microwave-and-crisp russet potatoes until fluffy inside.",
      "Simmer chicken breasts in chunky salsa and 1/4 cup water in a covered skillet for 14 minutes, then shred with two forks.",
      "Split potatoes, fluff, and pile high with shredded salsa chicken, cheddar, and sour cream."
    ],
    chefTip: "Shredding chicken straight in the salsa makes it ridiculously juicy with zero extra effort."
  },
  {
    id: "veggie-mushroom-rice-bowl",
    title: "Sesame Mushroom, Broccoli & Rice Bowls",
    summary: "Savory soy-glazed mushrooms and steamed broccoli tossed over jasmine rice with toasted sesame.",
    cuisine: "Asian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 15,
    dietaryTags: ["vegetarian", "dairy-free", "kid-friendly"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":220,"proteinG":8,"carbsG":46,"fatG":2},
    ingredients: [
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Sliced baby bella mushrooms", quantityNum: 12, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["mushroom"], weight: 5 },
      { name: "Broccoli florets", quantityNum: 1, unit: "lb", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 4 },
      { name: "Sweet bell pepper (sliced)", quantityNum: 1, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 2 },
      { name: "Olive oil & soy sauce", quantityNum: 3, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["olive oil", "soy sauce"], weight: 1 }
    ],
    steps: [
      "Cook jasmine rice according to package directions.",
      "Sear mushrooms in oil over high heat 5 minutes until browned; add broccoli and bell pepper with 2 tbsp water and steam 3 minutes.",
      "Glaze with soy sauce and garlic, then serve over jasmine rice."
    ],
    chefTip: "Mushrooms bring deep umami flavor without needing meat or dairy."
  },
  {
    id: "mediterranean-black-bean-salad",
    title: "Warm Black Bean, Tomato & Spinach Skillet Bowl",
    summary: "Quick protein-packed vegetarian bowl with seasoned black beans, roasted potatoes, tomatoes, and spinach.",
    cuisine: "Vegetarian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 20,
    dietaryTags: ["vegetarian", "gluten-free", "dairy-free"],
    cookingMethods: ["skillet","one-pot"],
    nutrition: {"calories":410,"proteinG":19,"carbsG":84,"fatG":3},
    ingredients: [
      { name: "Russet potatoes (diced)", quantityNum: 1.5, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potatoes", "potatoes", "potato"], weight: 4 },
      { name: "Black beans", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 4 },
      { name: "Grape tomatoes", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 3 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 3 },
      { name: "Olive oil & smoked paprika", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Pan-roast diced potatoes in olive oil and smoked paprika for 14 minutes until golden.",
      "Fold in drained black beans and halved grape tomatoes for 4 minutes.",
      "Toss in baby spinach off the heat until wilted and season with lime or lemon."
    ],
    chefTip: "Crispy potatoes and warm beans make a super filling plant-based dinner."
  },
  {
    id: "broccoli-cheddar-potato-soup",
    title: "Creamy Broccoli Cheddar Potato Soup",
    summary: "Velvety comfort soup made with russet potatoes, broccoli florets, chicken/veggie broth, and sharp cheddar.",
    cuisine: "Vegetarian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 22,
    dietaryTags: ["vegetarian", "gluten-free", "kid-friendly"],
    cookingMethods: ["one-pot"],
    nutrition: {"calories":430,"proteinG":17,"carbsG":54,"fatG":18},
    ingredients: [
      { name: "Russet potatoes (peeled & cubed)", quantityNum: 1.5, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potatoes", "potatoes", "potato"], weight: 4 },
      { name: "Broccoli florets", quantityNum: 12, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 4 },
      { name: "Vegetable broth", quantityNum: 32, unit: "oz carton", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["vegetable broth", "broth", "stock"], weight: 4 },
      { name: "Shredded sharp cheddar", quantityNum: 1.5, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "mexican blend", "colby jack"], weight: 4 },
      { name: "Sour cream or butter", quantityNum: 0.25, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["sour cream", "butter"], weight: 2 }
    ],
    steps: [
      "Simmer cubed potatoes in broth for 12 minutes until fork-tender; add broccoli for the final 4 minutes.",
      "Lightly mash half the potatoes right in the pot to thicken naturally without flour.",
      "Remove from heat and stir in cheddar and sour cream until smooth; serve with crusty sourdough."
    ],
    chefTip: "Mashing the potatoes thickens the soup naturally so it stays gluten-free."
  },
  {
    id: "instant-potato-broccoli-cheddar-soup",
    title: "15-Minute Broccoli Cheddar Mashed Potato Soup",
    summary: "Velvety comfort soup thickened effortlessly with instant mashed potato flakes, broccoli florets, broth, and cheddar.",
    cuisine: "Vegetarian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 5,
    cookMinutes: 12,
    dietaryTags: ["vegetarian", "gluten-free", "kid-friendly"],
    cookingMethods: ["one-pot"],
    nutrition: {"calories":260,"proteinG":13,"carbsG":16,"fatG":17},
    ingredients: [
      { name: "Instant mashed potatoes", quantityNum: 4, unit: "oz pouch", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["mashed potatoes", "idahoan", "instant mashed potatoes"], weight: 5 },
      { name: "Broccoli florets", quantityNum: 12, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 4 },
      { name: "Vegetable broth", quantityNum: 32, unit: "oz carton", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["vegetable broth", "broth", "stock"], weight: 4 },
      { name: "Shredded sharp cheddar", quantityNum: 1.5, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "mexican blend"], weight: 4 },
      { name: "Sour cream or butter", quantityNum: 0.25, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["sour cream", "butter"], weight: 2 }
    ],
    steps: [
      "Bring vegetable broth to a simmer in a soup pot and cook chopped broccoli florets for 5 minutes until tender.",
      "Reduce heat to low and whisk in the instant mashed potato flakes until smooth and creamy.",
      "Remove from heat and stir in sharp cheddar and sour cream until melted; season with black pepper."
    ],
    chefTip: "Instant mashed potato pouches replace heavy cream and flour roux for a silky 15-minute soup."
  },
  {
    id: "skillet-shepherds-pie-instant-mash",
    title: "20-Minute Skillet Turkey Shepherd's Pie",
    summary: "Savory ground turkey, sweet peppers, and broccoli simmered in broth and crowned with fluffy instant mashed potatoes.",
    cuisine: "Comfort",
    primaryProtein: "turkey",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 14,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["skillet","baked"],
    nutrition: {"calories":320,"proteinG":29,"carbsG":13,"fatG":17},
    ingredients: [
      { name: "Ground turkey", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["ground turkey"], weight: 5 },
      { name: "Instant mashed potatoes", quantityNum: 4, unit: "oz pouch", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["mashed potatoes", "idahoan", "instant mashed potatoes"], weight: 5 },
      { name: "Sweet bell pepper (diced)", quantityNum: 1, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Broccoli or mixed veggies", quantityNum: 2, unit: "cups", aisle: "Frozen", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 3 },
      { name: "Chicken broth", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chicken broth", "broth", "stock"], weight: 3 },
      { name: "Shredded sharp cheddar", quantityNum: 0.75, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar"], weight: 3 }
    ],
    steps: [
      "Brown ground turkey and diced bell pepper in an oven-safe skillet; stir in chopped broccoli and broth and simmer 4 minutes.",
      "Prepare instant mashed potatoes in a bowl using hot water and butter per pouch directions.",
      "Spread the mashed potatoes over the turkey filling, sprinkle with cheddar, and broil 2–3 minutes until golden."
    ],
    chefTip: "Pouch mashed potatoes make weeknight shepherd's pie faster than boiling and mashing whole spuds."
  },
  {
    id: "smoked-sausage-loaded-mashed-bowls",
    title: "Smoked Sausage, Peppers & Loaded Mashed Bowls",
    summary: "Crisp seared smoked sausage and caramelized bell peppers piled over buttery instant mashed potatoes with cheddar and sour cream.",
    cuisine: "Comfort",
    primaryProtein: "sausage",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 14,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["skillet","one-pot"],
    nutrition: {"calories":460,"proteinG":23,"carbsG":15,"fatG":35},
    ingredients: [
      { name: "Smoked sausage (sliced)", quantityNum: 14, unit: "oz package", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["smoked sausage", "kielbasa"], weight: 5 },
      { name: "Instant mashed potatoes", quantityNum: 4, unit: "oz pouch", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["mashed potatoes", "idahoan", "instant mashed potatoes"], weight: 5 },
      { name: "Sweet bell peppers (sliced)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Shredded sharp cheddar", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar"], weight: 3 },
      { name: "Sour cream", quantityNum: 0.5, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["sour cream"], weight: 2 }
    ],
    steps: [
      "Sear sliced smoked sausage and bell peppers in a skillet over medium-high heat for 8 minutes until browned.",
      "Prepare instant mashed potatoes per package instructions while the sausage finishes.",
      "Spoon mashed potatoes into bowls and top with sausage, peppers, cheddar, and a dollop of sour cream."
    ],
    chefTip: "Uses both BOGO smoked sausage and instant mashed potatoes in one hearty 20-minute comfort meal."
  },
  {
    id: "meatball-marinara-baked-pasta",
    title: "Weeknight Baked Meatball & Marinara Pasta",
    summary: "Tender frozen meatballs simmered in marinara and baked over penne pasta under bubbly melted mozzarella.",
    cuisine: "Italian",
    primaryProtein: "beef",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 22,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["baked"],
    nutrition: {"calories":910,"proteinG":43,"carbsG":108,"fatG":35},
    ingredients: [
      { name: "Frozen meatballs", quantityNum: 16, unit: "oz bag", aisle: "Frozen", isPantryStaple: false, matchKeywords: ["meatball", "meatballs"], weight: 5 },
      { name: "Penne or rigatoni pasta", quantityNum: 16, unit: "oz box", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["penne", "rigatoni", "pasta"], weight: 4 },
      { name: "Marinara sauce", quantityNum: 24, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce", "red pasta sauce"], weight: 4 },
      { name: "Baby spinach", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 2 },
      { name: "Shredded mozzarella", quantityNum: 1.5, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["mozzarella", "italian blend", "italian cheese"], weight: 3 }
    ],
    steps: [
      "Simmer frozen meatballs in marinara sauce in a covered saucepan for 10 minutes until heated through; boil pasta separately until al dente.",
      "Toss drained pasta with baby spinach and the meatball marinara in a baking dish.",
      "Top with mozzarella and bake or broil at 425°F for 6–8 minutes until melted and bubbling."
    ],
    chefTip: "Save the second BOGO bag of meatballs for easy meatball subs on sourdough or brioche."
  },
  {
    id: "smoked-sausage-frozen-potato-skillet",
    title: "Crispy Smoked Sausage & Ore-Ida Potato Skillet",
    summary: "Golden pan-crisped frozen potatoes tossed with browned smoked sausage, sweet bell peppers, and melted cheddar.",
    cuisine: "American",
    primaryProtein: "sausage",
    baseServings: 4,
    prepMinutes: 5,
    cookMinutes: 20,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["skillet","air-fryer"],
    nutrition: {"calories":660,"proteinG":27,"carbsG":52,"fatG":40},
    ingredients: [
      { name: "Frozen diced or shredded potatoes", quantityNum: 24, unit: "oz bag", aisle: "Frozen", isPantryStaple: false, matchKeywords: ["ore ida", "frozen potatoes", "tater tots", "french fries"], weight: 5 },
      { name: "Smoked sausage (sliced)", quantityNum: 14, unit: "oz package", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["smoked sausage", "kielbasa"], weight: 5 },
      { name: "Sweet bell peppers (diced)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Shredded sharp cheddar", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Cook frozen potatoes in olive oil in a large nonstick or cast-iron skillet for 10–12 minutes until golden and crisp.",
      "Add sliced smoked sausage and diced bell peppers; cook 6–8 minutes more until sausage browns and peppers soften.",
      "Top with sharp cheddar, cover 1 minute to melt, and serve hot."
    ],
    chefTip: "Zero peeling or chopping spuds—frozen potatoes go straight from the bag into the skillet."
  },
  {
    id: "teriyaki-chicken-broccoli-rice",
    title: "Sticky Teriyaki Chicken & Broccoli Bowls",
    summary: "Quick seared chicken breast bites tossed with tender broccoli florets over fluffy jasmine rice in a glossy garlic-ginger glaze.",
    cuisine: "Asian",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 15,
    dietaryTags: ["dairy-free", "gluten-free", "kid-friendly"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":500,"proteinG":58,"carbsG":43,"fatG":10},
    ingredients: [
      { name: "Boneless skinless chicken breasts (cubed)", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Broccoli florets", quantityNum: 4, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 4 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Soy sauce or tamari", quantityNum: 3, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["soy sauce", "tamari"], weight: 1 },
      { name: "Honey", quantityNum: 2, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["honey"], weight: 1 },
      { name: "Olive oil", quantityNum: 1, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 0 }
    ],
    steps: [
      "Rinse and cook jasmine rice according to package directions (about 15 minutes).",
      "Sear cubed chicken in olive oil over medium-high heat for 6 minutes until golden and cooked through.",
      "Add broccoli florets with 2 tbsp water, cover 3 minutes, then toss with soy sauce and honey until glazed and spoon over rice."
    ],
    chefTip: "Uses half of your BOGO chicken and jasmine rice — double the sauce to drizzle over leftovers."
  },
  {
    id: "sheet-pan-kielbasa-peppers-potatoes",
    title: "Sheet-Pan Smoked Sausage, Peppers & Potatoes",
    summary: "One-pan roasted russet potatoes, sweet bell peppers, and smoky kielbasa tossed with paprika and garlic oil.",
    cuisine: "American",
    primaryProtein: "sausage",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 18,
    dietaryTags: ["dairy-free", "gluten-free", "kid-friendly"],
    cookingMethods: ["sheet-pan","baked"],
    nutrition: {"calories":570,"proteinG":21,"carbsG":51,"fatG":33},
    ingredients: [
      { name: "Smoked sausage or kielbasa (sliced)", quantityNum: 14, unit: "oz package", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["smoked sausage", "kielbasa"], weight: 5 },
      { name: "Russet potatoes (cubed small)", quantityNum: 1.5, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potato", "russet potatoes", "potatoes"], weight: 4 },
      { name: "Sweet bell peppers (sliced)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Smoked paprika & garlic powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["paprika", "garlic powder"], weight: 0 }
    ],
    steps: [
      "Heat oven to 425°F. Toss small-cubed potatoes with olive oil, paprika, garlic powder, salt, and pepper on a sheet pan.",
      "Roast potatoes 10 minutes first, then scatter sliced smoked sausage and bell peppers across the pan.",
      "Roast 8–10 minutes more until potatoes are tender-crisp and sausage edges caramelize."
    ],
    chefTip: "Dice potatoes into 1/2-inch cubes so the entire sheet pan finishes together in under 30 minutes."
  },
  {
    id: "tuscan-white-bean-spinach-soup",
    title: "One-Pot Tuscan Chickpea & Spinach Soup",
    summary: "Cozy tomato-broth soup loaded with hearty chickpeas, baby spinach, mushrooms, and toasted sourdough for dipping.",
    cuisine: "Italian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 17,
    dietaryTags: ["vegetarian", "dairy-free"],
    cookingMethods: ["one-pot"],
    nutrition: {"calories":415,"proteinG":21,"carbsG":65,"fatG":10},
    ingredients: [
      { name: "Chickpeas (drained & rinsed)", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chickpeas", "garbanzo", "beans"], weight: 4 },
      { name: "Vegetable or chicken broth", quantityNum: 32, unit: "oz carton", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["vegetable broth", "chicken broth", "broth", "stock"], weight: 4 },
      { name: "Marinara sauce", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce"], weight: 3 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 3 },
      { name: "Sliced mushrooms", quantityNum: 8, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["mushroom", "baby bella"], weight: 2 },
      { name: "Sourdough bread (sliced)", quantityNum: 4, unit: "slices", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["sourdough", "bread"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 0 }
    ],
    steps: [
      "Sauté mushrooms in olive oil with Italian seasoning and garlic for 5 minutes until golden.",
      "Pour in broth, marinara sauce, and chickpeas; simmer 10 minutes (mash a spoonful of chickpeas to thicken).",
      "Stir in baby spinach until wilted and serve hot with toasted sourdough slices."
    ],
    chefTip: "Freeze the extra slices of sourdough individually so they go straight into the toaster on soup nights."
  },
  {
    id: "slow-cooker-salsa-chicken-bowls",
    title: "Slow-Cooker Salsa Chicken & Black Bean Bowls",
    summary: "Tender shredded chicken simmered in chunky salsa and black beans, served over jasmine rice with crisp bell pepper.",
    cuisine: "Tex-Mex",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 17,
    dietaryTags: ["dairy-free", "gluten-free", "kid-friendly"],
    cookingMethods: ["slow-cooker"],
    nutrition: {"calories":560,"proteinG":63,"carbsG":58,"fatG":8},
    ingredients: [
      { name: "Boneless skinless chicken breasts", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Chunky salsa", quantityNum: 16, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 4 },
      { name: "Black beans (drained & rinsed)", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 4 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Sweet bell pepper (diced)", quantityNum: 1, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 2 },
      { name: "Cumin & chili powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["cumin", "chili powder"], weight: 0 }
    ],
    steps: [
      "Place chicken breasts, chunky salsa, cumin, and chili powder in a slow cooker (3–4 hours on High or 6 hours on Low) — or simmer covered in a pot 15–17 minutes until 165°F.",
      "Shred chicken directly in the salsa juices and fold in rinsed black beans to warm through.",
      "Cook jasmine rice and top bowls with salsa chicken, black beans, and crisp diced bell pepper."
    ],
    chefTip: "Prep a double batch on Sunday — leftover shredded salsa chicken fills flour tortillas fast."
  },
  {
    id: "lemon-herb-salmon-broccoli-sheet-pan",
    title: "Lemon Herb Salmon & Roasted Broccoli Sheet Pan",
    summary: "Flaky oven-roasted salmon fillets baked alongside crisp-tender broccoli and juicy grape tomatoes with garlic olive oil.",
    cuisine: "Seafood",
    primaryProtein: "salmon",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 14,
    dietaryTags: ["dairy-free", "gluten-free"],
    cookingMethods: ["sheet-pan","baked"],
    nutrition: {"calories":455,"proteinG":38,"carbsG":10,"fatG":29},
    ingredients: [
      { name: "Atlantic salmon fillets", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["salmon"], weight: 5 },
      { name: "Broccoli florets", quantityNum: 4, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 4 },
      { name: "Grape tomatoes", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "cherry tomatoes", "tomato"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Garlic powder & dried dill", quantityNum: 1.5, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["garlic", "dill"], weight: 0 }
    ],
    steps: [
      "Preheat oven to 400°F. Toss broccoli florets and grape tomatoes with 1 tbsp olive oil, salt, and pepper on a lined sheet pan.",
      "Nestle salmon fillets on the pan, brush with remaining olive oil, and sprinkle with garlic powder and dill.",
      "Roast 12–14 minutes until salmon flakes easily with a fork and tomatoes blister."
    ],
    chefTip: "Use parchment paper or foil for zero-scrub weeknight cleanup."
  },
  {
    id: "garlic-shrimp-fried-jasmine-rice",
    title: "Garlic Shrimp & Egg Fried Jasmine Rice",
    summary: "Takeout-style fried rice packed with seared white shrimp, fluffy scrambled eggs, broccoli bits, and savory soy glaze.",
    cuisine: "Asian",
    primaryProtein: "shrimp",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 12,
    dietaryTags: ["dairy-free", "gluten-free", "kid-friendly"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":525,"proteinG":35,"carbsG":67,"fatG":13},
    ingredients: [
      { name: "Large white shrimp (peeled & deveined)", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["shrimp"], weight: 5 },
      { name: "Jasmine rice (cooked & cooled)", quantityNum: 3, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Large eggs", quantityNum: 3, unit: "eggs", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["egg", "eggs"], weight: 3 },
      { name: "Broccoli florets (finely chopped)", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 3 },
      { name: "Soy sauce or tamari", quantityNum: 3, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["soy sauce", "tamari"], weight: 1 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 0 }
    ],
    steps: [
      "Sear shrimp in 1 tbsp olive oil over high heat for 2 minutes until pink; set aside.",
      "Cook finely chopped broccoli 3 minutes, push to the side, scramble eggs in the pan, then stir in cooked rice.",
      "Toss rice with soy sauce and return shrimp for 1 minute until hot and fragrant."
    ],
    chefTip: "Cook extra jasmine rice on Monday so fried rice hits the table in 15 minutes flat."
  },
  {
    id: "dairy-free-turkey-bolognese-spaghetti",
    title: "Quick Turkey & Mushroom Spaghetti Bolognese",
    summary: "Rich weeknight meat sauce made with lean ground turkey, finely chopped mushrooms, baby spinach, and BOGO marinara over spaghetti.",
    cuisine: "Italian",
    primaryProtein: "turkey",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 18,
    dietaryTags: ["dairy-free", "kid-friendly"],
    cookingMethods: ["one-pot"],
    nutrition: {"calories":730,"proteinG":42,"carbsG":101,"fatG":19},
    ingredients: [
      { name: "Lean ground turkey", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["ground turkey"], weight: 5 },
      { name: "Spaghetti pasta", quantityNum: 16, unit: "oz box", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["spaghetti", "pasta"], weight: 4 },
      { name: "Marinara sauce", quantityNum: 24, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce", "red pasta sauce"], weight: 4 },
      { name: "Sliced mushrooms (finely chopped)", quantityNum: 8, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["mushroom", "baby bella"], weight: 3 },
      { name: "Baby spinach", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 2 },
      { name: "Olive oil", quantityNum: 1, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 0 }
    ],
    steps: [
      "Boil salted water and cook spaghetti until al dente; drain, saving 1/4 cup pasta water.",
      "Brown ground turkey and finely chopped mushrooms in olive oil for 7 minutes, breaking up finely.",
      "Simmer with marinara sauce for 6 minutes, wilt baby spinach in, and toss with spaghetti and pasta water."
    ],
    chefTip: "Finely minced mushrooms blend seamlessly into turkey for a richer, stretch-further Bolognese."
  },
  {
    id: "crispy-chickpea-pepper-tacos",
    title: "Crispy Spiced Chickpea & Bell Pepper Tacos",
    summary: "Smoky pan-roasted chickpeas and charred sweet bell peppers tucked into warm flour tortillas with chunky salsa.",
    cuisine: "Tex-Mex",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 14,
    dietaryTags: ["vegetarian", "dairy-free", "kid-friendly"],
    cookingMethods: ["skillet","air-fryer"],
    nutrition: {"calories":480,"proteinG":20,"carbsG":77,"fatG":12},
    ingredients: [
      { name: "Chickpeas (drained & patted dry)", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chickpeas", "garbanzo", "beans"], weight: 4 },
      { name: "Sweet bell peppers (sliced)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "peppers"], weight: 4 },
      { name: "Flour tortillas", quantityNum: 8, unit: "tortillas", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["tortilla", "taco"], weight: 4 },
      { name: "Chunky salsa", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 0 },
      { name: "Cumin & chili powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["cumin", "chili powder"], weight: 0 }
    ],
    steps: [
      "Heat olive oil in a wide skillet over medium-high heat and crisp dry chickpeas with cumin and chili powder for 7 minutes.",
      "Toss in sliced bell peppers and cook 5–6 minutes until blistered at the edges.",
      "Warm tortillas and fill with crispy chickpeas, peppers, and generous spoonfuls of salsa."
    ],
    chefTip: "Pat chickpeas dry with a towel first so they brown and blister instead of steaming."
  },
  {
    id: "air-fryer-garlic-herb-chicken-potatoes",
    title: "Air-Fryer Garlic Herb Chicken & Crispy Potatoes",
    summary: "Juicy seasoned chicken bites paired with golden frozen potato chunks and a side of crisp chopped salad.",
    cuisine: "American",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 6,
    cookMinutes: 20,
    dietaryTags: ["dairy-free", "gluten-free", "kid-friendly"],
    cookingMethods: ["air-fryer"],
    nutrition: {"calories":565,"proteinG":58,"carbsG":51,"fatG":15},
    ingredients: [
      { name: "Boneless skinless chicken breasts (cubed)", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Frozen diced potatoes or fries", quantityNum: 24, unit: "oz bag", aisle: "Frozen", isPantryStaple: false, matchKeywords: ["ore ida", "frozen potatoes", "tater tots", "french fries"], weight: 5 },
      { name: "Chopped salad kit", quantityNum: 1, unit: "bag", aisle: "Produce", isPantryStaple: false, matchKeywords: ["chopped salad", "salad kit"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Garlic powder & Italian seasoning", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["garlic", "seasoning"], weight: 0 }
    ],
    steps: [
      "Air-fry frozen potatoes at 400°F for 12 minutes, shaking halfway (or roast at 425°F in the oven).",
      "Toss cubed chicken with olive oil, garlic powder, Italian seasoning, salt, and pepper; air-fry 8–10 minutes until golden and 165°F.",
      "Toss the chopped salad kit (set dressing aside if strictly dairy-free) and serve alongside hot chicken and potatoes."
    ],
    chefTip: "No air fryer? Roast both on separate halves of a large baking sheet at 425°F."
  },
  {
    id: "balsamic-mushroom-spinach-gnocchi",
    title: "Crispy Garlic Mushroom & Spinach Gnocchi",
    summary: "Pan-seared golden potato gnocchi tossed with caramelized mushrooms, blistered grape tomatoes, and wilted spinach.",
    cuisine: "Italian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 6,
    cookMinutes: 14,
    dietaryTags: ["vegetarian", "dairy-free"],
    cookingMethods: ["skillet"],
    nutrition: {"calories":310,"proteinG":10,"carbsG":51,"fatG":9},
    ingredients: [
      { name: "Potato gnocchi", quantityNum: 16, unit: "oz package", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["gnocchi", "potato gnocchi"], weight: 5 },
      { name: "Sliced mushrooms", quantityNum: 8, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["mushroom", "baby bella"], weight: 4 },
      { name: "Grape tomatoes (halved)", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "cherry tomatoes", "tomato"], weight: 3 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 0 },
      { name: "Balsamic vinegar", quantityNum: 1, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["vinegar"], weight: 0 }
    ],
    steps: [
      "Pan-fry gnocchi straight from the package in olive oil for 5 minutes until crisp and golden on one side; transfer to a plate.",
      "Cook sliced mushrooms 5 minutes until browned, then add halved grape tomatoes until juicy.",
      "Return gnocchi with baby spinach and a splash of balsamic vinegar; toss 2 minutes until glossy."
    ],
    chefTip: "Skipping the boiling pot keeps gnocchi pleasantly chewy on the inside and crisp outside."
  },
  {
    id: "honey-mustard-salmon-rice-bowls",
    title: "Honey-Mustard Glazed Salmon & Rice Bowls",
    summary: "Sweet-tangy baked salmon fillets flaked over warm jasmine rice with roasted broccoli and crisp salad greens.",
    cuisine: "Seafood",
    primaryProtein: "salmon",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 16,
    dietaryTags: ["dairy-free", "gluten-free", "kid-friendly"],
    cookingMethods: ["baked","sheet-pan"],
    nutrition: {"calories":550,"proteinG":39,"carbsG":37,"fatG":26},
    ingredients: [
      { name: "Atlantic salmon fillets", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["salmon"], weight: 5 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Broccoli florets", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 3 },
      { name: "Honey & Dijon mustard", quantityNum: 3, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["honey", "mustard"], weight: 1 },
      { name: "Olive oil", quantityNum: 1, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 0 }
    ],
    steps: [
      "Cook jasmine rice per package directions (about 15 minutes). Heat oven to 400°F.",
      "Whisk honey, mustard, salt, and pepper; brush generously over salmon fillets alongside oiled broccoli florets.",
      "Bake 12–14 minutes until salmon flakes easily, then serve over warm jasmine rice."
    ],
    chefTip: "A 2-ingredient honey-mustard glaze locks moisture into salmon and pairs nicely with leftover chicken too."
  },
  {
    id: "slow-cooker-italian-beef-peppers",
    title: "Slow-Cooker Italian Beef & Sweet Peppers",
    summary: "Tender shredded beef slow-simmered in marinara, beef broth, and sweet bell peppers until fork-soft.",
    cuisine: "Italian",
    primaryProtein: "beef",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 360,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["slow-cooker", "one-pot"],
    nutrition: {"calories":510,"proteinG":40,"carbsG":19,"fatG":31},
    ingredients: [
      { name: "Beef chuck roast", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["beef", "chuck roast", "roast"], weight: 5 },
      { name: "Sweet bell peppers", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 3 },
      { name: "Marinara sauce", quantityNum: 24, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce"], weight: 4 },
      { name: "Beef broth", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["broth", "stock"], weight: 2 },
      { name: "Italian seasoning & garlic powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["seasoning"], weight: 0 }
    ],
    steps: [
      "Season beef chuck roast with salt, pepper, Italian seasoning, and garlic powder and place in the slow cooker.",
      "Top with sliced sweet bell peppers, marinara sauce, and beef broth.",
      "Cook on LOW 6 hours until beef shreds effortlessly; toss shredding juices right back into the peppers and sauce."
    ],
    chefTip: "Doubles easily for effortless next-day sandwiches or pasta bowls."
  },
  {
    id: "slow-cooker-honey-garlic-pork-tenderloin",
    title: "Slow-Cooker Honey Garlic Pork & Potatoes",
    summary: "Juicy pork tenderloin gently braised with russet potatoes, soy sauce, garlic, and honey.",
    cuisine: "American",
    primaryProtein: "pork",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 300,
    dietaryTags: ["gluten-free", "dairy-free", "kid-friendly"],
    cookingMethods: ["slow-cooker"],
    nutrition: {"calories":590,"proteinG":44,"carbsG":50,"fatG":25},
    ingredients: [
      { name: "Pork tenderloin", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["pork tenderloin", "pork loin", "pork"], weight: 5 },
      { name: "Russet potatoes (cubed)", quantityNum: 1.5, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potato", "potatoes"], weight: 4 },
      { name: "Broccoli florets", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 3 },
      { name: "Soy sauce & honey", quantityNum: 4, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["soy sauce", "honey"], weight: 1 },
      { name: "Garlic & olive oil", quantityNum: 3, unit: "cloves", aisle: "Produce", isPantryStaple: true, matchKeywords: ["garlic"], weight: 0 }
    ],
    steps: [
      "Arrange cubed potatoes along the bottom of the slow cooker and nestle pork tenderloin on top.",
      "Whisk soy sauce, honey, and minced garlic and pour evenly over the pork and potatoes.",
      "Cook on LOW 5 hours, adding broccoli florets for the final 20 minutes until tender; slice pork to serve."
    ],
    chefTip: "Check Publix BOGO pork loin fillets—slice extra packs in half and freeze one for next week."
  },
  {
    id: "slow-cooker-white-chicken-chili",
    title: "Slow-Cooker White Bean Chicken Chili",
    summary: "Cozy chicken breasts simmered all day with white beans, chicken broth, salsa, and sharp cheddar.",
    cuisine: "Tex-Mex",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 300,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["slow-cooker", "one-pot"],
    nutrition: {"calories":555,"proteinG":70,"carbsG":35,"fatG":14},
    ingredients: [
      { name: "Boneless skinless chicken breasts", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "White beans (drained & rinsed)", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["white bean", "cannellini", "beans"], weight: 3 },
      { name: "Chicken broth", quantityNum: 32, unit: "oz carton", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chicken broth", "broth", "stock"], weight: 3 },
      { name: "Chunky salsa", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 3 },
      { name: "Shredded sharp cheddar", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "mexican blend"], weight: 3 },
      { name: "Cumin & chili powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["cumin", "chili powder"], weight: 0 }
    ],
    steps: [
      "Place chicken breasts, rinsed white beans, broth, salsa, cumin, and chili powder in the slow cooker.",
      "Cook on LOW 5 hours until chicken shreds easily with two forks.",
      "Shred chicken back into the pot and ladle into bowls topped with sharp cheddar."
    ],
    chefTip: "Even better on night two—ideal for a 2× batch Cook-Once / Eat-Twice dinner."
  },
  {
    id: "slow-cooker-tuscan-turkey-meatballs",
    title: "Slow-Cooker Tuscan Meatballs & Spinach",
    summary: "Savory frozen meatballs simmered gently in Rao's-style marinara, broth, garlic, and baby spinach.",
    cuisine: "Italian",
    primaryProtein: "turkey",
    baseServings: 4,
    prepMinutes: 5,
    cookMinutes: 240,
    dietaryTags: ["dairy-free", "kid-friendly"],
    cookingMethods: ["slow-cooker", "one-pot"],
    nutrition: {"calories":695,"proteinG":33,"carbsG":90,"fatG":24},
    ingredients: [
      { name: "Frozen turkey or Italian meatballs", quantityNum: 16, unit: "oz bag", aisle: "Frozen", isPantryStaple: false, matchKeywords: ["meatball", "meatballs"], weight: 5 },
      { name: "Marinara sauce", quantityNum: 24, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce"], weight: 4 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 3 },
      { name: "Penne or rigatoni pasta", quantityNum: 12, unit: "oz box", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["penne", "rigatoni", "pasta"], weight: 4 },
      { name: "Chicken broth", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chicken broth", "broth"], weight: 2 }
    ],
    steps: [
      "Add meatballs, marinara sauce, and broth to the slow cooker; cook on LOW 4 hours.",
      "Boil pasta until al dente during the last 12 minutes of cooking.",
      "Stir baby spinach into the hot slow cooker until wilted, then serve meatballs and sauce over drained pasta."
    ],
    chefTip: "Zero prep chopping—great on busy weeknights when BOGO meatballs are on sale."
  },
  {
    id: "slow-cooker-pulled-pork-black-bean-bowls",
    title: "Slow-Cooker Salsa Pulled Pork Bowls",
    summary: "Shredded salsa-braised pork shoulder layered over jasmine rice, black beans, and crisp bell peppers.",
    cuisine: "Tex-Mex",
    primaryProtein: "pork",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 360,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["slow-cooker"],
    nutrition: {"calories":610,"proteinG":47,"carbsG":51,"fatG":24},
    ingredients: [
      { name: "Pork loin or shoulder roast", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["pork", "pork loin", "pork shoulder"], weight: 5 },
      { name: "Chunky salsa", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 4 },
      { name: "Black beans (drained & rinsed)", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 3 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Sweet bell peppers (diced)", quantityNum: 1, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 2 },
      { name: "Cumin & chili powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["cumin", "chili powder"], weight: 0 }
    ],
    steps: [
      "Rub pork with cumin, chili powder, salt, and pepper; add to slow cooker and pour salsa over top.",
      "Cook on LOW 6 hours until tender enough to shred with two forks.",
      "Cook jasmine rice and warm black beans, then assemble bowls with pulled pork and diced bell pepper."
    ],
    chefTip: "Repurpose extra pulled pork into quesadillas or tacos later in the week."
  },
  {
    id: "slow-cooker-mediterranean-chickpea-stew",
    title: "Slow-Cooker Mediterranean Chickpea Stew",
    summary: "Protein-packed chickpeas, sweet peppers, grape tomatoes, and spinach gently simmered in vegetable broth.",
    cuisine: "Mediterranean",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 240,
    dietaryTags: ["vegetarian", "gluten-free", "dairy-free"],
    cookingMethods: ["slow-cooker", "one-pot"],
    nutrition: {"calories":245,"proteinG":17,"carbsG":44,"fatG":2},
    ingredients: [
      { name: "Chickpeas (drained & rinsed)", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chickpeas", "garbanzo", "beans"], weight: 5 },
      { name: "Grape tomatoes", quantityNum: 1, unit: "pint", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "cherry tomatoes", "tomato"], weight: 3 },
      { name: "Sweet bell peppers", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 3 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 3 },
      { name: "Vegetable broth", quantityNum: 32, unit: "oz carton", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["vegetable broth", "broth", "stock"], weight: 3 },
      { name: "Olive oil & oregano", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil", "oregano"], weight: 0 }
    ],
    steps: [
      "Combine rinsed chickpeas, grape tomatoes, sliced bell peppers, olive oil, oregano, and vegetable broth in the slow cooker.",
      "Cook on LOW 4 hours until tomatoes burst into a rich savory broth.",
      "Stir in baby spinach for 5 minutes until wilted and season with salt and black pepper."
    ],
    chefTip: "Pairs wonderfully with toasted BOGO sourdough bread for dipping."
  },
  {
    id: "air-fryer-mediterranean-salmon-bowls",
    title: "Air-Fryer Mediterranean Salmon Bowls",
    summary: "Crisp-edged lemon-oregano salmon served over jasmine rice with grape tomatoes and chopped salad greens.",
    cuisine: "Mediterranean",
    primaryProtein: "salmon",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 10,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["air-fryer"],
    nutrition: {"calories":525,"proteinG":40,"carbsG":38,"fatG":23},
    ingredients: [
      { name: "Atlantic salmon fillets", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["salmon"], weight: 5 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Grape tomatoes (halved)", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 3 },
      { name: "Chopped salad kit", quantityNum: 1, unit: "bag", aisle: "Produce", isPantryStaple: false, matchKeywords: ["chopped salad", "salad kit"], weight: 3 },
      { name: "Olive oil, lemon & oregano", quantityNum: 2, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["olive oil", "lemon", "oregano"], weight: 0 }
    ],
    steps: [
      "Cook jasmine rice and toss halved grape tomatoes with chopped salad greens.",
      "Brush salmon fillets with olive oil, oregano, salt, and lemon juice.",
      "Air-fry at 390°F for 8–10 minutes until golden and flaky; serve over rice and greens."
    ],
    chefTip: "Reserve half the salmon pack for a quick lunch salad tomorrow."
  },
  {
    id: "air-fryer-parmesan-pork-chops-broccoli",
    title: "Air-Fryer Parmesan Pork Chops & Broccoli",
    summary: "Golden parmesan-crusted boneless pork chops air-fried alongside crisp-tender garlic broccoli florets.",
    cuisine: "American",
    primaryProtein: "pork",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 14,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["air-fryer"],
    nutrition: {"calories":460,"proteinG":44,"carbsG":7,"fatG":28},
    ingredients: [
      { name: "Boneless pork chops", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["pork chop", "pork chops", "pork"], weight: 5 },
      { name: "Broccoli florets", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 4 },
      { name: "Grated parmesan cheese", quantityNum: 0.75, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["parmesan", "cheese"], weight: 3 },
      { name: "Olive oil & garlic powder", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil", "garlic powder"], weight: 0 }
    ],
    steps: [
      "Rub pork chops with olive oil, garlic powder, salt, and pepper; press grated parmesan onto both sides.",
      "Air-fry pork chops at 380°F for 10–12 minutes until internal temp reaches 145°F, flipping halfway.",
      "Toss broccoli florets with oil and a pinch of salt; air-fry 5 minutes until edges crisp."
    ],
    chefTip: "No breadcrumbs needed—parmesan builds a naturally gluten-free golden crust."
  },
  {
    id: "air-fryer-cajun-shrimp-peppers",
    title: "Air-Fryer Cajun Shrimp & Bell Peppers",
    summary: "Fast 10-minute spiced white shrimp and blistered sweet bell peppers served with fluffy jasmine rice.",
    cuisine: "Seafood",
    primaryProtein: "shrimp",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 9,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["air-fryer"],
    nutrition: {"calories":320,"proteinG":39,"carbsG":34,"fatG":2},
    ingredients: [
      { name: "Large white shrimp (peeled)", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["shrimp"], weight: 5 },
      { name: "Sweet bell peppers (sliced)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 3 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Olive oil, paprika & garlic powder", quantityNum: 2, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["olive oil", "paprika"], weight: 0 }
    ],
    steps: [
      "Cook jasmine rice while tossing shrimp and sliced peppers with olive oil, paprika, garlic powder, salt, and black pepper.",
      "Air-fry peppers at 400°F for 5 minutes to start charring.",
      "Add shrimp to the basket and air-fry 4 more minutes until pink and curled; serve over warm rice."
    ],
    chefTip: "Keep a spare bag of frozen BOGO shrimp on hand for emergency 15-minute dinners."
  },
  {
    id: "air-fryer-garlic-steak-bites-potatoes",
    title: "Air-Fryer Garlic Steak Bites & Potatoes",
    summary: "Seared cubed beef bites and crispy golden russet potatoes tossed in garlicky butter and herbs.",
    cuisine: "American",
    primaryProtein: "beef",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 16,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["air-fryer"],
    nutrition: {"calories":665,"proteinG":41,"carbsG":46,"fatG":36},
    ingredients: [
      { name: "Sirloin steak (cubed)", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["steak", "sirloin", "beef"], weight: 5 },
      { name: "Russet potatoes (diced)", quantityNum: 1.5, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potato", "potatoes"], weight: 4 },
      { name: "Kerrygold or unsalted butter", quantityNum: 2, unit: "tbsp", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["butter", "kerrygold"], weight: 2 },
      { name: "Olive oil, garlic & thyme", quantityNum: 1, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["olive oil", "garlic"], weight: 0 }
    ],
    steps: [
      "Toss diced potatoes with olive oil, salt, and pepper; air-fry at 400°F for 11 minutes, shaking halfway.",
      "Add seasoned steak cubes to the basket and air-fry 4–5 minutes until browned and juicy.",
      "Melt butter with garlic powder and thyme and toss everything together right before serving."
    ],
    chefTip: "Use Ore-Ida frozen diced potatoes on busy nights to shave off chopping time."
  },
  {
    id: "sheet-pan-greek-chicken-tomatoes",
    title: "Sheet-Pan Greek Chicken & Blistered Tomatoes",
    summary: "Oregano-lemon roasted chicken breasts, burst grape tomatoes, sweet peppers, and crisp potatoes on one pan.",
    cuisine: "Mediterranean",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 24,
    dietaryTags: ["gluten-free", "dairy-free", "kid-friendly"],
    cookingMethods: ["sheet-pan", "baked"],
    nutrition: {"calories":450,"proteinG":57,"carbsG":38,"fatG":8},
    ingredients: [
      { name: "Boneless skinless chicken breasts", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken tenderloin", "chicken thigh"], weight: 5 },
      { name: "Grape tomatoes", quantityNum: 1, unit: "pint", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "cherry tomatoes", "tomato"], weight: 3 },
      { name: "Sweet bell peppers", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 3 },
      { name: "Russet potatoes (diced)", quantityNum: 1, unit: "lb", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potato", "potatoes"], weight: 3 },
      { name: "Olive oil, lemon & oregano", quantityNum: 2, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["olive oil", "lemon", "oregano"], weight: 0 }
    ],
    steps: [
      "Heat oven to 425°F. Toss diced potatoes, sliced peppers, and tomatoes with olive oil, oregano, salt, and pepper.",
      "Nestle chicken breasts on the sheet pan, brush with olive oil and lemon juice, and roast 22–24 minutes until 165°F.",
      "Spoon blistered tomato juices over sliced chicken right before serving."
    ],
    chefTip: "One-pan cleanup and slices neatly over bagged salad kits for next-day lunches."
  },
  {
    id: "sheet-pan-teriyaki-pork-broccoli",
    title: "Sheet-Pan Teriyaki Pork & Broccoli",
    summary: "Oven-roasted tenderloin medallions glazed in sweet-savory soy sauce with charred broccoli over jasmine rice.",
    cuisine: "Asian",
    primaryProtein: "pork",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 20,
    dietaryTags: ["dairy-free", "kid-friendly"],
    cookingMethods: ["sheet-pan", "baked"],
    nutrition: {"calories":530,"proteinG":42,"carbsG":37,"fatG":24},
    ingredients: [
      { name: "Pork tenderloin (sliced)", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["pork tenderloin", "pork loin", "pork"], weight: 5 },
      { name: "Broccoli florets", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "steamfresh"], weight: 4 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 4 },
      { name: "Soy sauce & honey", quantityNum: 4, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["soy sauce", "honey"], weight: 1 },
      { name: "Olive oil & garlic powder", quantityNum: 1, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil", "garlic powder"], weight: 0 }
    ],
    steps: [
      "Heat oven to 425°F and start cooking jasmine rice.",
      "Whisk soy sauce, honey, and garlic powder; toss sliced pork medallions with half the glaze and broccoli with olive oil.",
      "Roast 16–18 minutes until pork reaches 145°F and broccoli browns; drizzle remaining glaze over bowls."
    ],
    chefTip: "Pork tenderloin cooks just as fast as chicken breast and frequently goes BOGO at Publix."
  },
  {
    id: "no-cook-mediterranean-chickpea-salad-bowls",
    title: "No-Cook Mediterranean Chickpea Salad Bowls",
    summary: "Zero-stove meal pairing crisp chopped salad greens, rinsed chickpeas, grape tomatoes, and cheddar.",
    cuisine: "Mediterranean",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 0,
    dietaryTags: ["vegetarian", "gluten-free"],
    cookingMethods: ["no-cook"],
    nutrition: {"calories":270,"proteinG":18,"carbsG":38,"fatG":7},
    ingredients: [
      { name: "Chickpeas (drained & rinsed)", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chickpeas", "garbanzo", "beans"], weight: 5 },
      { name: "Chopped salad kit", quantityNum: 1, unit: "bag", aisle: "Produce", isPantryStaple: false, matchKeywords: ["chopped salad", "salad kit"], weight: 4 },
      { name: "Grape tomatoes (halved)", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "cherry tomatoes", "tomato"], weight: 3 },
      { name: "Shredded mozzarella cheese", quantityNum: 0.75, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["mozzarella", "italian blend"], weight: 3 },
      { name: "Olive oil & vinegar", quantityNum: 2, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["olive oil", "vinegar"], weight: 0 }
    ],
    steps: [
      "Toss bagged chopped salad kit with its included dressing in a large serving bowl.",
      "Fold in rinsed chickpeas, halved grape tomatoes, and shredded mozzarella.",
      "Finish with a drizzle of olive oil, splash of vinegar, and black pepper; serve immediately."
    ],
    chefTip: "Zero dishes and beats summer heat in 10 minutes flat."
  },
  {
    id: "no-cook-chilled-shrimp-black-bean-salad",
    title: "No-Cook Chilled Shrimp & Black Bean Salad",
    summary: "Ready-to-eat chilled shrimp tossed with black beans, chunky salsa, bell peppers, and crunchy salad greens.",
    cuisine: "Seafood",
    primaryProtein: "shrimp",
    baseServings: 4,
    prepMinutes: 12,
    cookMinutes: 0,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["no-cook"],
    nutrition: {"calories":295,"proteinG":43,"carbsG":25,"fatG":3},
    ingredients: [
      { name: "Cooked chilled white shrimp", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["shrimp"], weight: 5 },
      { name: "Black beans (drained & rinsed)", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 3 },
      { name: "Chunky salsa", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 3 },
      { name: "Chopped salad kit", quantityNum: 1, unit: "bag", aisle: "Produce", isPantryStaple: false, matchKeywords: ["chopped salad", "salad kit"], weight: 3 },
      { name: "Sweet bell peppers (diced)", quantityNum: 1, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 2 }
    ],
    steps: [
      "Pat thawed cooked shrimp dry and chop into bite-sized pieces.",
      "Toss shrimp with black beans, diced bell pepper, and chunky salsa so the salsa acts as a zesty dressing.",
      "Serve chilled over crunchy chopped salad greens."
    ],
    chefTip: "Uses BOGO cooked peeled shrimp straight from the bag with zero stovetop heat."
  },
  {
    id: "no-cook-chicken-cheddar-sourdough-club",
    title: "No-Cook Chicken & Cheddar Sourdough Club",
    summary: "Shredded rotisserie or deli chicken layered on sourdough slices with sharp cheddar, tomatoes, and spinach.",
    cuisine: "American",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 0,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["no-cook"],
    nutrition: {"calories":620,"proteinG":61,"carbsG":49,"fatG":20},
    ingredients: [
      { name: "Cooked shredded chicken breast", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken", "rotisserie", "chicken breast"], weight: 5 },
      { name: "Publix sourdough loaf", quantityNum: 8, unit: "thick slices", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["sourdough", "bread"], weight: 4 },
      { name: "Sharp cheddar slices", quantityNum: 4, unit: "slices", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "cheese"], weight: 3 },
      { name: "Baby spinach", quantityNum: 2, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 2 },
      { name: "Grape tomatoes (sliced)", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 2 },
      { name: "Dijon mustard", quantityNum: 2, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["mustard"], weight: 0 }
    ],
    steps: [
      "Spread Dijon mustard lightly across sourdough bread slices.",
      "Layer shredded chicken, sharp cheddar, sliced tomatoes, and fresh baby spinach onto four slices.",
      "Top with remaining sourdough slices, press gently, and halve diagonally to serve."
    ],
    chefTip: "Wrap leftover half-sandwiches tightly in foil for grab-and-go work lunches."
  },
  {
    id: "slow-cooker-beef-broccoli",
    title: "Slow-Cooker Beef & Broccoli Bowls",
    summary: "Tender flank or chuck beef slow-simmered in savory garlic-soy glaze over jasmine rice with steamed broccoli florets.",
    cuisine: "Asian",
    primaryProtein: "beef",
    baseServings: 4,
    prepMinutes: 12,
    cookMinutes: 240,
    dietaryTags: ["dairy-free", "gluten-free"],
    cookingMethods: ["slow-cooker", "one-pot"],
    nutrition: { calories: 560, proteinG: 42, carbsG: 52, fatG: 18 },
    ingredients: [
      { name: "Beef chuck roast or flank steak (sliced thin)", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["beef", "flank steak", "chuck roast", "steak"], weight: 5 },
      { name: "Broccoli crowns (florets)", quantityNum: 4, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "broccoli florets"], weight: 3 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 3 },
      { name: "Gluten-free soy sauce or tamari", quantityNum: 0.5, unit: "cup", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["soy sauce", "tamari"], weight: 1 },
      { name: "Low-sodium beef or vegetable broth", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["broth", "stock"], weight: 2 },
      { name: "Garlic & ginger", quantityNum: 2, unit: "tbsp", aisle: "Produce", isPantryStaple: true, matchKeywords: ["garlic"], weight: 0 }
    ],
    steps: [
      "Whisk soy sauce, broth, minced garlic, and ginger in the slow cooker.",
      "Nestle sliced beef into the sauce and cook on LOW for 4 hours (or HIGH for 2 hours) until fork-tender.",
      "Stir in broccoli florets for the final 15 minutes and serve hot over cooked jasmine rice."
    ],
    chefTip: "Doubles cleanly for next-day meal-prep bowls; keep broccoli crisp-tender when reheating."
  },
  {
    id: "sheet-pan-steak-fajitas",
    title: "Sheet-Pan Steak & Bell Pepper Fajitas",
    summary: "Juicy sliced sirloin roasted with sweet bell peppers, onions, and warm tortillas for zero-fuss taco night.",
    cuisine: "Tex-Mex",
    primaryProtein: "beef",
    baseServings: 4,
    prepMinutes: 12,
    cookMinutes: 18,
    dietaryTags: ["dairy-free", "kid-friendly"],
    cookingMethods: ["sheet-pan"],
    nutrition: { calories: 540, proteinG: 40, carbsG: 46, fatG: 20 },
    ingredients: [
      { name: "Sirloin or flank steak (sliced strips)", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["steak", "sirloin", "flank steak", "beef"], weight: 5 },
      { name: "Sweet bell peppers (sliced)", quantityNum: 3, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 4 },
      { name: "Flour tortillas", quantityNum: 8, unit: "tortillas", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["tortilla", "tortillas"], weight: 3 },
      { name: "Chunky salsa", quantityNum: 1, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Chili powder, cumin & garlic powder", quantityNum: 2, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["seasoning"], weight: 0 }
    ],
    steps: [
      "Heat oven to 425°F. Toss sliced bell peppers and steak strips with olive oil, chili powder, cumin, garlic powder, salt, and pepper.",
      "Spread on a parchment-lined sheet pan in an even layer and roast 14–16 minutes until charred at the edges.",
      "Broil 2 minutes for extra sizzle and serve inside warm tortillas topped with chunky salsa."
    ],
    chefTip: "Pairs neatly with a BOGO 3-pack of bell peppers and a second taco or salsa night."
  },
  {
    id: "air-fryer-beef-cheddar-sliders",
    title: "Air-Fryer Beef & Cheddar Sliders with Chopped Salad",
    summary: "Crispy juicy mini beef burgers melted with sharp cheddar on toasted brioche buns alongside a crunchy chopped salad.",
    cuisine: "American",
    primaryProtein: "beef",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 14,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["air-fryer"],
    nutrition: { calories: 640, proteinG: 39, carbsG: 42, fatG: 34 },
    ingredients: [
      { name: "Lean ground beef", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["ground beef", "beef"], weight: 5 },
      { name: "Brioche buns", quantityNum: 4, unit: "buns", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["brioche", "hamburger buns", "buns"], weight: 3 },
      { name: "Sharp cheddar cheese", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "sharp cheddar", "cheese"], weight: 3 },
      { name: "Chopped salad kit", quantityNum: 1, unit: "bag", aisle: "Produce", isPantryStaple: false, matchKeywords: ["chopped salad", "salad kit"], weight: 3 },
      { name: "Grape tomatoes (halved)", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 2 },
      { name: "Garlic powder & black pepper", quantityNum: 1, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["garlic powder"], weight: 0 }
    ],
    steps: [
      "Form ground beef into 4–8 seasoned patties and place in a lightly oiled air-fryer basket.",
      "Air-fry at 380°F for 9–11 minutes, flipping halfway, until internal temp reaches 160°F.",
      "Top with sharp cheddar for 1 minute to melt, tuck into toasted brioche buns, and plate with chopped salad and grape tomatoes."
    ],
    chefTip: "Stretch BOGO sharp cheddar and chopped salad kits across tacos and bowls later this week."
  },
  {
    id: "sheet-pan-honey-garlic-pork",
    title: "Sheet-Pan Honey Garlic Pork Tenderloin & Green Beans",
    summary: "Oven-roasted pork tenderloin brushed in honey-garlic glaze with crisp green beans and roasted russet potatoes.",
    cuisine: "American",
    primaryProtein: "pork",
    baseServings: 4,
    prepMinutes: 12,
    cookMinutes: 25,
    dietaryTags: ["dairy-free", "gluten-free", "kid-friendly"],
    cookingMethods: ["sheet-pan", "baked"],
    nutrition: { calories: 510, proteinG: 41, carbsG: 44, fatG: 18 },
    ingredients: [
      { name: "Pork tenderloin", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["pork tenderloin", "pork loin", "pork"], weight: 5 },
      { name: "Russet potatoes (cubed)", quantityNum: 1.5, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["russet potato", "idaho potato", "potatoes"], weight: 4 },
      { name: "Fresh green beans (trimmed)", quantityNum: 1, unit: "lb", aisle: "Produce", isPantryStaple: false, matchKeywords: ["green beans"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Honey & garlic", quantityNum: 3, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["honey", "garlic"], weight: 0 }
    ],
    steps: [
      "Heat oven to 425°F. Toss cubed russet potatoes with olive oil, salt, and pepper on a sheet pan and roast 10 minutes.",
      "Nestle pork tenderloin alongside potatoes, brush with honey-garlic glaze, and add green beans tossed in oil.",
      "Roast 15 minutes until pork reaches 145°F; rest 5 minutes before slicing."
    ],
    chefTip: "Pork tenderloin is frequently BOGO in Florida — freeze the 2nd loin for an effortless future sheet-pan dinner."
  },
  {
    id: "slow-cooker-mojo-pork-bowls",
    title: "Slow-Cooker Cuban Mojo Pork & Black Bean Bowls",
    summary: "Citrus-garlic shredded pork piled over jasmine rice with seasoned black beans and sweet bell peppers.",
    cuisine: "Tex-Mex",
    primaryProtein: "pork",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 300,
    dietaryTags: ["dairy-free", "gluten-free"],
    cookingMethods: ["slow-cooker", "one-pot"],
    nutrition: { calories: 580, proteinG: 40, carbsG: 56, fatG: 21 },
    ingredients: [
      { name: "Boneless pork shoulder or loin", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["pork shoulder", "pork loin", "pork roast", "pork"], weight: 5 },
      { name: "Black beans (drained & rinsed)", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 4 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 3 },
      { name: "Sweet bell peppers (diced)", quantityNum: 1, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 2 },
      { name: "Lime juice, cumin & garlic", quantityNum: 3, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["lime", "garlic"], weight: 0 }
    ],
    steps: [
      "Rub pork with cumin, minced garlic, salt, pepper, and lime juice; add to slow cooker with diced bell pepper and 1/4 cup water.",
      "Cook on LOW for 5 hours (or HIGH for 3 hours) until easy to shred with two forks.",
      "Fold warmed black beans into bowls of jasmine rice and top generously with juicy shredded mojo pork."
    ],
    chefTip: "Shredded mojo pork freezes brilliantly — make a 2× batch for effortless Tuesday leftovers."
  },
  {
    id: "air-fryer-crispy-tofu-peanut-noodles",
    title: "Air-Fryer Crispy Tofu & Peanut Noodle Bowls",
    summary: "Golden extra-firm tofu cubes tossed over warm pasta noodles with broccoli, bell pepper, and savory peanut-soy sauce.",
    cuisine: "Asian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 12,
    cookMinutes: 18,
    dietaryTags: ["vegetarian", "dairy-free"],
    cookingMethods: ["air-fryer"],
    nutrition: { calories: 520, proteinG: 37, carbsG: 50, fatG: 19 },
    ingredients: [
      { name: "Extra-firm high-protein tofu", quantityNum: 2, unit: "14 oz blocks", aisle: "Produce", isPantryStaple: false, matchKeywords: ["tofu"], weight: 5 },
      { name: "Whole-wheat spaghetti or noodles", quantityNum: 12, unit: "oz box", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["spaghetti", "pasta", "noodles"], weight: 4 },
      { name: "Broccoli crowns (florets)", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli", "broccoli florets"], weight: 3 },
      { name: "Sweet bell pepper (sliced)", quantityNum: 1, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 2 },
      { name: "Peanut butter", quantityNum: 0.33, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["peanut butter"], weight: 1 },
      { name: "Soy sauce & garlic", quantityNum: 3, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["soy sauce", "garlic"], weight: 0 }
    ],
    steps: [
      "Press tofu dry, cube, toss with a drizzle of oil and pinch of salt, and air-fry at 390°F for 13–15 minutes shaking halfway until crisp.",
      "Boil noodles and add broccoli florets during the last 2 minutes; drain well.",
      "Whisk peanut butter, soy sauce, garlic, and warm water into a glossy sauce and toss with noodles, sliced bell pepper, and crispy tofu."
    ],
    chefTip: "High-protein vegetarian anchor that stretches BOGO pasta and broccoli with pantry peanut butter."
  },
  {
    id: "high-protein-cottage-cheese-ziti",
    title: "High-Protein Cottage Cheese & Spinach Baked Ziti",
    summary: "Creamy blended cottage cheese folded into rich marinara, tender pasta, baby spinach, and bubbly mozzarella.",
    cuisine: "Italian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 25,
    dietaryTags: ["vegetarian", "kid-friendly"],
    cookingMethods: ["baked"],
    nutrition: { calories: 560, proteinG: 39, carbsG: 62, fatG: 17 },
    ingredients: [
      { name: "Ziti, penne, or rigatoni pasta", quantityNum: 16, unit: "oz box", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["penne", "rigatoni", "pasta", "ziti"], weight: 4 },
      { name: "Marinara sauce", quantityNum: 24, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "tomato sauce", "red pasta sauce"], weight: 4 },
      { name: "Low-fat cottage cheese", quantityNum: 2, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cottage cheese"], weight: 4 },
      { name: "Shredded mozzarella cheese", quantityNum: 1.5, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["mozzarella", "italian blend", "italian cheese"], weight: 4 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 3 },
      { name: "Italian seasoning & garlic powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["seasoning"], weight: 0 }
    ],
    steps: [
      "Heat oven to 375°F. Boil pasta 2 minutes shy of al dente and drain.",
      "Blend cottage cheese with garlic powder and Italian seasoning until silky smooth; fold into cooked pasta with marinara and baby spinach.",
      "Transfer to a baking dish, top with mozzarella, and bake 20 minutes until golden and bubbling."
    ],
    chefTip: "Blending cottage cheese delivers ricotta-like creaminess with 39g of protein per serving."
  },
  {
    id: "no-cook-mediterranean-lentil-bowls",
    title: "No-Cook Mediterranean Lentil & Feta Power Bowls",
    summary: "Ready-to-eat steamed lentils layered with baby spinach, grape tomatoes, crisp bell pepper, chickpeas, and feta cheese.",
    cuisine: "Mediterranean",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 0,
    dietaryTags: ["vegetarian", "gluten-free"],
    cookingMethods: ["no-cook"],
    nutrition: { calories: 470, proteinG: 26, carbsG: 56, fatG: 16 },
    ingredients: [
      { name: "Steamed lentils (drained & rinsed)", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["lentils", "steamed lentils"], weight: 4 },
      { name: "Chickpeas (drained & rinsed)", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chickpeas", "garbanzo"], weight: 3 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 3 },
      { name: "Grape tomatoes (halved)", quantityNum: 1.5, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 3 },
      { name: "Crumbled feta cheese", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["feta", "cheese"], weight: 3 },
      { name: "Olive oil & lemon juice", quantityNum: 3, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Rinse and drain lentils and chickpeas well, then pat dry with a paper towel.",
      "Toss lentils, chickpeas, halved grape tomatoes, and baby spinach with olive oil, lemon juice, salt, and pepper.",
      "Divide into bowls and finish generously with crumbled feta cheese."
    ],
    chefTip: "Zero heat required — holds up beautifully in the fridge for 3 days of lunches."
  },
  {
    id: "sheet-pan-chicken-souvlaki-bowls",
    title: "Sheet-Pan Lemon-Herb Chicken Souvlaki Bowls",
    summary: "Juicy oregano-lemon chicken roasted alongside sweet bell peppers and grape tomatoes, finished with feta over rice.",
    cuisine: "Mediterranean",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 12,
    cookMinutes: 22,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["sheet-pan", "baked"],
    nutrition: { calories: 515, proteinG: 48, carbsG: 42, fatG: 17 },
    ingredients: [
      { name: "Boneless skinless chicken breasts (cubed)", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken thigh", "chicken"], weight: 5 },
      { name: "Sweet bell peppers (chopped)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 3 },
      { name: "Grape tomatoes", quantityNum: 1.5, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 3 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 3 },
      { name: "Crumbled feta cheese", quantityNum: 0.75, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["feta", "cheese"], weight: 2 },
      { name: "Olive oil, lemon & oregano", quantityNum: 3, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Heat oven to 425°F. Toss cubed chicken, bell peppers, and grape tomatoes with olive oil, oregano, salt, and pepper.",
      "Spread on a sheet pan and roast 20 minutes until chicken is golden and reaches 165°F.",
      "Spoon over warm jasmine rice and finish with lemon juice and crumbled feta."
    ],
    chefTip: "High-protein Mediterranean crowd-pleaser using everyday Publix BOGO chicken and produce."
  },
  {
    id: "air-fryer-blackened-fish-tacos",
    title: "Air-Fryer Blackened Fish Tacos with Cabbage Slaw",
    summary: "Flaky white fish fillets crisped in the air fryer with smoky paprika and tucked into warm tortillas with crunchy slaw.",
    cuisine: "Seafood",
    primaryProtein: "fish",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 12,
    dietaryTags: ["dairy-free"],
    cookingMethods: ["air-fryer"],
    nutrition: { calories: 440, proteinG: 37, carbsG: 44, fatG: 12 },
    ingredients: [
      { name: "Tilapia or cod fillets", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["tilapia", "cod", "white fish", "mahi", "fish"], weight: 5 },
      { name: "Flour tortillas", quantityNum: 8, unit: "tortillas", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["tortilla", "tortillas"], weight: 3 },
      { name: "Chopped salad kit or cabbage slaw", quantityNum: 1, unit: "bag", aisle: "Produce", isPantryStaple: false, matchKeywords: ["chopped salad", "salad kit", "slaw", "cabbage"], weight: 3 },
      { name: "Chunky salsa", quantityNum: 0.75, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 2 },
      { name: "Olive oil", quantityNum: 1.5, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Smoked paprika, cumin & garlic powder", quantityNum: 1.5, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["seasoning"], weight: 0 }
    ],
    steps: [
      "Pat fish fillets dry, brush lightly with olive oil, and coat with smoked paprika, cumin, garlic powder, salt, and pepper.",
      "Air-fry at 390°F for 8–10 minutes until flaky and golden edges form.",
      "Break fish into chunks inside warm tortillas and pile high with crunchy slaw and chunky salsa."
    ],
    chefTip: "Fresh or frozen Publix BOGO fish fillets go from freezer to dinner table in under 25 minutes."
  },
  // Wave 7: White Fish / Seafood (+4)
  {
    id: "sheet-pan-lemon-garlic-cod-green-beans",
    title: "Sheet-Pan Lemon-Garlic Cod & Green Beans",
    summary: "Flaky baked cod fillets roasted alongside tender green beans and halved baby potatoes with bright lemon-garlic butter.",
    cuisine: "Seafood",
    primaryProtein: "fish",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 17,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["sheet-pan", "baked"],
    nutrition: { calories: 390, proteinG: 39, carbsG: 28, fatG: 13 },
    ingredients: [
      { name: "Cod fillets", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["cod", "white fish", "tilapia", "fish"], weight: 5 },
      { name: "Fresh green beans (trimmed)", quantityNum: 1, unit: "lb", aisle: "Produce", isPantryStaple: false, matchKeywords: ["green beans", "beans"], weight: 3 },
      { name: "Baby potatoes (halved)", quantityNum: 1, unit: "lb", aisle: "Produce", isPantryStaple: false, matchKeywords: ["potato", "potatoes"], weight: 3 },
      { name: "Butter (melted)", quantityNum: 2, unit: "tbsp", aisle: "Dairy & Eggs", isPantryStaple: true, matchKeywords: ["butter"], weight: 1 },
      { name: "Garlic (minced)", quantityNum: 3, unit: "cloves", aisle: "Produce", isPantryStaple: true, matchKeywords: ["garlic"], weight: 1 },
      { name: "Lemon juice & dried parsley", quantityNum: 2, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["lemon", "parsley"], weight: 0 }
    ],
    steps: [
      "Heat oven to 425°F. Toss halved potatoes with half the butter, salt, and pepper on a sheet pan and roast 10 minutes.",
      "Push potatoes aside, add green beans and cod fillets, and drizzle with remaining butter, garlic, and lemon juice.",
      "Roast 12–14 minutes more until cod flakes easily with a fork."
    ],
    chefTip: "Pairs neatly with Publix BOGO frozen cod fillets and fresh green beans for a light high-protein weeknight meal."
  },
  {
    id: "skillet-cajun-tilapia-rice-bowls",
    title: "18-Minute Cajun Tilapia & Bell Pepper Rice Bowls",
    summary: "Blackened Cajun tilapia fillets seared crisp in a skillet with sweet bell peppers, served over steamed jasmine rice.",
    cuisine: "Seafood",
    primaryProtein: "fish",
    baseServings: 4,
    prepMinutes: 6,
    cookMinutes: 12,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["skillet"],
    nutrition: { calories: 465, proteinG: 41, carbsG: 46, fatG: 11 },
    ingredients: [
      { name: "Tilapia fillets", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["tilapia", "cod", "white fish", "fish"], weight: 5 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 3 },
      { name: "Sweet bell peppers (sliced)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 3 },
      { name: "Grape tomatoes", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 2 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Cajun seasoning", quantityNum: 1.5, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["cajun", "seasoning"], weight: 0 }
    ],
    steps: [
      "Cook jasmine rice according to package directions (or microwave a BOGO pouch to hit 18 minutes).",
      "Season tilapia with Cajun spice and sear in olive oil 3 minutes per side until blackened and flaky; transfer to a plate.",
      "Sauté sliced bell peppers and grape tomatoes 4 minutes in the same skillet, then serve over rice topped with tilapia."
    ],
    chefTip: "Mild Cajun blends keep this kid-friendly while giving mild white fish bold smoky flavor."
  },
  {
    id: "baked-parmesan-herb-white-fish-broccoli",
    title: "Baked Parmesan-Herb Tilapia & Roasted Broccoli",
    summary: "Oven-baked white fish brushed with garlic olive oil and crisp Parmesan crust, plated beside golden broccoli florets.",
    cuisine: "Mediterranean",
    primaryProtein: "fish",
    baseServings: 4,
    prepMinutes: 7,
    cookMinutes: 15,
    dietaryTags: ["gluten-free", "kid-friendly"],
    cookingMethods: ["sheet-pan", "baked"],
    nutrition: { calories: 420, proteinG: 43, carbsG: 14, fatG: 20 },
    ingredients: [
      { name: "White fish fillets (tilapia or cod)", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["tilapia", "cod", "white fish", "mahi", "fish"], weight: 5 },
      { name: "Broccoli florets", quantityNum: 16, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["broccoli"], weight: 3 },
      { name: "Grated Parmesan cheese", quantityNum: 0.75, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["parmesan", "cheese"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Garlic powder & Italian seasoning", quantityNum: 1.5, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["seasoning"], weight: 0 }
    ],
    steps: [
      "Heat oven to 425°F. Toss broccoli florets with 1 tbsp olive oil, salt, and pepper on a lined sheet pan.",
      "Arrange fish fillets alongside broccoli, brush with remaining olive oil, and press Parmesan, garlic powder, and Italian seasoning onto each fillet.",
      "Bake 14–15 minutes until fish flakes cleanly and Parmesan turns lightly golden."
    ],
    chefTip: "Uses a frozen BOGO broccoli bag and parmesan shaker in a single cleanup-free pan."
  },
  {
    id: "air-fryer-mahi-mango-salsa-bowls",
    title: "Air-Fryer Chili-Lime Mahi & Black Bean Rice Bowls",
    summary: "Tender mahi-mahi crisped in the air fryer with chili-lime rub over cilantro rice, black beans, and chunky salsa.",
    cuisine: "Tex-Mex",
    primaryProtein: "fish",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 12,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["air-fryer"],
    nutrition: { calories: 485, proteinG: 42, carbsG: 50, fatG: 12 },
    ingredients: [
      { name: "Mahi-mahi or cod fillets", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["mahi", "cod", "tilapia", "white fish", "fish"], weight: 5 },
      { name: "Black beans (drained & rinsed)", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 3 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 3 },
      { name: "Chunky salsa", quantityNum: 0.75, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 2 },
      { name: "Olive oil", quantityNum: 1.5, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Chili powder, cumin & lime juice", quantityNum: 1.5, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["chili powder", "lime"], weight: 0 }
    ],
    steps: [
      "Coat mahi fillets with olive oil, chili powder, cumin, salt, and pepper.",
      "Air-fry at 390°F for 9–11 minutes until cooked through and golden.",
      "Warm black beans and assemble bowls over rice with flaked mahi, salsa, and a squeeze of lime."
    ],
    chefTip: "Frozen Publix BOGO mahi fillets thaw fast in cold water and turn crisp without breading."
  },
  // Wave 7: High-Protein Vegetarian (+4, >=30g P)
  {
    id: "high-protein-cottage-cheese-marinara-baked-ziti",
    title: "High-Protein Cottage Cheese & Spinach Baked Penne",
    summary: "Blended cottage cheese melts into warm marinara, spinach, and penne under bubbling mozzarella for a protein-packed meatless bake.",
    cuisine: "Italian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 22,
    dietaryTags: ["vegetarian", "kid-friendly"],
    cookingMethods: ["baked", "one-pot"],
    nutrition: { calories: 520, proteinG: 35, carbsG: 58, fatG: 16 },
    ingredients: [
      { name: "Penne or rigatoni pasta", quantityNum: 16, unit: "oz box", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["penne", "rigatoni", "pasta"], weight: 4 },
      { name: "Marinara sauce", quantityNum: 24, unit: "oz jar", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["marinara", "pasta sauce", "tomato sauce"], weight: 4 },
      { name: "Low-fat cottage cheese", quantityNum: 2, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cottage cheese"], weight: 5 },
      { name: "Shredded mozzarella", quantityNum: 1.5, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["mozzarella", "cheese"], weight: 3 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 2 },
      { name: "Garlic powder & dried basil", quantityNum: 1.5, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["garlic"], weight: 0 }
    ],
    steps: [
      "Heat oven to 400°F and boil pasta 1 minute shy of al dente, tossing spinach into the colander as you drain.",
      "Whisk or blend cottage cheese with marinara, garlic powder, and basil until silky.",
      "Fold pasta and spinach into sauce in a baking dish, top with mozzarella, and bake 18–20 minutes until bubbly."
    ],
    chefTip: "Cottage cheese blends seamlessly into BOGO marinara to add ~14g protein per serving with zero extra meat."
  },
  {
    id: "skillet-edamame-tofu-teriyaki-rice",
    title: "20-Minute Sesame Tofu & Edamame Broccoli Skillet",
    summary: "Crispy cubed tofu, sweet shelled edamame, and broccoli tossed in glossy garlic teriyaki sauce over jasmine rice.",
    cuisine: "Asian",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 12,
    dietaryTags: ["vegetarian", "dairy-free", "kid-friendly"],
    cookingMethods: ["skillet", "one-pot"],
    nutrition: { calories: 480, proteinG: 36, carbsG: 50, fatG: 15 },
    ingredients: [
      { name: "Extra-firm or high-protein tofu", quantityNum: 28, unit: "oz", aisle: "Produce", isPantryStaple: false, matchKeywords: ["tofu"], weight: 5 },
      { name: "Shelled edamame (frozen)", quantityNum: 12, unit: "oz bag", aisle: "Frozen", isPantryStaple: false, matchKeywords: ["edamame"], weight: 4 },
      { name: "Broccoli florets", quantityNum: 12, unit: "oz bag", aisle: "Frozen", isPantryStaple: false, matchKeywords: ["broccoli"], weight: 3 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 3 },
      { name: "Teriyaki or soy sauce", quantityNum: 0.33, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["teriyaki", "soy sauce"], weight: 2 },
      { name: "Olive or sesame oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil", "sesame oil"], weight: 1 }
    ],
    steps: [
      "Pat tofu dry, cube, and sear in oil over medium-high heat 6–7 minutes until golden on two sides.",
      "Add broccoli florets and shelled edamame with 2 tbsp water; cover 3 minutes to steam crisp-tender.",
      "Stir in teriyaki sauce until glossy and spoon over warm jasmine rice."
    ],
    chefTip: "Doubling tofu with BOGO frozen edamame delivers complete plant protein in one pan."
  },
  {
    id: "slow-cooker-three-bean-lentil-chili",
    title: "Slow-Cooker High-Protein Lentil & Black Bean Chili",
    summary: "Hearty slow-simmered red/brown lentils, black beans, tomatoes, and sweet bell peppers finished with cheddar.",
    cuisine: "Comfort",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 240,
    dietaryTags: ["vegetarian", "gluten-free"],
    cookingMethods: ["slow-cooker", "one-pot"],
    nutrition: { calories: 455, proteinG: 31, carbsG: 62, fatG: 9 },
    ingredients: [
      { name: "Dry lentils (rinsed)", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["lentils", "dry lentils"], weight: 5 },
      { name: "Black beans (drained & rinsed)", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 4 },
      { name: "Diced tomatoes or tomato sauce", quantityNum: 28, unit: "oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["diced tomatoes", "tomato sauce", "marinara"], weight: 3 },
      { name: "Sweet bell pepper (diced)", quantityNum: 1, unit: "large", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 2 },
      { name: "Shredded cheddar cheese", quantityNum: 1, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "cheese"], weight: 2 },
      { name: "Vegetable broth", quantityNum: 3, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["vegetable broth", "broth"], weight: 2 },
      { name: "Chili powder, cumin & garlic powder", quantityNum: 2.5, unit: "tbsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["chili powder"], weight: 0 }
    ],
    steps: [
      "Combine rinsed lentils, black beans, tomatoes, diced bell pepper, vegetable broth, and spices in the slow cooker.",
      "Cook on HIGH 4 hours (or LOW 7 hours) until lentils are tender and chili is thick.",
      "Ladle into bowls and top generously with shredded cheddar cheese."
    ],
    chefTip: "Doubles effortlessly for Cook 5 leftover nights — the flavor gets even richer by day two."
  },
  {
    id: "mediterranean-crispy-chickpea-halloumi-bowls",
    title: "Mediterranean Crispy Chickpea, Lentil & Feta Power Skillet",
    summary: "Spiced chickpeas and steamed lentils pan-toasted with spinach, grape tomatoes, and generous crumbled feta over rice.",
    cuisine: "Mediterranean",
    primaryProtein: "vegetarian",
    baseServings: 4,
    prepMinutes: 6,
    cookMinutes: 14,
    dietaryTags: ["vegetarian", "gluten-free"],
    cookingMethods: ["skillet", "one-pot"],
    nutrition: { calories: 510, proteinG: 32, carbsG: 56, fatG: 17 },
    ingredients: [
      { name: "Steamed lentils", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["lentils", "steamed lentils"], weight: 4 },
      { name: "Chickpeas (drained & rinsed)", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chickpeas", "garbanzo"], weight: 3 },
      { name: "Crumbled feta cheese", quantityNum: 1.25, unit: "cups", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["feta", "cheese"], weight: 3 },
      { name: "Baby spinach", quantityNum: 4, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 3 },
      { name: "Grape tomatoes (halved)", quantityNum: 1.5, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 2 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Cumin, oregano & garlic powder", quantityNum: 1.5, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["oregano"], weight: 0 }
    ],
    steps: [
      "Warm olive oil in a large skillet and toast dried chickpeas with cumin, oregano, and garlic powder 6 minutes.",
      "Fold in lentils and grape tomatoes, cooking 5 minutes until hot and blistered.",
      "Remove from heat, wilt spinach into the warm mixture, and top with crumbled feta."
    ],
    chefTip: "All pantry cans + BOGO salad greens make this a fast high-protein meatless rescue meal."
  },
  // Wave 7: Ultra-Fast <=20m & No-Cook (+4)
  {
    id: "no-cook-rotisserie-chicken-mediterranean-wraps",
    title: "No-Cook Greek Chicken, Spinach & Feta Wraps",
    summary: "Shredded chicken rolled in soft tortillas with baby spinach, grape tomatoes, feta, and lemon-olive oil dressing.",
    cuisine: "Mediterranean",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 12,
    cookMinutes: 0,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["no-cook"],
    nutrition: { calories: 495, proteinG: 40, carbsG: 38, fatG: 20 },
    ingredients: [
      { name: "Cooked shredded or rotisserie chicken", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["rotisserie", "cooked chicken", "chicken"], weight: 5 },
      { name: "Flour tortillas (large)", quantityNum: 4, unit: "tortillas", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["tortilla", "tortillas"], weight: 3 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 3 },
      { name: "Grape tomatoes (halved)", quantityNum: 1, unit: "cup", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 2 },
      { name: "Crumbled feta cheese", quantityNum: 0.75, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["feta", "cheese"], weight: 2 },
      { name: "Olive oil & lemon juice", quantityNum: 2.5, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Toss shredded chicken, spinach, and halved grape tomatoes with olive oil, lemon juice, salt, and pepper.",
      "Scatter crumbled feta across the center of each flour tortilla and pile on the chicken mixture.",
      "Roll tightly, slice in half diagonally, and serve immediately or chill for later."
    ],
    chefTip: "Zero stovetop heat — grab a hot Publix deli rotisserie chicken plus BOGO wraps and greens."
  },
  {
    id: "no-cook-tuna-white-bean-italian-salad",
    title: "No-Cook Tuscan Tuna, White Bean & Tomato Bowls",
    summary: "Chilled pantry tuna tossed with creamy white beans, baby spinach, grape tomatoes, and zesty lemon-herb olive oil.",
    cuisine: "Mediterranean",
    primaryProtein: "fish",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 0,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["no-cook"],
    nutrition: { calories: 430, proteinG: 38, carbsG: 34, fatG: 15 },
    ingredients: [
      { name: "Chunk light or albacore tuna (drained)", quantityNum: 20, unit: "oz", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["tuna", "canned tuna", "fish"], weight: 5 },
      { name: "White beans / cannellini (drained)", quantityNum: 2, unit: "15 oz cans", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["white beans", "cannellini", "beans"], weight: 4 },
      { name: "Baby spinach", quantityNum: 4, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 3 },
      { name: "Grape tomatoes (halved)", quantityNum: 1.5, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 3 },
      { name: "Olive oil & lemon juice", quantityNum: 3, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Dried oregano, salt & black pepper", quantityNum: 1.5, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["oregano"], weight: 0 }
    ],
    steps: [
      "Whisk olive oil, lemon juice, oregano, salt, and black pepper in a large serving bowl.",
      "Fold in rinsed white beans, halved grape tomatoes, and baby spinach to coat evenly.",
      "Top with flaked tuna and toss gently once before serving."
    ],
    chefTip: "Pantry-stable dinner that comes together in 10 minutes flat with zero cooking."
  },
  {
    id: "no-cook-southwest-shrimp-avocado-salad",
    title: "No-Cook Southwest Chilled Shrimp & Black Bean Salad",
    summary: "Chilled cooked shrimp tossed over crisp chopped salad kit greens, black beans, sweet peppers, and chunky salsa.",
    cuisine: "Tex-Mex",
    primaryProtein: "shrimp",
    baseServings: 4,
    prepMinutes: 15,
    cookMinutes: 0,
    dietaryTags: ["gluten-free", "dairy-free"],
    cookingMethods: ["no-cook"],
    nutrition: { calories: 395, proteinG: 36, carbsG: 32, fatG: 13 },
    ingredients: [
      { name: "Cooked peeled shrimp (thawed)", quantityNum: 1.5, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["cooked shrimp", "shrimp"], weight: 5 },
      { name: "Chopped salad kit", quantityNum: 1, unit: "bag", aisle: "Produce", isPantryStaple: false, matchKeywords: ["chopped salad", "salad kit", "lettuce"], weight: 4 },
      { name: "Black beans (drained & rinsed)", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 3 },
      { name: "Sweet bell pepper (diced)", quantityNum: 1, unit: "large", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 2 },
      { name: "Chunky salsa", quantityNum: 0.75, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 2 },
      { name: "Olive oil & lime juice", quantityNum: 1.5, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 }
    ],
    steps: [
      "Pat thawed cooked shrimp dry and toss with lime juice, olive oil, salt, and pepper.",
      "Build bowls with the chopped salad kit greens, rinsed black beans, and diced bell pepper.",
      "Pile shrimp on top and spoon chunky salsa across as a bright, light dressing."
    ],
    chefTip: "Fresh BOGO Publix cooked shrimp makes a crisp summer supper with zero pans to wash."
  },
  {
    id: "fast-garlic-shrimp-gnocchi-skillet",
    title: "15-Minute Garlic Butter Shrimp & Spinach Gnocchi",
    summary: "Plump shrimp seared with garlic butter, blistered grape tomatoes, baby spinach, and pillowy pan-seared potato gnocchi.",
    cuisine: "Italian",
    primaryProtein: "shrimp",
    baseServings: 4,
    prepMinutes: 5,
    cookMinutes: 10,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["skillet", "one-pot"],
    nutrition: { calories: 535, proteinG: 36, carbsG: 54, fatG: 18 },
    ingredients: [
      { name: "Large peeled shrimp", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["shrimp"], weight: 5 },
      { name: "Shelf-stable potato gnocchi", quantityNum: 16, unit: "oz package", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["gnocchi"], weight: 4 },
      { name: "Baby spinach", quantityNum: 3, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["spinach", "greens"], weight: 3 },
      { name: "Grape tomatoes", quantityNum: 1.5, unit: "cups", aisle: "Produce", isPantryStaple: false, matchKeywords: ["grape tomatoes", "tomato"], weight: 3 },
      { name: "Grated Parmesan cheese", quantityNum: 0.5, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["parmesan", "cheese"], weight: 2 },
      { name: "Butter & olive oil", quantityNum: 2.5, unit: "tbsp", aisle: "Dairy & Eggs", isPantryStaple: true, matchKeywords: ["butter", "olive oil"], weight: 1 },
      { name: "Garlic (minced)", quantityNum: 3, unit: "cloves", aisle: "Produce", isPantryStaple: true, matchKeywords: ["garlic"], weight: 1 }
    ],
    steps: [
      "Sear potato gnocchi directly in olive oil and butter 4–5 minutes until lightly crisp on the outside.",
      "Push gnocchi aside, add shrimp, garlic, and grape tomatoes, and sauté 3 minutes until shrimp turn pink.",
      "Toss in baby spinach until just wilted, then finish with Parmesan and black pepper."
    ],
    chefTip: "No boiling pot needed — dry gnocchi pans straight into chewy-crisp bites in 5 minutes."
  },
  // Wave 7: Asian & Comfort Classics (+3)
  {
    id: "one-pot-korean-ground-beef-rice-bowls",
    title: "20-Minute Korean-Style Ground Beef & Broccoli Bowls",
    summary: "Savory-sweet ginger-garlic ground beef simmered with soy sauce and broccoli over fluffy jasmine rice.",
    cuisine: "Asian",
    primaryProtein: "beef",
    baseServings: 4,
    prepMinutes: 6,
    cookMinutes: 14,
    dietaryTags: ["dairy-free", "kid-friendly"],
    cookingMethods: ["skillet", "one-pot"],
    nutrition: { calories: 560, proteinG: 38, carbsG: 52, fatG: 21 },
    ingredients: [
      { name: "Lean ground beef", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["ground beef", "beef"], weight: 5 },
      { name: "Broccoli florets", quantityNum: 12, unit: "oz bag", aisle: "Frozen", isPantryStaple: false, matchKeywords: ["broccoli"], weight: 3 },
      { name: "Jasmine rice", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["jasmine rice", "rice"], weight: 3 },
      { name: "Soy sauce or teriyaki sauce", quantityNum: 0.33, unit: "cup", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["soy sauce", "teriyaki"], weight: 2 },
      { name: "Honey or brown sugar", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["honey", "brown sugar"], weight: 1 },
      { name: "Garlic (minced)", quantityNum: 3, unit: "cloves", aisle: "Produce", isPantryStaple: true, matchKeywords: ["garlic"], weight: 1 }
    ],
    steps: [
      "Brown ground beef in a large skillet over medium-high heat, breaking into small crumbles; drain excess fat.",
      "Stir in garlic, soy sauce, honey, and steamed broccoli florets; simmer 3–4 minutes until glossy.",
      "Serve hot over bowls of jasmine rice."
    ],
    chefTip: "Classic 20-minute weeknight staple that stretches 1 lb of BOGO ground beef across 4 generous bowls."
  },
  {
    id: "slow-cooker-chicken-tortilla-soup",
    title: "Slow-Cooker Chicken, Black Bean & Salsa Tortilla Soup",
    summary: "Dump-and-go tender shredded chicken simmered in spiced broth with black beans, salsa, and crushed tortillas.",
    cuisine: "Comfort",
    primaryProtein: "chicken",
    baseServings: 4,
    prepMinutes: 10,
    cookMinutes: 240,
    dietaryTags: ["kid-friendly"],
    cookingMethods: ["slow-cooker", "one-pot"],
    nutrition: { calories: 445, proteinG: 42, carbsG: 44, fatG: 11 },
    ingredients: [
      { name: "Boneless skinless chicken breasts", quantityNum: 1.25, unit: "lbs", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["chicken breast", "chicken"], weight: 5 },
      { name: "Black beans (drained & rinsed)", quantityNum: 1, unit: "15 oz can", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["black beans", "beans"], weight: 3 },
      { name: "Chunky salsa", quantityNum: 1.5, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["salsa", "picante"], weight: 3 },
      { name: "Chicken broth", quantityNum: 4, unit: "cups", aisle: "Pantry & Pasta", isPantryStaple: false, matchKeywords: ["chicken broth", "broth", "stock"], weight: 3 },
      { name: "Flour tortillas (cut into strips)", quantityNum: 4, unit: "tortillas", aisle: "Bakery", isPantryStaple: false, matchKeywords: ["tortilla", "tortillas"], weight: 2 },
      { name: "Shredded cheddar cheese", quantityNum: 0.75, unit: "cup", aisle: "Dairy & Eggs", isPantryStaple: false, matchKeywords: ["cheddar", "cheese"], weight: 2 },
      { name: "Cumin & chili powder", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["cumin"], weight: 0 }
    ],
    steps: [
      "Add chicken breasts, black beans, salsa, chicken broth, cumin, and chili powder to the slow cooker.",
      "Cook on HIGH 4 hours (or LOW 6–7 hours), then shred chicken directly in the pot with two forks.",
      "Ladle into bowls and top with shredded cheddar and toasted tortilla strips."
    ],
    chefTip: "Freezes beautifully in meal-prep jars — ideal for a 2× Batch Monday cook night."
  },
  {
    id: "sheet-pan-smoked-sausage-pierogi-peppers",
    title: "Sheet-Pan Smoked Sausage, Potato & Sweet Pepper Bake",
    summary: "Savory browned sausage links roasted with crispy cubed potatoes and sweet bell peppers in a single cozy pan.",
    cuisine: "Comfort",
    primaryProtein: "sausage",
    baseServings: 4,
    prepMinutes: 8,
    cookMinutes: 22,
    dietaryTags: ["gluten-free", "dairy-free", "kid-friendly"],
    cookingMethods: ["sheet-pan", "baked"],
    nutrition: { calories: 545, proteinG: 28, carbsG: 42, fatG: 29 },
    ingredients: [
      { name: "Smoked or Italian sausage (sliced)", quantityNum: 1, unit: "lb", aisle: "Meat & Seafood", isPantryStaple: false, matchKeywords: ["sausage", "kielbasa"], weight: 5 },
      { name: "Russet or baby potatoes (diced)", quantityNum: 1.5, unit: "lbs", aisle: "Produce", isPantryStaple: false, matchKeywords: ["potato", "potatoes"], weight: 4 },
      { name: "Sweet bell peppers (chopped)", quantityNum: 2, unit: "medium", aisle: "Produce", isPantryStaple: false, matchKeywords: ["bell pepper", "sweet pepper"], weight: 3 },
      { name: "Olive oil", quantityNum: 2, unit: "tbsp", aisle: "Pantry & Pasta", isPantryStaple: true, matchKeywords: ["olive oil"], weight: 1 },
      { name: "Smoked paprika, garlic powder & thyme", quantityNum: 2, unit: "tsp", aisle: "Spices & Condiments", isPantryStaple: true, matchKeywords: ["paprika"], weight: 0 }
    ],
    steps: [
      "Heat oven to 425°F. Toss diced potatoes and bell peppers with olive oil, paprika, garlic powder, thyme, salt, and pepper.",
      "Scatter sliced sausage across the sheet pan in a single even layer.",
      "Roast 22 minutes, tossing halfway, until potatoes are crisp-tender and sausage edges are caramelized."
    ],
    chefTip: "Stretch the 2nd BOGO pack of sausage into weekend breakfast hash or penne pasta."
  }
];
