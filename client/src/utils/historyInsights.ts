import type { WeeklyMenu } from "../../../shared/types";

export interface HistoryChartPoint {
  id: string;
  label: string;
  spend: number;
  savings: number;
  costPerServing: number;
  couponSavings: number;
  actualSpend?: number;
}

export interface TopBogoWinner {
  name: string;
  count: number;
}

export interface HistoryInsights {
  weekCount: number;
  totalEstimatedSpend: number;
  totalRegularSpend: number;
  totalBogoSavings: number;
  totalCouponSavings: number;
  totalCombinedSavings: number;
  savingsPercent: number;
  avgWeeklySpend: number;
  avgCostPerServing: number;
  actualLoggedCount: number;
  avgActualSpend?: number;
  actualVsEstDelta?: number;
  underBudgetCount: number;
  bestSavingsWeek?: { label: string; savings: number };
  chronologicalSeries: HistoryChartPoint[];
  topBogos: TopBogoWinner[];
}

function shortWeekLabel(menu: WeeklyMenu): string {
  if (menu.validRange) {
    const start = menu.validRange.split(/[–-]/)[0]?.trim();
    if (start) return start.replace(/^Wed\s+|^Thu\s+/i, "");
  }
  const d = new Date(menu.createdAt);
  if (Number.isNaN(d.getTime())) return "Week";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function computeHistoryInsights(
  menus: WeeklyMenu[],
  weeklyBudget?: number
): HistoryInsights {
  if (menus.length === 0) {
    return {
      weekCount: 0,
      totalEstimatedSpend: 0,
      totalRegularSpend: 0,
      totalBogoSavings: 0,
      totalCouponSavings: 0,
      totalCombinedSavings: 0,
      savingsPercent: 0,
      avgWeeklySpend: 0,
      avgCostPerServing: 0,
      actualLoggedCount: 0,
      underBudgetCount: 0,
      chronologicalSeries: [],
      topBogos: []
    };
  }

  let totalEstimatedSpend = 0;
  let totalRegularSpend = 0;
  let totalBogoSavings = 0;
  let totalCouponSavings = 0;
  let totalCostPerServing = 0;
  let actualLoggedCount = 0;
  let totalActualSpend = 0;
  let totalEstForLoggedActuals = 0;
  let underBudgetCount = 0;
  let bestSavingsWeek: { label: string; savings: number } | undefined;
  const bogoCounts = new Map<string, { name: string; count: number }>();

  for (const menu of menus) {
    const cs = menu.costSummary;
    const coupons =
      typeof menu.couponSavings === "number" && Number.isFinite(menu.couponSavings)
        ? Math.max(0, menu.couponSavings)
        : 0;
    const actual =
      typeof menu.actualReceiptTotal === "number" && Number.isFinite(menu.actualReceiptTotal)
        ? Math.max(0, menu.actualReceiptTotal)
        : undefined;
    const netSpendForBudget = actual ?? Math.max(0, cs.totalEstimatedCost - coupons);

    totalEstimatedSpend += cs.totalEstimatedCost;
    totalRegularSpend += cs.totalRegularCost;
    totalBogoSavings += cs.totalBogoSavings;
    totalCouponSavings += coupons;
    totalCostPerServing += cs.averageCostPerServing;

    if (actual !== undefined) {
      actualLoggedCount += 1;
      totalActualSpend += actual;
      totalEstForLoggedActuals += Math.max(0, cs.totalEstimatedCost - coupons);
    }

    if (typeof weeklyBudget === "number" && weeklyBudget > 0 && netSpendForBudget <= weeklyBudget) {
      underBudgetCount += 1;
    }

    const label = shortWeekLabel(menu);
    const combinedWeekSavings = cs.totalBogoSavings + coupons;
    if (!bestSavingsWeek || combinedWeekSavings > bestSavingsWeek.savings) {
      bestSavingsWeek = { label, savings: Number(combinedWeekSavings.toFixed(2)) };
    }

    const seenInWeek = new Set<string>();
    for (const item of menu.shoppingList.bogo) {
      const key = item.name.trim().toLowerCase();
      if (!key || seenInWeek.has(key)) continue;
      seenInWeek.add(key);
      const prev = bogoCounts.get(key);
      if (prev) prev.count += 1;
      else bogoCounts.set(key, { name: item.name, count: 1 });
    }
  }

  const weekCount = menus.length;
  const totalCombinedSavings = totalBogoSavings + totalCouponSavings;
  const savingsPercent =
    totalRegularSpend > 0 ? Math.round((totalCombinedSavings / totalRegularSpend) * 100) : 0;

  const avgActualSpend =
    actualLoggedCount > 0 ? Number((totalActualSpend / actualLoggedCount).toFixed(2)) : undefined;
  const actualVsEstDelta =
    actualLoggedCount > 0
      ? Number(((totalActualSpend - totalEstForLoggedActuals) / actualLoggedCount).toFixed(2))
      : undefined;

  const chronologicalSeries: HistoryChartPoint[] = [...menus]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-12)
    .map((m) => ({
      id: m.id,
      label: shortWeekLabel(m),
      spend: Number(m.costSummary.totalEstimatedCost.toFixed(2)),
      savings: Number(m.costSummary.totalBogoSavings.toFixed(2)),
      costPerServing: Number(m.costSummary.averageCostPerServing.toFixed(2)),
      couponSavings: Number((m.couponSavings ?? 0).toFixed(2)),
      ...(typeof m.actualReceiptTotal === "number" && Number.isFinite(m.actualReceiptTotal)
        ? { actualSpend: Number(m.actualReceiptTotal.toFixed(2)) }
        : {})
    }));

  const topBogos: TopBogoWinner[] = Array.from(bogoCounts.values())
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 6);

  return {
    weekCount,
    totalEstimatedSpend: Number(totalEstimatedSpend.toFixed(2)),
    totalRegularSpend: Number(totalRegularSpend.toFixed(2)),
    totalBogoSavings: Number(totalBogoSavings.toFixed(2)),
    totalCouponSavings: Number(totalCouponSavings.toFixed(2)),
    totalCombinedSavings: Number(totalCombinedSavings.toFixed(2)),
    savingsPercent,
    avgWeeklySpend: Number((totalEstimatedSpend / weekCount).toFixed(2)),
    avgCostPerServing: Number((totalCostPerServing / weekCount).toFixed(2)),
    actualLoggedCount,
    avgActualSpend,
    actualVsEstDelta,
    underBudgetCount,
    bestSavingsWeek,
    chronologicalSeries,
    topBogos
  };
}

