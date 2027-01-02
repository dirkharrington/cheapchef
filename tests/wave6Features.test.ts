import { describe, expect, it } from "vitest";
import { getSampleBogos } from "../server/data/sampleBogos.js";
import { countCatalogMatchesByBogo } from "../server/services/bogoMatcher.js";
import {
  buildDayRecipeFromCatalogId,
  generateLocalWeeklyMenu,
  getCatalogExplorerEntries
} from "../server/services/localMenuService.js";
import {
  buildWeeklyPrepGuide,
  extractFridgeNameFromBogo
} from "../server/services/prepGuideService.js";
import { computeHistoryInsights, formatHistoryCsv } from "../client/src/utils/historyInsights.js";
import {
  buildProfileBackup,
  mergeProfileBackup,
  parseProfileBackup,
  summarizeProfileBackup
} from "../client/src/utils/profileBackup.js";
import {
  applyWeeklyPreset,
  BUILT_IN_PRESETS,
  createCustomPreset,
  matchesWeeklyPreset
} from "../client/src/utils/weeklyPresets.js";
import { AISLE_ORDER } from "../server/services/menuEditorService.js";
import type { MealPlanPreferences } from "../shared/types.js";

describe("Wave 6 features", () => {
  it("counts recipe matches per BOGO accurately and rejects non-cooking items", () => {
    const bogos = getSampleBogos();
    const counts = countCatalogMatchesByBogo(bogos);
    const chicken = bogos.find((b) => /chicken breast/i.test(b.name));
    const nonCooking = bogos.find((b) => !b.isCookingIngredient);

    expect(chicken).toBeDefined();
    expect(counts[chicken!.id]).toBeGreaterThanOrEqual(5);
    if (nonCooking) {
      expect(counts[nonCooking.id]).toBe(0);
    }
  });

  it("anchors starred mustUseBogoIds and avoids last week's repeats when excluded", () => {
    const bogos = getSampleBogos();
    const salmon = bogos.find((b) => /salmon/i.test(b.name));
    expect(salmon).toBeDefined();

    const anchoredMenu = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        mustUseBogoIds: [salmon!.id]
      }
    });

    const usedSalmon = anchoredMenu.days.some((d) =>
      d.ingredients.some((ing) => ing.bogoItemId === salmon!.id)
    );
    expect(usedSalmon).toBe(true);

    // Avoid repeating the previous week's dinners
    const firstTitles = new Set(anchoredMenu.days.map((d) => d.title));
    const nextWeekMenu = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        avoidLastWeekRepeats: true
      },
      excludeRecipeIds: anchoredMenu.days.map((d) => d.recipeId!).filter(Boolean),
      excludeTitles: Array.from(firstTitles)
    });
    const overlap = nextWeekMenu.days.filter((d) => firstTitles.has(d.title));
    expect(overlap.length).toBeLessThanOrEqual(1);
  });

  it("returns all 75+ Cookbook entries sorted by BOGO match and builds a day recipe by ID", () => {
    const bogos = getSampleBogos();
    const prefs: MealPlanPreferences = {
      servings: 4,
      dietaryTags: [],
      pantryStaples: ["olive oil"]
    };
    const entries = getCatalogExplorerEntries(bogos, prefs);
    expect(entries.length).toBe(75);
    expect(entries[0].matchScore).toBeGreaterThanOrEqual(entries[entries.length - 1].matchScore);

    const built = buildDayRecipeFromCatalogId("Sunday", "slow-cooker-beef-broccoli", bogos, prefs);
    expect(built).not.toBeNull();
    expect(built?.day).toBe("Sunday");
    expect(built?.cookingMethods).toContain("slow-cooker");
  });

  it("generates stable prep task IDs and strips brands/weights for fridge loop", () => {
    expect(extractFridgeNameFromBogo("Perdue Boneless Skinless Chicken Breasts")).toBe("chicken breasts");
    expect(extractFridgeNameFromBogo("Fresh Attitude Organic Baby Spinach")).toBe("baby spinach");
    expect(extractFridgeNameFromBogo("Sweet Bell Peppers (Red, Yellow & Orange 3-Pack)")).toBe("sweet bell peppers");

    const menu = generateLocalWeeklyMenu({
      bogoItems: getSampleBogos(),
      preferences: {
        servings: 4,
        cookNights: 5,
        dietaryTags: [],
        pantryStaples: ["olive oil"]
      }
    });
    const g1 = buildWeeklyPrepGuide(menu);
    const g2 = buildWeeklyPrepGuide(menu);
    expect(g1.prepTasks.length).toBeGreaterThan(0);
    expect(g1.prepTasks.map((t) => t.id)).toEqual(g2.prepTasks.map((t) => t.id));
    expect(new Set(g1.prepTasks.map((t) => t.id)).size).toBe(g1.prepTasks.length);
  });

  it("applies built-in presets while preserving household staples, fridge, dislikes, and favorites", () => {
    const basePrefs: MealPlanPreferences = {
      servings: 4,
      dietaryTags: ["dairy-free"],
      pantryStaples: ["olive oil", "cumin"],
      fridgeItems: ["spinach"],
      excludedIngredients: ["mushrooms"],
      favoriteRecipeIds: ["skillet-chicken-marinara"],
      hiddenRecipeIds: ["old-id"],
      bogoRule: "half-price-singles",
      mustUseBogoIds: ["bogo-1"]
    };

    const busy = BUILT_IN_PRESETS.find((p) => p.id === "busy-weeknight")!;
    const applied = applyWeeklyPreset(basePrefs, busy);
    expect(applied.cookNights).toBe(5);
    expect(applied.maxPrepMinutes).toBe(30);
    expect(applied.cookingMethods).toEqual(["one-pot", "sheet-pan"]);
    expect(matchesWeeklyPreset(applied, busy)).toBe(true);
    expect(applied.pantryStaples).toEqual(["olive oil", "cumin"]);
    expect(applied.fridgeItems).toEqual(["spinach"]);
    expect(applied.excludedIngredients).toEqual(["mushrooms"]);
    expect(applied.bogoRule).toBe("half-price-singles");
    expect(applied.mustUseBogoIds).toEqual(["bogo-1"]);

    const custom = createCustomPreset("My Quick Week", applied);
    expect(custom).not.toBeNull();
    expect(custom!.name).toBe("My Quick Week");
    expect(matchesWeeklyPreset(applied, custom!)).toBe(true);
  });

  it("tracks coupon savings, actual receipts, CSV columns, and preset backup round-trips", () => {
    const bogos = getSampleBogos();
    const baseMenu = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: { servings: 4, dietaryTags: [], pantryStaples: ["olive oil"] },
      validRange: "Wed Dec 16 – Tue Dec 22"
    });
    const week1 = {
      ...baseMenu,
      id: "w1",
      couponSavings: 5.5,
      actualReceiptTotal: Number((baseMenu.costSummary.totalEstimatedCost - 8).toFixed(2))
    };
    const week2 = {
      ...baseMenu,
      id: "w2",
      createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
      validRange: "=MALICIOUS_CELL",
      couponSavings: 2.0
    };

    const insights = computeHistoryInsights([week1, week2], 70);
    expect(insights.totalCouponSavings).toBe(7.5);
    expect(insights.totalCombinedSavings).toBeCloseTo(insights.totalBogoSavings + 7.5, 2);
    expect(insights.actualLoggedCount).toBe(1);
    expect(insights.avgActualSpend).toBe(week1.actualReceiptTotal);
    expect(insights.actualVsEstDelta).toBeCloseTo(-2.5, 2);

    const csv = formatHistoryCsv([week1, week2]);
    expect(csv).toContain("Coupons ($),Actual Receipt ($)");
    expect(csv).toContain("5.50");
    expect(csv).toContain("'=MALICIOUS_CELL");

    const customPreset = createCustomPreset("Saved Cut", {
      servings: 2,
      cookNights: 5,
      dietaryTags: [],
      pantryStaples: [],
      nutritionGoals: ["high-protein"]
    })!;

    const profile = {
      zipCode: "33101",
      bogoRulePinned: false,
      preferences: {
        servings: 2,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        mustUseBogoIds: ["bogo-x"],
        avoidLastWeekRepeats: true
      },
      aisleOrder: [...AISLE_ORDER],
      customRecipes: [],
      savedMenus: [week1],
      activeMenu: week1,
      themeOverride: null,
      recipeNotes: { "skillet-chicken-marinara": "Extra basil" },
      savedPresets: [customPreset]
    };

    const parsed = parseProfileBackup(JSON.stringify(buildProfileBackup(profile)));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(summarizeProfileBackup(parsed.backup).presetsCount).toBe(1);
    const merged = mergeProfileBackup(
      { ...profile, savedPresets: [], preferences: { servings: 4, dietaryTags: [], pantryStaples: [] } },
      parsed.backup,
      "merge"
    );
    expect(merged.savedPresets).toHaveLength(1);
    expect(merged.preferences.mustUseBogoIds).toEqual(["bogo-x"]);
    expect(merged.preferences.avoidLastWeekRepeats).toBe(true);
  });
});
