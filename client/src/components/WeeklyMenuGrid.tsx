import { useState } from "react";
import {
  ArrowLeftRight,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Clock,
  GripVertical,
  Heart,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Tag,
  Unlock,
  UtensilsCrossed
} from "lucide-react";
import { DAYS_OF_WEEK, type DayOfWeek, type DayRecipe, type SkipReason } from "../../../shared/types";

interface WeeklyMenuGridProps {
  days: DayRecipe[];
  swappingDay: DayOfWeek | null;
  favoriteRecipeIds?: string[];
  onSelectRecipe: (recipe: DayRecipe) => void;
  onToggleLock: (day: DayOfWeek) => void;
  onToggleFavorite?: (recipeId: string, title: string) => void;
  onToggleSkip: (day: DayOfWeek, reason?: SkipReason) => void;
  onChangeSkipReason: (day: DayOfWeek, reason: SkipReason) => void;
  onQuickSwap: (day: DayOfWeek) => void;
  onOpenSwapPicker: (day: DayOfWeek) => void;
  onMoveDay: (day: DayOfWeek, offset: -1 | 1) => void;
  onSwapDaySlots: (fromDay: DayOfWeek, toDay: DayOfWeek) => void;
}

const SKIP_REASONS: Array<{ id: SkipReason; label: string; title: string }> = [
  { id: "leftovers", label: "Leftovers", title: "Leftovers Night" },
  { id: "eating-out", label: "Eating Out", title: "Eating Out" },
  { id: "skipped", label: "Night Off", title: "Night Off" }
];

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

function getSkipMeta(reason?: SkipReason) {
  return SKIP_REASONS.find((r) => r.id === reason) ?? SKIP_REASONS[1];
}

