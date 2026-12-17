import type { BogoCategory, BogoItem } from "../../shared/types.js";

export const SAMPLE_VALID_RANGE = "Wed Dec 16 – Tue Dec 22";

interface RawSampleSeed {
  id: string;
  name: string;
  description: string;
  priceText: string;
  price: number;
  category: BogoCategory;
  isCookingIngredient: boolean;
}

const SAMPLE_SEEDS: RawSampleSeed[] = [
  {
    id: "sample-chicken-breasts",
    name: "GreenWise Boneless Skinless Chicken Breasts",
    description: "USDA Grade A, raised without antibiotics, 16–20 oz pack",
    priceText: "BOGO · Save up to $7.99",
    price: 7.99,
    category: "protein",
    isCookingIngredient: true
  },
  {
    id: "sample-italian-sausage",
    name: "Johnsonville Mild Italian Pork Sausage Links",
    description: "19 oz package, fresh",
    priceText: "BOGO · Save up to $6.49",
    price: 6.49,
    category: "protein",
    isCookingIngredient: true
  },
  {
    id: "sample-ground-turkey",
    name: "Butterball 93% Lean Ground Turkey",
    description: "16 oz tray",
    priceText: "BOGO · Save up to $5.99",
    price: 5.99,
    category: "protein",
    isCookingIngredient: true
  },
  {
    id: "sample-white-shrimp",
    name: "Publix Large White Shrimp (26–30 ct)",
    description: "Previously frozen, peeled & deveined, 12 oz bag",
    priceText: "BOGO · Save up to $9.99",
    price: 9.99,
    category: "protein",
    isCookingIngredient: true
  },
  {
    id: "sample-salmon-fillets",
    name: "Fresh Atlantic Salmon Fillets",
    description: "Responsibly sourced, boneless portions, 12 oz pack",
    priceText: "BOGO · Save up to $11.49",
    price: 11.49,
    category: "protein",
    isCookingIngredient: true
  },
  {
    id: "sample-baby-spinach",
    name: "Fresh Attitude Organic Baby Spinach",
    description: "5 oz clamshell, triple washed",
    priceText: "BOGO · Save up to $3.99",
    price: 3.99,
    category: "produce",
    isCookingIngredient: true
  },
  {
    id: "sample-bell-peppers",
    name: "Sweet Bell Peppers (Red, Yellow & Orange 3-Pack)",
    description: "Crisp tri-color bell peppers",
    priceText: "BOGO · Save up to $4.49",
    price: 4.49,
    category: "produce",
    isCookingIngredient: true
  },
  {
    id: "sample-grape-tomatoes",
    name: "NatureSweet Cherubs Grape Tomatoes",
    description: "10 oz pint",
    priceText: "BOGO · Save up to $3.99",
    price: 3.99,
    category: "produce",
    isCookingIngredient: true
  },
  {
    id: "sample-mushrooms",
    name: "Publix Sliced Baby Bella Mushrooms",
    description: "8 oz package",
    priceText: "BOGO · Save up to $2.99",
    price: 2.99,
    category: "produce",
    isCookingIngredient: true
  },
  {
    id: "sample-chopped-salad",
    name: "Fresh Express Chopped Salad Kits",
    description: "Assorted varieties, 9.3–13 oz bag",
    priceText: "BOGO · Save up to $4.79",
    price: 4.79,
    category: "produce",
    isCookingIngredient: true
  },
  {
    id: "sample-russet-potatoes",
    name: "Idaho Russet Potatoes",
    description: "5 lb bag",
    priceText: "BOGO · Save up to $4.99",
    price: 4.99,
    category: "produce",
    isCookingIngredient: true
  },
  {
    id: "sample-broccoli-crowns",
    name: "Fresh Broccoli Crowns",
    description: "Crisp green florets, per lb",
    priceText: "BOGO · Save up to $2.99",
    price: 2.99,
    category: "produce",
    isCookingIngredient: true
  },
  {
    id: "sample-raos-marinara",
    name: "Rao's Homemade Marinara Sauce",
    description: "24 oz jar",
    priceText: "BOGO · Save up to $8.99",
    price: 8.99,
    category: "pantry",
    isCookingIngredient: true
  },
  {
    id: "sample-barilla-pasta",
    name: "Barilla Pasta (Penne, Spaghetti, or Rigatoni)",
    description: "12–16 oz box",
    priceText: "BOGO · Save up to $2.19",
    price: 2.19,
    category: "pantry",
    isCookingIngredient: true
  },
  {
    id: "sample-jasmine-rice",
    name: "Mahatma Jasmine Rice",
    description: "2 lb bag",
    priceText: "BOGO · Save up to $4.49",
    price: 4.49,
    category: "pantry",
    isCookingIngredient: true
  },
  {
    id: "sample-black-beans",
    name: "Bush's Best Black Beans",
    description: "15 oz can, seasoned or original",
    priceText: "BOGO · Save up to $1.89",
    price: 1.89,
    category: "pantry",
    isCookingIngredient: true
  },
  {
    id: "sample-chicken-broth",
    name: "Swanson Chicken Broth or Stock",
    description: "32 oz carton",
    priceText: "BOGO · Save up to $3.49",
    price: 3.49,
    category: "pantry",
    isCookingIngredient: true
  },
  {
    id: "sample-flour-tortillas",
    name: "Mission Soft Taco Flour Tortillas",
    description: "10 count, 17.5 oz bag",
    priceText: "BOGO · Save up to $3.79",
    price: 3.79,
    category: "pantry",
    isCookingIngredient: true
  },
  {
    id: "sample-pace-salsa",
    name: "Pace Chunky Salsa or Picante Sauce",
    description: "16 oz jar",
    priceText: "BOGO · Save up to $3.69",
    price: 3.69,
    category: "pantry",
    isCookingIngredient: true
  },
  {
    id: "sample-olive-oil",
    name: "Bertolli Extra Virgin Olive Oil",
    description: "16.9 oz bottle",
    priceText: "BOGO · Save up to $10.49",
    price: 10.49,
    category: "pantry",
    isCookingIngredient: true
  },
  {
    id: "sample-alfredo-sauce",
    name: "Classico Creamy Alfredo Pasta Sauce",
    description: "15 oz jar",
    priceText: "BOGO · Save up to $4.29",
    price: 4.29,
    category: "pantry",
    isCookingIngredient: true
  },
  {
    id: "sample-mozzarella",
    name: "Sargento Shredded Mozzarella Cheese",
    description: "7–8 oz pouch",
    priceText: "BOGO · Save up to $4.59",
    price: 4.59,
    category: "dairy",
    isCookingIngredient: true
  },
  {
    id: "sample-sharp-cheddar",
    name: "Tillamook Sharp Cheddar Shredded Cheese",
    description: "8 oz pouch",
    priceText: "BOGO · Save up to $4.99",
    price: 4.99,
    category: "dairy",
    isCookingIngredient: true
  },
  {
    id: "sample-irish-butter",
    name: "Kerrygold Pure Irish Butter",
    description: "8 oz foil block, salted or unsalted",
    priceText: "BOGO · Save up to $4.89",
    price: 4.89,
    category: "dairy",
    isCookingIngredient: true
  },
  {
    id: "sample-sour-cream",
    name: "Daisy Pure & Natural Sour Cream",
    description: "16 oz tub",
    priceText: "BOGO · Save up to $3.29",
    price: 3.29,
    category: "dairy",
    isCookingIngredient: true
  },
  {
    id: "sample-brioche-buns",
    name: "Nature's Own Brioche Style Hamburger Buns",
    description: "4–8 count pack",
    priceText: "BOGO · Save up to $4.29",
    price: 4.29,
    category: "bakery",
    isCookingIngredient: true
  },
  {
    id: "sample-sourdough-loaf",
    name: "Publix Bakery Mountain Sourdough Bread",
    description: "16 oz crusty loaf",
    priceText: "BOGO · Save up to $4.49",
    price: 4.49,
    category: "bakery",
    isCookingIngredient: true
  },
  {
    id: "sample-potato-gnocchi",
    name: "DeLallo Potato Gnocchi",
    description: "16 oz package, shelf-stable or refrigerated",
    priceText: "BOGO · Save up to $3.99",
    price: 3.99,
    category: "pantry",
    isCookingIngredient: true
  },
  {
    id: "sample-frozen-broccoli",
    name: "Birds Eye Steamfresh Broccoli Florets",
    description: "10.8 oz frozen bag",
    priceText: "BOGO · Save up to $2.99",
    price: 2.99,
    category: "frozen",
    isCookingIngredient: true
  },
  {
    id: "sample-tide-pods",
    name: "Tide Pods Laundry Detergent Pacs",
    description: "25–42 count tub",
    priceText: "BOGO · Save up to $13.49",
    price: 13.49,
    category: "household",
    isCookingIngredient: false
  },
  {
    id: "sample-bounty-towels",
    name: "Bounty Select-A-Size Paper Towels",
    description: "6 double rolls",
    priceText: "BOGO · Save up to $14.99",
    price: 14.99,
    category: "household",
    isCookingIngredient: false
  },
  {
    id: "sample-coca-cola",
    name: "Coca-Cola Products 12-Pack Cans",
    description: "12 fl oz cans, assorted flavors",
    priceText: "BOGO · Save up to $9.99",
    price: 9.99,
    category: "beverage",
    isCookingIngredient: false
  },
  {
    id: "sample-ice-cream",
    name: "Ben & Jerry's Ice Cream Pint",
    description: "16 oz pint, assorted flavors",
    priceText: "BOGO · Save up to $6.49",
    price: 6.49,
    category: "snacks",
    isCookingIngredient: false
  }
];

export function getSampleBogos(): BogoItem[] {
  return SAMPLE_SEEDS.map((item) => ({
    ...item,
    saleStory: "Buy 1 Get 1 Free",
    source: "sample",
    selected: item.isCookingIngredient
  }));
}
