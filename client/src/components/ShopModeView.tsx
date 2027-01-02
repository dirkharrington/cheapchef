import { ArrowDown, ArrowUp, PackageCheck, Trash2 } from "lucide-react";
import type { ShoppingAisle, WeeklyMenu } from "../../../shared/types";
import { makeShoppingItemKey } from "../utils/shoppingExport";

export interface UnifiedAisleEntry {
  key: string;
  name: string;
  detail: string;
  aisle: ShoppingAisle;
  kind: "bogo" | "filler" | "custom";
  estimatedCost?: number;
  isBogo?: boolean;
  isLateFresh?: boolean;
  customId?: string;
}

export interface UnifiedAisleGroup {
  aisle: ShoppingAisle;
  allCount: number;
  doneCount: number;
  items: UnifiedAisleEntry[];
}

interface ShopModeViewProps {
  menu: WeeklyMenu;
  unifiedAisles: UnifiedAisleGroup[];
  checkedKeys: Record<string, boolean>;
  aisleOrder: ShoppingAisle[];
  onToggleKey: (key: string) => void;
  onMarkAsPantry: (ingredientName: string) => void;
  onRemoveCustomItem: (id: string) => void;
  onMoveAisle?: (aisle: ShoppingAisle, delta: -1 | 1) => void;
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function ShopModeView({
  menu,
  unifiedAisles,
  checkedKeys,
  aisleOrder,
  onToggleKey,
  onMarkAsPantry,
  onRemoveCustomItem,
  onMoveAisle
}: ShopModeViewProps) {
  return (
    <div className="shop-aisle-list">
      {unifiedAisles.length === 0 ? (
        <div className="card empty-state">
          <p style={{ margin: 0 }}>No items on the list for this trip.</p>
        </div>
      ) : (
        unifiedAisles.map((group) => {
          const allDone = group.doneCount >= group.allCount && group.allCount > 0;
          return (
            <section key={group.aisle} className="shopping-section shop-aisle-card">
              <h3>
                <span>{group.aisle}</span>
                <span className="section-cost-pills">
                  <span className={`badge ${allDone ? "badge-green" : ""}`}>
                    {allDone ? "✓ Done" : `${group.doneCount}/${group.allCount} done`}
                  </span>
                  {onMoveAisle && (
                    <span className="aisle-inline-btns no-print">
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={aisleOrder.indexOf(group.aisle) === 0}
                        aria-label={`Move ${group.aisle} earlier`}
                        onClick={() => onMoveAisle(group.aisle, -1)}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={aisleOrder.indexOf(group.aisle) === aisleOrder.length - 1}
                        aria-label={`Move ${group.aisle} later`}
                        onClick={() => onMoveAisle(group.aisle, 1)}
                      >
                        <ArrowDown size={13} />
                      </button>
                    </span>
                  )}
                </span>
              </h3>
              {group.items.length === 0 ? (
                <p className="prep-empty-note">All items in {group.aisle} checked off!</p>
              ) : (
                group.items.map((entry) => {
                  const checked = Boolean(checkedKeys[entry.key]);
                  return (
                    <div
                      key={entry.key}
                      className={`check-row shop-check-row check-row-actionable ${checked ? "checked" : ""}`}
                    >
                      <label className="check-label-main">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleKey(entry.key)}
                        />
                        <div className="check-content">
                          <div className="check-title-row">
                            <span className="check-title">{entry.name}</span>
                            {entry.isBogo && <span className="bogo-tag deal">BOGO</span>}
                            {entry.isLateFresh && (
                              <span className="bogo-tag late-fresh-tag">Thu–Sun fresh</span>
                            )}
                            {typeof entry.estimatedCost === "number" && entry.estimatedCost > 0 && (
                              <span className="item-cost-pill">
                                {formatMoney(entry.estimatedCost)}
                              </span>
                            )}
                          </div>
                          <div className="check-detail">{entry.detail}</div>
                        </div>
                      </label>
                    {entry.kind === "filler" && (
                      <button
                        type="button"
                        className="btn-have-it no-print"
                        onClick={() => onMarkAsPantry(entry.name)}
                      >
                        <PackageCheck size={13} />
                        Have it
                      </button>
                    )}
                    {entry.kind === "custom" && entry.customId && (
                      <button
                        type="button"
                        className="icon-btn no-print"
                        aria-label={`Remove ${entry.name}`}
                        onClick={() => onRemoveCustomItem(entry.customId!)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  );
                })
              )}
            </section>
          );
        })
      )}

      {menu.shoppingList.pantry.length > 0 && (
        <details className="shopping-section shop-pantry-details">
          <summary className="shop-pantry-summary">
            <span>Pantry &amp; Fridge Check ({menu.shoppingList.pantry.length} at home)</span>
          </summary>
          <div style={{ marginTop: 10 }}>
            {menu.shoppingList.pantry.map((item) => {
              const key = makeShoppingItemKey(item.kind, item.name);
              const checked = Boolean(checkedKeys[key]);
              return (
                <label key={key} className={`check-row shop-check-row ${checked ? "checked" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleKey(key)}
                  />
                  <div className="check-content">
                    <div className="check-title-row">
                      <span className="check-title">{item.name}</span>
                      {item.dealNote?.toLowerCase().includes("fridge") && (
                        <span className="bogo-tag fridge-tag">Fridge</span>
                      )}
                    </div>
                    <div className="check-detail">
                      {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                      {item.dealNote ? ` · ${item.dealNote}` : ""}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}
