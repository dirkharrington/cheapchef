# API Reference

When running the Express server (`npm run dev` or `npm start`), CheapChef exposes a JSON REST API under `/api`.

---

## `GET /api/health`

Reports server readiness and whether Gemini AI is enabled via `GEMINI_API_KEY`.

### Response `200 OK`
```json
{
  "status": "ok",
  "geminiAvailable": false,
  "appleNotesAvailable": false,
  "defaultModel": "gemini-2.5-flash"
}
```

---

## `GET /api/bogos`

Fetches active Publix Weekly Ad BOGO deals for a 5-digit US ZIP code via Flipp (cached for 30 minutes per ZIP).

### Query Parameters
| Parameter | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `zip` | Yes | — | 5-digit US postal code (`/^\d{5}$/`) |
| `refresh` | No | `false` | Pass `true` to bypass the 30-minute in-memory cache |
| `flyerId` | No | — | Optional Flipp flyer ID (from `availableFlyers`) to load a specific circular such as Sneak Peek or Extra Savings |

### Response `200 OK`
```json
{
  "zipCode": "33101",
  "storeName": "Publix",
  "validRange": "Dec 17 – Dec 24",
  "activeFlyerId": "202",
  "availableFlyers": [
    { "id": "202", "name": "Weekly Ad", "validRange": "Dec 17 – Dec 24" },
    { "id": "203", "name": "Weekly Ad Sneak Peek", "validRange": "Dec 24 – Dec 31", "isSneakPeek": true }
  ],
  "source": "flipp",
  "items": [
    {
      "id": "flipp-1059952711",
      "name": "Perdue Boneless Skinless Chicken Breasts",
      "saleStory": "Buy 1 Get 1 Free",
      "price": null,
      "priceText": "BOGO",
      "category": "protein",
      "isCookingIngredient": true,
      "imageUrl": "https://...",
      "source": "flipp",
      "selected": true
    }
  ]
}
```
If no Publix flyer exists for that ZIP or the upstream feed is unreachable, the endpoint still returns `200 OK` with `items: []` and a user-facing `notice` string.

### Error `400 Bad Request`
```json
{
  "error": "Please provide a valid 5-digit US ZIP code (e.g., 33101)."
}
```

---

## `GET /api/bogos/sample`

Returns the built-in 33-item sample Publix BOGO dataset.

### Response `200 OK`
```json
{
  "storeName": "Publix (Sample Weekly Ad)",
  "validRange": "Wed Dec 16 – Tue Dec 22",
  "source": "sample",
  "items": [ "..." ]
}
```

---

## `POST /api/bogos/parse`

Parses raw copied Publix BOGO text or line-by-line grocery items into structured `BogoItem[]`.

### Request Body
```json
{
  "rawText": "GreenWise Boneless Chicken Breasts\nSave up to $7.99\nRao's Marinara Sauce"
}
```

### Response `200 OK`
```json
{
  "storeName": "Publix (Pasted Deals)",
  "source": "manual",
  "items": [
    {
      "id": "manual-greenwise-boneless-chicken-breasts-1",
      "name": "GreenWise Boneless Chicken Breasts",
      "price": 7.99,
      "priceText": "BOGO · Save up to $7.99",
      "saleStory": "Buy 1 Get 1 Free",
      "category": "protein",
      "isCookingIngredient": true,
      "source": "manual",
      "selected": true
    }
  ]
}
```

### Error `400 Bad Request`
Returned when `rawText` is shorter than 2 characters or contains no recognizable item lines.

---

## `POST /api/menu/generate`

Generates a 7-day dinner menu (`Monday`–`Sunday`) and categorized shopping list from selected BOGO items.

