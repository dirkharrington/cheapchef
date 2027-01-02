import { COOKING_METHODS, type CookingMethod, type WeeklyMenu } from "../../../shared/types";
import { summarizeWeeklyNutrition } from "../../../server/services/nutritionService";
import { getRecipeNoteKey } from "../utils/recipeFork";

interface FridgeMenuPrintSheetProps {
  menu: WeeklyMenu;
  recipeNotes?: Record<string, string>;
  storeName?: string;
}

const METHOD_LABELS = new Map<CookingMethod, string>(
  COOKING_METHODS.map((m) => [m.id, m.label])
);

export function FridgeMenuPrintSheet({
  menu,
  recipeNotes = {},
  storeName
}: FridgeMenuPrintSheetProps) {
  const avgMacros = summarizeWeeklyNutrition(menu.days);
  const activeCount = menu.days.filter((d) => !d.skipped).length;
  const leftoverCount = menu.days.filter((d) => d.skipped && d.leftoversFromDay).length;

  return (
    <section className="fridge-menu-sheet" aria-label="Printable weekly fridge menu">
      <header className="fridge-sheet-header">
        <div>
          <h1>Weekly Dinner Menu</h1>
          <p>
            {storeName || "Publix"}
            {menu.validRange ? ` · ${menu.validRange}` : ""}
            {menu.zipCode ? ` · ZIP ${menu.zipCode}` : ""}
          </p>
        </div>
        <div className="fridge-sheet-summary">
          <strong>
            {activeCount} Cook{leftoverCount > 0 ? ` + ${leftoverCount} Leftover` : ""}
          </strong>
          <span>Est. ${menu.costSummary.totalEstimatedCost.toFixed(2)}</span>
          <span>Save ${menu.costSummary.totalBogoSavings.toFixed(2)}</span>
        </div>
      </header>

      <div className="fridge-sheet-grid">
        {menu.days.map((day) => {
          const isLinkedLeftover = Boolean(day.skipped && day.skipReason === "leftovers" && day.leftoversFromDay);
          const sourceDay = isLinkedLeftover
            ? menu.days.find((d) => d.day === day.leftoversFromDay && !d.skipped)
            : undefined;
          const method = day.cookingMethods?.[0];
          const methodLabel = method ? METHOD_LABELS.get(method) : undefined;
          const note = !day.skipped ? recipeNotes[getRecipeNoteKey(day)]?.trim() : "";

          return (
            <article
              key={day.day}
              className={`fridge-sheet-row ${day.skipped ? "is-skipped" : ""}`}
            >
              <div className="fridge-sheet-day">
                <strong>{day.day}</strong>
                {!day.skipped && (day.batchMultiplier ?? 1) >= 2 && (
                  <span className="fridge-sheet-pill">{day.batchMultiplier}× Batch</span>
                )}
                {isLinkedLeftover && sourceDay && (
                  <span className="fridge-sheet-pill">From {sourceDay.day.slice(0, 3)}</span>
                )}
              </div>
              <div className="fridge-sheet-main">
                <h2>
                  {day.skipped
                    ? sourceDay
                      ? `Leftovers: ${sourceDay.title}`
                      : day.skipReason === "leftovers"
                        ? "Leftovers Night"
                        : day.skipReason === "eating-out"
                          ? "Eating Out"
                          : "Night Off"
                    : day.title}
                </h2>
                {!day.skipped ? (
                  <div className="fridge-sheet-meta">
                    <span>{day.totalMinutes} min</span>
                    <span>
                      {day.servings} srv{(day.batchMultiplier ?? 1) >= 2 ? ` ×${day.batchMultiplier}` : ""}
                    </span>
                    {methodLabel && <span>{methodLabel}</span>}
                    {day.nutrition && (
                      <span>
                        {day.nutrition.calories} kcal · {day.nutrition.proteinG}g P
                      </span>
                    )}
                    {day.costBreakdown && (
                      <span>${day.costBreakdown.estimatedCost.toFixed(2)} est.</span>
                    )}
                  </div>
                ) : (
                  <div className="fridge-sheet-meta">
                    <span>
                      {sourceDay
                        ? `Covered by ${sourceDay.day}'s ${sourceDay.batchMultiplier ?? 2}× batch ($0.00 extra)`
                        : "$0.00 planned grocery cost"}
                    </span>
                  </div>
                )}
                {note && <p className="fridge-sheet-note">Note: {note}</p>}
              </div>
            </article>
          );
        })}
      </div>

      <footer className="fridge-sheet-footer">
        <span>
          Avg Cost: <strong>${menu.costSummary.averageCostPerServing.toFixed(2)}/serving</strong>
        </span>
        {avgMacros && (
          <span>
            Avg Macros:{" "}
            <strong>
              {avgMacros.calories} kcal · {avgMacros.proteinG}g P / {avgMacros.carbsG}g C / {avgMacros.fatG}g F
            </strong>
          </span>
        )}
        <span>CheapChef</span>
      </footer>
    </section>
  );
}
