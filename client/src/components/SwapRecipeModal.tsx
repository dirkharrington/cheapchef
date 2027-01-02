import { useEffect, useMemo, useRef, useState } from "react";
import { Clock, Flame, Heart, Loader2, Plus, Refrigerator, Search, Sparkles, Tag, X } from "lucide-react";
import {
  COOKING_METHODS,
  type CookingMethod,
  type DayOfWeek,
  type DayRecipe,
  type SwapCandidate
} from "../../../shared/types";

interface SwapRecipeModalProps {
  targetDay: DayOfWeek | null;
  currentRecipe: DayRecipe | null;
  candidates: SwapCandidate[];
  favoriteRecipeIds?: string[];
  geminiAvailable: boolean;
  mode: "auto" | "gemini" | "local";
  swappingWithAi: boolean;
  showAllCatalog: boolean;
  onToggleShowAllCatalog: () => void;
  onSelectCandidate: (recipe: DayRecipe) => void;
  onGenerateAiAlternative: () => void;
  onOpenMyRecipes?: () => void;
  onClose: () => void;
}

const METHOD_LABEL_MAP = new Map<CookingMethod, string>(
  COOKING_METHODS.map((m) => [m.id, m.label])
);

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function SwapRecipeModal({
  targetDay,
  currentRecipe,
  candidates,
  favoriteRecipeIds = [],
  geminiAvailable,
  mode,
  swappingWithAi,
  showAllCatalog,
  onToggleShowAllCatalog,
  onSelectCandidate,
  onGenerateAiAlternative,
  onOpenMyRecipes,
  onClose
}: SwapRecipeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [quickOnly, setQuickOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [methodFilter, setMethodFilter] = useState<CookingMethod | null>(null);

  // Sync native <dialog> open state via showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (targetDay) {
      setQuery("");
      setQuickOnly(false);
      setFavoritesOnly(false);
      setMethodFilter(null);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [targetDay]);

  // Light-dismiss fallback for browsers without native <dialog closedby="any"> (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const favoriteSet = useMemo(() => new Set(favoriteRecipeIds), [favoriteRecipeIds]);

  const filteredCandidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return candidates.filter((cand) => {
      if (quickOnly && cand.recipe.totalMinutes > 30) return false;
      if (favoritesOnly && !(cand.recipe.recipeId && favoriteSet.has(cand.recipe.recipeId))) {
        return false;
      }
      if (
        methodFilter &&
        !(cand.cookingMethods ?? cand.recipe.cookingMethods ?? []).includes(methodFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const methodLabels = (cand.cookingMethods ?? cand.recipe.cookingMethods ?? [])
        .map((m) => METHOD_LABEL_MAP.get(m) ?? m)
        .join(" ");
      const haystack = [
        cand.recipe.title,
        cand.recipe.summary,
        cand.cuisine,
        cand.primaryProtein,
        methodLabels,
        ...(cand.fridgeItemsUsed ?? []),
        ...cand.recipe.bogoItemsUsed,
        ...cand.recipe.ingredients.map((i) => i.name)
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [candidates, query, quickOnly, favoritesOnly, methodFilter, favoriteSet]);

  const showAiButton = geminiAvailable && mode !== "local";

  return (
    <dialog
      ref={dialogRef}
      className="swap-dialog"
      aria-labelledby="swap-modal-title"
      onClose={() => {
        if (targetDay !== null) onClose();
      }}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      <div className="swap-dialog-inner">
        <div className="modal-header">
          <div>
            <div className="day-name" style={{ marginBottom: 4 }}>
              Replace Dinner
            </div>
            <h1 id="swap-modal-title" style={{ fontSize: "1.4rem" }}>
              {targetDay ? `Swap ${targetDay} Dinner` : "Swap Dinner"}
            </h1>
            {currentRecipe && (
              <p className="swap-current-subtitle">
                {currentRecipe.skipped
                  ? `Currently skipped (${currentRecipe.skipReason === "leftovers" ? "Leftovers" : currentRecipe.skipReason === "eating-out" ? "Eating Out" : "Night Off"}) · Previous: ${currentRecipe.title}`
                  : `Currently: ${currentRecipe.title}`}
              </p>
            )}
          </div>
          <button
            type="button"
            className="close-btn"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close recipe picker"
          >
            <X size={18} />
          </button>
        </div>

        <div className="swap-controls">
          <div className="search-box swap-search">
            <Search size={15} />
            <input
              type="search"
              className="input"
              placeholder="Search recipes, method, or BOGO..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search alternative recipes"
              autoFocus
            />
          </div>

          <div className="swap-filter-chips">
            <button
              type="button"
              className={`chip-btn ${!quickOnly && !favoritesOnly && !methodFilter ? "active" : ""}`}
              aria-pressed={!quickOnly && !favoritesOnly && !methodFilter}
              onClick={() => {
                setQuickOnly(false);
                setFavoritesOnly(false);
                setMethodFilter(null);
              }}
            >
              All
            </button>
            <button
              type="button"
              className={`chip-btn ${quickOnly ? "active" : ""}`}
              aria-pressed={quickOnly}
              onClick={() => setQuickOnly((prev) => !prev)}
            >
              ≤ 30m
            </button>
            {COOKING_METHODS.filter((m) => ["one-pot", "sheet-pan", "slow-cooker", "air-fryer"].includes(m.id)).map((method) => (
              <button
                key={method.id}
                type="button"
                className={`chip-btn ${methodFilter === method.id ? "active" : ""}`}
                aria-pressed={methodFilter === method.id}
                onClick={() =>
                  setMethodFilter((prev) => (prev === method.id ? null : method.id))
                }
              >
                {method.label}
              </button>
            ))}
            {favoriteRecipeIds.length > 0 && (
              <button
                type="button"
                className={`chip-btn ${favoritesOnly ? "active" : ""}`}
                aria-pressed={favoritesOnly}
                onClick={() => setFavoritesOnly((prev) => !prev)}
              >
                <Heart size={12} style={{ marginRight: 3, verticalAlign: "-1px" }} />
                Favorites
              </button>
            )}
            <button
              type="button"
              className={`chip-btn ${showAllCatalog ? "active" : ""}`}
              aria-pressed={showAllCatalog}
              onClick={onToggleShowAllCatalog}
            >
              Show All Recipes
            </button>
            {onOpenMyRecipes && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={onOpenMyRecipes}
              >
                <Plus size={14} />
                New Recipe
              </button>
            )}
            {showAiButton && (
              <button
                type="button"
                className="btn btn-sm btn-accent"
                disabled={swappingWithAi}
                onClick={onGenerateAiAlternative}
              >
                {swappingWithAi ? (
                  <Loader2 size={14} className="spin" />
                ) : (
                  <Sparkles size={14} />
                )}
                {swappingWithAi ? "Generating..." : "Fresh AI Idea"}
              </button>
            )}
          </div>
        </div>

        <div className="swap-results-meta">
          Showing {filteredCandidates.length}{" "}
          {filteredCandidates.length === 1 ? "alternative" : "alternatives"} ranked by BOGO value, fridge items &amp; variety
        </div>

        {filteredCandidates.length === 0 ? (
          <div className="swap-empty">
            <p>No matching recipes found.</p>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setQuery("");
                setQuickOnly(false);
                setMethodFilter(null);
                if (!showAllCatalog) onToggleShowAllCatalog();
              }}
            >
              Reset Filters &amp; Show All Recipes
            </button>
          </div>
        ) : (
          <div className="swap-candidate-list">
            {filteredCandidates.map((cand) => {
              const cost = cand.recipe.costBreakdown;
              const reusedSet = new Set(cand.reusedBogoNames);
              const methods = cand.cookingMethods ?? cand.recipe.cookingMethods ?? [];
              const firstMethod = methods[0] ? METHOD_LABEL_MAP.get(methods[0]) : undefined;
              const fridgeUsed = cand.fridgeItemsUsed ?? cand.recipe.fridgeItemsUsed ?? [];
              return (
                <article
                  key={cand.recipe.recipeId ?? cand.recipe.title}
                  className="swap-candidate-card"
                >
                  <div className="swap-candidate-body">
                    <div className="swap-candidate-top">
                      <h2 className="swap-candidate-title">{cand.recipe.title}</h2>
                      <div className="swap-candidate-badges">
                        {cand.isCustom && (
                          <span className="bogo-tag deal">My Recipe</span>
                        )}
                        <span className="time-pill">
                          <Clock size={12} />
                          {cand.recipe.totalMinutes}m
                        </span>
                        {firstMethod && (
                          <span className="method-pill">{firstMethod}</span>
                        )}
                        {cand.recipe.nutrition && (
                          <span className="macro-pill">
                            <Flame size={11} />
                            {cand.recipe.nutrition.calories} kcal
                          </span>
                        )}
                        <span className="bogo-tag">{cand.cuisine}</span>
                        {!cand.matchesPreferences && (
                          <span className="bogo-tag swap-outside-tag">
                            Outside filter
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="swap-candidate-summary">{cand.recipe.summary}</p>

                    {(cand.recipe.bogoItemsUsed.length > 0 || fridgeUsed.length > 0) && (
                      <div className="bogo-chips">
                        {fridgeUsed.map((name) => (
                          <span key={`fridge-${name}`} className="bogo-chip fridge-chip">
                            <Refrigerator size={11} />
                            Fridge: {name}
                          </span>
                        ))}
                        {cand.recipe.bogoItemsUsed.map((name) => {
                          const isReuse = reusedSet.has(name);
                          return (
                            <span
                              key={name}
                              className={`bogo-chip ${isReuse ? "bogo-chip-reuse" : ""}`}
                            >
                              {isReuse ? "2-for-1 match: " : "BOGO: "}
                              {name}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="swap-candidate-footer">
                    <div className="card-cost-main">
                      <span className="card-cost-value">
                        Est. {formatMoney(cost.estimatedCost)}
                      </span>
                      {cost.bogoSavings > 0 && (
                        <span className="savings-pill">
                          <Tag size={11} />
                          Save {formatMoney(cost.bogoSavings)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => onSelectCandidate(cand.recipe)}
                    >
                      Use This Meal
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </dialog>
  );
}
