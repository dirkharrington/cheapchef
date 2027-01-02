import type { CustomShoppingItem, ShoppingListItem, WeeklyMenu } from "../../../shared/types";
import { getTripLabel, itemMatchesTrip, type ShoppingTripFilter } from "./shoppingTrip";

export function makeShoppingItemKey(kind: string, name: string): string {
  return `${kind}:${name.toLowerCase()}`;
}

export function buildShoppingExportTitle(
  menu: WeeklyMenu,
  tripFilter: ShoppingTripFilter = "all"
): string {
  const tripSuffix = tripFilter === "all" ? "" : ` · ${getTripLabel(tripFilter)}`;
  return `CheapChef Publix Shopping List (${menu.validRange || "This Week"}${tripSuffix})`;
}

export function filterShoppingItems(
  items: ShoppingListItem[],
  checkedKeys: Record<string, boolean>,
  uncheckedOnly: boolean
): ShoppingListItem[] {
  if (!uncheckedOnly) return items;
  return items.filter(
    (item) => !checkedKeys[makeShoppingItemKey(item.kind, item.name)]
  );
}

export function filterCustomShoppingItems(
  items: CustomShoppingItem[],
  checkedKeys: Record<string, boolean>,
  uncheckedOnly: boolean
): CustomShoppingItem[] {
  if (!uncheckedOnly) return items;
  return items.filter(
    (item) => !checkedKeys[makeShoppingItemKey("custom", item.name)]
  );
}

export function groupShoppingByAisle(
  items: ShoppingListItem[],
  aisleOrder?: string[]
): Array<[string, ShoppingListItem[]]> {
  const map = new Map<string, ShoppingListItem[]>();
  for (const item of items) {
    const list = map.get(item.aisle) ?? [];
    list.push(item);
    map.set(item.aisle, list);
  }
  const entries = Array.from(map.entries());
  if (!aisleOrder || aisleOrder.length === 0) return entries;
  const orderIdx = (aisle: string) => {
    const idx = aisleOrder.indexOf(aisle);
    return idx === -1 ? aisleOrder.length : idx;
  };
  return entries.sort(([a], [b]) => orderIdx(a) - orderIdx(b));
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatItemDetail(item: ShoppingListItem): string {
  const days = item.usedInDays.map((d) => d.slice(0, 3)).join(", ");
  return [item.quantity, days, item.dealNote].filter(Boolean).join(" · ");
}

function formatCustomDetail(item: CustomShoppingItem): string {
  return [item.quantity, item.aisle, item.dealNote].filter(Boolean).join(" · ");
}

function formatCostLine(menu: WeeklyMenu): string | undefined {
  if (!menu.costSummary) return undefined;
  return `Est. Week Total: $${menu.costSummary.totalEstimatedCost.toFixed(2)} · BOGO Savings: $${menu.costSummary.totalBogoSavings.toFixed(2)}`;
}

export function formatForMarkdown(
  menu: WeeklyMenu,
  checkedKeys: Record<string, boolean>,
  uncheckedOnly = false,
  aisleOrder?: string[],
  tripFilter: ShoppingTripFilter = "all"
): string {
  const formatSection = (title: string, items: ShoppingListItem[]) => {
    const tripScoped = items.filter((item) => itemMatchesTrip(item.usedInDays, tripFilter));
    const filtered = filterShoppingItems(tripScoped, checkedKeys, uncheckedOnly);
    if (filtered.length === 0) return "";
    const lines = filtered.map((item) => {
      const checked = Boolean(checkedKeys[makeShoppingItemKey(item.kind, item.name)]);
      const box = checked ? "- [x]" : "- [ ]";
      return `${box} ${item.name} (${item.quantity})${item.dealNote ? ` — ${item.dealNote}` : ""}`;
    });
    return `${title}\n${lines.join("\n")}`;
  };

  const orderedFiller =
    aisleOrder && aisleOrder.length > 0
      ? groupShoppingByAisle(menu.shoppingList.filler, aisleOrder).flatMap(([, items]) => items)
      : menu.shoppingList.filler;

  const customFiltered =
    tripFilter === "late"
      ? []
      : filterCustomShoppingItems(menu.shoppingList.custom ?? [], checkedKeys, uncheckedOnly);
  const customSection =
    customFiltered.length > 0
      ? `EXTRAS & HOUSEHOLD\n${customFiltered
          .map((item) => {
            const checked = Boolean(checkedKeys[makeShoppingItemKey("custom", item.name)]);
            const box = checked ? "- [x]" : "- [ ]";
            const tag = item.isBogo ? " — BOGO" : "";
            return `${box} ${item.name} (${item.quantity})${tag}`;
          })
          .join("\n")}`
      : "";

  return [
    buildShoppingExportTitle(menu, tripFilter),
    formatCostLine(menu),
    formatSection("PUBLIX BOGO DEALS", menu.shoppingList.bogo),
    formatSection("FILLER ITEMS (NON-BOGO)", orderedFiller),
    formatSection("PANTRY CHECK", menu.shoppingList.pantry),
    customSection
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function toUnicodeBold(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCodePoint(0x1d5d4 + (code - 65));
      }
      if (code >= 97 && code <= 122) {
        return String.fromCodePoint(0x1d5ee + (code - 97));
      }
      if (code >= 48 && code <= 57) {
        return String.fromCodePoint(0x1d7ec + (code - 48));
      }
      return ch;
    })
    .join("");
}

