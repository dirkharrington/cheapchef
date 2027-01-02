# Menu Generation Engine

CheapChef's planner (`server/services/menuGenerator.ts`) orchestrates two complementary engines so weekly meal planning works both with **Gemini AI** and completely offline/zero-key via the **Local Recipe Matcher**.

---

## Hybrid Orchestration Flow

```mermaid
flowchart TD
    Req["POST /api/menu/generate<br/>(or static client call)"] --> Mode{"mode != 'local'<br/>&& GEMINI_API_KEY set?"}
    Mode -->|Yes| Gemini["generateGeminiWeeklyMenu()<br/>gemini-2.5-flash + MENU_RESPONSE_SCHEMA"]
    Gemini -->|Valid Zod JSON| ReturnGemini["Return { menu } (generator: 'gemini')"]
    Gemini -->|Error / Invalid JSON| Fallback["Log warning & call generateLocalWeeklyMenu()"]
    Fallback --> ReturnFallback["Return { menu, fallbackNotice }"]
    Mode -->|No| Local["generateLocalWeeklyMenu()"]
    Local --> ReturnLocal["Return { menu } (generator: 'local')"]
```

---

## 1. Gemini AI Engine (`geminiMenuService.ts`)

When `GEMINI_API_KEY` is configured on the Express server and `mode` is `"auto"` or `"gemini"`:
- Initializes `GoogleGenAI` from `@google/genai` using `GEMINI_MODEL` (defaults to `gemini-2.5-flash`).
- Enforces **structured JSON output** at the token layer via `responseMimeType: "application/json"` and `MENU_RESPONSE_SCHEMA` (built with `Type` from `@google/genai`).
- Prompts Gemini with all selected BOGO deals (including categories and price notes), **`MUST-USE ANCHOR BOGO DEALS`** (`mustUseBogoIds`), `excludeTitles` (when **`avoidLastWeekRepeats`** is active), household `servings`, `dietaryTags`, `maxPrepMinutes`, and `pantryStaples`.
- Instructs the model to:
  1. Build 7 cohesive dinners ordered `Monday` through `Sunday`.
  2. Anchor starred Must-Use BOGO deals and reuse 2-for-1 BOGO packages across multiple cuisines/dishes in the week so nothing spoils.
  3. Minimize non-BOGO `filler` groceries and share them across nights.
  4. Include `prepMinutes`, `cookMinutes`, `totalMinutes`, `steps`, and a `chefTip` for each day.
- Parses and validates the output against `WeeklyMenuOutputSchema` (Zod) before returning.

---

## 2. Local Recipe Matcher (`localMenuService.ts` + `bogoMatcher.ts` + `recipeCatalog.ts`)

Used automatically in GitHub Pages static mode, when `GEMINI_API_KEY` is unset, when `mode: "local"` is selected, or as a seamless fallback on Gemini errors.

### Catalog (`server/data/recipeCatalog.ts`) + Custom "My Recipes"
Contains **90 curated weeknight recipes** spanning Italian, Tex-Mex, American, Asian, Mediterranean, Comfort, Seafood (`fish: 6`), and High-Protein Vegetarian (`≥30g P: 7`) cuisines—with expanded **`slow-cooker` (`12`)**, **`air-fryer` (`14`)**, **`sheet-pan` (`15`)**, **`no-cook` (`8`)**, **`≤20m` (`21`)**, **`beef` (`6`)**, and **`pork` (`6`)** coverage, plus **`60` high-protein (`≥35g P`)** and **`57` light (`≤550 kcal`)** options. Every catalog recipe includes `cookingMethods` (`one-pot`, `sheet-pan`, `skillet`, `baked`, `slow-cooker`, `air-fryer`, `no-cook`) and per-serving `nutrition` estimates (`kcal / proteinG / carbsG / fatG`) computed by `server/services/nutritionService.ts` (`estimateRecipeNutrition`, including rules for white fish/tuna, tofu, lentils, edamame, and cottage cheese). User-created recipes from **My Recipes** (`preferences.customRecipes`, up to 50, including **Quick Paste-to-Import** and 1-click **Customize Copy** forks from any planned dinner) are merged via `customRecipeToCatalogRecipe()` in `server/services/bogoMatcher.ts`, which automatically derives BOGO `matchKeywords`, weights, cooking methods, and nutrition so family favorites participate in BOGO matching, Cookbook exploration, dietary/nutrition/dislike filters, serving scaling, and swap rankings with a gentle `+6` affinity boost when matching at least one BOGO deal.

