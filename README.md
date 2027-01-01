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
   - **Manual Paste, Custom Deals & Shelf Price Overrides:** Copy and paste deals straight from `publix.com/savings/weekly-ad/bogo`, add unadvertised in-store BOGO deals inline, or click any price tag to override your local store's shelf price and recalculate meal totals live.
   - **Curated Sample Deals:** Includes 33 realistic Publix BOGO deals (proteins, produce, pantry, dairy, bakery, frozen, plus non-dinner items) so you can try the planner instantly.
2. **Filters Cooking Ingredients Automatically**
   - Separates dinner-ready items (`protein`, `produce`, `pantry`, `dairy`, `bakery`, `frozen`) from non-cooking BOGO deals (`household`, `beverage`, `snacks`) while letting you toggle any deal on or off, search by keyword, or filter by category.
3. **Generates, Customizes & Edits a 7-Night Dinner Menu (Monday–Sunday)**
   - **Hybrid Planning Engine:** Uses **Gemini AI** (`gemini-2.5-flash` with strict structured JSON output) when `GEMINI_API_KEY` is configured on the server, and runs (or falls back to) the built-in **Local Recipe Matcher** (39 curated weeknight dinners) with zero API keys required.
   - **Interactive Menu Editing & Cook Mode:** 1-click **Swap** or browse ranked alternatives (**Pick** dialog with 2-for-1 reuse & Favorites filters), **Lock** favorite nights while clicking **Reroll Unlocked**, **Reorder** days via `←` / `→` buttons or drag handles, **Skip** nights (`Leftovers`, `Eating Out`, or `Night Off`), **Undo** up to 15 edits, and toggle **Cook Mode** inside any recipe modal (ingredient/step checklists, auto-detected countdown timers, and optional Screen Wake Lock).
   - **Personalization, Budgets & Sharing:** Editable **My Pantry Staples** (plus 1-click **"Have it"** from the shopping list), **Skip Ingredients** dislikes/allergens, **Weekly Budget** target meter, **Favorite / Hide** recipe memory, 10-week **History** drawer, zero-backend **Share Link** (`#plan=...`), and **Calendar (`.ics`)** export.
   - **Customizable Constraints:** Adjust servings (`2`, `4`, or `6`), cap total prep + cook time (`Any`, `≤ 30m`, `≤ 45m`), and toggle dietary filters (`Vegetarian`, `Gluten-Free`, `Dairy-Free`, `Kid-Friendly`).
4. **Builds a Smart Shopping List & BOGO Prep Guide**
   - **Smart Quantity Math & Cart Totals:** Sums compatible ingredient amounts (`1 cup + 1 cup` → `2 cups`, `8 tbsp + 1/2 cup` → `1 cup`, `2 × 15 oz cans`), displays per-item/section cost subtotals, a completion progress bar, and live **Remaining in Cart** spend as you check items off.
   - **Extras & Non-Dinner Cart:** Add custom items (milk, coffee, fruit) or import selected non-dinner BOGO deals (`Tide Pods`, `Bounty`) in one click so everything stays on one master list.
   - **2-for-1 Prep Guide Tab:** Splits multi-night BOGO packs across the week with freezer/thaw reminders, stockpile tips for free 2nd packs, and chronological batch-prep cues.
   - **One-Click Exports:** Interactive checkboxes persisted in `localStorage`, **Google Keep**, **Apple Notes**, **Copy List** (Markdown-ready), and **Print** (`@media print` hides navigation/controls).

![CheapChef Categorized Shopping List](docs/screenshots/shopping-list.png)

---

## Architecture

CheapChef supports two deployment modes from one codebase:

