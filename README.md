# CheapChef

**Turn this week's Publix BOGO deals into a 7-day dinner menu and one organized grocery list.**

[![Deploy to GitHub Pages](https://github.com/dirkharrington/cheapchef/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/dirkharrington/cheapchef/actions/workflows/deploy-pages.yml)

**Live Demo (GitHub Pages):** https://dirkharrington.github.io/cheapchef/  
**Documentation Wiki:** [docs/wiki/Home.md](docs/wiki/Home.md)

---

![CheapChef 7-Day Publix BOGO Menu](docs/screenshots/weekly-menu.png)

---

## What CheapChef Does

Publix's weekly Buy One, Get One Free (BOGO) ad is one of the best ways to cut grocery bills—but figuring out how to turn random half-off proteins, sauces, produce, and pantry staples into seven cohesive weeknight dinners (without wasting the second "free" package) takes effort. **CheapChef** automates the entire workflow:

1. **Pulls Current & Sneak Peek Publix BOGO Deals**
   - **Live by ZIP Code + Multi-Flyer Selector:** Queries Flipp's public circular feed (`backflipp.wishabi.com`) for your local Publix English Weekly Ad, Sneak Peek (when published), and Extra Savings circulars (skipping Spanish/Liquor/Pharmacy circulars), caches per ZIP + circular for 30 minutes, and surfaces clear fallback options if a ZIP is outside Publix's Southeast footprint.
   - **Manual Paste, Custom Deals, Must-Use Stars & Shelf Price Overrides:** Copy and paste deals straight from `publix.com/savings/weekly-ad/bogo`, add unadvertised in-store BOGO deals inline, click any price tag to override your local store's shelf price, **star Must-Use BOGO deals** (`+45` anchor boost & Gemini mandate), and inspect live **`N dinners`** / **`In Menu`** pills on every card (`countCatalogMatchesByBogo()`).
   - **Curated Sample Deals:** Includes 33 realistic Publix BOGO deals (proteins, produce, pantry, dairy, bakery, frozen, plus non-dinner items) so you can try the planner instantly.
2. **Filters Cooking Ingredients Automatically**
   - Separates dinner-ready items (`protein`, `produce`, `pantry`, `dairy`, `bakery`, `frozen`) from non-cooking BOGO deals (`household`, `beverage`, `snacks`) while letting you toggle any deal on or off, search by keyword, filter by **Must-Use**, or filter by category.
3. **Generates, Customizes & Edits a 7-Night Dinner Menu (Monday–Sunday)**
   - **Hybrid Planning Engine (90 Dinners + My Recipes):** Uses **Gemini AI** (`gemini-2.5-flash` with strict structured JSON output) when `GEMINI_API_KEY` is configured on the server, and runs (or falls back to) the built-in **Local Recipe Matcher** (90 curated weeknight dinners including expanded `Fish` (`6`), `No-Cook` (`8`), `High-Protein Vegetarian ≥30g` (`7`), `≤20m` (`21`), `Slow-Cooker` (`12`), `Air-Fryer` (`14`), `Sheet-Pan` (`15`), `High-Protein ≥35g` (`60`), and `Light ≤550 kcal` (`57`) coverage, tagged by cooking method and estimated `kcal / P / C / F` macros, plus your custom **My Recipes** builder with BOGO auto-matching, **Quick Paste-to-Import** for plain-text & Schema.org `Recipe` JSON-LD, and full profile backup/restore JSON).
   - **Interactive Cookbook / Recipe Explorer & `⌘K` Quick Jump:** Open **Cookbook** directly from the header to search, sort (**`Top Rated`**), and filter all 90+ curated and custom dinners by BOGO match, favorites, **`Top Rated (4★+)`**, **`Never Tried`**, custom recipes, macros, dietary tags, cooking method, or cuisine—with Favorite/Hide toggles, `StarRatingMeter`, `Cooked` pills, View Recipe, and inline **`Put on [Day]`** assignment. Press **`⌘K` / `Ctrl+K`** (or click **Jump**) to open the lazy-loaded **Command Palette** jumping to Quick Actions, This Week's Dinners, or any of the 90+ Cookbook recipes.
   - **Auto-Leftover Week Planner & "Skip Last Week's Dinners":** Step 3 **Cook Nights / Week** selector (`7`, `5`, or `4`) automatically schedules `2× Batch` dinners paired with next-day linked `Leftovers` nights (`Cook 5`: `Mon→Tue`, `Thu→Fri`; `Cook 4`: `Mon→Tue`, `Wed→Thu`, `Fri→Sat`) across both Local Matcher and Gemini AI modes while preserving locked or skipped slots, and **`Skip last week's dinners`** excludes the previous archived week's titles.
   - **Quick-Switch Weekly Presets & Cleaner Mobile Controls:** 4 built-in presets (**Busy Weeknight**, **High-Protein Cut**, **Budget Max**, **Classic 7-Night**) plus up to 5 custom presets (`cheapchef:presets`, included in JSON backups), alongside a native `<details>` collapsible panel for secondary constraints with live summary pills.
   - **Nutrition Goals & Weekly Macro Summary:** Filter and score meals for **`High-Protein (35g+)`** and **`Light (≤550 kcal)`** goals (with soft fallback if fewer than 7 recipes match) and inspect a weighted **weekly average macro pill** directly in the menu header.
   - **FL vs. Non-FL Publix BOGO Pricing Rule:** Auto-detects Florida (`FL Buy 2`, `32000`–`34999`) vs. non-Florida Publix states (`Half-Off 1` singles) from ZIP code with a 1-click override in Step 3 that adapts reuse scoring, shopping list labels, and Prep Guide stockpile tips live.
   - **Cooked It! Tracker, Family Ratings, Guided Cook Mode & 1-Click Substitutions:** Mark nights **`Cooked ✓`** (updating the header **`X/Y cooked`** progress pill and recording tried IDs in `cheapchef:cooked-recipes`), rate dinners **1–5★** with a native `<input type="range">` star widget (`cheapchef:recipe-ratings`, boosting `5★: +16 / 4★: +8` and penalizing `2★: -18 / 1★: -45` in Local Matcher plus Gemini prompt preferences), launch **Step-by-Step Guided Cook Mode** (`CookModeView.tsx` with `All Steps` toggle, `ArrowLeft`/`ArrowRight` step navigation, collapsible `Ingredients Peek`, optional Web Speech **`Read Aloud`**, inline timers, and **`Finish & Mark Cooked ✓`**), and tap **`Sub`** on any ingredient for word-boundary-guarded 1-click substitutions (`ingredientSubstitutions.ts`, `Use tonight` / `Reset`).
   - **Interactive Menu Editing, Notes & Forking:** 1-click **Swap** or browse ranked alternatives (**Pick** dialog with 2-for-1 reuse, Favorites & `My Recipe` filters), **Per-Day Servings** stepper (`1–12`), **Cook-Once / Eat-Twice Leftovers** (link any night to an earlier dinner to trigger a `2× Batch` with drift-free base scaling and `.ics` calendar labels), **My Kitchen Notes** (persisted per recipe in `localStorage` and included in JSON backups), **Customize Copy** 1-click fork into **My Recipes** (restoring single-batch base quantities), inline **"Have it (`$0.00`)"** buttons on filler items inside `RecipeModal`, **Lock** / **Reroll Unlocked**, **Reorder** days (`←` / `→` or drag handles), **Skip** nights (`Leftovers`, `Eating Out`, or `Night Off`), **Undo** up to 15 edits, dedicated **Print Recipe Card** (`data-print-mode="recipe"`), and **1-Page Fridge Menu Sheet** (`data-print-mode="fridge-menu"`).
   - **Fridge Clearance, Checkout & Receipt Insights, Budgets, Theme & Sharing:** **Use Up (Fridge)** zero-cost ingredient booster (`$0.00`, `priceSource: "fridge"`, routed into Pantry & Fridge Check), editable **My Pantry Staples**, **Skip Ingredients** dislikes/allergens, **Weekly Budget** target meter, **Favorite / Hide** recipe memory, **20-week History & Savings Insights Dashboard** (combined BOGO + coupon savings, **Avg Actual Receipt** KPI with inline **Log Receipt**, zero-dependency inline `<svg>` Spend vs. Savings chart with `Actual` receipt markers, Top 6 recurring BOGO winners, and formula-safe RFC 4180 CSV export with `Coupons ($)` / `Actual Receipt ($)` columns), **Full Profile Backup/Restore** JSON (`Merge` vs. `Replace`, including notes, ratings, cooked IDs, and custom presets), Light/Dark mode (`color-scheme` + FOUC-free comfort toggle), zero-backend **Share Link** (`#plan=...`), 1-tap **Share Plan** (`navigator.share`), and **Calendar (`.ics`)** export.
   - **Customizable Constraints:** Adjust servings (`2`, `4`, or `6`), cook nights (`7`, `5`, or `4`), cap total prep + cook time (`Any`, `≤ 30m`, `≤ 45m`), toggle **Cooking Method** tags (`One-Pot`, `Sheet-Pan`, `Skillet`, `Baked`, `Slow-Cooker`, `Air-Fryer`, `No-Cook`), toggle **Nutrition Goals** (`High-Protein`, `Light`), and toggle dietary filters (`Vegetarian`, `Gluten-Free`, `Dairy-Free`, `Kid-Friendly`).
4. **Builds a Smart Shopping List, Two-Trip Split, Checkout Companion, Shop Mode & Interactive Prep Guide**
   - **Two-Trip Shopping Split & Quick Staples:** Split your list between **`All Week`**, **`Trip 1: Mon–Wed`**, and **`Trip 2: Thu–Sun`** (`shoppingTrip.ts`) with live trip item counts, trip-scoped `Remaining in cart` / `Trip est.` totals (while Checkout receipt variance stays anchored to full-week cost), **`Thu–Sun fresh`** badges on perishable late-week items, trip-aware Keep/Apple Notes/Markdown exports, and 6 1-tap **Quick staples** chips in Extras.
   - **Smart Quantity Math, Checkout & Cart Totals:** Sums compatible ingredient amounts (`1 cup + 1 cup` → `2 cups`, `8 tbsp + 1/2 cup` → `1 cup`, `2 × 15 oz cans`), displays per-item/section cost subtotals, a completion progress bar, live **Remaining in Cart** spend, and a **Publix Checkout & Coupons** bar (`Digital Coupons ($)`, `Actual Receipt ($)`, live `Net est.`, and under/over variance badges).
   - **In-Store Shop Mode & Custom Aisle Order:** Unified aisle-by-aisle walk view (`ShopModeView.tsx`) with `54px+` tap targets, **`X/Y done` / `✓ Done` aisle completion badges**, **Hide Checked**, Screen Wake Lock, and reorderable store aisles (`↑` / `↓` persisted locally and mirrored across Google Keep, Apple Notes, Markdown, and Print exports).
   - **Installable Offline PWA, Zero-CLS Polish & Modular Code-Splitting:** Relative-path `manifest.webmanifest`, `robots.txt`, `llms.txt`, 6 ordered CSS partials under `client/src/styles/`, metric-matched `@font-face` fallbacks, single-row scrollable mobile tabs, fixed floating `.install-fab` install prompt (zero header reflow when `beforeinstallprompt` fires), Vite `manualChunks` + `React.lazy` lazy-loaded tabs/modals (including `CookbookModal` and `CommandPaletteModal`), app-shell Service Worker (`sw.js` v5 with `CacheFirst` for `/assets/`), and offline status indicator keep saved menus, checklists, notes, ratings, Shop Mode, Guided Cook Mode, Prep Guide, and My Recipes ready even in store dead zones.
   - **Extras & Non-Dinner Cart:** Add custom items (milk, coffee, fruit) via 1-tap **Quick staples** or manual form, or import selected non-dinner BOGO deals (`Tide Pods`, `Bounty`) in one click (`ShoppingExtrasSection.tsx`) so everything stays on one master list.
   - **Interactive 2-for-1 Prep Guide Tab:** Features a checkable **Make-Ahead Prep Timeline** (persisted via `cheapchef:prep-checks` with progress bar & Clear), **Cook-Once Batch & Leftovers** cues, **Fridge Use-Up** callouts, **Bonus Free Pack Stockpile** cards with 1-click **`Save 2nd Pack → Next Week's Fridge`** (`extractFridgeNameFromBogo()`), freezer/thaw reminders, and stockpile tips adapted for Half-Off Singles states.
   - **One-Click Exports:** Interactive checkboxes persisted in `localStorage`, **Google Keep**, **Apple Notes**, **Copy List** (Markdown-ready), **CSV History Insights**, **Print Recipe**, **1-Page Fridge Menu**, and **Print Shopping List** (`@media print` hides navigation/controls and dialogs).

![CheapChef Categorized Shopping List](docs/screenshots/shopping-list.png)

---

## Architecture

CheapChef supports two deployment modes from one codebase:

```mermaid
flowchart LR
    UI["React 19 + Vite UI<br/>(Desktop, Mobile & PWA)"]
    API["Express 5 API<br/>(Full-Stack Mode)"]
    Static["Static Browser Adapter<br/>(GitHub Pages Mode)"]
    Flipp["Flipp Circular Feed<br/>(backflipp.wishabi.com)"]
    Gemini["Gemini API<br/>(gemini-2.5-flash)"]
    Local["Local Recipe Matcher<br/>(90 Curated + My Recipes)"]

    UI -->|"Local dev / self-hosted"| API
    UI -->|"VITE_STATIC_MODE=true"| Static

    API --> Flipp
    API -->|"GEMINI_API_KEY set"| Gemini
    API -->|"No key / fallback"| Local
    Gemini -.->|"Error fallback"| Local

    Static -->|"Direct CORS fetch"| Flipp
    Static --> Local
```

| Mode | Where it runs | BOGO Sources | Menu Engine |
| :--- | :--- | :--- | :--- |
| **Full-Stack Server** | `npm run dev` / `npm start` | Live ZIP (Flipp), Paste, Sample | **Gemini AI** (`gemini-2.5-flash`) + **Local Matcher** fallback |
| **Static Site** | GitHub Pages (`VITE_STATIC_MODE=true`) | Live ZIP (Flipp CORS), Paste, Sample | **Local Matcher** (100% client-side, zero backend needed) |

---

## Quick Start

### Prerequisites
- **Node.js 20+** (tested on Node 22 and Node 25) and **npm**

### Install & Run Locally

```bash
git clone https://github.com/dirkharrington/cheapchef.git
cd cheapchef
npm install

# Development: Vite (http://localhost:5173) + Express API (http://localhost:3001)
npm run dev
```

Or build and serve the production bundle from a single Express process on `http://localhost:3001`:

```bash
npm run build
npm start
```

### Optional: Enable Gemini AI Menu Generation

CheapChef works immediately without any API key using the built-in local recipe matcher. To enable AI-generated custom recipes tailored to exact weekly BOGO combinations:

```bash
cp .env.example .env
```

Edit `.env` and add your Gemini API key:

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=3001
```

Restart the server (`npm run dev` or `npm start`) — the **Auto (AI)** mode indicator in Step 3 will automatically activate.

---

## Project Structure

```text
cheapchef/
├── client/                     # React 19 + Vite frontend & PWA shell
│   ├── index.html              # color-scheme meta + FOUC guard + PWA manifest links
│   ├── public/
│   │   ├── manifest.webmanifest
│   │   ├── robots.txt
│   │   ├── llms.txt            # Machine-readable app summary & links
│   │   ├── sw.js               # App-shell v5 offline SW (CacheFirst /assets/)
│   │   └── icons/              # icon.svg, icon-192.png, icon-512.png, maskable-512.png
│   └── src/
│       ├── main.tsx            # Production service worker registration
│       ├── App.tsx             # Root orchestration, ⌘K listener, React.lazy + Suspense
│       ├── api.ts              # Unified /api/* + static-mode adapter
│       ├── styles.css          # Ordered @import entrypoint for 6 CSS partials
│       ├── styles/             # tokens, layout, menu, shopping-prep, modals, print-and-responsive
│       ├── hooks/
│       │   ├── useMenuEditing.ts     # Generation, reroll, swap, assign, cooked, receipt & archive logic
│       │   ├── usePersistentState.ts # localStorage state, ratings, cooked IDs, notes, presets & aisles
│       │   └── usePwaAndTheme.ts     # Theme comfort toggle, online & dismissible install prompt
│       ├── utils/
│       │   ├── theme.ts        # Comfort Light/Dark toggle & cross-tab sync
│       │   ├── pwa.ts          # Service worker registration & install prompt types
│       │   ├── ingredientSubstitutions.ts # 30+ word-boundary-guarded 1-click substitution rules
│       │   ├── shoppingTrip.ts # Two-Trip Mon–Wed vs Thu–Sun split, fresh tags & QUICK_STAPLES
│       │   ├── weeklyPresets.ts# 4 built-in + up to 5 custom weekly presets
│       │   ├── recipeFork.ts   # Note key helper & single-batch My Recipes fork converter
│       │   ├── historyInsights.ts # 20-week KPIs, coupon/receipt stats, SVG data & safe CSV export
│       │   ├── recipeTextParser.ts # Plain-text & Schema.org JSON-LD recipe importer
│       │   ├── profileBackup.ts    # Full JSON backup/restore (incl. ratings, cooked IDs, notes & presets)
│       │   ├── shoppingExport.ts # Trip-aware Keep, Apple Notes, Markdown & custom aisleOrder
│       │   ├── menuShare.ts    # Compressed #plan= URL sharing
│       │   ├── calendarExport.ts # RFC 5545 .ics export (batch/leftovers aware)
│       │   └── stepTimers.ts   # Cook Mode duration parser
│       └── components/
│           ├── AppHeader.tsx   # Extracted header with Jump ⌘K, Cookbook, My Recipes, History, Backup & Theme
│           ├── MenuResultsHeader.tsx # Extracted summary, cost/macro/cooked pills, budget meter & tablist
│           ├── CommandPaletteModal.tsx # Lazy native <dialog> ⌘K quick jump palette
│           ├── CookModeView.tsx # Guided Step-by-Step Cook Mode, Ingredients Peek, Read Aloud & timers
│           ├── StarRating.tsx  # Native <input type="range"> & <meter> SVG-mask star rating widgets
│           ├── BogoLoader.tsx  # ZIP lookup, multi-flyer selector, paste & sample tabs
│           ├── BogoList.tsx    # Must-Use stars, live match pills, + Add Deal & price overrides
│           ├── MenuControls.tsx # Weekly presets, collapsible secondary prefs, cook nights & budget
│           ├── WeeklyMenuGrid.tsx # Cooked toggle, ★ pills, servings stepper, leftovers, notes & macros
│           ├── FridgeMenuPrintSheet.tsx # Dedicated 1-page print-only Mon–Sun fridge poster
│           ├── CookbookModal.tsx # Lazy native <dialog> 90+ dinner explorer (Top Rated / Never Tried)
│           ├── RecipeModal.tsx # Native <dialog>, ratings, inline Sub swaps, notes, fork & Cook Mode
│           ├── SwapRecipeModal.tsx # Native <dialog> alternative recipe picker
│           ├── MyRecipesModal.tsx  # Native <dialog> CRUD, fork draft & Paste-to-Import
│           ├── MenuHistoryModal.tsx # 20-week Insights, Actual Receipt KPI/edit, SVG chart & CSV
│           ├── ProfileBackupModal.tsx # Native <dialog> JSON backup/restore (incl. ratings & cooked)
│           ├── PrepGuide.tsx   # Interactive prep checklist, 2-for-1 splits & Save 2nd Pack loop
│           ├── ShopModeView.tsx # In-store aisle-walk mode with completion badges & Thu–Sun pills
│           ├── ShoppingExtrasSection.tsx # 1-tap Quick staples, custom items & non-dinner BOGO tray
│           └── ShoppingList.tsx # Two-Trip split, Checkout & Coupons bar, aisle list & exports
├── server/                     # Express 5 backend & shared browser-safe services
│   ├── index.ts                # Express app factory & static/PWA headers
│   ├── routes/
│   │   ├── bogos.ts            # /api/bogos, /api/bogos/sample, /api/bogos/parse
│   │   └── menu.ts             # /api/health, /api/menu/generate, /api/menu/swap-day
│   ├── data/
│   │   ├── sampleBogos.ts      # 33 curated sample Publix BOGO deals
│   │   └── recipeCatalog.ts    # 90 dinners with cookingMethods & nutrition macros
│   └── services/
│       ├── bogoFetcher.ts      # Flipp circular client + multi-flyer + 30-min TTL cache
│       ├── bogoParser.ts       # BOGO regex, category classifier & paste parser
│       ├── bogoMatcher.ts      # Pure browser-safe matcher, synonyms & countCatalogMatchesByBogo
│       ├── nutritionService.ts # Macro estimator (incl. fish/tofu/lentils/cottage cheese) & summary
│       ├── pricingService.ts   # Cost/savings, fridge $0 & FL/Non-FL BOGO inference
│       ├── quantityMath.ts     # Unit consolidation & scaleIngredientAmount
│       ├── prepGuideService.ts # Deterministic task IDs, fridge name extractor & thaw timeline
│       ├── menuEditorService.ts# Pure cooked toggle, auto-leftovers, servings/lock/skip/swap/reprice
│       ├── localMenuService.ts # Must-Use/ratings/fridge/method/nutrition scoring, explorer & swaps
│       ├── geminiMenuService.ts# @google/genai structured JSON integration (incl. ratings context)
│       └── menuGenerator.ts    # Gemini -> Local orchestrator with fallback
├── shared/
│   ├── types.ts                # Shared TypeScript interfaces
│   └── schemas.ts              # Shared Zod validation schemas (incl. ProfileBackupSchema)
├── tests/                      # 16 Vitest + Supertest suites (89 tests)
├── e2e/
│   └── smoke.spec.ts           # 16 Playwright E2E tests (8 specs × desktop + mobile, incl. CLS)
├── playwright.config.ts
├── docs/
│   ├── screenshots/            # Desktop UI screenshots
│   └── wiki/                   # Full project documentation (synced to GitHub Wiki)
└── .github/workflows/
    ├── ci.yml                  # PR CI gate (typecheck, test, builds, Playwright E2E)
    ├── deploy-pages.yml        # Automated CI build + GitHub Pages deploy
    └── sync-wiki.yml           # Automated sync of docs/wiki/ to GitHub Wiki
```

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns server status, `geminiAvailable`, `appleNotesAvailable`, and `defaultModel` |
| `GET` | `/api/bogos?zip=33101&refresh=false&flyerId=...` | Fetches live Publix Weekly Ad / Sneak Peek BOGOs for a 5-digit ZIP code |
| `GET` | `/api/bogos/sample` | Returns the curated sample Publix BOGO dataset |
| `POST` | `/api/bogos/parse` | Parses raw pasted Publix BOGO text (`{ rawText }`) |
| `POST` | `/api/menu/generate` | Generates a 7-day menu (`{ bogoItems, preferences, mode, preservedDays?, variationSeed? }`, supporting `recipeRatings`, `mustUseBogoIds`, `avoidLastWeekRepeats`, `cookNights`, `nutritionGoals`, `fridgeItems`, `cookingMethods`, `bogoRule`, `customRecipes`, exclusions, budget, and favorites) |
| `POST` | `/api/menu/swap-day` | Swaps one dinner slot (`{ menu, day, bogoItems, preferences, excludeTitles?, mode }`) |

---

## Scripts & Testing

| Script | Command | Purpose |
| :--- | :--- | :--- |
| Typecheck | `npm run typecheck` | Runs `tsc --noEmit` across `shared`, `server`, `client`, `tests`, and `e2e` |
| Tests | `npm test` | Runs 16 Vitest + Supertest suites (`89` tests: `api`, `appleNotesService`, `bogoFetcher`, `bogoParser`, `historyInsightsAndNotes`, `localMenuService`, `menuEditorService`, `menuShareAndCalendar`, `prepGuideService`, `pricingService`, `quantityMath`, `recipeTextParserAndBackup`, `shoppingExport`, `stepTimers`, `wave6Features`, `wave7Features`) |
| E2E | `npm run test:e2e` | Runs 16 Playwright E2E tests (8 specs across desktop `1280×800` and mobile `390×844`, including delayed-font + `beforeinstallprompt` CLS `< 0.05`) |
| Build | `npm run build` | Builds code-split Vite frontend into `dist/client/` (use `VITE_STATIC_MODE=true npm run build` for static Pages builds) |
| Dev | `npm run dev` | Starts `tsx watch server/index.ts` and `vite` concurrently |
| Start | `npm start` | Serves API + production `dist/client/` bundle on `PORT` (default `3001`) |

---

## Documentation Wiki

Full documentation lives in [`docs/wiki/`](docs/wiki/Home.md):

- [Home](docs/wiki/Home.md) — Overview & navigation
- [Getting Started](docs/wiki/Getting-Started.md) — Setup, `.env`, and troubleshooting
- [Architecture](docs/wiki/Architecture.md) — Full-stack vs. GitHub Pages static mode & state model
- [Publix BOGO Ingestion](docs/wiki/Publix-BOGO-Ingestion.md) — Flipp API discovery, BOGO rules, classifier & paste parser
- [Menu Generation Engine](docs/wiki/Menu-Generation-Engine.md) — Gemini structured JSON, Local Matcher scoring, and shopping lists
- [API Reference](docs/wiki/API-Reference.md) — Endpoints, payloads, and error codes
- [Deployment and GitHub Pages](docs/wiki/Deployment-and-GitHub-Pages.md) — Pages workflow, static mode, and Wiki sync
- [Testing and Contributing](docs/wiki/Testing-and-Contributing.md) — Test suites and adding new recipes
