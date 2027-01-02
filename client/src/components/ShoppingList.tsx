import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  ExternalLink,
  EyeOff,
  FileText,
  ListChecks,
  Loader2,
  PackageCheck,
  Printer,
  Receipt,
  RotateCcw,
  Share2,
  ShoppingBag,
  SunMedium
} from "lucide-react";
import type {
  BogoItem,
  CustomShoppingItem,
  ShoppingAisle,
  WeeklyMenu
} from "../../../shared/types";
import { AISLE_ORDER } from "../../../server/services/menuEditorService";
import { exportToAppleNotes } from "../api";
import {
  buildShoppingExportTitle,
  formatForAppleNotesHtml,
  formatForAppleNotesText,
  formatForGoogleKeep,
  formatForMarkdown,
  groupShoppingByAisle,
  makeShoppingItemKey
} from "../utils/shoppingExport";
import {
  isLateFreshItem,
  itemMatchesTrip,
  type ShoppingTripFilter
} from "../utils/shoppingTrip";
import { ShopModeView, type UnifiedAisleEntry, type UnifiedAisleGroup } from "./ShopModeView";
import { ShoppingExtrasSection } from "./ShoppingExtrasSection";

interface ShoppingListProps {
  menu: WeeklyMenu;
  checkedKeys: Record<string, boolean>;
  appleNotesAvailable?: boolean;
  selectedNonDinnerBogos: BogoItem[];
  aisleOrder?: ShoppingAisle[];
  onChangeAisleOrder?: (next: ShoppingAisle[]) => void;
  onResetAisleOrder?: () => void;
  onToggleKey: (key: string) => void;
  onClearChecks: () => void;
  onMarkAsPantry: (ingredientName: string) => void;
  onAddCustomItem: (item: Omit<CustomShoppingItem, "id">) => void;
  onRemoveCustomItem: (id: string) => void;
  onAddNonDinnerBogos: (items: BogoItem[]) => void;
  onUpdateCheckoutMetrics?: (couponSavings?: number, actualReceiptTotal?: number) => void;
}

interface ExportBannerState {
  tone: "info" | "warning";
  message: string;
  showNotesDeepLink?: boolean;
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

async function copyRichOrPlain(html: string, plainText: string): Promise<void> {
  if (
    typeof ClipboardItem !== "undefined" &&
    typeof navigator.clipboard?.write === "function"
  ) {
    try {
      const item = new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plainText], { type: "text/plain" })
      });
      await navigator.clipboard.write([item]);
      return;
    } catch {
      // Fallback to plain text below
    }
  }
  await navigator.clipboard.writeText(plainText);
}

