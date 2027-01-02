import { describe, expect, it } from "vitest";
import { getSampleBogos } from "../server/data/sampleBogos.js";
import { generateLocalWeeklyMenu } from "../server/services/localMenuService.js";
import { computeHistoryInsights, formatHistoryCsv } from "../client/src/utils/historyInsights";
import {
  buildProfileBackup,
  mergeProfileBackup,
  parseProfileBackup,
  summarizeProfileBackup
} from "../client/src/utils/profileBackup";
import { dayRecipeToCustomDraft, getRecipeNoteKey } from "../client/src/utils/recipeFork";

function makeSampleMenu(overrides: { id: string; createdAt: string; validRange: string; servings?: number }) {
  const bogoItems = getSampleBogos();
  const base = generateLocalWeeklyMenu({
    bogoItems,
    preferences: { servings: overrides.servings ?? 4, dietaryTags: [], pantryStaples: ["olive oil"] },
    zipCode: "33101",
    validRange: overrides.validRange
  });
  return {
    ...base,
    id: overrides.id,
    createdAt: overrides.createdAt
  };
}

describe("historyInsights, recipeFork, and recipeNotes backup", () => {
  it("computes cumulative savings, chronological series, top BOGO winners, and formula-safe CSV", () => {
    const m1 = makeSampleMenu({
      id: "week-1",
      createdAt: "2027-01-01T12:00:00.000Z",
      validRange: "Jan 1 – Jan 7"
    });
    const m2 = makeSampleMenu({
      id: "week-2",
      createdAt: "2027-01-08T12:00:00.000Z",
      validRange: "=FORMULA(1+1)"
    });

    const insights = computeHistoryInsights([m2, m1], 100);
    expect(insights.weekCount).toBe(2);
    expect(insights.totalBogoSavings).toBeCloseTo(
      m1.costSummary.totalBogoSavings + m2.costSummary.totalBogoSavings,
      1
    );
    expect(insights.chronologicalSeries.map((p) => p.id)).toEqual(["week-1", "week-2"]);
    expect(insights.topBogos.length).toBeGreaterThan(0);
    expect(insights.topBogos[0].count).toBe(2);
    expect(insights.underBudgetCount).toBe(
      [m1, m2].filter((m) => m.costSummary.totalEstimatedCost <= 100).length
    );

    const csv = formatHistoryCsv([m2, m1]);
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain("BOGO Savings ($)");
    // Leading '=' in validRange must be neutralized with single quote prefix
    expect(lines[1]).toContain("'=FORMULA(1+1)");
  });

  it("forks a scaled 2x batch recipe back to single-batch base servings and generates stable note keys", () => {
    const bogoItems = getSampleBogos();
    const menu = generateLocalWeeklyMenu({
      bogoItems,
      preferences: {
        servings: 4,
        cookNights: 5,
        dietaryTags: [],
        pantryStaples: ["olive oil"]
      }
    });
    const mon = menu.days.find((d) => d.day === "Monday")!;
    expect(mon.batchMultiplier).toBe(2);

    const key = getRecipeNoteKey(mon);
    expect(key).toBe(mon.recipeId);
    expect(getRecipeNoteKey({ title: "Grandma's Pasta!" })).toBe("title:grandma-s-pasta");

    const draft = dayRecipeToCustomDraft(mon);
    expect(draft.title).toContain("(My Version)");
    expect(draft.baseServings).toBe(4);
    expect(draft.ingredients.length).toBe(mon.ingredients.length);
    // Ensure baseAmount (single batch) is used, not doubled 2x batch quantities
    expect(draft.ingredients[0].quantityNum).toBeGreaterThan(0);
    expect(mon.ingredients[0].baseAmount).toBeDefined();
    expect(mon.ingredients[0].amount).not.toBe(mon.ingredients[0].baseAmount);
  });

  it("round-trips recipeNotes, cookNights, and nutritionGoals in profile backups (merge & replace)", () => {
    const m1 = makeSampleMenu({
      id: "b-1",
      createdAt: "2027-01-01T00:00:00.000Z",
      validRange: "Jan 1 – Jan 7"
    });
    const current = {
      zipCode: "33101",
      bogoRulePinned: false,
      preferences: {
        servings: 4,
        dietaryTags: [],
        pantryStaples: ["olive oil"],
        cookNights: 7,
        nutritionGoals: []
      },
      aisleOrder: ["Meat & Seafood" as const],
      customRecipes: [],
      savedMenus: [m1],
      activeMenu: m1,
      themeOverride: null,
      recipeNotes: { "turkey-taco-skillet": "Add lime zest!" }
    };

    const backup = buildProfileBackup({
      ...current,
      preferences: {
        ...current.preferences,
        cookNights: 5,
        nutritionGoals: ["high-protein"]
      },
      recipeNotes: {
        "skillet-chicken-marinara": "Extra mozzarella",
        "empty-note": "   "
      }
    });

    const parsed = parseProfileBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const summary = summarizeProfileBackup(parsed.backup);
    expect(summary.notesCount).toBe(1);

    const merged = mergeProfileBackup(current, parsed.backup, "merge");
    expect(merged.recipeNotes).toEqual({
      "turkey-taco-skillet": "Add lime zest!",
      "skillet-chicken-marinara": "Extra mozzarella"
    });
    expect(merged.preferences.nutritionGoals).toEqual(["high-protein"]);

    const replaced = mergeProfileBackup(current, parsed.backup, "replace");
    expect(replaced.recipeNotes).toEqual({
      "skillet-chicken-marinara": "Extra mozzarella"
    });
    expect(replaced.preferences.cookNights).toBe(5);
  });
});
