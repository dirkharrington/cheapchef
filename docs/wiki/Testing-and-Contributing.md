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

# Playwright E2E smoke tests (desktop 1280×800 + mobile 390×844)
npm run test:e2e
```

---

## Test Suite Overview (`tests/` & `e2e/`)

There are **15 Vitest + Supertest suites (`82` tests)** and **14 Playwright E2E tests** (`7` specs run across `desktop-chromium` and `mobile-chromium`).

| File | Coverage |
| :--- | :--- |
| `tests/bogoParser.test.ts` | Positive/negative BOGO regex detection, cooking vs. household classification, boilerplate-stripping paste parser |
| `tests/bogoFetcher.test.ts` | Mocked Flipp `flyers` + `flyers/{id}` responses, multi-flyer discovery, skipping Spanish circulars, `BOGO*` cleanup, 30-min cache hits |
| `tests/localMenuService.test.ts` | 7-day generation, 75-recipe catalog integrity (including `beef >= 6`, `pork >= 6`, `cookingMethods`, `nutritionGoals`, & macro bounds), `cookNights` auto-leftovers, broth/`oz`-prefix parsing, Fridge Clearance `$0` boosting, custom recipe matching, `vegetarian` / dislikes / budget / favorites / hidden rules, FL vs. Half-Off `bogoRule`, lock-aware reroll & swap ranking |
| `tests/wave6Features.test.ts` | `mustUseBogoIds` anchor boost, `avoidLastWeekRepeats` exclusion, `countCatalogMatchesByBogo()`, `getCatalogExplorerEntries()`, `buildDayRecipeFromCatalogId()`, deterministic `WeeklyPrepTimelineItem.id`, `extractFridgeNameFromBogo()`, built-in/custom `weeklyPresets`, coupon/receipt History KPIs & CSV columns |
| `tests/menuEditorService.test.ts` | Lock/skip/reorder/swap/replace/undo helpers, `getAutoLeftoverPairs`, `applyAutoLeftoverPlan`, `setDayServings`, `setLeftoversSource`, drift-free base-snapshot scaling, `applyBogoRuleToMenu`, `markIngredientAsPantry`, `repriceMenuWithBogos`, custom extras, `pruneCheckedKeys` |
| `tests/historyInsightsAndNotes.test.ts` | 20-week History Insights KPIs, chart geometry, Top 6 BOGO winners, formula-safe RFC 4180 CSV export, recipe note keys, single-batch fork draft conversion, and profile backup `recipeNotes` merge/replace |
| `tests/pricingService.test.ts` | 50% BOGO circular pricing, estimated filler prices, pantry `$0`, serving scaling, `inferPublixBogoRuleFromZip` |
| `tests/quantityMath.test.ts` | Unit conversion, `scaleIngredientAmount`, and quantity consolidation across dinners |
| `tests/prepGuideService.test.ts` | 2-for-1 split tips, `batchCookItems`, `fridgeUseItems`, Meat & Seafood thaw cues, FL vs. Half-Off Singles bonus stockpile handling |
| `tests/recipeTextParserAndBackup.test.ts` | Plain-text and Schema.org `Recipe` JSON-LD paste import, decimal preservation, full profile JSON backup/restore (`Merge` vs. `Replace`) |
| `tests/stepTimers.test.ts` | Recipe step duration detection for Cook Mode countdown timers |
| `tests/menuShareAndCalendar.test.ts` | Compressed `#plan=` URL sharing round-trip and RFC 5545 `.ics` calendar export |
| `tests/shoppingExport.test.ts` | Google Keep, Apple Notes HTML/text, Markdown checklists, custom extras, and custom `aisleOrder` |
| `tests/appleNotesService.test.ts` | AppleScript quoting/escaping and macOS support checks |
| `tests/api.test.ts` | Supertest integration tests against `createApp()` for all `/api/*` routes including `mustUseBogoIds`, `avoidLastWeekRepeats`, `cookNights`, `nutritionGoals`, `bogoRule`, `fridgeItems`, `cookingMethods`, `customRecipes`, swaps, and locks |
| `e2e/smoke.spec.ts` | Playwright desktop (`1280×800`) + mobile (`390×844`) tests: sample load, Must-Use BOGO star, Weekly Preset, Cookbook assign (`75 of 75`), fridge/method filters, servings stepper, `Cook 5` auto-leftovers, weekly avg macros, Kitchen Notes + `Customize Copy` fork, History Insights SVG chart/CSV, Prep Guide checklist + `Save 2nd Pack`, Checkout Coupons & Actual Receipt tracking, Undo, Paste-to-Import, Profile Backup modal, Dark Mode overflow check, and delayed-font + `beforeinstallprompt` CLS `< 0.05` |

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
  cookingMethods: ["sheet-pan", "baked"],
  nutrition: { calories: 460, proteinG: 48, carbsG: 24, fatG: 18 },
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
- Keep `dietaryTags` and `cookingMethods` accurate so filters (`vegetarian`, `gluten-free`, `dairy-free`, `kid-friendly`, `one-pot`, `sheet-pan`, etc.) never return mismatched ingredients.
- Compute `nutrition` using `estimateRecipeNutrition()` from `server/services/nutritionService.ts`.
- Keep `matchKeywords` specific enough to avoid false positives (e.g., use `"chicken breast"` rather than bare `"chicken"` when matching raw poultry).
- Run `npm run typecheck && npm test && npm run test:e2e` before opening a pull request.