export function ShoppingList({
  menu,
  checkedKeys,
  appleNotesAvailable = false,
  selectedNonDinnerBogos,
  aisleOrder = AISLE_ORDER,
  onChangeAisleOrder,
  onResetAisleOrder,
  onToggleKey,
  onClearChecks,
  onMarkAsPantry,
  onAddCustomItem,
  onRemoveCustomItem,
  onAddNonDinnerBogos,
  onUpdateCheckoutMetrics
}: ShoppingListProps) {
  const [copied, setCopied] = useState(false);
  const [uncheckedOnly, setUncheckedOnly] = useState(false);
  const [tripFilter, setTripFilter] = useState<ShoppingTripFilter>("all");
  const [shopMode, setShopMode] = useState(false);
  const [hideCheckedInShop, setHideCheckedInShop] = useState(true);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const [exportingNotes, setExportingNotes] = useState(false);
  const [exportBanner, setExportBanner] = useState<ExportBannerState | null>(null);

  useEffect(() => {
    if (!shopMode) {
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
      setWakeLockActive(false);
      return;
    }

    let cancelled = false;
    const acquireLock = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: {
            request: (type: "screen") => Promise<{
              release: () => Promise<void>;
              addEventListener?: (t: string, cb: () => void) => void;
            }>;
          };
        };
        if (!nav.wakeLock) return;
        const sentinel = await nav.wakeLock.request("screen");
        if (cancelled) {
          await sentinel.release().catch(() => {});
          return;
        }
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener?.("release", () => {
          if (!cancelled) setWakeLockActive(false);
        });
      } catch {
        if (!cancelled) setWakeLockActive(false);
      }
    };

    acquireLock();
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && shopMode && !wakeLockRef.current) {
        acquireLock();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibility);
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
      setWakeLockActive(false);
    };
  }, [shopMode]);

  const customItems = menu.shoppingList.custom ?? [];

  const tripCounts = useMemo(() => {
    const countFor = (trip: ShoppingTripFilter) =>
      menu.shoppingList.bogo.filter((i) => itemMatchesTrip(i.usedInDays, trip)).length +
      menu.shoppingList.filler.filter((i) => itemMatchesTrip(i.usedInDays, trip)).length +
      menu.shoppingList.pantry.filter((i) => itemMatchesTrip(i.usedInDays, trip)).length +
      (trip === "late" ? 0 : customItems.length);
    return { all: countFor("all"), early: countFor("early"), late: countFor("late") };
  }, [menu, customItems]);

  const visibleBogo = useMemo(
    () => menu.shoppingList.bogo.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    [menu.shoppingList.bogo, tripFilter]
  );
  const visibleFiller = useMemo(
    () => menu.shoppingList.filler.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    [menu.shoppingList.filler, tripFilter]
  );
  const visiblePantry = useMemo(
    () => menu.shoppingList.pantry.filter((i) => itemMatchesTrip(i.usedInDays, tripFilter)),
    [menu.shoppingList.pantry, tripFilter]
  );
  const visibleCustom = useMemo(
    () => (tripFilter === "late" ? [] : customItems),
    [customItems, tripFilter]
  );

  const allKeys = useMemo(
    () => [
      ...visibleBogo.map((i) => makeShoppingItemKey(i.kind, i.name)),
      ...visibleFiller.map((i) => makeShoppingItemKey(i.kind, i.name)),
      ...visiblePantry.map((i) => makeShoppingItemKey(i.kind, i.name)),
      ...visibleCustom.map((i) => makeShoppingItemKey("custom", i.name))
    ],
    [visibleBogo, visibleFiller, visiblePantry, visibleCustom]
  );

  const checkedCount = useMemo(
    () => allKeys.filter((k) => Boolean(checkedKeys[k])).length,
    [allKeys, checkedKeys]
  );

  const costStats = useMemo(() => {
    const sumCost = (items: Array<{ estimatedCost?: number }>) =>
      items.reduce((acc, i) => acc + (i.estimatedCost ?? 0), 0);
    const sumSavings = (items: Array<{ bogoSavings?: number }>) =>
      items.reduce((acc, i) => acc + (i.bogoSavings ?? 0), 0);

    const bogoTotal = sumCost(visibleBogo);
    const bogoSavings = sumSavings(visibleBogo);
    const fillerTotal = sumCost(visibleFiller);
    const customTotal = sumCost(visibleCustom);
    const fullWeekTotal =
      sumCost(menu.shoppingList.bogo) +
      sumCost(menu.shoppingList.filler) +
      sumCost(customItems);

    const remainingBogo = visibleBogo
      .filter((i) => !checkedKeys[makeShoppingItemKey(i.kind, i.name)])
      .reduce((acc, i) => acc + (i.estimatedCost ?? 0), 0);
    const remainingFiller = visibleFiller
      .filter((i) => !checkedKeys[makeShoppingItemKey(i.kind, i.name)])
      .reduce((acc, i) => acc + (i.estimatedCost ?? 0), 0);
    const remainingCustom = visibleCustom
      .filter((i) => !checkedKeys[makeShoppingItemKey("custom", i.name)])
      .reduce((acc, i) => acc + (i.estimatedCost ?? 0), 0);

    return {
      bogoTotal,
      bogoSavings,
      fillerTotal,
      customTotal,
      fullWeekTotal,
      grandTotal: bogoTotal + fillerTotal + customTotal,
      remaining: remainingBogo + remainingFiller + remainingCustom
    };
  }, [menu, customItems, visibleBogo, visibleFiller, visibleCustom, checkedKeys]);

  const fillerByAisle = useMemo(
    () => groupShoppingByAisle(visibleFiller, aisleOrder),
    [visibleFiller, aisleOrder]
  );

  const unifiedAisles = useMemo<UnifiedAisleGroup[]>(() => {
    const map = new Map<ShoppingAisle, UnifiedAisleEntry[]>();
    const push = (entry: UnifiedAisleEntry) => {
      const list = map.get(entry.aisle) ?? [];
      list.push(entry);
      map.set(entry.aisle, list);
    };

    for (const item of visibleBogo) {
      push({
        key: makeShoppingItemKey(item.kind, item.name),
        name: item.name,
        detail: [item.quantity, item.usedInDays.map((d) => d.slice(0, 3)).join(", "), item.dealNote]
          .filter(Boolean)
          .join(" · "),
        aisle: item.aisle,
        kind: "bogo",
        estimatedCost: item.estimatedCost,
        isBogo: true,
        isLateFresh: isLateFreshItem(item)
      });
    }
    for (const item of visibleFiller) {
      push({
        key: makeShoppingItemKey(item.kind, item.name),
        name: item.name,
        detail: `${item.quantity} · ${item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}`,
        aisle: item.aisle,
        kind: "filler",
        estimatedCost: item.estimatedCost,
        isLateFresh: isLateFreshItem(item)
      });
    }
    for (const item of visibleCustom) {
      push({
        key: makeShoppingItemKey("custom", item.name),
        name: item.name,
        detail: [item.quantity, item.dealNote].filter(Boolean).join(" · "),
        aisle: item.aisle,
        kind: "custom",
        estimatedCost: item.estimatedCost,
        isBogo: item.isBogo,
        customId: item.id
      });
    }

    return aisleOrder
      .map((aisle) => {
        const entries = map.get(aisle) ?? [];
        const doneCount = entries.filter((e) => Boolean(checkedKeys[e.key])).length;
        const visible = hideCheckedInShop ? entries.filter((e) => !checkedKeys[e.key]) : entries;
        return { aisle, allCount: entries.length, doneCount, items: visible };
      })
      .filter((group) => group.allCount > 0);
  }, [visibleBogo, visibleFiller, visibleCustom, aisleOrder, hideCheckedInShop, checkedKeys]);

  const moveAisle = (aisle: ShoppingAisle, delta: -1 | 1) => {
    if (!onChangeAisleOrder) return;
    const idx = aisleOrder.indexOf(aisle);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= aisleOrder.length) return;
    const next = [...aisleOrder];
    const [moved] = next.splice(idx, 1);
    next.splice(nextIdx, 0, moved);
    onChangeAisleOrder(next);
  };

  const isAppleDevice = useMemo(
    () => typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent),
    []
  );

  const canWebShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleCopy = async () => {
    const text = formatForMarkdown(menu, checkedKeys, uncheckedOnly, aisleOrder, tripFilter);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setExportBanner({
      tone: "info",
      message: uncheckedOnly
        ? "Copied unchecked items as a Markdown checklist."
        : "Copied shopping list as a Markdown checklist."
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportGoogleKeep = async () => {
    const keepText = formatForGoogleKeep(menu, checkedKeys, uncheckedOnly, aisleOrder, tripFilter);
    await navigator.clipboard.writeText(keepText);
    window.open("https://keep.new", "_blank", "noopener,noreferrer");
    setExportBanner({
      tone: "info",
      message:
        "Copied for Google Keep & opened keep.new — 1) Paste (⌘V / Ctrl+V) into the note, then 2) click ⋮ → 'Show checkboxes' (or press L on Keep's home screen for a New List first) to turn every item into an interactive checklist!"
    });
  };

  const handleExportAppleNotes = async () => {
    const title = buildShoppingExportTitle(menu, tripFilter);
    const htmlBody = formatForAppleNotesHtml(menu, checkedKeys, uncheckedOnly, aisleOrder, tripFilter);
    const plainText = formatForAppleNotesText(menu, checkedKeys, uncheckedOnly, aisleOrder, tripFilter);

    if (appleNotesAvailable) {
      setExportingNotes(true);
      try {
        await exportToAppleNotes(title, htmlBody);
        setExportBanner({ tone: "info", message: `Created "${title}" directly in Apple Notes!` });
        return;
      } catch (error) {
        await copyRichOrPlain(htmlBody, plainText);
        const reason =
          error instanceof Error ? error.message : "Automation permission unavailable";
        setExportBanner({
          tone: "warning",
          message: `Couldn't open Apple Notes directly (${reason}) — copied formatted list to clipboard instead. Open Apple Notes and paste (⌘V)!`,
          showNotesDeepLink: isAppleDevice
        });
        return;
      } finally {
        setExportingNotes(false);
      }
    }

    await copyRichOrPlain(htmlBody, plainText);
    setExportBanner({
      tone: "info",
      message: "Copied formatted shopping list for Apple Notes — open Notes and paste!",
      showNotesDeepLink: isAppleDevice
    });
  };

  const handleNativeShare = async () => {
    if (!canWebShare) return;
    try {
      await navigator.share({
        title: buildShoppingExportTitle(menu, tripFilter),
        text: formatForAppleNotesText(menu, checkedKeys, uncheckedOnly, aisleOrder, tripFilter)
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <div className="stack">
      <div className="card no-print export-card">
        <div className="trip-filter-bar" role="group" aria-label="Split shopping list by trip">
          <div className="segmented">
            <button
              type="button"
              className={tripFilter === "all" ? "active" : ""}
              aria-pressed={tripFilter === "all"}
              onClick={() => setTripFilter("all")}
            >
              All Week ({tripCounts.all})
            </button>
            <button
              type="button"
              className={tripFilter === "early" ? "active" : ""}
              aria-pressed={tripFilter === "early"}
              onClick={() => setTripFilter("early")}
            >
              Trip 1: Mon–Wed ({tripCounts.early})
            </button>
            <button
              type="button"
              className={tripFilter === "late" ? "active" : ""}
              aria-pressed={tripFilter === "late"}
              onClick={() => setTripFilter("late")}
            >
              Trip 2: Thu–Sun ({tripCounts.late})
            </button>
          </div>
          {tripFilter !== "all" && (
            <span className="check-detail">
              {tripFilter === "late"
                ? "Includes fresh items needed Thu–Sun"
                : "Covers Mon–Wed dinners + extras"}
            </span>
          )}
        </div>

        <div className="export-toolbar-top">
          <div className="cart-summary-col">
            <div className="cart-summary-line">
              <strong>
                {checkedCount} of {allKeys.length} items checked
              </strong>
              <span className="badge badge-green">
                Remaining in cart: <strong>{formatMoney(costStats.remaining)}</strong>
              </span>
              <span className="badge">
                {tripFilter === "all" ? "Cart est.:" : "Trip est.:"}{" "}
                <strong>{formatMoney(costStats.grandTotal)}</strong>
              </span>
            </div>
            <progress
              className="cart-progress"
              max={Math.max(1, allKeys.length)}
              value={checkedCount}
              aria-label="Shopping list completion"
            />
            <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
              Toggle Shop Mode in the store for large tap targets &amp; aisle walk ordering, or export before heading to Publix.
            </div>
          </div>

          <div className="export-toolbar">
            <button
              type="button"
              className={`btn btn-sm ${shopMode ? "btn-primary" : ""}`}
              aria-pressed={shopMode}
              onClick={() => setShopMode((prev) => !prev)}
            >
              <ShoppingBag size={15} />
              {shopMode ? "Exit Shop Mode" : "Shop Mode"}
            </button>
            {onChangeAisleOrder && (
              <button
                type="button"
                className={`btn btn-sm ${reorderOpen ? "btn-locked-active" : ""}`}
                aria-expanded={reorderOpen}
                onClick={() => setReorderOpen((prev) => !prev)}
              >
                <ArrowUpDown size={15} />
                Aisle Order
              </button>
            )}
            {checkedCount > 0 && (
              <button
                type="button"
                className={`chip-btn ${uncheckedOnly ? "active" : ""}`}
                onClick={() => setUncheckedOnly((prev) => !prev)}
                title="Export or copy only items not yet checked off"
              >
                Unchecked only
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm btn-keep"
              onClick={handleExportGoogleKeep}
              title="Copy checklist with bold section headings and open a new Google Keep list"
            >
              <ListChecks size={15} />
              Google Keep
              <ExternalLink size={12} />
            </button>
            <button
              type="button"
              className="btn btn-sm btn-apple"
              disabled={exportingNotes}
              onClick={handleExportAppleNotes}
              title={
                appleNotesAvailable
                  ? "Create note directly in Apple Notes"
                  : "Copy formatted shopping list for Apple Notes"
              }
            >
              {exportingNotes ? <Loader2 size={15} className="spin" /> : <FileText size={15} />}
              {exportingNotes ? "Saving..." : "Apple Notes"}
            </button>
            {canWebShare && (
              <button type="button" className="btn btn-sm" onClick={handleNativeShare}>
                <Share2 size={15} />
                Share
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={handleCopy}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? "Copied!" : "Copy List"}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => window.print()}>
              <Printer size={15} />
              Print
            </button>
            {checkedCount > 0 && (
              <button type="button" className="btn btn-sm" onClick={onClearChecks}>
                <RotateCcw size={15} />
                Clear Checks
              </button>
            )}
          </div>
        </div>

        {onUpdateCheckoutMetrics && (() => {
          const couponVal = menu.couponSavings;
          const actualVal = menu.actualReceiptTotal;
          const netEst = Math.max(0, costStats.fullWeekTotal - (couponVal ?? 0));
          const diff =
            typeof actualVal === "number" ? Number((actualVal - netEst).toFixed(2)) : null;

          const parseOptionalAmount = (raw: string): number | undefined => {
            const trimmed = raw.trim();
            if (!trimmed) return undefined;
            const num = Number(trimmed);
            if (!Number.isFinite(num) || num < 0 || num > 2000) return undefined;
            return Number(num.toFixed(2));
          };

          return (
            <div className="checkout-bar no-print" role="region" aria-label="Publix checkout and coupons">
              <label className="checkout-field">
                <span>
                  <Receipt size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                  Digital Coupons ($)
                </span>
                <input
                  type="number"
                  name="couponSavings"
                  min="0"
                  max="500"
                  step="0.25"
                  className="input input-compact checkout-input"
                  placeholder="0.00"
                  aria-label="Publix digital coupons savings in dollars"
                  value={couponVal ?? ""}
                  onChange={(e) =>
                    onUpdateCheckoutMetrics(parseOptionalAmount(e.target.value), actualVal)
                  }
                />
              </label>
              <label className="checkout-field">
                <span>Actual Receipt ($)</span>
                <input
                  type="number"
                  name="actualReceiptTotal"
                  min="0"
                  max="2000"
                  step="0.01"
                  className="input input-compact checkout-input"
                  placeholder="0.00"
                  aria-label="Actual Publix receipt total in dollars"
                  value={actualVal ?? ""}
                  onChange={(e) =>
                    onUpdateCheckoutMetrics(couponVal, parseOptionalAmount(e.target.value))
                  }
                />
              </label>
              {(couponVal ?? 0) > 0 && (
                <span className="badge badge-green">
                  Net est.: <strong>{formatMoney(netEst)}</strong>
                </span>
              )}
              {diff !== null && (
                <span className={`badge ${diff <= 0 ? "badge-green" : "badge-accent"}`}>
                  {diff <= 0
                    ? `${formatMoney(Math.abs(diff))} under est.`
                    : `${formatMoney(diff)} over est.`}
                </span>
              )}
            </div>
          );
        })()}

        {shopMode && (
          <div className="shop-mode-bar" role="region" aria-label="In-store Shop Mode controls">
            <div className="shop-mode-meta">
              <span className="badge badge-green">
                <ShoppingBag size={13} />
                Aisle Walk Active
              </span>
              {wakeLockActive && (
                <span className="badge">
                  <SunMedium size={13} />
                  Screen Awake
                </span>
              )}
            </div>
            <div className="shop-mode-actions">
              <button
                type="button"
                className={`chip-btn ${hideCheckedInShop ? "active" : ""}`}
                aria-pressed={hideCheckedInShop}
                onClick={() => setHideCheckedInShop((prev) => !prev)}
              >
                <EyeOff size={13} style={{ marginRight: 4, verticalAlign: "-2px" }} />
                {hideCheckedInShop ? "Hide Checked: On" : "Hide Checked: Off"}
              </button>
            </div>
          </div>
        )}

        {reorderOpen && onChangeAisleOrder && (
          <div className="aisle-reorder-panel">
            <div className="aisle-reorder-head">
              <div>
                <strong>Match Your Publix Store Layout</strong>
                <div className="check-detail">
                  Used in Shop Mode, Filler Items, and Google Keep / Apple Notes / Markdown exports.
                </div>
              </div>
              {onResetAisleOrder && (
                <button type="button" className="btn btn-sm" onClick={onResetAisleOrder}>
                  <RotateCcw size={13} />
                  Reset Order
                </button>
              )}
            </div>
            <ol className="aisle-reorder-list">
              {aisleOrder.map((aisle, idx) => (
                <li key={aisle} className="aisle-reorder-item">
                  <span>
                    <strong>{idx + 1}.</strong> {aisle}
                  </span>
                  <div className="aisle-move-btns">
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={idx === 0}
                      aria-label={`Move ${aisle} earlier`}
                      onClick={() => moveAisle(aisle, -1)}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={idx === aisleOrder.length - 1}
                      aria-label={`Move ${aisle} later`}
                      onClick={() => moveAisle(aisle, 1)}
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {exportBanner && (
          <div
            className={`alert ${exportBanner.tone === "warning" ? "alert-warning" : "alert-info"} export-banner`}
            role="status"
          >
            <div className="alert-content">
              <span>{exportBanner.message}</span>
            </div>
            {exportBanner.showNotesDeepLink && (
              <div className="alert-actions">
                <a className="btn btn-sm" href="mobilenotes://">
                  Open Notes
                </a>
              </div>
            )}
          </div>
        )}
      </div>

      {shopMode ? (
        <ShopModeView
          menu={menu}
          unifiedAisles={unifiedAisles}
          checkedKeys={checkedKeys}
          aisleOrder={aisleOrder}
          onToggleKey={onToggleKey}
          onMarkAsPantry={onMarkAsPantry}
          onRemoveCustomItem={onRemoveCustomItem}
          onMoveAisle={onChangeAisleOrder ? moveAisle : undefined}
        />
      ) : (
        <div className="shopping-columns">
          <section className="shopping-section bogo-section">
            <h3>
              <span>Publix BOGO Deals</span>
              <span className="section-cost-pills">
                <span className="badge badge-green">{formatMoney(costStats.bogoTotal)}</span>
                <span className="badge">{visibleBogo.length}</span>
              </span>
            </h3>
            <p className="shopping-sub">
              {menu.bogoRule === "half-price-singles"
                ? "Single items ring up 50% off — saves approx. "
                : "Grab 2-for-1 packs — saves approx. "}
              <strong>{formatMoney(costStats.bogoSavings)}</strong>{" "}
              {tripFilter === "all" ? "this week." : "for this trip."}
            </p>
            {visibleBogo.length === 0 ? (
              <p style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
                No BOGO items scheduled for this trip.
              </p>
            ) : (
              visibleBogo.map((item) => {
                const key = makeShoppingItemKey(item.kind, item.name);
                const checked = Boolean(checkedKeys[key]);
                const lateFresh = tripFilter === "all" && isLateFreshItem(item);
                return (
                  <label key={key} className={`check-row ${checked ? "checked" : ""}`}>
                    <input type="checkbox" checked={checked} onChange={() => onToggleKey(key)} />
                    <div className="check-content">
                      <div className="check-title-row">
                        <span className="check-title">{item.name}</span>
                        {lateFresh && <span className="late-fresh-tag">Thu–Sun fresh</span>}
                        {typeof item.estimatedCost === "number" && item.estimatedCost > 0 && (
                          <span className="item-cost-pill">{formatMoney(item.estimatedCost)}</span>
                        )}
                      </div>
                      <div className="check-detail">
                        {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                        {item.dealNote ? ` · ${item.dealNote}` : ""}
                      </div>
                    </div>
                  </label>
                );
              })
            )}
          </section>

          <section className="shopping-section">
            <h3>
              <span>Filler Items (Non-BOGO)</span>
              <span className="section-cost-pills">
                <span className="badge badge-accent">{formatMoney(costStats.fillerTotal)}</span>
                <span className="badge">{visibleFiller.length}</span>
              </span>
            </h3>
            <p className="shopping-sub">
              Extra ingredients sorted by aisle. Click &ldquo;Have it&rdquo; if it&apos;s already in your pantry.
            </p>
            {fillerByAisle.length === 0 ? (
              <p style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
                {tripFilter === "all"
                  ? "Zero extra filler groceries required!"
                  : "No filler items needed for this trip."}
              </p>
            ) : (
              fillerByAisle.map(([aisle, aisleItems]) => (
                <div key={aisle}>
                  <div className="aisle-heading">{aisle}</div>
                  {aisleItems.map((item) => {
                    const key = makeShoppingItemKey(item.kind, item.name);
                    const checked = Boolean(checkedKeys[key]);
                    const lateFresh = tripFilter === "all" && isLateFreshItem(item);
                    return (
                      <div key={key} className={`check-row check-row-actionable ${checked ? "checked" : ""}`}>
                        <label className="check-label-main">
                          <input type="checkbox" checked={checked} onChange={() => onToggleKey(key)} />
                          <div className="check-content">
                            <div className="check-title-row">
                              <span className="check-title">{item.name}</span>
                              {lateFresh && <span className="late-fresh-tag">Thu–Sun fresh</span>}
                              {typeof item.estimatedCost === "number" && item.estimatedCost > 0 && (
                                <span className="item-cost-pill">{formatMoney(item.estimatedCost)}</span>
                              )}
                            </div>
                            <div className="check-detail">
                              {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                            </div>
                          </div>
                        </label>
                        <button
                          type="button"
                          className="btn-have-it no-print"
                          title="Move to Pantry Check & save to My Pantry Staples"
                          onClick={() => onMarkAsPantry(item.name)}
                        >
                          <PackageCheck size={12} />
                          Have it
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </section>

          <section className="shopping-section">
            <h3>
              <span>Pantry &amp; Fridge Check</span>
              <span className="section-cost-pills">
                <span className="badge">$0.00</span>
                <span className="badge">{visiblePantry.length}</span>
              </span>
            </h3>
            <p className="shopping-sub">
              Staples &amp; fridge items already at home — check before heading to Publix.
            </p>
            {visiblePantry.length === 0 ? (
              <p style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
                No pantry checks needed for this trip.
              </p>
            ) : (
              visiblePantry.map((item) => {
                const key = makeShoppingItemKey(item.kind, item.name);
                const checked = Boolean(checkedKeys[key]);
                const isFridge = Boolean(item.dealNote?.toLowerCase().includes("fridge"));
                const lateFresh = tripFilter === "all" && isLateFreshItem(item);
                return (
                  <label key={key} className={`check-row ${checked ? "checked" : ""}`}>
                    <input type="checkbox" checked={checked} onChange={() => onToggleKey(key)} />
                    <div className="check-content">
                      <div className="check-title-row">
                        <span className="check-title">{item.name}</span>
                        {isFridge && <span className="bogo-tag fridge-tag">Fridge</span>}
                        {lateFresh && <span className="late-fresh-tag">Thu–Sun fresh</span>}
                      </div>
                      <div className="check-detail">
                        {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                        {item.dealNote ? ` · ${item.dealNote}` : ""}
                      </div>
                    </div>
                  </label>
                );
              })
            )}
          </section>
        </div>
      )}

      <ShoppingExtrasSection
        customItems={visibleCustom}
        customTotal={costStats.customTotal}
        selectedNonDinnerBogos={selectedNonDinnerBogos}
        checkedKeys={checkedKeys}
        onToggleKey={onToggleKey}
        onAddCustomItem={onAddCustomItem}
        onRemoveCustomItem={onRemoveCustomItem}
        onAddNonDinnerBogos={onAddNonDinnerBogos}
      />
    </div>
  );
}
