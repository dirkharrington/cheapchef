# Testing and Contributing

---

## Running Checks

```bash
# Strict TypeScript check across shared/, server/, client/, and tests/
npm run typecheck

# Unit & Supertest API integration suite
npm test

# Production Vite build (full-stack & static GitHub Pages modes)
npm run build
VITE_STATIC_MODE=true npm run build
```

---

## Test Suite Overview (`tests/`)

| File | Coverage |
| :--- | :--- |
| `tests/bogoParser.test.ts` | Positive/negative BOGO regex detection, cooking vs. household classification, boilerplate-stripping paste parser |
| `tests/bogoFetcher.test.ts` | Mocked Flipp `flyers` + `flyers/{id}` responses, multi-flyer discovery, skipping Spanish circulars, `BOGO*` cleanup, 30-min cache hits |
| `tests/localMenuService.test.ts` | 7-day generation, 50-recipe catalog integrity, custom recipe matching, `vegetarian` / dislikes / budget / favorites / hidden rules, FL vs. Half-Off `bogoRule`, lock-aware reroll & swap ranking |
| `tests/menuEditorService.test.ts` | Lock/skip/reorder/swap/replace/undo helpers, `applyBogoRuleToMenu`, `markIngredientAsPantry`, `repriceMenuWithBogos`, custom extras, `pruneCheckedKeys` |
| `tests/pricingService.test.ts` | 50% BOGO circular pricing, estimated filler prices, pantry `$0`, serving scaling, `inferPublixBogoRuleFromZip` |
| `tests/quantityMath.test.ts` | Unit conversion and quantity consolidation across dinners |
| `tests/prepGuideService.test.ts` | 2-for-1 split tips, Meat & Seafood thaw cues, FL vs. Half-Off Singles bonus stockpile handling |
| `tests/stepTimers.test.ts` | Recipe step duration detection for Cook Mode countdown timers |
| `tests/menuShareAndCalendar.test.ts` | Compressed `#plan=` URL sharing round-trip and RFC 5545 `.ics` calendar export |
| `tests/shoppingExport.test.ts` | Google Keep, Apple Notes HTML/text, Markdown checklists, custom extras, and custom `aisleOrder` |
| `tests/appleNotesService.test.ts` | AppleScript quoting/escaping and macOS support checks |
| `tests/api.test.ts` | Supertest integration tests against `createApp()` for all `/api/*` routes including `bogoRule`, `customRecipes`, swaps, and locks |

---

## Adding Recipes to the Local Catalog

Recipes live in `server/data/recipeCatalog.ts`. Each `CatalogRecipe` follows this structure:

```ts
{
  id: "unique-kebab-id",
  title: "Sheet-Pan Herb Chicken & Veggies",
  summary: "Short appetizing summary shown on the day card.",
  cuisine: "Mediterranean",       // Used to vary consecutive nights
  primaryProtein: "chicken",      // Used to vary consecutive nights
  baseServings: 4,
  prepMinutes: 10,
  cookMinutes: 20,
  dietaryTags: ["gluten-free", "dairy-free", "kid-friendly"],
  ingredients: [
    {
      name: "Boneless skinless chicken breasts",
      quantityNum: 1.5,
      unit: "lbs",
      aisle: "Meat & Seafood",
      isPantryStaple: false,
      matchKeywords: ["chicken breast", "chicken"],
      weight: 5                   // 5 = hero ingredient, 2-3 = supporting
    }
  ],
  steps: [
    "Step 1...",
    "Step 2..."
  ],
  chefTip: "Helpful note on reusing the 2nd BOGO pack."
}
```

### Guidelines for New Recipes
- Keep `dietaryTags` accurate so filters (`vegetarian`, `gluten-free`, `dairy-free`, `kid-friendly`) never return mismatched ingredients.
- Keep `matchKeywords` specific enough to avoid false positives (e.g., use `"chicken breast"` rather than bare `"chicken"` when matching raw poultry).
- Run `npm run typecheck && npm test` before opening a pull request.
