import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  BookMarked,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Heart,
  NotebookPen,
  Plus,
  Search,
  Sparkles,
  Star,
  X
} from "lucide-react";
import {
  COOKING_METHODS,
  DAYS_OF_WEEK,
  type CookingMethod,
  type DayOfWeek,
  type DayRecipe
} from "../../../shared/types";
import type { CatalogExplorerEntry } from "../../../server/services/localMenuService";
import { matchesNutritionGoals } from "../../../server/services/nutritionService";
import { StarRatingMeter } from "./StarRating";

interface CookbookModalProps {
  open: boolean;
  entries: CatalogExplorerEntry[];
  hasActiveMenu: boolean;
  favoriteRecipeIds: string[];
  hiddenRecipeIds: string[];
  recipeNotes: Record<string, string>;
  recipeRatings?: Record<string, number>;
  cookedRecipeIds?: string[];
  onToggleFavorite: (recipeId: string, title: string) => void;
  onToggleHidden: (recipeId: string, title: string) => void;
  onViewRecipe: (preview: DayRecipe) => void;
  onAssignToDay: (recipeId: string, day: DayOfWeek) => void;
  onOpenMyRecipes: () => void;
  onClose: () => void;
}

type SortKey = "match" | "rated" | "fastest" | "protein" | "lightest" | "az";

const DIETARY_CHIPS = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "gluten-free", label: "Gluten-Free" },
  { id: "dairy-free", label: "Dairy-Free" },
  { id: "kid-friendly", label: "Kid-Friendly" }
];