function escapeCsvCell(value: string | number | undefined): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "number") return String(value);
  // Neutralize spreadsheet formula injection characters in text fields.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function formatHistoryCsv(menus: WeeklyMenu[]): string {
  const header = [
    "Saved At",
    "Valid Range",
    "ZIP Code",
    "BOGO Rule",
    "Active Dinners",
    "BOGO Deals",
    "Est. Spend ($)",
    "Regular Price ($)",
    "BOGO Savings ($)",
    "Avg Cost / Serving ($)",
    "Coupons ($)",
    "Actual Receipt ($)"
  ];

  const rows = menus.map((menu) => {
    const activeDinners = menu.days.filter((d) => !d.skipped).length;
    return [
      escapeCsvCell(menu.createdAt),
      escapeCsvCell(menu.validRange ?? ""),
      escapeCsvCell(menu.zipCode ?? ""),
      escapeCsvCell(menu.bogoRule === "half-price-singles" ? "Half-Off 1" : "FL Buy 2"),
      escapeCsvCell(activeDinners),
      escapeCsvCell(menu.estimatedBogoCount),
      escapeCsvCell(menu.costSummary.totalEstimatedCost.toFixed(2)),
      escapeCsvCell(menu.costSummary.totalRegularCost.toFixed(2)),
      escapeCsvCell(menu.costSummary.totalBogoSavings.toFixed(2)),
      escapeCsvCell(menu.costSummary.averageCostPerServing.toFixed(2)),
      escapeCsvCell(
        typeof menu.couponSavings === "number" ? menu.couponSavings.toFixed(2) : ""
      ),
      escapeCsvCell(
        typeof menu.actualReceiptTotal === "number" ? menu.actualReceiptTotal.toFixed(2) : ""
      )
    ].join(",");
  });

  return [header.join(","), ...rows].join("\r\n");
}

export function downloadHistoryCsv(menus: WeeklyMenu[]): void {
  const csv = formatHistoryCsv(menus);
  const datePart = new Date().toISOString().slice(0, 10);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `cheapchef-savings-history-${datePart}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
