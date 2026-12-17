import { Clock, Tag, UtensilsCrossed } from "lucide-react";
import type { DayRecipe } from "../../../shared/types";

interface WeeklyMenuGridProps {
  days: DayRecipe[];
  onSelectRecipe: (recipe: DayRecipe) => void;
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function WeeklyMenuGrid({ days, onSelectRecipe }: WeeklyMenuGridProps) {
  return (
    <div className="menu-grid">
      {days.map((recipe) => {
        const cost = recipe.costBreakdown;
        return (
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

            <div>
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

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingTop: 8,
                  borderTop: "1px solid #f0ece3"
                }}
              >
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
            </div>
          </article>
        );
      })}
    </div>
  );
}
