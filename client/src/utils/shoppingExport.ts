import type { ShoppingListItem, WeeklyMenu } from "../../../shared/types";

export function makeShoppingItemKey(kind: string, name: string): string {
  return `${kind}:${name.toLowerCase()}`;
}

export function buildShoppingExportTitle(menu: WeeklyMenu): string {
  return `CheapChef Publix Shopping List (${menu.validRange || "This Week"})`;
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

export function groupShoppingByAisle(
  items: ShoppingListItem[]
): Array<[string, ShoppingListItem[]]> {
  const map = new Map<string, ShoppingListItem[]>();
  for (const item of items) {
    const list = map.get(item.aisle) ?? [];
    list.push(item);
    map.set(item.aisle, list);
  }
  return Array.from(map.entries());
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

function formatCostLine(menu: WeeklyMenu): string | undefined {
  if (!menu.costSummary) return undefined;
  return `Est. Week Total: $${menu.costSummary.totalEstimatedCost.toFixed(2)} · BOGO Savings: $${menu.costSummary.totalBogoSavings.toFixed(2)}`;
}

export function formatForMarkdown(
  menu: WeeklyMenu,
  checkedKeys: Record<string, boolean>,
  uncheckedOnly = false
): string {
  const formatSection = (title: string, items: ShoppingListItem[]) => {
    const filtered = filterShoppingItems(items, checkedKeys, uncheckedOnly);
    if (filtered.length === 0) return "";
    const lines = filtered.map((item) => {
      const checked = Boolean(checkedKeys[makeShoppingItemKey(item.kind, item.name)]);
      const box = checked ? "- [x]" : "- [ ]";
      return `${box} ${item.name} (${item.quantity})${item.dealNote ? ` — ${item.dealNote}` : ""}`;
    });
    return `${title}\n${lines.join("\n")}`;
  };

  return [
    buildShoppingExportTitle(menu),
    formatCostLine(menu),
    formatSection("PUBLIX BOGO DEALS", menu.shoppingList.bogo),
    formatSection("FILLER ITEMS (NON-BOGO)", menu.shoppingList.filler),
    formatSection("PANTRY CHECK", menu.shoppingList.pantry)
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Formats the shopping list for Google Keep using clean section headings and bulleted lines.
 */
export function formatForGoogleKeep(
  menu: WeeklyMenu,
  checkedKeys: Record<string, boolean>,
  uncheckedOnly = false
): string {
  const bogo = filterShoppingItems(menu.shoppingList.bogo, checkedKeys, uncheckedOnly);
  const filler = filterShoppingItems(menu.shoppingList.filler, checkedKeys, uncheckedOnly);
  const pantry = filterShoppingItems(menu.shoppingList.pantry, checkedKeys, uncheckedOnly);

  const blocks: string[] = [buildShoppingExportTitle(menu)];
  const costLine = formatCostLine(menu);
  if (costLine) {
    blocks.push(costLine);
  }

  if (bogo.length > 0) {
    blocks.push(
      [
        "Publix BOGO Deals",
        ...bogo.map((item) => `• ${item.name} (${item.quantity})${item.dealNote ? ` — ${item.dealNote}` : ""}`)
      ].join("\n")
    );
  }

  if (filler.length > 0) {
    const aisleLines: string[] = ["Filler Items (Non-BOGO)"];
    for (const [aisle, aisleItems] of groupShoppingByAisle(filler)) {
      aisleLines.push(aisle);
      for (const item of aisleItems) {
        aisleLines.push(`• ${item.name} (${item.quantity})`);
      }
    }
    blocks.push(aisleLines.join("\n"));
  }

  if (pantry.length > 0) {
    blocks.push(
      [
        "Pantry Check",
        ...pantry.map((item) => `• ${item.name} (${item.quantity})`)
      ].join("\n")
    );
  }

  return blocks.join("\n\n");
}

/**
 * Google Keep's web editor strips <ul>/<li> tags from pasted HTML while preserving <b>.
 * Emitting explicit <div>• ...</div> lines under <div><b>...</b></div> ensures both
 * bold headings and visible bullets survive paste cleanly.
 */
export function formatForGoogleKeepHtml(
  menu: WeeklyMenu,
  checkedKeys: Record<string, boolean>,
  uncheckedOnly = false
): string {
  const bogo = filterShoppingItems(menu.shoppingList.bogo, checkedKeys, uncheckedOnly);
  const filler = filterShoppingItems(menu.shoppingList.filler, checkedKeys, uncheckedOnly);
  const pantry = filterShoppingItems(menu.shoppingList.pantry, checkedKeys, uncheckedOnly);

  const renderBullet = (item: ShoppingListItem) =>
    `<div>• ${escapeHtml(item.name)} (${escapeHtml(item.quantity)})${item.dealNote ? ` — ${escapeHtml(item.dealNote)}` : ""}</div>`;

  const sections: string[] = [
    `<div><b>${escapeHtml(buildShoppingExportTitle(menu))}</b></div>`
  ];

  const costLine = formatCostLine(menu);
  if (costLine) {
    sections.push(`<div><i>${escapeHtml(costLine)}</i></div>`);
  }

  if (bogo.length > 0) {
    sections.push(
      `<div><b>Publix BOGO Deals</b></div>${bogo.map(renderBullet).join("")}`
    );
  }

  if (filler.length > 0) {
    const aisleBlocks = groupShoppingByAisle(filler)
      .map(
        ([aisle, aisleItems]) =>
          `<div><b>${escapeHtml(aisle)}</b></div>${aisleItems.map(renderBullet).join("")}`
      )
      .join("");
    sections.push(`<div><b>Filler Items (Non-BOGO)</b></div>${aisleBlocks}`);
  }

  if (pantry.length > 0) {
    sections.push(
      `<div><b>Pantry Check</b></div>${pantry.map(renderBullet).join("")}`
    );
  }

  return sections.join("<div><br></div>");
}

export function formatForAppleNotesText(
  menu: WeeklyMenu,
  checkedKeys: Record<string, boolean>,
  uncheckedOnly = false
): string {
  const bogo = filterShoppingItems(menu.shoppingList.bogo, checkedKeys, uncheckedOnly);
  const filler = filterShoppingItems(menu.shoppingList.filler, checkedKeys, uncheckedOnly);
  const pantry = filterShoppingItems(menu.shoppingList.pantry, checkedKeys, uncheckedOnly);

  const renderLine = (item: ShoppingListItem) => {
    const checked = Boolean(checkedKeys[makeShoppingItemKey(item.kind, item.name)]);
    const box = checked ? "☑" : "☐";
    return `${box} ${item.name} — ${formatItemDetail(item)}`;
  };

  const blocks: string[] = [buildShoppingExportTitle(menu)];
  const costLine = formatCostLine(menu);
  if (costLine) blocks.push(costLine);

  if (bogo.length > 0) {
    blocks.push(["Publix BOGO Deals", ...bogo.map(renderLine)].join("\n"));
  }

  if (filler.length > 0) {
    const fillerLines: string[] = ["Filler Items (Non-BOGO)"];
    for (const [aisle, aisleItems] of groupShoppingByAisle(filler)) {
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

  return blocks.join("\n\n");
}

export function formatForAppleNotesHtml(
  menu: WeeklyMenu,
  checkedKeys: Record<string, boolean>,
  uncheckedOnly = false
): string {
  const bogo = filterShoppingItems(menu.shoppingList.bogo, checkedKeys, uncheckedOnly);
  const filler = filterShoppingItems(menu.shoppingList.filler, checkedKeys, uncheckedOnly);
  const pantry = filterShoppingItems(menu.shoppingList.pantry, checkedKeys, uncheckedOnly);

  const renderLi = (item: ShoppingListItem) => {
    const checked = Boolean(checkedKeys[makeShoppingItemKey(item.kind, item.name)]);
    const mark = checked ? "☑" : "☐";
    const nameHtml = checked
      ? `<s>${escapeHtml(item.name)}</s>`
      : `<strong>${escapeHtml(item.name)}</strong>`;
    return `<li>${mark} ${nameHtml} — ${escapeHtml(formatItemDetail(item))}</li>`;
  };

  const parts: string[] = [`<h1>${escapeHtml(buildShoppingExportTitle(menu))}</h1>`];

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
    const aisleSections = groupShoppingByAisle(filler)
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

  return parts.join("");
}