/**
 * Formats the shopping list for Google Keep's native #LIST checklist mode:
 * single-newline-separated lines (no blank lines, no bullet or "- [ ]" prefixes)
 * with Unicode Sans-Serif Bold section headings so pasting into "List item"
 * creates clean interactive checkboxes without empty rows or duplicate markers.
 */
export function formatForGoogleKeep(
  menu: WeeklyMenu,
  checkedKeys: Record<string, boolean>,
  uncheckedOnly = false,
  aisleOrder?: string[],
  tripFilter: ShoppingTripFilter = "all"
): string {
  const bogo = filterShoppingItems(
    menu.shoppingList.bogo.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    checkedKeys,
    uncheckedOnly
  );
  const filler = filterShoppingItems(
    menu.shoppingList.filler.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    checkedKeys,
    uncheckedOnly
  );
  const pantry = filterShoppingItems(
    menu.shoppingList.pantry.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    checkedKeys,
    uncheckedOnly
  );
  const custom =
    tripFilter === "late"
      ? []
      : filterCustomShoppingItems(menu.shoppingList.custom ?? [], checkedKeys, uncheckedOnly);

  const lines: string[] = [];
  if (tripFilter !== "all") {
    lines.push(toUnicodeBold(`Trip: ${getTripLabel(tripFilter)}`));
  }
  const costLine = formatCostLine(menu);
  if (costLine) {
    lines.push(costLine);
  }

  if (bogo.length > 0) {
    lines.push(toUnicodeBold("Publix BOGO Deals"));
    for (const item of bogo) {
      lines.push(
        `${item.name} — ${item.quantity}${item.dealNote ? ` · ${item.dealNote}` : ""}`
      );
    }
  }

  if (filler.length > 0) {
    lines.push(toUnicodeBold("Filler Items (Non-BOGO)"));
    for (const [aisle, aisleItems] of groupShoppingByAisle(filler, aisleOrder)) {
      lines.push(toUnicodeBold(aisle));
      for (const item of aisleItems) {
        lines.push(`${item.name} — ${item.quantity}`);
      }
    }
  }

  if (pantry.length > 0) {
    lines.push(toUnicodeBold("Pantry Check"));
    for (const item of pantry) {
      lines.push(`${item.name} — ${item.quantity}`);
    }
  }

  if (custom.length > 0) {
    lines.push(toUnicodeBold("Extras & Household"));
    for (const item of custom) {
      lines.push(
        `${item.name} — ${item.quantity}${item.isBogo ? " · BOGO" : ""}`
      );
    }
  }

  return lines.join("\n");
}

