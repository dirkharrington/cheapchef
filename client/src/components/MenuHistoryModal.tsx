import { useEffect, useMemo, useRef } from "react";
import { Download, History, Trash2, TrendingDown, X } from "lucide-react";
import type { WeeklyMenu } from "../../../shared/types";
import { computeHistoryInsights, downloadHistoryCsv } from "../utils/historyInsights";

interface MenuHistoryModalProps {
  open: boolean;
  history: WeeklyMenu[];
  currentMenuId?: string;
  weeklyBudget?: number;
  onLoad: (menu: WeeklyMenu) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function formatSavedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function MenuHistoryModal({
  open,
  history,
  currentMenuId,
  weeklyBudget,
  onLoad,
  onDelete,
  onClose
}: MenuHistoryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const insights = useMemo(
    () => computeHistoryInsights(history, weeklyBudget),
    [history, weeklyBudget]
  );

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

  const chartSeries = insights.chronologicalSeries;
  const maxChartValue = Math.max(
    weeklyBudget ?? 0,
    ...chartSeries.map((pt) => Math.max(pt.spend, pt.savings)),
    20
  );
  const svgWidth = 520;
  const svgHeight = 148;
  const padLeft = 36;
  const padRight = 10;
  const padTop = 12;
  const padBottom = 26;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;
  const budgetY =
    typeof weeklyBudget === "number" && weeklyBudget > 0
      ? padTop + plotH - (weeklyBudget / maxChartValue) * plotH
      : null;

  return (
    <dialog
      ref={dialogRef}
      className="history-dialog insights-dialog"
      aria-labelledby="history-modal-title"
      onClose={() => {
        if (open) onClose();
      }}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      <div className="swap-dialog-inner">
        <div className="modal-header">
          <div>
            <div className="day-name" style={{ marginBottom: 4 }}>
              Saved Weeks &amp; Savings
            </div>
            <h1 id="history-modal-title" style={{ fontSize: "1.4rem" }}>
              Menu History ({history.length})
            </h1>
            <p className="swap-current-subtitle">
              Tracks your last 20 weekly menus, cumulative Publix BOGO savings, and spend trends locally.
            </p>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "flex-start", flexShrink: 0 }}>
            {history.length > 0 && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ whiteSpace: "nowrap" }}
                onClick={() => downloadHistoryCsv(history)}
                title="Download savings history as CSV"
              >
                <Download size={14} />
                Export CSV
              </button>
            )}
            <button
              type="button"
              className="close-btn"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close menu history"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="swap-empty">
            <History size={24} style={{ marginBottom: 8, opacity: 0.6 }} />
            <p style={{ margin: 0 }}>No saved menus yet. Generate a week to archive it here.</p>
          </div>
        ) : (
          <>
            <div className="insights-kpi-grid" role="region" aria-label="Savings insights summary">
              <div className="insights-kpi-card">
                <span className="modal-cost-label">Lifetime BOGO Savings</span>
                <strong className="insights-kpi-val savings">
                  {formatMoney(insights.totalBogoSavings)}
                </strong>
                <span className="check-detail">
                  {insights.savingsPercent}% off regular across {insights.weekCount}{" "}
                  {insights.weekCount === 1 ? "wk" : "wks"}
                </span>
              </div>
              <div className="insights-kpi-card">
                <span className="modal-cost-label">Avg Weekly Spend</span>
                <strong className="insights-kpi-val">
                  {formatMoney(insights.avgWeeklySpend)}
                </strong>
                <span className="check-detail">
                  Total {formatMoney(insights.totalEstimatedSpend)}
                </span>
              </div>
              <div className="insights-kpi-card">
                <span className="modal-cost-label">Avg / Serving</span>
                <strong className="insights-kpi-val">
                  {formatMoney(insights.avgCostPerServing)}
                </strong>
                <span className="check-detail">Across active dinners</span>
              </div>
              <div className="insights-kpi-card">
                <span className="modal-cost-label">
                  {typeof weeklyBudget === "number" && weeklyBudget > 0
                    ? "Under-Budget Weeks"
                    : "Best Savings Week"}
                </span>
                <strong className="insights-kpi-val">
                  {typeof weeklyBudget === "number" && weeklyBudget > 0
                    ? `${insights.underBudgetCount} / ${insights.weekCount}`
                    : insights.bestSavingsWeek
                      ? formatMoney(insights.bestSavingsWeek.savings)
                      : "$0.00"}
                </strong>
                <span className="check-detail">
                  {typeof weeklyBudget === "number" && weeklyBudget > 0
                    ? `Target $${weeklyBudget.toFixed(0)}/wk`
                    : insights.bestSavingsWeek?.label ?? ""}
                </span>
              </div>
            </div>

            {chartSeries.length > 0 && (
              <div className="insights-chart-card">
                <div className="insights-chart-head">
                  <strong>
                    <TrendingDown size={14} style={{ marginRight: 5, verticalAlign: "-2px" }} />
                    Weekly Spend vs. BOGO Savings
                  </strong>
                  <div className="insights-legend">
                    <span className="legend-dot spend">Spend</span>
                    <span className="legend-dot savings">Savings</span>
                    {budgetY !== null && <span className="legend-dot budget">Budget</span>}
                  </div>
                </div>
                <svg
                  className="insights-chart-svg"
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  role="img"
                  aria-labelledby="history-chart-title history-chart-desc"
                >
                  <title id="history-chart-title">Weekly spend versus BOGO savings chart</title>
                  <desc id="history-chart-desc">
                    Bar chart comparing estimated weekly grocery spend and BOGO savings across{" "}
                    {chartSeries.length} saved {chartSeries.length === 1 ? "week" : "weeks"}.
                  </desc>
                  <line
                    x1={padLeft}
                    y1={padTop + plotH}
                    x2={svgWidth - padRight}
                    y2={padTop + plotH}
                    className="chart-axis"
                  />
                  <line
                    x1={padLeft}
                    y1={padTop}
                    x2={svgWidth - padRight}
                    y2={padTop}
                    className="chart-grid"
                  />
                  <text x={padLeft - 6} y={padTop + 4} textAnchor="end" className="chart-tick">
                    ${Math.round(maxChartValue)}
                  </text>
                  <text x={padLeft - 6} y={padTop + plotH + 4} textAnchor="end" className="chart-tick">
                    $0
                  </text>

                  {budgetY !== null && (
                    <line
                      x1={padLeft}
                      y1={budgetY}
                      x2={svgWidth - padRight}
                      y2={budgetY}
                      className="chart-budget-line"
                    />
                  )}

                  {chartSeries.map((pt, idx) => {
                    const slotW = plotW / chartSeries.length;
                    const groupX = padLeft + idx * slotW + slotW * 0.16;
                    const pairW = Math.min(34, slotW * 0.68);
                    const barW = Math.max(4, (pairW - 3) / 2);
                    const spendH = Math.max(2, (pt.spend / maxChartValue) * plotH);
                    const saveH = Math.max(2, (pt.savings / maxChartValue) * plotH);
                    const cx = padLeft + idx * slotW + slotW / 2;

                    return (
                      <g key={pt.id}>
                        <rect
                          x={groupX + (slotW * 0.68 - pairW) / 2}
                          y={padTop + plotH - spendH}
                          width={barW}
                          height={spendH}
                          rx={2}
                          className="chart-bar-spend"
                        >
                          <title>{`${pt.label}: $${pt.spend.toFixed(2)} est. spend`}</title>
                        </rect>
                        <rect
                          x={groupX + (slotW * 0.68 - pairW) / 2 + barW + 3}
                          y={padTop + plotH - saveH}
                          width={barW}
                          height={saveH}
                          rx={2}
                          className="chart-bar-savings"
                        >
                          <title>{`${pt.label}: $${pt.savings.toFixed(2)} BOGO savings`}</title>
                        </rect>
                        <text
                          x={cx}
                          y={svgHeight - 8}
                          textAnchor="middle"
                          className="chart-label"
                        >
                          {chartSeries.length > 8 ? pt.label.slice(0, 6) : pt.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}

            {insights.topBogos.length > 0 && (
              <div className="insights-winners">
                <span className="control-label">Top BOGO Winners:</span>
                <div className="tag-chip-row">
                  {insights.topBogos.map((winner) => (
                    <span key={winner.name} className="bogo-tag deal">
                      {winner.name} ({winner.count}×)
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="swap-candidate-list" style={{ marginTop: 14 }}>
              {history.map((item) => {
                const activeCount = item.days.filter((d) => !d.skipped).length;
                const isCurrent = item.id === currentMenuId;
                return (
                  <article
                    key={item.id}
                    className={`swap-candidate-card ${isCurrent ? "history-current" : ""}`}
                  >
                    <div className="swap-candidate-top">
                      <div>
                        <h2 className="swap-candidate-title">
                          {item.validRange ? `Publix Week: ${item.validRange}` : "Weekly BOGO Menu"}
                        </h2>
                        <div className="swap-candidate-summary" style={{ marginBottom: 4 }}>
                          Saved {formatSavedDate(item.createdAt)} · {activeCount} active{" "}
                          {activeCount === 1 ? "dinner" : "dinners"}
                          {item.zipCode ? ` · ZIP ${item.zipCode}` : ""}
                        </div>
                      </div>
                      <div className="swap-candidate-badges">
                        {isCurrent && <span className="status-pill locked">Current</span>}
                        <span className="bogo-tag deal">
                          {formatMoney(item.costSummary.totalEstimatedCost)} est.
                        </span>
                        <span className="bogo-tag">
                          Save {formatMoney(item.costSummary.totalBogoSavings)}
                        </span>
                      </div>
                    </div>
                    <div className="swap-candidate-footer">
                      <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                        {item.estimatedBogoCount} BOGO deals ·{" "}
                        {item.days
                          .filter((d) => !d.skipped)
                          .slice(0, 2)
                          .map((d) => d.title)
                          .join(", ")}
                        {activeCount > 2 ? "…" : ""}
                      </span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          disabled={isCurrent}
                          onClick={() => onLoad(item)}
                        >
                          {isCurrent ? "Active" : "Load Week"}
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Delete saved menu from ${formatSavedDate(item.createdAt)}`}
                          title="Delete saved week"
                          onClick={() => onDelete(item.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
