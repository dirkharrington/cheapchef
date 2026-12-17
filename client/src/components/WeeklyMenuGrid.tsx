import { Clock, UtensilsCrossed } from "lucide-react";
import type { DayRecipe } from "../../../shared/types";

interface WeeklyMenuGridProps {
  days: DayRecipe[];
  onSelectRecipe: (recipe: DayRecipe) => void;
}

export function WeeklyMenuGrid({ days, onSelectRecipe }: WeeklyMenuGridProps) {
  return (
    <div className="menu-grid">
      {days.map((recipe) => (
        <article key={recipe.day} className="day-card">
          <div>
            <div className="day-top">
              <span className="day-name">{recipe.day}</span>
              <span className="time-pill">
                <Clock size={12} />
                {recipe.totalMinutes} min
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
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 8, borderTop: "1px solid #f0ece3" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Prep {recipe.prepMinutes}m · Cook {recipe.cookMinutes}m · {recipe.servings} servings
            </span>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onSelectRecipe(recipe)}
            >
              <UtensilsCrossed size={14} />
              Recipe
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