export function formatForAppleNotesText(
  menu: WeeklyMenu,
  checkedKeys: Record<string, boolean>,
  uncheckedOnly = false,
  aisleOrder?: string[],
  tripFilter: ShoppingTripFilter = "all"
): string {
  const bogo = filterShoppingItems(
    menu.shoppingList.bogo.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    checkedKeys,
    uncheckedOnly
  );
  const filler = filterShoppingItems(
    menu.shoppingList.filler.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    checkedKeys,
    uncheckedOnly
  );
  const pantry = filterShoppingItems(
    menu.shoppingList.pantry.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    checkedKeys,
    uncheckedOnly
  );
  const custom =
    tripFilter === "late"
      ? []
      : filterCustomShoppingItems(menu.shoppingList.custom ?? [], checkedKeys, uncheckedOnly);

  const renderLine = (item: ShoppingListItem) => {
    const checked = Boolean(checkedKeys[makeShoppingItemKey(item.kind, item.name)]);
    const box = checked ? "☑" : "☐";
    return `${box} ${item.name} — ${formatItemDetail(item)}`;
  };

  const renderCustomLine = (item: CustomShoppingItem) => {
    const checked = Boolean(checkedKeys[makeShoppingItemKey("custom", item.name)]);
    const box = checked ? "☑" : "☐";
    return `${box} ${item.name} — ${formatCustomDetail(item)}`;
  };

  const blocks: string[] = [buildShoppingExportTitle(menu, tripFilter)];
  const costLine = formatCostLine(menu);
  if (costLine) blocks.push(costLine);

  if (bogo.length > 0) {
    blocks.push(["Publix BOGO Deals", ...bogo.map(renderLine)].join("\n"));
  }

  if (filler.length > 0) {
    const fillerLines: string[] = ["Filler Items (Non-BOGO)"];
    for (const [aisle, aisleItems] of groupShoppingByAisle(filler, aisleOrder)) {
      fillerLines.push(`${aisle}:`);
      for (const item of aisleItems) {
        fillerLines.push(`  ${renderLine(item)}`);
      }
    }
    blocks.push(fillerLines.join("\n"));
  }

  if (pantry.length > 0) {
    blocks.push(["Pantry Check", ...pantry.map(renderLine)].join("\n"));
  }

  if (custom.length > 0) {
    blocks.push(["Extras & Household", ...custom.map(renderCustomLine)].join("\n"));
  }

  return blocks.join("\n\n");
}

export function formatForAppleNotesHtml(
  menu: WeeklyMenu,
  checkedKeys: Record<string, boolean>,
  uncheckedOnly = false,
  aisleOrder?: string[],
  tripFilter: ShoppingTripFilter = "all"
): string {
  const bogo = filterShoppingItems(
    menu.shoppingList.bogo.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    checkedKeys,
    uncheckedOnly
  );
  const filler = filterShoppingItems(
    menu.shoppingList.filler.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    checkedKeys,
    uncheckedOnly
  );
  const pantry = filterShoppingItems(
    menu.shoppingList.pantry.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    checkedKeys,
    uncheckedOnly
  );
  const custom =
    tripFilter === "late"
      ? []
      : filterCustomShoppingItems(menu.shoppingList.custom ?? [], checkedKeys, uncheckedOnly);

  const renderLi = (item: ShoppingListItem) => {
    const checked = Boolean(checkedKeys[makeShoppingItemKey(item.kind, item.name)]);
    const mark = checked ? "☑" : "☐";
    const nameHtml = checked
      ? `<s>${escapeHtml(item.name)}</s>`
      : `<strong>${escapeHtml(item.name)}</strong>`;
    return `<li>${mark} ${nameHtml} — ${escapeHtml(formatItemDetail(item))}</li>`;
  };

  const renderCustomLi = (item: CustomShoppingItem) => {
    const checked = Boolean(checkedKeys[makeShoppingItemKey("custom", item.name)]);
    const mark = checked ? "☑" : "☐";
    const nameHtml = checked
      ? `<s>${escapeHtml(item.name)}</s>`
      : `<strong>${escapeHtml(item.name)}</strong>`;
    return `<li>${mark} ${nameHtml} — ${escapeHtml(formatCustomDetail(item))}</li>`;
  };

  const parts: string[] = [`<h1>${escapeHtml(buildShoppingExportTitle(menu, tripFilter))}</h1>`];

  const costLine = formatCostLine(menu);
  if (costLine) {
    parts.push(`<p><em>${escapeHtml(costLine)}</em></p>`);
  }

  if (bogo.length > 0) {
    parts.push(
      `<h2>Publix BOGO Deals (${bogo.length})</h2><ul>${bogo.map(renderLi).join("")}</ul>`
    );
  }

  if (filler.length > 0) {
    const aisleSections = groupShoppingByAisle(filler, aisleOrder)
      .map(
        ([aisle, aisleItems]) =>
          `<h3>${escapeHtml(aisle)}</h3><ul>${aisleItems.map(renderLi).join("")}</ul>`
      )
      .join("");
    parts.push(`<h2>Filler Items (Non-BOGO) (${filler.length})</h2>${aisleSections}`);
  }

  if (pantry.length > 0) {
    parts.push(
      `<h2>Pantry Check (${pantry.length})</h2><ul>${pantry.map(renderLi).join("")}</ul>`
    );
  }

  if (custom.length > 0) {
    parts.push(
      `<h2>Extras &amp; Household (${custom.length})</h2><ul>${custom.map(renderCustomLi).join("")}</ul>`
    );
  }

  return parts.join("");
}