export function CookbookModal({
  open,
  entries,
  hasActiveMenu,
  favoriteRecipeIds,
  hiddenRecipeIds,
  recipeNotes,
  recipeRatings = {},
  cookedRecipeIds = [],
  onToggleFavorite,
  onToggleHidden,
  onViewRecipe,
  onAssignToDay,
  onOpenMyRecipes,
  onClose
}: CookbookModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("match");
  const [cuisineFilter, setCuisineFilter] = useState("all");
  const [bogoOnly, setBogoOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [topRatedOnly, setTopRatedOnly] = useState(false);
  const [neverTriedOnly, setNeverTriedOnly] = useState(false);
  const [customOnly, setCustomOnly] = useState(false);
  const [highProteinOnly, setHighProteinOnly] = useState(false);
  const [lightOnly, setLightOnly] = useState(false);
  const [dietFilter, setDietFilter] = useState<string[]>([]);
  const [methodFilter, setMethodFilter] = useState<CookingMethod[]>([]);
  const [assignDayById, setAssignDayById] = useState<Record<string, DayOfWeek>>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for browsers without native <dialog closedby="any">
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

  const cuisines = useMemo(() => {
    const set = new Set<string>();
    for (const e of entries) {
      if (e.cuisine) set.add(e.cuisine);
    }
    return ["all", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [entries]);

  const cookedSet = useMemo(() => new Set(cookedRecipeIds), [cookedRecipeIds]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const favSet = new Set(favoriteRecipeIds);

    const list = entries.filter((entry) => {
      const rating = recipeRatings[entry.id] ?? 0;
      if (bogoOnly && entry.matchedBogoIds.length === 0) return false;
      if (favoritesOnly && !favSet.has(entry.id)) return false;
      if (topRatedOnly && rating < 4) return false;
      if (neverTriedOnly && (cookedSet.has(entry.id) || rating > 0)) return false;
      if (customOnly && !entry.isCustom) return false;
      if (highProteinOnly && !matchesNutritionGoals(entry.nutrition, ["high-protein"])) return false;
      if (lightOnly && !matchesNutritionGoals(entry.nutrition, ["light"])) return false;
      if (cuisineFilter !== "all" && entry.cuisine !== cuisineFilter) return false;
      if (dietFilter.length > 0) {
        const tagSet = new Set(entry.dietaryTags.map((t) => t.toLowerCase()));
        if (!dietFilter.every((d) => tagSet.has(d.toLowerCase()))) return false;
      }
      if (methodFilter.length > 0) {
        if (!methodFilter.some((m) => entry.cookingMethods.includes(m))) return false;
      }
      if (q) {
        const hay = [
          entry.title,
          entry.summary,
          entry.cuisine,
          entry.primaryProtein,
          ...entry.matchedBogoNames,
          ...entry.preview.ingredients.map((i) => i.name)
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "rated":
          return (
            (recipeRatings[b.id] ?? 0) - (recipeRatings[a.id] ?? 0) ||
            b.matchScore - a.matchScore
          );
        case "fastest":
          return a.totalMinutes - b.totalMinutes || b.matchScore - a.matchScore;
        case "protein":
          return b.nutrition.proteinG - a.nutrition.proteinG || b.matchScore - a.matchScore;
        case "lightest":
          return a.nutrition.calories - b.nutrition.calories || b.matchScore - a.matchScore;
        case "az":
          return a.title.localeCompare(b.title);
        default:
          return b.matchScore - a.matchScore || a.title.localeCompare(b.title);
      }
    });
  }, [
    entries,
    query,
    sortBy,
    cuisineFilter,
    bogoOnly,
    favoritesOnly,
    topRatedOnly,
    neverTriedOnly,
    customOnly,
    highProteinOnly,
    lightOnly,
    dietFilter,
    methodFilter,
    favoriteRecipeIds,
    recipeRatings,
    cookedSet
  ]);

  const toggleDiet = (tag: string) => {
    setDietFilter((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleMethod = (method: CookingMethod) => {
    setMethodFilter((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
    );
  };

  const resetFilters = () => {
    setQuery("");
    setSortBy("match");
    setCuisineFilter("all");
    setBogoOnly(false);
    setFavoritesOnly(false);
    setTopRatedOnly(false);
    setNeverTriedOnly(false);
    setCustomOnly(false);
    setHighProteinOnly(false);
    setLightOnly(false);
    setDietFilter([]);
    setMethodFilter([]);
  };

  return (
    <dialog
      ref={dialogRef}
      className="history-dialog cookbook-dialog"
      aria-labelledby={headingId}
      onClose={() => {
        if (open) onClose();
      }}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      <div className="swap-dialog-inner">
        <div className="modal-header">
          <div>
            <div className="day-name" style={{ marginBottom: 4 }}>
              <BookMarked size={13} style={{ marginRight: 4, verticalAlign: "-2px" }} />
              Recipe Explorer
            </div>
            <h1 id={headingId} style={{ fontSize: "1.4rem" }}>
              Cookbook ({filteredEntries.length} of {entries.length})
            </h1>
            <p className="swap-current-subtitle">
              Browse every curated &amp; custom dinner ranked by this week&apos;s Publix BOGO matches.
            </p>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "flex-start", flexShrink: 0 }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ whiteSpace: "nowrap" }}
              onClick={onOpenMyRecipes}
            >
              <Plus size={14} />
              My Recipes
            </button>
            <button
              type="button"
              className="close-btn"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close Cookbook"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="cookbook-toolbar">
          <div className="search-box" style={{ flex: "1 1 220px" }}>
            <Search size={15} />
            <input
              type="search"
              name="cookbookSearch"
              className="input"
              placeholder="Search title, ingredient, BOGO..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search Cookbook recipes"
            />
          </div>
          <select
            name="cookbookCuisine"
            className="input input-compact"
            value={cuisineFilter}
            onChange={(e) => setCuisineFilter(e.target.value)}
            aria-label="Filter by cuisine"
          >
            {cuisines.map((c) => (
              <option key={c} value={c}>
                {c === "all" ? "All Cuisines" : c}
              </option>
            ))}
          </select>
          <select
            name="cookbookSort"
            className="input input-compact"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort Cookbook recipes"
          >
            <option value="match">Best BOGO Match</option>
            <option value="rated">Top Rated</option>
            <option value="fastest">Fastest First</option>
            <option value="protein">Highest Protein</option>
            <option value="lightest">Lowest Calories</option>
            <option value="az">A–Z</option>
          </select>
        </div>

        <div className="cookbook-filter-row">
          <button
            type="button"
            className={`chip-btn ${bogoOnly ? "active" : ""}`}
            aria-pressed={bogoOnly}
            onClick={() => setBogoOnly((p) => !p)}
          >
            <Sparkles size={12} />
            Matches BOGOs
          </button>
          <button
            type="button"
            className={`chip-btn ${favoritesOnly ? "active" : ""}`}
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((p) => !p)}
          >
            <Heart size={12} />
            Favorites
          </button>
          <button
            type="button"
            className={`chip-btn ${topRatedOnly ? "active" : ""}`}
            aria-pressed={topRatedOnly}
            onClick={() => setTopRatedOnly((p) => !p)}
          >
            <Star size={12} />
            Top Rated (4★+)
          </button>
          <button
            type="button"
            className={`chip-btn ${neverTriedOnly ? "active" : ""}`}
            aria-pressed={neverTriedOnly}
            onClick={() => setNeverTriedOnly((p) => !p)}
          >
            Never Tried
          </button>
          <button
            type="button"
            className={`chip-btn ${customOnly ? "active" : ""}`}
            aria-pressed={customOnly}
            onClick={() => setCustomOnly((p) => !p)}
          >
            My Recipes
          </button>
          <button
            type="button"
            className={`chip-btn ${highProteinOnly ? "active" : ""}`}
            aria-pressed={highProteinOnly}
            onClick={() => setHighProteinOnly((p) => !p)}
          >
            High-Protein (35g+)
          </button>
          <button
            type="button"
            className={`chip-btn ${lightOnly ? "active" : ""}`}
            aria-pressed={lightOnly}
            onClick={() => setLightOnly((p) => !p)}
          >
            Light (≤550 kcal)
          </button>
          {DIETARY_CHIPS.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`chip-btn ${dietFilter.includes(d.id) ? "active" : ""}`}
              aria-pressed={dietFilter.includes(d.id)}
              onClick={() => toggleDiet(d.id)}
            >
              {d.label}
            </button>
          ))}
          {COOKING_METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip-btn ${methodFilter.includes(m.id) ? "active" : ""}`}
              aria-pressed={methodFilter.includes(m.id)}
              onClick={() => toggleMethod(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        {filteredEntries.length === 0 ? (
          <div className="swap-empty">
            <p style={{ margin: "0 0 10px" }}>No recipes match your current filters.</p>
            <button type="button" className="btn btn-sm" onClick={resetFilters}>
              Clear Cookbook Filters
            </button>
          </div>
        ) : (
          <div className="cookbook-grid">
            {filteredEntries.map((entry) => {
              const isFav = favoriteRecipeIds.includes(entry.id);
              const isHidden = hiddenRecipeIds.includes(entry.id);
              const hasNote = Boolean(recipeNotes[entry.id]?.trim());
              const rating = recipeRatings[entry.id] ?? 0;
              const isTried = cookedSet.has(entry.id);
              const targetDay = assignDayById[entry.id] ?? "Monday";

              return (
                <article
                  key={entry.id}
                  className={`cookbook-card ${isHidden ? "is-hidden-recipe" : ""}`}
                >
                  <div className="cookbook-card-head">
                    <div>
                      <h3 className="cookbook-card-title">{entry.title}</h3>
                      <div className="cookbook-meta-row">
                        <span className="pill-tag">{entry.cuisine}</span>
                        <span className="pill-tag">
                          <Clock size={11} />
                          {entry.totalMinutes}m
                        </span>
                        <span className="macro-pill">
                          <Flame size={11} />
                          {entry.nutrition.calories} cal · {entry.nutrition.proteinG}g P
                        </span>
                        {rating > 0 && <StarRatingMeter value={rating} label={entry.title} />}
                        {isTried && (
                          <span className="status-pill cooked">
                            <CheckCircle2 size={10} />
                            Cooked
                          </span>
                        )}
                        {entry.isCustom && <span className="badge badge-accent">My Recipe</span>}
                        {hasNote && (
                          <span className="note-indicator-pill">
                            <NotebookPen size={11} />
                            Note
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="cookbook-icon-actions">
                      <button
                        type="button"
                        className={`icon-btn ${isFav ? "active-fav" : ""}`}
                        aria-label={isFav ? `Unfavorite ${entry.title}` : `Favorite ${entry.title}`}
                        aria-pressed={isFav}
                        onClick={() => onToggleFavorite(entry.id, entry.title)}
                      >
                        <Heart size={14} fill={isFav ? "currentColor" : "none"} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={isHidden ? `Unhide ${entry.title}` : `Hide ${entry.title}`}
                        aria-pressed={isHidden}
                        onClick={() => onToggleHidden(entry.id, entry.title)}
                      >
                        {isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                    </div>
                  </div>

                  <p className="cookbook-card-summary">{entry.summary}</p>

                  {entry.matchedBogoNames.length > 0 && (
                    <div className="cookbook-bogo-line">
                      <span className="bogo-tag deal">
                        {entry.matchedBogoNames.length}{" "}
                        {entry.matchedBogoNames.length === 1 ? "BOGO" : "BOGOs"}
                      </span>
                      <span className="check-detail">
                        {entry.matchedBogoNames.slice(0, 3).join(", ")}
                        {entry.matchedBogoNames.length > 3
                          ? ` +${entry.matchedBogoNames.length - 3}`
                          : ""}
                      </span>
                    </div>
                  )}

                  {entry.matchedFridgeItems.length > 0 && (
                    <div className="check-detail" style={{ color: "var(--accent-text)" }}>
                      Uses fridge: {entry.matchedFridgeItems.join(", ")}
                    </div>
                  )}

                  <div className="cookbook-card-actions">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onViewRecipe(entry.preview)}
                    >
                      View Recipe
                    </button>
                    {hasActiveMenu ? (
                      <div className="cookbook-assign-group">
                        <select
                          name="assignDay"
                          className="input input-compact"
                          aria-label={`Choose day for ${entry.title}`}
                          value={targetDay}
                          onChange={(e) =>
                            setAssignDayById((prev) => ({
                              ...prev,
                              [entry.id]: e.target.value as DayOfWeek
                            }))
                          }
                        >
                          {DAYS_OF_WEEK.map((d) => (
                            <option key={d} value={d}>
                              {d.slice(0, 3)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => onAssignToDay(entry.id, targetDay)}
                        >
                          Put on {targetDay.slice(0, 3)}
                        </button>
                      </div>
                    ) : (
                      <span className="check-detail">Build a menu to assign</span>
                    )}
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