```mermaid
flowchart LR
    UI["React 19 + Vite UI<br/>(Desktop & Mobile)"]
    API["Express 5 API<br/>(Full-Stack Mode)"]
    Static["Static Browser Adapter<br/>(GitHub Pages Mode)"]
    Flipp["Flipp Circular Feed<br/>(backflipp.wishabi.com)"]
    Gemini["Gemini API<br/>(gemini-2.5-flash)"]
    Local["Local Recipe Matcher<br/>(39 Curated Dinners)"]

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
├── client/                     # React 19 + Vite frontend
│   ├── index.html
│   └── src/
│       ├── App.tsx             # Root state, undo history, localStorage persistence, view tabs
│       ├── api.ts              # Unified /api/* + static-mode adapter
│       ├── styles.css          # Responsive theme + @media print shopping styles
│       └── components/
│           ├── BogoLoader.tsx  # ZIP lookup, manual paste, and sample tabs
│           ├── BogoList.tsx    # Searchable/filterable BOGO ingredient tray
│           ├── MenuControls.tsx
│           ├── WeeklyMenuGrid.tsx
│           ├── RecipeModal.tsx
│           ├── SwapRecipeModal.tsx # Native <dialog> alternative recipe picker
│           └── ShoppingList.tsx
├── server/                     # Express 5 backend & shared business logic
│   ├── index.ts                # Express app factory & production static hosting
│   ├── routes/
│   │   ├── bogos.ts            # /api/bogos, /api/bogos/sample, /api/bogos/parse
│   │   └── menu.ts             # /api/health, /api/menu/generate, /api/menu/swap-day
│   ├── data/
│   │   ├── sampleBogos.ts      # 33 curated sample Publix BOGO deals
│   │   └── recipeCatalog.ts    # 39 weeknight dinner recipes with match tags
│   └── services/
│       ├── bogoFetcher.ts      # Flipp circular client + 30-min TTL cache
│       ├── bogoParser.ts       # BOGO regex, category classifier & paste parser
│       ├── menuEditorService.ts# Pure lock/skip/reorder/swap/rebuild helpers
│       ├── localMenuService.ts # Weighted BOGO scoring, lock-aware reroll & swap ranking
│       ├── geminiMenuService.ts# @google/genai structured JSON integration
│       └── menuGenerator.ts    # Gemini -> Local orchestrator with fallback
├── shared/
│   ├── types.ts                # Shared TypeScript interfaces
│   └── schemas.ts              # Shared Zod validation schemas
├── tests/                      # Vitest + Supertest unit & API test suites
├── docs/
│   ├── screenshots/            # Desktop UI screenshots
│   └── wiki/                   # Full project documentation (synced to GitHub Wiki)
└── .github/workflows/
    ├── deploy-pages.yml        # Automated CI build + GitHub Pages deploy
    └── sync-wiki.yml           # Automated sync of docs/wiki/ to GitHub Wiki
```

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns server status, `geminiAvailable`, `appleNotesAvailable`, and `defaultModel` |
| `GET` | `/api/bogos?zip=33101&refresh=false` | Fetches live Publix Weekly Ad BOGOs for a 5-digit ZIP code |
| `GET` | `/api/bogos/sample` | Returns the curated sample Publix BOGO dataset |
| `POST` | `/api/bogos/parse` | Parses raw pasted Publix BOGO text (`{ rawText }`) |
| `POST` | `/api/menu/generate` | Generates a 7-day menu (`{ bogoItems, preferences, mode, preservedDays?, variationSeed? }`) |
| `POST` | `/api/menu/swap-day` | Swaps one dinner slot (`{ menu, day, bogoItems, preferences, excludeTitles?, mode }`) |

---

## Scripts & Testing

| Script | Command | Purpose |
| :--- | :--- | :--- |
| Typecheck | `npm run typecheck` | Runs `tsc --noEmit` across `shared`, `server`, `client`, and `tests` |
| Tests | `npm test` | Runs Vitest + Supertest (`bogoParser`, `bogoFetcher`, `localMenuService`, `menuEditorService`, `pricingService`, `shoppingExport`, `appleNotesService`, `api`) |
| Build | `npm run build` | Builds the Vite frontend into `dist/client/` |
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
