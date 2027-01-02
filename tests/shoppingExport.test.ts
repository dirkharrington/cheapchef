import { describe, expect, it } from "vitest";
import type { WeeklyMenu } from "../shared/types.js";
import {
  buildShoppingExportTitle,
  formatForAppleNotesHtml,
  formatForAppleNotesText,
  formatForGoogleKeep,
  formatForMarkdown,
  makeShoppingItemKey,
  toUnicodeBold
} from "../client/src/utils/shoppingExport.js";

const MOCK_MENU: WeeklyMenu = {
  id: "m1",
  createdAt: "2026-12-17T12:00:00.000Z",
  validRange: "Dec 17 – Dec 24",
  generator: "local",
  summary: "Test menu",
  estimatedBogoCount: 1,
  days: [],
  costSummary: {
    totalEstimatedCost: 42.5,
    totalRegularCost: 68.0,
    totalBogoSavings: 25.5,
    averageCostPerMeal: 6.07,
    averageCostPerServing: 1.52
  },
  shoppingList: {
    bogo: [
      {
        name: "Rao's Marinara & Garlic <Sauce>",
        quantity: "2 packs/units (BOGO 1+1)",
        aisle: "Pantry & Pasta",
        kind: "bogo",
        usedInDays: ["Monday", "Thursday"],
        dealNote: "BOGO · used across 2 dinners"
      }
    ],
    filler: [
      {
        name: "Fresh Lemon",
        quantity: "1 whole",
        aisle: "Produce",
        kind: "filler",
        usedInDays: ["Tuesday"]
      }
    ],
    pantry: [
      {
        name: "Olive oil",
        quantity: "2 tbsp",
        aisle: "Pantry & Pasta",
        kind: "pantry",
        usedInDays: ["Monday"]
      }
    ]
  }
};

