import { useMemo, useState, type FormEvent } from "react";
import { ChevronDown, ChevronUp, Pencil, Plus, Search, Star, Tag } from "lucide-react";
import type { BogoCategory, BogoItem } from "../../../shared/types";

interface BogoListProps {
  items: BogoItem[];
  mustUseIds?: string[];
  matchCountsById?: Record<string, number>;
  usedInMenuIds?: Set<string>;
  onToggleItem: (id: string) => void;
  onToggleMustUse?: (id: string) => void;
  onSelectCookingOnly: () => void;
  onClearSelection: () => void;
  onAddCustomBogo: (name: string, price: number | null) => void;
  onUpdateBogoPrice: (id: string, price: number | null) => void;
}

const CATEGORY_LABELS: Record<"all" | BogoCategory, string> = {
  all: "All",
  protein: "Protein",
  produce: "Produce",
  pantry: "Pantry",
  dairy: "Dairy",
  bakery: "Bakery",
  frozen: "Frozen",
  snacks: "Snacks",
  beverage: "Drinks",
  household: "Household",
  other: "Other"
};

export function BogoList({
  items,
  mustUseIds = [],
  matchCountsById = {},
  usedInMenuIds,
  onToggleItem,
  onToggleMustUse,
  onSelectCookingOnly,
  onClearSelection,
  onAddCustomBogo,
  onUpdateBogoPrice
}: BogoListProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [cookingOnly, setCookingOnly] = useState(true);
  const [mustUseOnly, setMustUseOnly] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<"all" | BogoCategory>("all");
  const [query, setQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState("");

  const mustUseSet = useMemo(() => new Set(mustUseIds), [mustUseIds]);
  const activeMustUseCount = useMemo(
    () => items.filter((item) => mustUseSet.has(item.id)).length,
    [items, mustUseSet]
  );

  const selectedCount = useMemo(
    () => items.filter((item) => item.selected).length,
    [items]
  );

  const availableCategories = useMemo(() => {
    const set = new Set<BogoCategory>();
    for (const item of items) {
      if (!cookingOnly || item.isCookingIngredient) {
        set.add(item.category);
      }
    }
    return ["all" as const, ...Array.from(set)];
  }, [items, cookingOnly]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (cookingOnly && !item.isCookingIngredient) return false;
      if (mustUseOnly && !mustUseSet.has(item.id)) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (q && !`${item.name} ${item.description ?? ""}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, cookingOnly, mustUseOnly, mustUseSet, categoryFilter, query]);

  if (items.length === 0) return null;

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim();
    if (cleaned.length < 2) return;
    const parsedPrice = newPrice.trim() ? Number(newPrice) : null;
    const validPrice =
      parsedPrice !== null && Number.isFinite(parsedPrice) && parsedPrice > 0
        ? parsedPrice
        : null;
    onAddCustomBogo(cleaned, validPrice);
    setNewName("");
    setNewPrice("");
    setShowAddForm(false);
  };

  const commitPriceEdit = (id: string) => {
    const trimmed = priceDraft.trim();
    if (!trimmed) {
      onUpdateBogoPrice(id, null);
    } else {
      const parsed = Number(trimmed);
      if (Number.isFinite(parsed) && parsed > 0) {
        onUpdateBogoPrice(id, parsed);
      }
    }
    setEditingPriceId(null);
  };

  return (
    <section className="card no-print">
      <div className="section-header" style={{ marginBottom: collapsed ? 0 : 14 }}>
        <div className="section-title">
          <span className="step-pill">2</span>
          <div>
            <h2>Pick Your BOGO Ingredients</h2>
            <div style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
              {selectedCount} of {items.length} deals selected · Star deals to prioritize them · Click any price to override
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          {collapsed ? "Show Deals" : "Collapse"}
        </button>
      </div>

      {!collapsed && (
        <>
          <div className="bogo-toolbar">
            <div className="bogo-filters">
              <div className="search-box">
                <Search size={15} />
                <input
                  type="search"
                  name="bogoSearch"
                  className="input"
                  placeholder="Filter deals..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Filter BOGO deals"
                />
              </div>
              <button
                type="button"
                className={`chip-btn ${cookingOnly ? "active" : ""}`}
                onClick={() => {
                  setCookingOnly((prev) => !prev);
                  setCategoryFilter("all");
                }}
              >
                {cookingOnly ? "Cooking Ingredients Only" : "Showing All Deals"}
              </button>
              {(activeMustUseCount > 0 || mustUseOnly) && (
                <button
                  type="button"
                  className={`chip-btn ${mustUseOnly ? "active" : ""}`}
                  aria-pressed={mustUseOnly}
                  onClick={() => setMustUseOnly((prev) => !prev)}
                >
                  <Star size={12} fill={mustUseOnly ? "currentColor" : "none"} />
                  Must-Use ({activeMustUseCount})
                </button>
              )}
            </div>

            <div className="bogo-filters">
              <button
                type="button"
                className={`btn btn-sm ${showAddForm ? "btn-locked-active" : ""}`}
                onClick={() => setShowAddForm((prev) => !prev)}
                aria-expanded={showAddForm}
              >
                <Plus size={14} />
                Add Deal
              </button>
              <button type="button" className="btn btn-sm" onClick={onSelectCookingOnly}>
                Select Cooking Deals
              </button>
              <button type="button" className="btn btn-sm" onClick={onClearSelection}>
                Clear All
              </button>
            </div>
          </div>

          {showAddForm && (
            <form className="inline-add-bar" onSubmit={handleAddSubmit}>
              <input
                type="text"
                name="customBogoName"
                className="input"
                placeholder="Deal name (e.g., GreenWise Chicken Thighs)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                aria-label="Custom BOGO item name"
                autoFocus
              />
              <input
                type="number"
                name="customBogoPrice"
                step="0.01"
                min="0.01"
                className="input inline-price-input"
                placeholder="Price ($)"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                aria-label="Optional regular shelf price in dollars"
              />
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={newName.trim().length < 2}
              >
                Add BOGO
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setShowAddForm(false)}
              >
                Cancel
              </button>
            </form>
          )}

          <div className="category-pills">
            {availableCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip-btn ${categoryFilter === cat ? "active" : ""}`}
                onClick={() => setCategoryFilter(cat)}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          {filteredItems.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: "12px 0 4px" }}>
              No BOGO deals match your current filter. Try toggling &ldquo;Showing All Deals&rdquo; or clearing the search box.
            </p>
          ) : (
            <div className="bogo-grid">
              {filteredItems.map((item) => {
                const isEditingPrice = editingPriceId === item.id;
                const isMustUse = mustUseSet.has(item.id);
                const matchCount = matchCountsById[item.id] ?? 0;
                const inMenu = usedInMenuIds?.has(item.id) ?? false;

                return (
                  <div
                    key={item.id}
                    className={`bogo-card ${item.selected ? "selected" : ""} ${isMustUse ? "must-use" : ""}`}
                  >
                    <input
                      type="checkbox"
                      name="bogoSelected"
                      checked={item.selected}
                      onChange={() => onToggleItem(item.id)}
                      aria-label={`Select ${item.name}`}
                    />
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt=""
                        className="bogo-thumb"
                        loading="lazy"
                      />
                    )}
                    <div className="bogo-meta">
                      <div className="bogo-name-row">
                        <button
                          type="button"
                          className="bogo-name-btn"
                          onClick={() => onToggleItem(item.id)}
                        >
                          {item.name}
                        </button>
                        {item.isCookingIngredient && onToggleMustUse && (
                          <button
                            type="button"
                            className={`bogo-star-btn ${isMustUse ? "active" : ""}`}
                            aria-pressed={isMustUse}
                            aria-label={
                              isMustUse
                                ? `Remove Must-Use star from ${item.name}`
                                : `Star ${item.name} as Must-Use deal`
                            }
                            title={
                              isMustUse
                                ? "Must-Use active — click to remove"
                                : "Star to anchor this week's menu with this deal"
                            }
                            onClick={() => onToggleMustUse(item.id)}
                          >
                            <Star size={14} fill={isMustUse ? "currentColor" : "none"} />
                          </button>
                        )}
                      </div>
                      <div className="bogo-sub">
                        {isEditingPrice ? (
                          <input
                            type="number"
                            name="bogoPriceDraft"
                            step="0.01"
                            min="0.01"
                            className="bogo-price-editor"
                            value={priceDraft}
                            placeholder="0.00"
                            aria-label={`Edit shelf price for ${item.name}`}
                            autoFocus
                            onChange={(e) => setPriceDraft(e.target.value)}
                            onBlur={() => commitPriceEdit(item.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                commitPriceEdit(item.id);
                              } else if (e.key === "Escape") {
                                setEditingPriceId(null);
                              }
                            }}
                          />
                        ) : (
                          <button
                            type="button"
                            className="bogo-tag deal bogo-price-btn"
                            title="Click to edit shelf price"
                            onClick={() => {
                              setEditingPriceId(item.id);
                              setPriceDraft(
                                typeof item.price === "number" && item.price > 0
                                  ? item.price.toFixed(2)
                                  : ""
                              );
                            }}
                          >
                            <Tag size={10} />
                            {item.priceText || "BOGO"}
                            <Pencil size={9} />
                          </button>
                        )}
                        <span className="bogo-tag">{item.category}</span>
                        {inMenu && <span className="bogo-match-pill in-menu">In Menu</span>}
                        {item.isCookingIngredient && matchCount > 0 && (
                          <span className="bogo-match-pill">
                            {matchCount} {matchCount === 1 ? "dinner" : "dinners"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
