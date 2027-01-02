# Architecture

CheapChef is a strict TypeScript monorepo sharing domain types, Zod validation schemas, and core grocery/planning services across both a full-stack Express + Vite runtime and a zero-backend static browser mode for GitHub Pages.

---

## Dual-Mode Execution Model

```mermaid
flowchart TB
    subgraph Browser["Browser (React 19 + Vite)"]
        App["App.tsx + Components"]
        ApiClient["client/src/api.ts"]
        Storage["localStorage (cheapchef:*)"]
        App <--> ApiClient
        App <--> Storage
    end

    subgraph FullStack["Full-Stack Mode (VITE_STATIC_MODE != true)"]
        Express["Express 5 Server (server/index.ts)"]
        Routes["/api/bogos & /api/menu"]
        GeminiSvc["geminiMenuService.ts"]
        Express --> Routes
        Routes --> GeminiSvc
    end

    subgraph SharedCore["Shared TypeScript Modules (Browser & Node Safe)"]
        Fetcher["bogoFetcher.ts"]
        Parser["bogoParser.ts"]
        Matcher["bogoMatcher.ts"]
        LocalMenu["localMenuService.ts + nutritionService.ts"]
        Catalog["recipeCatalog.ts + sampleBogos.ts"]
    end

    ApiClient -->|"HTTP /api/*"| Express
    ApiClient -->|"Static Mode (GitHub Pages)"| SharedCore
    Routes --> SharedCore
    Fetcher -->|"HTTPS JSON"| Flipp["backflipp.wishabi.com"]
    GeminiSvc -->|"@google/genai"| GeminiAPI["Gemini API (gemini-2.5-flash)"]
```

### Why Dual Mode?
- **Local / Self-Hosted (`npm run dev`, `npm start`)** runs the Express 5 server so `GEMINI_API_KEY` stays private on the server, `/api/bogos` caches Flipp responses in memory, and `dist/client/` is served from the same origin.
- **GitHub Pages (`VITE_STATIC_MODE=true`)** runs 100% in the browser. Because Flipp's `backflipp.wishabi.com` endpoints return `Access-Control-Allow-Origin: *`, `client/src/api.ts` invokes `bogoFetcher.ts`, `bogoParser.ts`, `bogoMatcher.ts`, `nutritionService.ts`, and `localMenuService.ts` directly inside the client bundle without needing an API server.

---

## Shared Contracts (`shared/`)

Both client and server import directly from `shared/`:

- **`shared/types.ts`** defines canonical interfaces:
  - `BogoItem`, `BogoFetchResponse`, `BogoCategory`, `BogoSource`, `PublixFlyerSummary`, `PublixBogoRule`
  - `CookNightsPerWeek` (`4 | 5 | 7`), `NutritionGoal`, `NUTRITION_GOALS`, `CookingMethod`, `COOKING_METHODS`, `NutritionEstimate`, `PriceSource` (includes `"fridge"`)
  - `WeeklyPreset`, `MealPlanPreferences` (including `mustUseBogoIds`, `avoidLastWeekRepeats`, `cookNights`, `nutritionGoals`, `fridgeItems`, `cookingMethods`), `CustomRecipe`, `CustomRecipeIngredient`, `DayRecipe` (including `baseServings`, `batchMultiplier`, `leftoversFromDay`, `fridgeItemsUsed`, `cookingMethods`, `nutrition`), `RecipeIngredient` (including `isFridgeItem`, `baseAmount`, `baseRegularCost`, `baseFinalCost`, `baseBogoSavings`), `DayOfWeek`, `SwapCandidate`, `SkipReason`
  - `ShoppingListItem`, `CustomShoppingItem`, `ShoppingAisle`, `WeeklyMenu` (including optional `couponSavings` and `actualReceiptTotal`), `WeeklyCostSummary`, `GenerateMenuResponse`, `SwapDayResponse`, `HealthResponse`
