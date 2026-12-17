import { describe, expect, it } from "vitest";
import type { WeeklyMenu } from "../shared/types.js";
import {
  buildShoppingExportTitle,
  formatForAppleNotesHtml,
  formatForAppleNotesText,
  formatForGoogleKeep,
  formatForGoogleKeepHtml,
  formatForMarkdown,
  makeShoppingItemKey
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
  it("formats Google Keep export with bold headings and bulleted lists in both HTML and text", () => {
    const html = formatForGoogleKeepHtml(MOCK_MENU, {});
    expect(html).toContain("<p><strong>Publix BOGO Deals</strong></p><ul><li>Rao&#39;s Marinara &amp; Garlic &lt;Sauce&gt;");
    expect(html).toContain("<p><strong>Filler Items (Non-BOGO)</strong></p>");
    expect(html).toContain("<p><strong>Produce</strong></p><ul><li>Fresh Lemon (1 whole)</li></ul>");
    expect(html).toContain("<p><strong>Pantry Check</strong></p><ul><li>Olive oil (2 tbsp)</li></ul>");

    const text = formatForGoogleKeep(MOCK_MENU, {});
    expect(text).toContain("Est. Week Total: $42.50 · BOGO Savings: $25.50");
    expect(text).toContain("**Publix BOGO Deals**\n• Rao's Marinara & Garlic <Sauce>");
    expect(text).toContain("**Filler Items (Non-BOGO)**\n**Produce**\n• Fresh Lemon (1 whole)");
    expect(text).toContain("**Pantry Check**\n• Olive oil (2 tbsp)");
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
});
