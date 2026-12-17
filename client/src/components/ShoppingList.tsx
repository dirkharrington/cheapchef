import { useMemo, useState } from "react";
import { Check, Copy, Printer, RotateCcw } from "lucide-react";
import type { ShoppingListItem, WeeklyMenu } from "../../../shared/types";

interface ShoppingListProps {
  menu: WeeklyMenu;
  checkedKeys: Record<string, boolean>;
  onToggleKey: (key: string) => void;
  onClearChecks: () => void;
}

function makeItemKey(kind: string, name: string): string {
  return `${kind}:${name.toLowerCase()}`;
}

function groupByAisle(items: ShoppingListItem[]): Array<[string, ShoppingListItem[]]> {
  const map = new Map<string, ShoppingListItem[]>();
  for (const item of items) {
    const list = map.get(item.aisle) ?? [];
    list.push(item);
    map.set(item.aisle, list);
  }
  return Array.from(map.entries());
}

export function ShoppingList({
  menu,
  checkedKeys,
  onToggleKey,
  onClearChecks
}: ShoppingListProps) {
  const [copied, setCopied] = useState(false);

  const allItems = useMemo(
    () => [
      ...menu.shoppingList.bogo,
      ...menu.shoppingList.filler,
      ...menu.shoppingList.pantry
    ],
    [menu]
  );

  const checkedCount = useMemo(
    () =>
      allItems.filter((item) => checkedKeys[makeItemKey(item.kind, item.name)]).length,
    [allItems, checkedKeys]
  );

  const fillerByAisle = useMemo(
    () => groupByAisle(menu.shoppingList.filler),
    [menu.shoppingList.filler]
  );

  const handleCopy = async () => {
    const formatSection = (title: string, items: ShoppingListItem[]) => {
      if (items.length === 0) return "";
      const lines = items.map(
        (item) =>
          `- [ ] ${item.name} (${item.quantity})${item.dealNote ? ` — ${item.dealNote}` : ""}`
      );
      return `${title}\n${lines.join("\n")}`;
    };

    const text = [
      `CheapChef Publix Shopping List (${menu.validRange || "This Week"})`,
      formatSection("PUBLIX BOGO DEALS", menu.shoppingList.bogo),
      formatSection("FILLER ITEMS (NON-BOGO)", menu.shoppingList.filler),
      formatSection("PANTRY CHECK", menu.shoppingList.pantry)
    ]
      .filter(Boolean)
      .join("\n\n");

    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="stack">
      <div className="card no-print" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "14px 18px" }}>
        <div>
          <strong>
            {checkedCount} of {allItems.length} items checked
          </strong>
          <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
            BOGO deals are separated from non-BOGO filler items and pantry staples.
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button type="button" className="btn btn-sm" onClick={handleCopy}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Copied!" : "Copy List"}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => window.print()}>
            <Printer size={15} />
            Print
          </button>
          {checkedCount > 0 && (
            <button type="button" className="btn btn-sm" onClick={onClearChecks}>
              <RotateCcw size={15} />
              Clear Checks
            </button>
          )}
        </div>
      </div>

      <div className="shopping-columns">
        <section className="shopping-section bogo-section">
          <h3>
            <span>Publix BOGO Deals</span>
            <span className="badge badge-green">{menu.shoppingList.bogo.length}</span>
          </h3>
          <p className="shopping-sub">
            Grab 2-for-1 packs — meals are planned to use them efficiently.
          </p>
          {menu.shoppingList.bogo.map((item) => {
            const key = makeItemKey(item.kind, item.name);
            const checked = Boolean(checkedKeys[key]);
            return (
              <label key={key} className={`check-row ${checked ? "checked" : ""}`}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleKey(key)}
                />
                <div>
                  <div className="check-title">{item.name}</div>
                  <div className="check-detail">
                    {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                    {item.dealNote ? ` · ${item.dealNote}` : ""}
                  </div>
                </div>
              </label>
            );
          })}
        </section>

        <section className="shopping-section">
          <h3>
            <span>Filler Items (Non-BOGO)</span>
            <span className="badge badge-accent">{menu.shoppingList.filler.length}</span>
          </h3>
          <p className="shopping-sub">
            Extra ingredients needed to round out the week&apos;s dinners, sorted by aisle.
          </p>
          {fillerByAisle.length === 0 ? (
            <p style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
              Zero extra filler groceries required!
            </p>
          ) : (
            fillerByAisle.map(([aisle, aisleItems]) => (
              <div key={aisle}>
                <div className="aisle-heading">{aisle}</div>
                {aisleItems.map((item) => {
                  const key = makeItemKey(item.kind, item.name);
                  const checked = Boolean(checkedKeys[key]);
                  return (
                    <label key={key} className={`check-row ${checked ? "checked" : ""}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleKey(key)}
                      />
                      <div>
                        <div className="check-title">{item.name}</div>
                        <div className="check-detail">
                          {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            ))
          )}
        </section>

        <section className="shopping-section">
          <h3>
            <span>Pantry Check</span>
            <span className="badge">{menu.shoppingList.pantry.length}</span>
          </h3>
          <p className="shopping-sub">
            Staples you likely already have — check before heading to Publix.
          </p>
          {menu.shoppingList.pantry.map((item) => {
            const key = makeItemKey(item.kind, item.name);
            const checked = Boolean(checkedKeys[key]);
            return (
              <label key={key} className={`check-row ${checked ? "checked" : ""}`}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleKey(key)}
                />
                <div>
                  <div className="check-title">{item.name}</div>
                  <div className="check-detail">
                    {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                  </div>
                </div>
              </label>
            );
          })}
        </section>
      </div>
    </div>
  );
}
