# CheapChef Wiki

Welcome to the **CheapChef** documentation wiki! CheapChef is a full-stack TypeScript web application that fetches weekly **Publix Buy One, Get One (BOGO)** grocery deals and builds a cohesive **7-day dinner menu** with scaled recipes and a categorized shopping list.

- **Live App (GitHub Pages):** https://dirkharrington.github.io/cheapchef/
- **Repository:** https://github.com/dirkharrington/cheapchef

---

## How CheapChef Works

1. **Ingest BOGOs:** Enter a 5-digit Publix ZIP code (live Flipp feed with multi-flyer selector for Weekly Ad, Sneak Peek, and Extra Savings), paste deals directly from `publix.com`, add custom deals inline, override local shelf prices, or load the built-in 33-item sample dataset.
2. **Filter Cooking Ingredients:** CheapChef automatically separates dinner-ready ingredients from household/beverage/snack BOGOs and lets you toggle individual deals, add custom items, or import selected non-dinner deals into your master list.
3. **Generate & Customize 7 Dinners:** Adjust servings (`2`, `4`, or `6`, plus **per-day `1–12` overrides** and **Cook-Once / Eat-Twice `2× Batch` leftovers**), max prep + cook time, **Cooking Method** filters (`One-Pot`, `Sheet-Pan`, `Skillet`, `Baked`, `Slow-Cooker`, `Air-Fryer`), **Use Up (Fridge)** zero-cost clearance items, **Publix BOGO Rule** (FL Buy 2 vs. Half-Off 1), **Weekly Budget** meter, **My Pantry Staples**, **Skip Ingredients**, **Favorite/Hidden** memory, **Custom My Recipes** (with **Quick Paste-to-Import** for plain text and Schema.org `Recipe` JSON-LD), **Full Profile Backup/Restore JSON** (`Merge` / `Replace`), and dietary tags (`Vegetarian`, `Gluten-Free`, `Dairy-Free`, `Kid-Friendly`). CheapChef uses **Gemini (`gemini-2.5-flash`)** when `GEMINI_API_KEY` is configured or its **Local Recipe Matcher** (50 curated dinners with estimated `kcal / P / C / F` macros + your saved custom recipes) out of the box.
4. **Cook & Shop Smarter:** Toggle **Cook Mode** (checklists, timers with chime, nutrition strip, Wake Lock), review the **Prep Guide** tab (2-for-1 splits, `2× Batch` leftover cues, fridge use-up reminders, bonus stockpile tips, thaw timeline), switch to **Shop Mode** (unified aisle walk, oversized tap targets, Hide Checked, Wake Lock, custom store aisle order), and use offline PWA support (`sw.js` v2 with code-split lazy chunks) + Light/Dark theme.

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