### Shared Matcher Primitives (`server/services/bogoMatcher.ts`)
Pure browser-safe helpers extracted from `localMenuService.ts`: `SYNONYM_GROUPS`, `normalizeText()`, `isCompatibleBogoMatch()`, `findMatchingBogo()`, `findMatchingFridgeItem()`, `evaluateCatalog()`, `customRecipeToCatalogRecipe()`, `getCombinedCatalog()`, and **`countCatalogMatchesByBogo()`** (powers the live `N dinners` pills on BOGO cards). `localMenuService.ts` builds on these to expose **`getCatalogExplorerEntries()`** and **`buildDayRecipeFromCatalogId()`** for the interactive **Cookbook** modal.

### Filtering & Scoring Algorithm
1. **Dietary, Nutrition Goal, Time, Cooking Method, Exclusion & Hidden Filtering:** Filters the combined catalog to recipes matching all requested `dietaryTags`, `nutritionGoals` (`high-protein` `≥35g`, `light` `≤550 kcal` via `matchesNutritionGoals()`, softly falling back if fewer than 7 qualify), `maxPrepMinutes`, `cookingMethods` (OR match across selected tags, falling back softly if fewer than 7 recipes qualify), `excludedIngredients` ("Skip Ingredients"), `excludeTitles` (when **`avoidLastWeekRepeats`** excludes the last archived week's dinners), and `hiddenRecipeIds` (falling back gracefully only if fewer than 7 recipes qualify). When `"vegetarian"` is active, meat/seafood BOGO deals are also stripped from the matching pool so items like `"Swanson Chicken Broth"` never match vegetarian broth ingredients.
2. **Ingredient Matching & False-Positive Guards:**
   - Expands recipe `matchKeywords` using exact `SYNONYM_GROUPS` (e.g., `["marinara", "tomato sauce"]`, `["pasta", "penne", "spaghetti", "rigatoni", "linguine", "fettuccine"]`, `["bell pepper", "peppers", "sweet pepper"]`).
   - Prevents common grocery false positives (fresh vs. instant/frozen potatoes, broth vs. chicken breast, ketchup vs. fresh tomatoes, marinara vs. alfredo, peanut butter vs. butter, etc.).
   - Awards `ing.weight * 10` points for the first match of each BOGO item (`weight = 5` for primary proteins/bases, `2–4` for supporting produce/sauces/cheese).
3. **Greedy 7-Day Selection with Must-Use Anchors, Ratings, Variety, Auto-Leftovers, Nutrition Goals, Fridge Clearance, Cooking Methods, Budget, Favorites & BOGO Rule:**
   - Picks 7 distinct recipes for Monday–Sunday (preserving locked and skipped days when rerolling).
   - **Must-Use BOGO Anchor Boost (`mustUseBogoIds`):** Starred BOGO items receive a **`+45` anchor boost** (plus `+6` FL reuse encouragement) so must-use deals are prioritized early in the week.
   - **Family Meal Ratings (`recipeRatings`):** Local Matcher adjusts slot scores by **`5★: +16`**, **`4★: +8`**, **`2★: -18`**, and **`1★: -45`** (and Gemini AI receives resolved `4–5★` favorite titles and `1–2★` avoid titles inside `formatConstraints()`).
   - **Auto-Leftover Week Planner (`cookNights: 4 | 5 | 7`):** On fresh menu generation (`preservedDays.length === 0`), applies `applyAutoLeftoverPlan()` using `getAutoLeftoverPairs()` (`Cook 5`: `Mon→Tue`, `Thu→Fri`; `Cook 4`: `Mon→Tue`, `Wed→Thu`, `Fri→Sat`) to mark target days as linked `Leftovers` nights and scale their source dinners to `2× Batch`, skipping pairs that touch locked/skipped slots. Batch-friendly dishes receive a gentle `+6` boost on source slots, and Gemini mode receives matching prompt instructions.
   - **Nutrition Goals & Weekly Macro Summary:** Awards `+18` per meal matching requested `nutritionGoals` and surfaces a weighted weekly average macro badge in the menu header via `summarizeWeeklyNutrition()`.
   - **Fridge Clearance (`fridgeItems`):** Matches on-hand perishable items via `findMatchingFridgeItem()`, prices matching ingredients at `$0.00` (`priceSource: "fridge"`, `isFridgeItem: true`), routes them to `shoppingList.pantry` with `dealNote: "Fridge clearance ($0)"`, and boosts candidates (`+weight * 9` in catalog evaluation, `+10` per unused fridge item in slot selection).
   - **Cooking Method Boost:** Adds `+24` when a candidate matches any user-selected `cookingMethods` tag during slot scoring.
   - **Publix BOGO Rule Reuse Bonus:** Under **FL Buy 2 (`true-bogo`)**, awards `+8` for reusing a BOGO item on a second night so both packs are used; under **Non-FL Half-Off Singles (`half-price-singles`)**, softens that bonus to `+2` to favor broader weekly variety. Penalizes (`-4`) a 3rd+ reuse.
   - **Favorites / Budget / Custom Affinity:** Boosts favorited recipes (`+12`), custom recipes matching a BOGO (`+6`), and meals under the per-night `weeklyBudget / 7` target while strongly penalizing hidden (`-120`), disliked (`-80`), and over-budget meals.
   - **Consecutive Variety Penalties:** Penalizes back-to-back nights with the same `primaryProtein` (`-18`) or `cuisine` (`-8`), and discourages using the same protein more than twice all week (`-12`).
4. **Drift-Free Base-Snapshot Scaling, Leftovers & Smart Quantity Math:** Each ingredient stores `baseAmount`, `baseRegularCost`, `baseFinalCost`, and `baseBogoSavings` at `baseServings`. Per-day servings overrides (`1–12`) and **Cook-Once / Eat-Twice** leftover links (`leftoversFromDay` → automatic `batchMultiplier` on the source night) rescale cleanly from base snapshots via `scaleIngredientAmount()` in `server/services/quantityMath.ts`, avoiding rounding drift across repeated edits. Compatible units are consolidated across days (`1 cup + 1 cup` → `2 cups`, `8 tbsp + 1/2 cup` → `1 cup`).
5. **Shopping List Consolidation & Interactive Prep Guide:**
   - **`bogo`:** Deduplicated matched BOGO items adapting copy to `bogoRule` (`"1 deal (Get 2nd free)"` vs. `"1 pack/unit (50% off single)"`), accounting for `totalBatchPacks`.
   - **`filler`:** Non-BOGO, non-pantry items grouped and sorted by grocery aisle (respecting custom `aisleOrder` in Shop Mode and exports).
   - **`pantry`:** Items marked `isPantryStaple`, matching user `pantryStaples` (updated live by clicking **"Have it"**), or matched by **Fridge Clearance** (`dealNote: "Fridge clearance ($0)"`).
   - **`custom`:** User-added extras and 1-click imported non-dinner BOGO deals.
   - **Prep Guide (`prepGuideService.ts`):** Assigns deterministic `id` values on `WeeklyPrepTimelineItem` tasks (persisted in `cheapchef:prep-checks`), splits multi-night BOGO packs, surfaces `batchCookItems` (`2× Batch` leftover links) and `fridgeUseItems`, generates Meat & Seafood thaw cues, exports `extractFridgeNameFromBogo()` for 1-click **`Save 2nd Pack → Next Week's Fridge`**, and adapts bonus 2nd-pack stockpile tips to the active `bogoRule`.
