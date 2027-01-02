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
- Prompts Gemini with all selected BOGO deals (including categories and price notes), household `servings`, `dietaryTags`, `maxPrepMinutes`, and `pantryStaples`.
- Instructs the model to:
  1. Build 7 cohesive dinners ordered `Monday` through `Sunday`.
  2. Reuse 2-for-1 BOGO packages across multiple cuisines/dishes in the week so nothing spoils.
  3. Minimize non-BOGO `filler` groceries and share them across nights.
  4. Include `prepMinutes`, `cookMinutes`, `totalMinutes`, `steps`, and a `chefTip` for each day.
- Parses and validates the output against `WeeklyMenuOutputSchema` (Zod) before returning.

---

## 2. Local Recipe Matcher (`localMenuService.ts` + `recipeCatalog.ts`)

Used automatically in GitHub Pages static mode, when `GEMINI_API_KEY` is unset, when `mode: "local"` is selected, or as a seamless fallback on Gemini errors.

### Catalog (`server/data/recipeCatalog.ts`) + Custom "My Recipes"
Contains **50 curated weeknight recipes** spanning Italian, Tex-Mex, American, Asian, Mediterranean, Comfort, Seafood, and Vegetarian cuisines—including **20+ dairy-free**, **20+ gluten-free**, **22+ vegetarian**, and **35+ quick (≤ 30 min)** dinners (including sheet-pan, slow-cooker, air-fryer, and one-pot options). User-created recipes from **My Recipes** (`preferences.customRecipes`, up to 50) are merged via `customRecipeToCatalogRecipe()`, which automatically derives BOGO `matchKeywords` and weights from each ingredient name so family favorites participate in BOGO matching, dietary/dislike filters, serving scaling, and swap rankings with a gentle `+6` affinity boost when matching at least one BOGO deal.

### Filtering & Scoring Algorithm
1. **Dietary, Time, Exclusion & Hidden Filtering:** Filters the combined catalog to recipes matching all requested `dietaryTags`, `maxPrepMinutes`, `excludedIngredients` ("Skip Ingredients"), and `hiddenRecipeIds` (falling back gracefully only if fewer than 7 recipes qualify). When `"vegetarian"` is active, meat/seafood BOGO deals are also stripped from the matching pool so items like `"Swanson Chicken Broth"` never match vegetarian broth ingredients.
2. **Ingredient Matching & False-Positive Guards:**
   - Expands recipe `matchKeywords` using exact `SYNONYM_GROUPS` (e.g., `["marinara", "tomato sauce"]`, `["pasta", "penne", "spaghetti", "rigatoni", "linguine", "fettuccine"]`, `["bell pepper", "peppers", "sweet pepper"]`).
   - Prevents common grocery false positives (fresh vs. instant/frozen potatoes, broth vs. chicken breast, ketchup vs. fresh tomatoes, marinara vs. alfredo, peanut butter vs. butter, etc.).
   - Awards `ing.weight * 10` points for the first match of each BOGO item (`weight = 5` for primary proteins/bases, `2–4` for supporting produce/sauces/cheese).
3. **Greedy 7-Day Selection with Variety, Budget, Favorites & BOGO Rule:**
   - Picks 7 distinct recipes for Monday–Sunday (preserving locked and skipped days when rerolling).
   - **Publix BOGO Rule Reuse Bonus:** Under **FL Buy 2 (`true-bogo`)**, awards `+8` for reusing a BOGO item on a second night so both packs are used; under **Non-FL Half-Off Singles (`half-price-singles`)**, softens that bonus to `+2` to favor broader weekly variety. Penalizes (`-4`) a 3rd+ reuse.
   - **Favorites / Budget / Custom Affinity:** Boosts favorited recipes (`+12`), custom recipes matching a BOGO (`+6`), and meals under the per-night `weeklyBudget / 7` target while strongly penalizing hidden (`-120`), disliked (`-80`), and over-budget meals.
   - **Consecutive Variety Penalties:** Penalizes back-to-back nights with the same `primaryProtein` (`-18`) or `cuisine` (`-8`), and discourages using the same protein more than twice all week (`-12`).
4. **Servings Scaling & Smart Quantity Math:** Scales ingredient quantities relative to each recipe's `baseServings` and consolidates compatible units across days via `server/services/quantityMath.ts` (`1 cup + 1 cup` → `2 cups`, `8 tbsp + 1/2 cup` → `1 cup`).
5. **Shopping List Consolidation & Prep Guide:**
   - **`bogo`:** Deduplicated matched BOGO items adapting copy to `bogoRule` (`"1 deal (Get 2nd free)"` vs. `"1 pack/unit (50% off single)"`).
   - **`filler`:** Non-BOGO, non-pantry items grouped and sorted by grocery aisle (respecting custom `aisleOrder` in Shop Mode and exports).
   - **`pantry`:** Items marked `isPantryStaple` or matching user `pantryStaples` (updated live by clicking **"Have it"**).
   - **`custom`:** User-added extras and 1-click imported non-dinner BOGO deals.
   - **Prep Guide (`prepGuideService.ts`):** Splits multi-night BOGO packs, generates Meat & Seafood thaw cues, and adapts bonus 2nd-pack stockpile tips to the active `bogoRule`.
