import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Flame,
  Lock,
  PackageCheck,
  ShoppingCart
} from "lucide-react";
import type { WeeklyMenu } from "../../../shared/types";

export type ActiveView = "menu" | "shopping" | "prep";

interface MenuResultsHeaderProps {
  menu: WeeklyMenu;
  activeView: ActiveView;
  menuStats: {
    activeCount: number;
    skippedCount: number;
    linkedLeftoverCount: number;
    lockedCount: number;
    cookedCount: number;
  };
  totalShoppingCount: number;
  weeklyAvgMacros?: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  } | null;
  weeklyBudget?: number;
  budgetDiff?: number;
  onSelectView: (view: ActiveView) => void;
  onViewTabKeyDown: (e: ReactKeyboardEvent<HTMLDivElement>) => void;
}

export function MenuResultsHeader({
  menu,
  activeView,
  menuStats,
  totalShoppingCount,
  weeklyAvgMacros,
  weeklyBudget,
  budgetDiff,
  onSelectView,
  onViewTabKeyDown
}: MenuResultsHeaderProps) {
  return (
    <div className="results-header no-print">
      <div>
        <h2 style={{ fontSize: "1.45rem" }}>
          {menuStats.skippedCount > 0
            ? menuStats.linkedLeftoverCount > 0
              ? `Your ${menuStats.activeCount}-Cook + ${menuStats.linkedLeftoverCount}-Leftover Menu`
              : `Your ${menuStats.activeCount}-Dinner Publix BOGO Menu`
            : "Your 7-Day Publix BOGO Menu"}
        </h2>
        <p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: "0.94rem" }}>
          {menu.summary}
        </p>
        {menu.costSummary && (
          <div className="weekly-cost-pills">
            <span className="badge">
              Est. Week Total: <strong>${menu.costSummary.totalEstimatedCost.toFixed(2)}</strong>
            </span>
            {menu.costSummary.totalBogoSavings > 0 && (
              <span className="badge badge-green">
                BOGO Savings: <strong>${menu.costSummary.totalBogoSavings.toFixed(2)}</strong>
              </span>
            )}
            <span className="badge">
              Avg: <strong>${menu.costSummary.averageCostPerServing.toFixed(2)}/serving</strong>
            </span>
            {weeklyAvgMacros && (
              <span className="badge avg-macro-badge">
                <Flame size={12} />
                Avg: <strong>{weeklyAvgMacros.calories} kcal · {weeklyAvgMacros.proteinG}g P</strong>{" "}
                <span className="macro-sub">
                  ({weeklyAvgMacros.carbsG}g C / {weeklyAvgMacros.fatG}g F)
                </span>
              </span>
            )}
            {menuStats.cookedCount > 0 && (
              <span className="badge badge-green">
                <CheckCircle2 size={12} />
                <strong>
                  {menuStats.cookedCount}/{menuStats.activeCount} cooked
                </strong>
              </span>
            )}
            {menuStats.lockedCount > 0 && (
              <span className="badge badge-green">
                <Lock size={12} />
                {menuStats.lockedCount} locked
              </span>
            )}
            {menuStats.linkedLeftoverCount > 0 && (
              <span className="badge badge-green">
                {menuStats.linkedLeftoverCount} leftovers
              </span>
            )}
            {menuStats.skippedCount - menuStats.linkedLeftoverCount > 0 && (
              <span className="badge">
                {menuStats.skippedCount - menuStats.linkedLeftoverCount} skipped
              </span>
            )}
          </div>
        )}

        {typeof weeklyBudget === "number" && budgetDiff !== undefined && (
          <div className="budget-meter-wrap">
            <div className="budget-meter-labels">
              <span>
                Budget: <strong>${menu.costSummary.totalEstimatedCost.toFixed(2)}</strong> / $
                {weeklyBudget.toFixed(2)}
              </span>
              <span className={budgetDiff >= 0 ? "budget-under" : "budget-over"}>
                {budgetDiff >= 0
                  ? `$${budgetDiff.toFixed(2)} under budget`
                  : `$${Math.abs(budgetDiff).toFixed(2)} over budget`}
              </span>
            </div>
            <meter
              className="budget-meter"
              min={0}
              max={Math.max(weeklyBudget * 1.25, menu.costSummary.totalEstimatedCost)}
              low={weeklyBudget * 0.85}
              high={weeklyBudget}
              optimum={weeklyBudget * 0.65}
              value={menu.costSummary.totalEstimatedCost}
              aria-label="Weekly budget progress"
            />
          </div>
        )}
      </div>

      <div
        className="view-tabs"
        role="tablist"
        aria-label="Plan views"
        onKeyDown={onViewTabKeyDown}
      >
        <button
          id="tab-menu"
          type="button"
          role="tab"
          tabIndex={activeView === "menu" ? 0 : -1}
          aria-selected={activeView === "menu"}
          className={`view-tab ${activeView === "menu" ? "active" : ""}`}
          onClick={() => onSelectView("menu")}
        >
          <CalendarDays size={16} />
          Weekly Menu ({menuStats.activeCount})
        </button>
        <button
          id="tab-shopping"
          type="button"
          role="tab"
          tabIndex={activeView === "shopping" ? 0 : -1}
          aria-selected={activeView === "shopping"}
          className={`view-tab ${activeView === "shopping" ? "active" : ""}`}
          onClick={() => onSelectView("shopping")}
        >
          <ShoppingCart size={16} />
          Shopping List ({totalShoppingCount})
        </button>
        <button
          id="tab-prep"
          type="button"
          role="tab"
          tabIndex={activeView === "prep" ? 0 : -1}
          aria-selected={activeView === "prep"}
          className={`view-tab ${activeView === "prep" ? "active" : ""}`}
          onClick={() => onSelectView("prep")}
        >
          <PackageCheck size={16} />
          Prep Guide
        </button>
      </div>
    </div>
  );
}