- **`shared/schemas.ts`** defines Zod schemas:
  - `ParseBogosRequestSchema` — validates `{ rawText }` (trimmed, min length 2)
  - `NutritionGoalSchema`, `CookingMethodSchema`, `NutritionEstimateSchema`, `WeeklyPresetSchema` — validates nutrition goals, cooking method tags, per-serving macro estimates, and saved weekly presets
  - `CustomRecipeSchema` / `CustomRecipeIngredientSchema` — validates user-created recipes (up to 50)
  - `ProfileBackupSchema` — validates full JSON backup/restore payloads (preferences, custom recipes, aisle order, up to 20 saved menus, up to 200 `recipeNotes`, up to 5 `savedPresets`, theme, checks, menu)
  - `GenerateMenuRequestSchema` — validates `bogoItems`, `preferences` (including `mustUseBogoIds`, `avoidLastWeekRepeats`, `cookNights`, `nutritionGoals`, `bogoRule`, `fridgeItems`, `cookingMethods`, `excludedIngredients`, `weeklyBudget`, `favoriteRecipeIds`, `hiddenRecipeIds`, `customRecipes`), optional `zipCode` (`/^\d{5}$/`), `validRange`, `mode`, `preservedDays`, `excludeRecipeIds`, `excludeTitles`, and `variationSeed`
  - `SwapDayRequestSchema` — validates single-day replacement requests
  - `WeeklyMenuOutputSchema` / `WeeklyMenuSchema` — enforces exact 7-day (`Monday`–`Sunday`) structure and categorized shopping list shape (with optional `couponSavings` and `actualReceiptTotal`)

---

## Client Hooks, Modules, Code-Splitting & Offline PWA Persistence

Root orchestration in `client/src/App.tsx` is factored into focused hooks and components:
- **`client/src/hooks/useMenuEditing.ts`** — extracted menu generation, reroll, swap, Cookbook day assignment, receipt/coupon metric updates, lock/skip/servings/leftovers/reorder, pantry, extras, undo, and history archiving handlers.
- **`client/src/hooks/usePersistentState.ts`** — owns `localStorage` reads/writes (including `recipeNotes`, `prepChecks`, `presets`) and aisle-order normalization for all `cheapchef:*` keys.
- **`client/src/hooks/usePwaAndTheme.ts`** — owns light/dark comfort toggle, cross-tab `storage` theme sync, `online`/`offline` status, and dismissible `beforeinstallprompt` state rendered via fixed `.install-fab`.
- **`client/src/components/AppHeader.tsx`** — extracted `<header>` with synchronous **Cookbook**, **My Recipes**, **History**, **Backup**, and theme toggle buttons.
- **`client/src/components/CookbookModal.tsx`** — lazy-loaded native `<dialog closedby="any">` explorer across all 75+ dinners with search/sort/filter chips and inline `Put on [Day]` assignment.
- **`client/src/components/ShopModeView.tsx` & `ShoppingExtrasSection.tsx`** — extracted from `ShoppingList.tsx` to keep components focused and maintainable.
- **`client/src/components/FridgeMenuPrintSheet.tsx`** — print-only 1-page Mon–Sun dinner poster toggled via `data-print-mode="fridge-menu"`.
- **`client/src/utils/weeklyPresets.ts`** — 4 built-in presets (`Busy Weeknight`, `High-Protein Cut`, `Budget Max`, `Classic 7-Night`) plus up to 5 custom user presets.
- **`client/src/utils/historyInsights.ts` & `recipeFork.ts`** — 20-week KPIs (combined BOGO + coupon savings, `Avg Actual Receipt`), inline `<svg>` chart geometry with `Actual` markers, formula-safe RFC 4180 CSV export (`Coupons ($)`, `Actual Receipt ($)`), recipe note keys, and single-batch fork drafts.