export function WeeklyMenuGrid({
  days,
  swappingDay,
  favoriteRecipeIds = [],
  onSelectRecipe,
  onToggleLock,
  onToggleFavorite,
  onToggleSkip,
  onChangeSkipReason,
  onQuickSwap,
  onOpenSwapPicker,
  onMoveDay,
  onSwapDaySlots
}: WeeklyMenuGridProps) {
  const [draggedDay, setDraggedDay] = useState<DayOfWeek | null>(null);
  const [dragOverDay, setDragOverDay] = useState<DayOfWeek | null>(null);

  const clearDrag = () => {
    setDraggedDay(null);
    setDragOverDay(null);
  };

  return (
    <div className="menu-grid">
      {days.map((recipe, idx) => {
        const cost = recipe.costBreakdown;
        const isLocked = Boolean(recipe.locked && !recipe.skipped);
        const isSkipped = Boolean(recipe.skipped);
        const isFavorite = Boolean(recipe.recipeId && favoriteRecipeIds.includes(recipe.recipeId));
        const isSwapping = swappingDay === recipe.day;
        const isFirst = idx === 0;
        const isLast = idx === days.length - 1;
        const prevDayName = !isFirst ? DAYS_OF_WEEK[idx - 1] : undefined;
        const nextDayName = !isLast ? DAYS_OF_WEEK[idx + 1] : undefined;
        const skipMeta = getSkipMeta(recipe.skipReason);

        return (
          <article
            key={recipe.day}
            className={[
              "day-card",
              isLocked ? "locked" : "",
              isSkipped ? "skipped" : "",
              draggedDay === recipe.day ? "dragging" : "",
              dragOverDay === recipe.day && draggedDay !== recipe.day ? "drop-target" : ""
            ]
              .filter(Boolean)
              .join(" ")}
            onDragOver={(e) => {
              if (!draggedDay || draggedDay === recipe.day) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (dragOverDay !== recipe.day) setDragOverDay(recipe.day);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDragOverDay((prev) => (prev === recipe.day ? null : prev));
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              const source = draggedDay || (e.dataTransfer.getData("text/plain") as DayOfWeek);
              if (source && source !== recipe.day && DAYS_OF_WEEK.includes(source)) {
                onSwapDaySlots(source, recipe.day);
              }
              clearDrag();
            }}
          >
            <div>
              <div className="day-top">
                <div className="day-top-left">
                  <span className="day-name">{recipe.day}</span>
                  {isLocked && (
                    <span className="status-pill locked">
                      <Lock size={11} />
                      Locked
                    </span>
                  )}
                  {isSkipped && (
                    <span className="status-pill skipped">
                      <CalendarOff size={11} />
                      {skipMeta.label}
                    </span>
                  )}
                </div>

                <div className="day-card-tools no-print" role="group" aria-label={`${recipe.day} controls`}>
                  <button
                    type="button"
                    className="icon-btn drag-handle"
                    draggable
                    onDragStart={(e) => {
                      setDraggedDay(recipe.day);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", recipe.day);
                      const card = e.currentTarget.closest(".day-card");
                      if (card instanceof HTMLElement) {
                        e.dataTransfer.setDragImage(card, 32, 24);
                      }
                    }}
                    onDragEnd={clearDrag}
                    aria-label={`Drag ${recipe.day} to swap with another day`}
                    title="Drag to swap with another day"
                  >
                    <GripVertical size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={isFirst}
                    onClick={() => onMoveDay(recipe.day, -1)}
                    aria-label={
                      prevDayName
                        ? `Move ${recipe.day} dinner to ${prevDayName}`
                        : `Already first day (${recipe.day})`
                    }
                    title={prevDayName ? `Move to ${prevDayName}` : "First day"}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={isLast}
                    onClick={() => onMoveDay(recipe.day, 1)}
                    aria-label={
                      nextDayName
                        ? `Move ${recipe.day} dinner to ${nextDayName}`
                        : `Already last day (${recipe.day})`
                    }
                    title={nextDayName ? `Move to ${nextDayName}` : "Last day"}
                  >
                    <ChevronRight size={14} />
                  </button>
                  {!isSkipped && onToggleFavorite && recipe.recipeId && (
                    <button
                      type="button"
                      className="icon-btn fav-btn"
                      aria-pressed={isFavorite}
                      onClick={() => onToggleFavorite(recipe.recipeId!, recipe.title)}
                      aria-label={`Favorite ${recipe.title}`}
                      title={isFavorite ? "Remove from favorites" : "Favorite this recipe"}
                    >
                      <Heart size={14} fill={isFavorite ? "currentColor" : "none"} />
                    </button>
                  )}
                  {!isSkipped && (
                    <button
                      type="button"
                      className="icon-btn"
                      aria-pressed={isLocked}
                      onClick={() => onToggleLock(recipe.day)}
                      aria-label={`Lock ${recipe.day} dinner`}
                      title={isLocked ? "Unlock this night" : "Lock this night when rerolling"}
                    >
                      {isLocked ? <Lock size={14} /> : <Unlock size={14} />}
                    </button>
                  )}
                </div>
              </div>

              {isSkipped ? (
                <div className="skip-card-body">
                  <h3 className="day-title">{skipMeta.title}</h3>
                  <p className="day-summary">
                    Excluded from shopping list &amp; weekly budget ($0.00).
                  </p>
                  <div className="skip-reason-row no-print" role="group" aria-label={`Reason for skipping ${recipe.day}`}>
                    {SKIP_REASONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`chip-btn ${skipMeta.id === opt.id ? "active" : ""}`}
                        aria-pressed={skipMeta.id === opt.id}
                        onClick={() => onChangeSkipReason(recipe.day, opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="skip-previous">
                    Paused meal: <span>{recipe.title}</span>
                  </div>
                </div>
              ) : (
                <>
                  <div className="day-meta-row">
                    <span className="time-pill">
                      <Clock size={12} />
                      {recipe.totalMinutes} min
                    </span>
                    {recipe.isCustom && (
                      <span className="bogo-tag deal">My Recipe</span>
                    )}
                    <span className="day-prep-inline">
                      Prep {recipe.prepMinutes}m · Cook {recipe.cookMinutes}m · {recipe.servings} servings
                    </span>
                  </div>
                  <h3 className="day-title">{recipe.title}</h3>
                  <p className="day-summary">{recipe.summary}</p>
                  <div className="bogo-chips">
                    {recipe.bogoItemsUsed.map((bogoName) => (
                      <span key={bogoName} className="bogo-chip">
                        BOGO: {bogoName}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div>
              {isSkipped ? (
                <div className="day-card-actions no-print">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => onToggleSkip(recipe.day)}
                  >
                    <RotateCcw size={14} />
                    Restore Dinner
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onOpenSwapPicker(recipe.day)}
                  >
                    <ArrowLeftRight size={14} />
                    Pick Meal
                  </button>
                </div>
              ) : (
                <>
                  {cost && (
                    <div className="card-cost-strip">
                      <div className="card-cost-main">
                        <span className="card-cost-value">
                          Est. {formatMoney(cost.estimatedCost)}
                        </span>
                        {cost.bogoSavings > 0 && (
                          <span className="card-cost-regular">
                            {formatMoney(cost.regularCost)}
                          </span>
                        )}
                        <span className="card-cost-serving">
                          ({formatMoney(cost.costPerServing)}/serving)
                        </span>
                      </div>
                      {cost.bogoSavings > 0 && (
                        <span className="savings-pill">
                          <Tag size={11} />
                          Save {formatMoney(cost.bogoSavings)}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="day-card-actions no-print">
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => onSelectRecipe(recipe)}
                    >
                      <UtensilsCrossed size={14} />
                      Recipe
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={isSwapping}
                      onClick={() => onQuickSwap(recipe.day)}
                      title="Quickly swap this dinner for another BOGO-friendly meal"
                    >
                      {isSwapping ? (
                        <Loader2 size={14} className="spin" />
                      ) : (
                        <RefreshCw size={14} />
                      )}
                      {isSwapping ? "Swapping" : "Swap"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={isSwapping}
                      onClick={() => onOpenSwapPicker(recipe.day)}
                      title="Browse and choose a replacement dinner"
                    >
                      <ArrowLeftRight size={14} />
                      Pick
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-subtle"
                      onClick={() => onToggleSkip(recipe.day, "eating-out")}
                      title="Skip this night (leftovers, eating out, or night off)"
                    >
                      <CalendarOff size={14} />
                      Skip
                    </button>
                  </div>
                </>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
