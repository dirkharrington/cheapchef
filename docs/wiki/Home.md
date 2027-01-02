# CheapChef Wiki

Welcome to the **CheapChef** documentation wiki! CheapChef is a full-stack TypeScript web application that fetches weekly **Publix Buy One, Get One (BOGO)** grocery deals and builds a cohesive **7-day dinner menu** with scaled recipes and a categorized shopping list.

- **Live App (GitHub Pages):** https://dirkharrington.github.io/cheapchef/
- **Repository:** https://github.com/dirkharrington/cheapchef

---

## How CheapChef Works

1. **Ingest BOGOs:** Enter a 5-digit Publix ZIP code (live Flipp feed with multi-flyer selector for Weekly Ad, Sneak Peek, and Extra Savings), paste deals directly from `publix.com`, add custom deals inline, override local shelf prices, star **Must-Use** anchor deals, see live `N dinners` / `In Menu` match pills, or load the built-in 33-item sample dataset.
2. **Filter Cooking Ingredients:** CheapChef automatically separates dinner-ready ingredients from household/beverage/snack BOGOs and lets you toggle individual deals, filter by **Must-Use**, add custom items, or import selected non-dinner deals into your master list.
3. **Generate, Explore & Customize 7 Dinners:** Use 4 built-in **Quick-Switch Weekly Presets** (plus up to 5 custom presets), progressive `<details>` secondary controls, servings (`2`, `4`, or `6`, plus **per-day `1–12` overrides**), **Cook Nights / Week** (`7`, `5`, or `4` auto-scheduling `2× Batch` + linked next-day `Leftovers`), **Skip last week's dinners**, **Nutrition Goals** (`High-Protein 35g+`, `Light ≤550 kcal`) with a weighted weekly average macro badge, max prep + cook time, **Cooking Method** filters (`One-Pot`, `Sheet-Pan`, `Skillet`, `Baked`, `Slow-Cooker`, `Air-Fryer`, `No-Cook`), **Use Up (Fridge)** zero-cost clearance items, **Publix BOGO Rule** (FL Buy 2 vs. Half-Off 1), **Weekly Budget** meter, **My Pantry Staples**, **Skip Ingredients**, **Favorite/Hidden** memory, **My Kitchen Notes**, 1-click **Customize Copy** fork into **My Recipes** (with **Quick Paste-to-Import** for plain text and Schema.org `Recipe` JSON-LD), **Full Profile Backup/Restore JSON** (`Merge` / `Replace`, including notes and presets), and dietary tags (`Vegetarian`, `Gluten-Free`, `Dairy-Free`, `Kid-Friendly`). Browse all 75+ dinners in the **Cookbook** modal (`Put on [Day]`). CheapChef uses **Gemini (`gemini-2.5-flash`)** when `GEMINI_API_KEY` is configured or its **Local Recipe Matcher** (75 curated dinners with estimated `kcal / P / C / F` macros + your saved custom recipes) out of the box.
4. **Cook, Prep, Track Checkout & Shop Smarter:** Toggle **Cook Mode** (checklists, timers with chime, nutrition strip, Wake Lock, inline **"Have it (`$0.00`)"**), print a **Recipe Card** or **1-Page Fridge Menu Sheet**, log **Digital Coupons ($)** and **Actual Receipt ($)** on the Shopping List or inline in **20-week History & Savings Insights** (combined savings, `Avg Actual Receipt` KPI, inline `<svg>` Spend vs. Savings chart with `Actual` markers, Top 6 BOGO winners, and CSV `Coupons ($)` / `Actual Receipt ($)` columns), use the interactive **Prep Guide** tab (checkable **Make-Ahead Prep Timeline**, `2× Batch` leftover cues, fridge use-up reminders, **Bonus Free Pack Stockpile** 1-click `Save 2nd Pack → Next Week's Fridge`, 2-for-1 splits, thaw cues), switch to **Shop Mode**, share plans natively (`navigator.share`), and enjoy offline PWA support (`sw.js` v4, `llms.txt`, code-split lazy chunks, zero-CLS mobile polish) + Light/Dark theme.

---

## Wiki Contents

| Page | Description |
| :--- | :--- |
| [Getting Started](Getting-Started) | Prerequisites, local install, `.env` setup for Gemini AI, and troubleshooting |
| [Architecture](Architecture) | Dual-mode design (Express + Vite vs. GitHub Pages static mode), schemas, and `localStorage` |
| [Publix BOGO Ingestion](Publix-BOGO-Ingestion) | Flipp circular API discovery, BOGO filtering, category classifier, and paste parser |
| [Menu Generation Engine](Menu-Generation-Engine) | Hybrid Gemini + Local Recipe Matcher scoring, variety rules, and scaling |
| [API Reference](API-Reference) | Complete Express REST API endpoints, payloads, and error responses |
| [Deployment and GitHub Pages](Deployment-and-GitHub-Pages) | Automated GitHub Pages builds, self-hosting, and GitHub Wiki sync |
| [Testing and Contributing](Testing-and-Contributing) | Vitest + Supertest suites and how to add new recipes or classification rules |