| Key | Type | Purpose |
| :--- | :--- | :--- |
| `cheapchef:zip` | `string` | Last entered 5-digit ZIP code (defaults to `"33101"`) |
| `cheapchef:bogos` | `BogoItem[]` | Currently loaded BOGO items, custom deals, shelf price overrides, and `selected` flags |
| `cheapchef:meta` | `{ storeName?, validRange?, availableFlyers?, activeFlyerId? }` | Active circular metadata and multi-flyer selector state |
| `cheapchef:prefs` | `MealPlanPreferences` | Servings, `mustUseBogoIds`, `avoidLastWeekRepeats`, `cookNights`, `nutritionGoals`, dietary tags, cooking methods, fridge items, max prep time, pantry staples, dislikes, budget, favorites/hidden, and `bogoRule` |
| `cheapchef:presets` | `WeeklyPreset[]` | Up to 5 user-saved custom weekly presets (merged into JSON backups) |
| `cheapchef:bogo-rule-pinned` | `boolean` | Tracks whether the user manually pinned FL Buy 2 vs. Half-Off 1 (disables ZIP auto-switch) |
| `cheapchef:menu` | `WeeklyMenu \| null` | Most recently generated 7-day dinner menu (plus edits, locks, skips, leftovers links, per-day servings, extras, `couponSavings`, and `actualReceiptTotal`) |
| `cheapchef:checks` | `Record<string, boolean>` | Checked/unchecked state for Shopping List items (`"${kind}:${name}"`) |
| `cheapchef:prep-checks` | `Record<string, boolean>` | Checked/unchecked state for Make-Ahead Prep Timeline items (keyed by deterministic task `id`) |
| `cheapchef:history` | `WeeklyMenu[]` | Last 20 saved/generated weekly menus for quick restore, receipt logging & Insights analytics |
| `cheapchef:recipe-notes` | `Record<string, string>` | Per-recipe kitchen notes (keyed via `getRecipeNoteKey()`, capped at 200 in backup) |
| `cheapchef:aisle-order` | `ShoppingAisle[]` | Custom store aisle walk order used in Shop Mode and exports |
| `cheapchef:custom-recipes` | `CustomRecipe[]` | User-created family recipes (up to 50) merged into planning and swap rankings |
| `color-scheme` | `"light" \| "dark"` | Optional theme override (absent when following system preference) |

Vite (`vite.config.ts`) splits the client bundle via Rollup `manualChunks` (`vendor-react`, `vendor-icons`, `vendor-zod`, `recipe-catalog`), while `App.tsx` wraps secondary tabs and dialogs (`ShoppingList`, `PrepGuide`, `CookbookModal`, `RecipeModal`, `SwapRecipeModal`, `MyRecipesModal`, `MenuHistoryModal`, `ProfileBackupModal`) in `React.lazy` + `<Suspense>` so the initial entry bundle stays compact (`147.12 kB` full-stack / `165.21 kB` static, gzipped `45.18 kB` / `51.19 kB`). Metric-matched `@font-face` fallbacks (`Inter Fallback`, `Fraunces Fallback`), single-row scrollable mobile `.tab-row`, and fixed floating `.install-fab` keep desktop CLS at `0.0006` and mobile CLS at `0.0250` (`< 0.05`).

In production builds, `client/public/sw.js` (`cheapchef-shell-v4`) caches the app shell (`./`, `./index.html`, `./manifest.webmanifest`, icons) using network-first navigation, **cache-first** for content-hashed `/assets/` chunks (so lazy chunks load instantaneously offline), and stale-while-revalidate for other same-origin static files (never caching `/api/*` or Flipp fetches). Static discovery metadata lives in `client/public/robots.txt` and `client/public/llms.txt`.

Whenever a new menu is generated, `cheapchef:checks` and `cheapchef:prep-checks` reset cleanly while `cheapchef:bogos`, `cheapchef:prefs`, `cheapchef:presets`, `cheapchef:custom-recipes`, `cheapchef:recipe-notes`, `cheapchef:aisle-order`, and `cheapchef:history` remain preserved. Interactive menu edits (`menuEditorService.ts`, `quantityMath.ts`, `prepGuideService.ts`) preserve surviving checklist checks and run identically in both Express full-stack and GitHub Pages static mode.
