import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Search, Tag } from "lucide-react";
import type { BogoCategory, BogoItem } from "../../../shared/types";

interface BogoListProps {
  items: BogoItem[];
  onToggleItem: (id: string) => void;
  onSelectCookingOnly: () => void;
  onClearSelection: () => void;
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
  onToggleItem,
  onSelectCookingOnly,
  onClearSelection
}: BogoListProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [cookingOnly, setCookingOnly] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<"all" | BogoCategory>("all");
  const [query, setQuery] = useState("");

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
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (q && !`${item.name} ${item.description ?? ""}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, cookingOnly, categoryFilter, query]);

  if (items.length === 0) return null;

  return (
    <section className="card no-print">
      <div className="section-header" style={{ marginBottom: collapsed ? 0 : 14 }}>
        <div className="section-title">
          <span className="step-pill">2</span>
          <div>
            <h2>Pick Your BOGO Ingredients</h2>
            <div style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
              {selectedCount} of {items.length} deals selected for your menu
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
            </div>

            <div className="bogo-filters">
              <button type="button" className="btn btn-sm" onClick={onSelectCookingOnly}>
                Select Cooking Deals
              </button>
              <button type="button" className="btn btn-sm" onClick={onClearSelection}>
                Clear All
              </button>
            </div>
          </div>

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
              {filteredItems.map((item) => (
                <label
                  key={item.id}
                  className={`bogo-card ${item.selected ? "selected" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={item.selected}
                    onChange={() => onToggleItem(item.id)}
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
                    <div className="bogo-name">{item.name}</div>
                    <div className="bogo-sub">
                      <span className="bogo-tag deal">
                        <Tag size={10} style={{ marginRight: 3, verticalAlign: "middle" }} />
                        {item.priceText || "BOGO"}
                      </span>
                      <span className="bogo-tag">{item.category}</span>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
