import { useEffect } from "react";
import { Clock, Sparkles, Users, X } from "lucide-react";
import type { DayRecipe } from "../../../shared/types";

interface RecipeModalProps {
  recipe: DayRecipe | null;
  onClose: () => void;
}

export function RecipeModal({ recipe, onClose }: RecipeModalProps) {
  useEffect(() => {
    if (!recipe) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [recipe, onClose]);

  if (!recipe) return null;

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

        <h3 style={{ fontSize: "1.05rem", marginBottom: 10 }}>Ingredients</h3>
        <ul className="ingredient-list">
          {recipe.ingredients.map((ing, idx) => (
            <li key={`${ing.name}-${idx}`} className="ingredient-row">
              <div>
                <strong>{ing.amount}</strong> {ing.name}
              </div>
              {ing.isBogo ? (
                <span className="bogo-tag deal">BOGO</span>
              ) : ing.isPantryStaple ? (
                <span className="bogo-tag">Pantry</span>
              ) : (
                <span className="bogo-tag" style={{ background: "var(--accent-soft)", color: "#9b430e" }}>
                  Filler
                </span>
              )}
            </li>
          ))}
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