describe("shoppingExport", () => {
  it("formats Google Keep checklist with bold headings, no blank lines, and no stray bullets", () => {
    const text = formatForGoogleKeep(MOCK_MENU, {});
    expect(text).not.toContain("\n\n");
    expect(text).not.toContain("• ");
    expect(text).not.toContain("- [ ]");
    expect(text).toContain("Est. Week Total: $42.50 · BOGO Savings: $25.50");
    expect(text).toContain(
      `${toUnicodeBold("Publix BOGO Deals")}\nRao's Marinara & Garlic <Sauce> — 2 packs/units (BOGO 1+1)`
    );
    expect(text).toContain(
      `${toUnicodeBold("Filler Items (Non-BOGO)")}\n${toUnicodeBold("Produce")}\nFresh Lemon — 1 whole`
    );
    expect(text).toContain(
      `${toUnicodeBold("Pantry Check")}\nOlive oil — 2 tbsp`
    );
  });

  it("filters out checked items when uncheckedOnly is true across formats", () => {
    const checked = {
      [makeShoppingItemKey("bogo", "Rao's Marinara & Garlic <Sauce>")]: true
    };
    const keepUnchecked = formatForGoogleKeep(MOCK_MENU, checked, true);
    expect(keepUnchecked).not.toContain("Rao's Marinara");
    expect(keepUnchecked).toContain("Fresh Lemon");

    const mdAll = formatForMarkdown(MOCK_MENU, checked, false);
    expect(mdAll).toContain("- [x] Rao's Marinara");
    expect(mdAll).toContain("- [ ] Fresh Lemon");
  });

  it("escapes HTML safely in Apple Notes HTML export and formats Unicode checkboxes in plain text", () => {
    const html = formatForAppleNotesHtml(MOCK_MENU, {});
    expect(html).toContain(`<h1>${buildShoppingExportTitle(MOCK_MENU)}</h1>`);
    expect(html).toContain("Rao&#39;s Marinara &amp; Garlic &lt;Sauce&gt;");
    expect(html).toContain("<h3>Produce</h3>");

    const plain = formatForAppleNotesText(MOCK_MENU, {});
    expect(plain).toContain("☐ Rao's Marinara & Garlic <Sauce>");
    expect(plain).toContain("☐ Fresh Lemon");
  });

  it("exports edited menus reflecting skipped nights, reordered days, and recalculated totals", async () => {
    const { getSampleBogos } = await import("../server/data/sampleBogos.js");
    const { generateLocalWeeklyMenu } = await import("../server/services/localMenuService.js");
    const { swapDaySlots, toggleSkipDay } = await import("../server/services/menuEditorService.js");

    const bogos = getSampleBogos();
    const base = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: { servings: 4, dietaryTags: [], pantryStaples: ["olive oil"] }
    });
    const skipped = toggleSkipDay(base, "Monday", bogos, "eating-out");
    const edited = swapDaySlots(skipped, "Tuesday", "Friday", bogos);

    const expectedTotal = edited.costSummary.totalEstimatedCost.toFixed(2);
    const keepText = formatForGoogleKeep(edited, {});
    expect(keepText).toContain(`Est. Week Total: $${expectedTotal}`);

    const md = formatForMarkdown(edited, {});
    expect(md).toContain(`Est. Week Total: $${expectedTotal}`);

    const plain = formatForAppleNotesText(edited, {});
    // Skipped Monday must not appear in any usedInDays summary in plain export
    expect(plain).not.toMatch(/·[^·\n]*\bMon\b/);
    expect(formatForAppleNotesHtml(edited, {})).toContain(`$${expectedTotal}`);
  });

  it("includes custom extras and non-dinner BOGOs in all shopping export formats", () => {
    const withCustom = {
      ...MOCK_MENU,
      shoppingList: {
        ...MOCK_MENU.shoppingList,
        custom: [
          {
            id: "c1",
            name: "Tide Pods",
            quantity: "1 deal (Get 2nd free)",
            aisle: "Other" as const,
            isBogo: true,
            dealNote: "BOGO · $12.99"
          }
        ]
      }
    };

    expect(formatForGoogleKeep(withCustom, {})).toContain("Tide Pods");
    expect(formatForGoogleKeep(withCustom, {})).toContain(toUnicodeBold("Extras & Household"));
    expect(formatForMarkdown(withCustom, {})).toContain("EXTRAS & HOUSEHOLD");
    expect(formatForMarkdown(withCustom, {})).toContain("Tide Pods");
    expect(formatForAppleNotesText(withCustom, {})).toContain("Extras & Household");
    expect(formatForAppleNotesHtml(withCustom, {})).toContain("Extras &amp; Household");
  });

  it("respects custom aisleOrder in grouping and exports", async () => {
    const { groupShoppingByAisle } = await import("../client/src/utils/shoppingExport.js");
    const multiAisleMenu: WeeklyMenu = {
      ...MOCK_MENU,
      shoppingList: {
        ...MOCK_MENU.shoppingList,
        filler: [
          {
            name: "Whole Milk",
            quantity: "1 gal",
            aisle: "Dairy & Eggs",
            kind: "filler",
            usedInDays: ["Monday"]
          },
          {
            name: "Fresh Lemon",
            quantity: "1 whole",
            aisle: "Produce",
            kind: "filler",
            usedInDays: ["Tuesday"]
          },
          {
            name: "Penne Pasta",
            quantity: "16 oz box",
            aisle: "Pantry & Pasta",
            kind: "filler",
            usedInDays: ["Wednesday"]
          }
        ]
      }
    };

    const customOrder = ["Pantry & Pasta", "Produce", "Dairy & Eggs"];
    const grouped = groupShoppingByAisle(multiAisleMenu.shoppingList.filler, customOrder);
    expect(grouped.map(([aisle]) => aisle)).toEqual([
      "Pantry & Pasta",
      "Produce",
      "Dairy & Eggs"
    ]);

    const keep = formatForGoogleKeep(multiAisleMenu, {}, false, customOrder);
    expect(keep.indexOf("Penne Pasta")).toBeLessThan(keep.indexOf("Fresh Lemon"));
    expect(keep.indexOf("Fresh Lemon")).toBeLessThan(keep.indexOf("Whole Milk"));

    const md = formatForMarkdown(multiAisleMenu, {}, false, customOrder);
    expect(md.indexOf("Penne Pasta")).toBeLessThan(md.indexOf("Fresh Lemon"));
    expect(md.indexOf("Fresh Lemon")).toBeLessThan(md.indexOf("Whole Milk"));
  });
});