### Request Body
```json
{
  "bogoItems": [ "..." ],
  "preferences": {
    "servings": 4,
    "cookNights": 5,
    "nutritionGoals": ["high-protein"],
    "dietaryTags": ["gluten-free"],
    "maxPrepMinutes": 45,
    "pantryStaples": ["olive oil", "garlic"],
    "fridgeItems": ["spinach", "bell peppers"],
    "cookingMethods": ["one-pot", "sheet-pan"],
    "excludedIngredients": ["mushrooms"],
    "weeklyBudget": 75,
    "favoriteRecipeIds": [],
    "hiddenRecipeIds": [],
    "recipeRatings": {},
    "mustUseBogoIds": [],
    "avoidLastWeekRepeats": false,
    "bogoRule": "true-bogo",
    "customRecipes": []
  },
  "zipCode": "33101",
  "validRange": "Dec 17 – Dec 24",
  "mode": "auto",
  "preservedDays": [],
  "excludeRecipeIds": [],
  "excludeTitles": [],
  "variationSeed": 1
}
```
- `mode`: `"auto"` (default — uses Gemini if `GEMINI_API_KEY` is set, else local matcher), `"gemini"`, or `"local"`.
- `preferences.recipeRatings` (optional): map of recipe IDs to integer ratings `1..5` (max 200 keys), applied as `+16` (`5★`), `+8` (`4★`), `-18` (`2★`), and `-45` (`1★`) in the Local Matcher and resolved to titled preferences/avoidance notes for Gemini AI.
- `preferences.mustUseBogoIds` (optional): BOGO item IDs starred by the user for `+45` anchor priority in the Local Matcher and a prompt mandate in Gemini AI mode.
- `preferences.avoidLastWeekRepeats` (optional): boolean flag tracked on preferences/presets so the client automatically passes the previous archived week's titles in `excludeTitles` on fresh generations.
- `preferences.cookNights` (optional): `7` (default), `5`, or `4` — on fresh menus (`preservedDays` empty), auto-pairs `2× Batch` dinners with next-day linked `Leftovers` nights (`5`: `Mon→Tue`, `Thu→Fri`; `4`: `Mon→Tue`, `Wed→Thu`, `Fri→Sat`).
- `preferences.nutritionGoals` (optional): array of `"high-protein"` (`≥35g` protein) and/or `"light"` (`≤550 kcal`), with soft fallback when fewer than 7 recipes match.
- `preferences.fridgeItems` (optional): perishable items already in the fridge to boost and price at `$0.00` (`priceSource: "fridge"`, routed to `shoppingList.pantry`).
- `preferences.cookingMethods` (optional): preferred cooking methods (`"one-pot"`, `"sheet-pan"`, `"skillet"`, `"baked"`, `"slow-cooker"`, `"air-fryer"`, `"no-cook"`). OR filter with soft fallback when fewer than 7 recipes qualify.
- `preferences.bogoRule` (optional): `"true-bogo"` (FL buy 2) or `"half-price-singles"` (non-FL 50% off single).
- `preferences.customRecipes` (optional): up to 50 user-created `CustomRecipe` objects blended into BOGO matching and swap rankings.
- `preservedDays` (optional): locked or skipped `DayRecipe` objects that stay pinned to their calendar slots while remaining open nights regenerate around them.
- `excludeRecipeIds` / `excludeTitles` (optional): previously shown unlocked meals (or last week's dinners when `avoidLastWeekRepeats` is enabled) to avoid when regenerating.
- `variationSeed` (optional integer): deterministic tie-breaking seed so repeated **Reroll Unlocked** clicks rotate smoothly.
- Returned `days[]` items also include optional `cooked`, `cookingMethods`, `nutrition` (`{ calories, proteinG, carbsG, fatG }`), `fridgeItemsUsed`, `batchMultiplier`, and `leftoversFromDay`. Returned `menu` objects also accept optional `couponSavings` and `actualReceiptTotal` client-side checkout fields validated by `WeeklyMenuSchema`.
- At least one item in `bogoItems` must have `selected: true` (unless all 7 days are preserved); otherwise returns `400 Bad Request`.

### Response `200 OK`
```json
{
  "menu": {
    "id": "uuid",
    "createdAt": "2026-12-17T17:00:00.000Z",
    "zipCode": "33101",
    "validRange": "Dec 17 – Dec 24",
    "bogoRule": "true-bogo",
    "generator": "local",
    "summary": "Built a 7-night dinner menu for 4 using 18 Publix BOGO deals...",
    "estimatedBogoCount": 18,
    "couponSavings": 4.5,
    "actualReceiptTotal": 52,
    "days": [ "..." ],
    "shoppingList": {
      "bogo": [ "..." ],
      "filler": [ "..." ],
      "pantry": [ "..." ],
      "custom": []
    }
  },
  "fallbackNotice": "Optional notice if Gemini fell back to local mode"
}
```

---

## `POST /api/menu/swap-day`

Replaces a single day's dinner while reusing the rest of the week's BOGO packs, avoiding duplicate meals or adjacent protein repeats, and rebuilding `shoppingList`, `costSummary`, and `estimatedBogoCount`.

### Request Body
```json
{
  "menu": { "..." },
  "day": "Tuesday",
  "bogoItems": [ "..." ],
  "preferences": {
    "servings": 4,
    "dietaryTags": [],
    "pantryStaples": ["olive oil", "garlic"]
  },
  "excludeRecipeIds": [],
  "excludeTitles": ["Italian Sausage, Pepper & Spinach Penne"],
  "mode": "auto"
}
```
- Uses Gemini AI when `mode` is `"gemini"` or `"auto"` with `GEMINI_API_KEY` set, falling back cleanly to the local recipe matcher on error.
- Returns `400 Bad Request` for invalid `day`, malformed `menu`, or empty BOGO selection.

### Response `200 OK`
```json
{
  "menu": { "..." },
  "swappedDay": { "day": "Tuesday", "title": "...", "..." },
  "fallbackNotice": "Optional notice if Gemini fell back to local mode"
}
```
