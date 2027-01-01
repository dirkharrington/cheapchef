import { useEffect } from "react";
import {
  ArrowLeftRight,
  CalendarOff,
  Clock,
  DollarSign,
  Loader2,
  Lock,
  RefreshCw,
  Sparkles,
  Unlock,
  Users,
  X
} from "lucide-react";
import type { DayOfWeek, DayRecipe } from "../../../shared/types";

interface RecipeModalProps {
  recipe: DayRecipe | null;
  swapping?: boolean;
  onClose: () => void;
  onToggleLock?: (day: DayOfWeek) => void;
  onQuickSwap?: (day: DayOfWeek) => void;
  onOpenSwapPicker?: (day: DayOfWeek) => void;
  onSkip?: (day: DayOfWeek) => void;
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function RecipeModal({
  recipe,
  swapping = false,
  onClose,
  onToggleLock,
  onQuickSwap,
  onOpenSwapPicker,
  onSkip
}: RecipeModalProps) {
  useEffect(() => {
    if (!recipe) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [recipe, onClose]);

  if (!recipe) return null;

  const cost = recipe.costBreakdown;
  const isLocked = Boolean(recipe.locked && !recipe.skipped);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-modal-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="day-name" style={{ marginBottom: 4 }}>
              {recipe.day} Dinner
            </div>
            <h2 id="recipe-modal-title" style={{ fontSize: "1.45rem" }}>
              {recipe.title}
            </h2>
          </div>
          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close recipe"
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ marginTop: 0, color: "var(--text-muted)" }}>{recipe.summary}</p>

        <div className="recipe-meta-row">
          <span className="badge">
            <Clock size={14} /> Prep {recipe.prepMinutes}m · Cook {recipe.cookMinutes}m (Total {recipe.totalMinutes}m)
          </span>
          <span className="badge">
            <Users size={14} /> {recipe.servings} servings
          </span>
          <span className="badge badge-green">
            {recipe.bogoItemsUsed.length} BOGO {recipe.bogoItemsUsed.length === 1 ? "item" : "items"}
          </span>
        </div>

        {(onToggleLock || onQuickSwap || onOpenSwapPicker || onSkip) && (
          <div className="modal-edit-actions no-print" role="group" aria-label={`Edit ${recipe.day} dinner`}>
            {onToggleLock && (
              <button
                type="button"
                className={`btn btn-sm ${isLocked ? "btn-locked-active" : ""}`}
                aria-pressed={isLocked}
                onClick={() => onToggleLock(recipe.day)}
              >
                {isLocked ? <Lock size={14} /> : <Unlock size={14} />}
                {isLocked ? "Locked" : "Lock Night"}
              </button>
            )}
            {onQuickSwap && (
              <button
                type="button"
                className="btn btn-sm"
                disabled={swapping}
                onClick={() => onQuickSwap(recipe.day)}
              >
                {swapping ? (
                  <Loader2 size={14} className="spin" />
                ) : (
                  <RefreshCw size={14} />
                )}
                {swapping ? "Swapping..." : "Swap"}
              </button>
            )}
            {onOpenSwapPicker && (
              <button
                type="button"
                className="btn btn-sm"
                disabled={swapping}
                onClick={() => onOpenSwapPicker(recipe.day)}
              >
                <ArrowLeftRight size={14} />
                Pick Another
              </button>
            )}
            {onSkip && (
              <button
                type="button"
                className="btn btn-sm btn-subtle"
                onClick={() => onSkip(recipe.day)}
              >
                <CalendarOff size={14} />
                Skip Night
              </button>
            )}
          </div>
        )}

        {cost && (
          <div className="modal-cost-box">
            <div className="modal-cost-grid">
              <div className="modal-cost-stat">
                <span className="modal-cost-label">Est. Meal Cost</span>
                <strong className="modal-cost-number">
                  {formatMoney(cost.estimatedCost)}
                </strong>
              </div>
              <div className="modal-cost-stat">
                <span className="modal-cost-label">Regular Price</span>
                <strong className="modal-cost-number muted">
                  {formatMoney(cost.regularCost)}
                </strong>
              </div>
              <div className="modal-cost-stat">
                <span className="modal-cost-label">BOGO Savings</span>
                <strong className="modal-cost-number savings">
                  -{formatMoney(cost.bogoSavings)}
                </strong>
              </div>
              <div className="modal-cost-stat">
                <span className="modal-cost-label">Per Serving</span>
                <strong className="modal-cost-number">
                  {formatMoney(cost.costPerServing)}
                </strong>
              </div>
            </div>
            {cost.hasEstimatedPrices && (
              <div className="modal-cost-note">
                <DollarSign size={12} style={{ verticalAlign: "middle", marginRight: 3 }} />
                Includes typical Publix retail estimates where circular prices aren&apos;t listed; BOGO reflects 50% savings per unit.
              </div>
            )}
          </div>
        )}

        <h3 style={{ fontSize: "1.05rem", marginBottom: 10 }}>Ingredients</h3>
        <ul className="ingredient-list">
          {recipe.ingredients.map((ing, idx) => {
            const hasPricing = typeof ing.finalCost === "number";
            return (
              <li key={`${ing.name}-${idx}`} className="ingredient-row">
                <div className="ingredient-main">
                  <strong>{ing.amount}</strong> {ing.name}
                </div>
                <div className="ingredient-right">
                  {hasPricing && (
                    <span className="ingredient-price">
                      {ing.isPantryStaple ? (
                        <span className="price-pantry">On hand ($0.00)</span>
                      ) : ing.isBogo && ing.bogoSavings > 0 ? (
                        <>
                          <span className="price-strike">{formatMoney(ing.regularCost)}</span>
                          <span className="price-final">{formatMoney(ing.finalCost)}</span>
                          <span className="price-save">Save {formatMoney(ing.bogoSavings)}</span>
                        </>
                      ) : (
                        <span className="price-final">{formatMoney(ing.finalCost)}</span>
                      )}
                    </span>
                  )}
                  {ing.isBogo ? (
                    <span className="bogo-tag deal">BOGO</span>
                  ) : ing.isPantryStaple ? (
                    <span className="bogo-tag">Pantry</span>
                  ) : (
                    <span className="bogo-tag" style={{ background: "var(--accent-soft)", color: "#9b430e" }}>
                      Filler
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <h3 style={{ fontSize: "1.05rem", marginBottom: 10 }}>Instructions</h3>
        <ol className="steps-list">
          {recipe.steps.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ol>

        {recipe.chefTip && (
          <div className="chef-tip">
            <strong style={{ display: "inline-flex", alignItems: "center", gap: 6, marginRight: 6 }}>
              <Sparkles size={15} /> BOGO Stretch Tip:
            </strong>
            {recipe.chefTip}
          </div>
        )}
      </div>
    </div>
  );
}
