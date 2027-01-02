import { useState, type FormEvent } from "react";
import { Check, Plus, Sparkles, Trash2 } from "lucide-react";
import type { BogoItem, CustomShoppingItem, ShoppingAisle } from "../../../shared/types";
import { AISLE_ORDER } from "../../../server/services/menuEditorService";
import { makeShoppingItemKey } from "../utils/shoppingExport";
import { QUICK_STAPLES } from "../utils/shoppingTrip";

interface ShoppingExtrasSectionProps {
  customItems: CustomShoppingItem[];
  customTotal: number;
  selectedNonDinnerBogos: BogoItem[];
  checkedKeys: Record<string, boolean>;
  onToggleKey: (key: string) => void;
  onAddCustomItem: (item: Omit<CustomShoppingItem, "id">) => void;
  onRemoveCustomItem: (id: string) => void;
  onAddNonDinnerBogos: (items: BogoItem[]) => void;
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function ShoppingExtrasSection({
  customItems,
  customTotal,
  selectedNonDinnerBogos,
  checkedKeys,
  onToggleKey,
  onAddCustomItem,
  onRemoveCustomItem,
  onAddNonDinnerBogos
}: ShoppingExtrasSectionProps) {
  const [extraName, setExtraName] = useState("");
  const [extraQty, setExtraQty] = useState("1");
  const [extraAisle, setExtraAisle] = useState<ShoppingAisle>("Other");
  const [extraPrice, setExtraPrice] = useState("");

  const existingCustomNames = new Set(customItems.map((i) => i.name.trim().toLowerCase()));

  const handleAddExtraSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = extraName.trim();
    if (!cleaned) return;
    const parsedPrice = extraPrice.trim() ? Number(extraPrice) : undefined;
    onAddCustomItem({
      name: cleaned,
      quantity: extraQty.trim() || "1",
      aisle: extraAisle,
      estimatedCost:
        parsedPrice !== undefined && Number.isFinite(parsedPrice) && parsedPrice >= 0
          ? parsedPrice
          : undefined
    });
    setExtraName("");
    setExtraQty("1");
    setExtraPrice("");
  };

  return (
    <section className="shopping-section extras-section">
      <h3>
        <span>Extras &amp; Non-Dinner Cart</span>
        <span className="section-cost-pills">
          {customTotal > 0 && <span className="badge">{formatMoney(customTotal)}</span>}
          <span className="badge">{customItems.length}</span>
        </span>
      </h3>
      <p className="shopping-sub">
        Add household staples, snacks, drinks, or non-dinner Publix BOGO deals so you have one master list.
      </p>

      <div className="quick-staples-row no-print" role="group" aria-label="Quick add household staples">
        <span className="check-detail" style={{ fontWeight: 600 }}>Quick staples:</span>
        {QUICK_STAPLES.map((staple) => {
          const added = existingCustomNames.has(staple.name.toLowerCase());
          return (
            <button
              key={staple.name}
              type="button"
              className={`chip-btn ${added ? "active" : ""}`}
              disabled={added}
              onClick={() =>
                onAddCustomItem({
                  name: staple.name,
                  quantity: staple.quantity,
                  aisle: staple.aisle,
                  estimatedCost: staple.estimatedCost
                })
              }
            >
              {added ? <Check size={12} /> : <Plus size={12} />}
              {staple.name}
            </button>
          );
        })}
      </div>

      {selectedNonDinnerBogos.length > 0 && (
        <div className="alert alert-info no-print" style={{ marginTop: 0, marginBottom: 14 }}>
          <div className="alert-content">
            <Sparkles size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              You selected <strong>{selectedNonDinnerBogos.length}</strong> non-dinner BOGO{" "}
              {selectedNonDinnerBogos.length === 1 ? "deal" : "deals"} (
              {selectedNonDinnerBogos.slice(0, 3).map((i) => i.name).join(", ")}
              {selectedNonDinnerBogos.length > 3 ? "…" : ""}).
            </span>
          </div>
          <div className="alert-actions">
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onAddNonDinnerBogos(selectedNonDinnerBogos)}
            >
              <Plus size={14} />
              Add {selectedNonDinnerBogos.length} Selected Non-Dinner BOGOs
            </button>
          </div>
        </div>
      )}

      <form className="extras-add-form no-print" onSubmit={handleAddExtraSubmit}>
        <input
          type="text"
          name="extraName"
          className="input"
          placeholder="Item name (e.g., Whole Milk, Paper Towels)"
          value={extraName}
          onChange={(e) => setExtraName(e.target.value)}
          aria-label="Extra shopping item name"
        />
        <input
          type="text"
          name="extraQty"
          className="input extras-qty-input"
          placeholder="Qty"
          value={extraQty}
          onChange={(e) => setExtraQty(e.target.value)}
          aria-label="Extra shopping item quantity"
        />
        <select
          name="extraAisle"
          className="select"
          value={extraAisle}
          onChange={(e) => setExtraAisle(e.target.value as ShoppingAisle)}
          aria-label="Extra shopping item aisle"
        >
          {AISLE_ORDER.map((aisle) => (
            <option key={aisle} value={aisle}>
              {aisle}
            </option>
          ))}
        </select>
        <input
          type="number"
          name="extraPrice"
          min="0"
          step="0.01"
          className="input inline-price-input"
          placeholder="Est. $"
          value={extraPrice}
          onChange={(e) => setExtraPrice(e.target.value)}
          aria-label="Optional estimated price in dollars"
        />
        <button
          type="submit"
          className="btn btn-sm btn-primary"
          disabled={!extraName.trim()}
        >
          <Plus size={14} />
          Add Item
        </button>
      </form>

      {customItems.length > 0 && (
        <div className="extras-list">
          {customItems.map((item) => {
            const key = makeShoppingItemKey("custom", item.name);
            const checked = Boolean(checkedKeys[key]);
            return (
              <div key={item.id} className={`check-row check-row-actionable ${checked ? "checked" : ""}`}>
                <label className="check-label-main">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleKey(key)}
                  />
                  <div className="check-content">
                    <div className="check-title-row">
                      <span className="check-title">{item.name}</span>
                      {item.isBogo && <span className="bogo-tag deal">BOGO</span>}
                      {typeof item.estimatedCost === "number" && item.estimatedCost > 0 && (
                        <span className="item-cost-pill">{formatMoney(item.estimatedCost)}</span>
                      )}
                    </div>
                    <div className="check-detail">
                      {item.quantity} · {item.aisle}
                      {item.dealNote ? ` · ${item.dealNote}` : ""}
                    </div>
                  </div>
                </label>
                <button
                  type="button"
                  className="icon-btn no-print"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => onRemoveCustomItem(item.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
