import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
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
  Plus,
  Printer,
  RotateCcw,
  Share2,
  ShoppingBag,
  Sparkles,
  SunMedium,
  Trash2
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
}

interface ExportBannerState {
  tone: "info" | "warning";
  message: string;
  showNotesDeepLink?: boolean;
}

interface UnifiedAisleEntry {
  key: string;
  name: string;
  detail: string;
  aisle: ShoppingAisle;
  kind: "bogo" | "filler" | "custom";
  estimatedCost?: number;
  isBogo?: boolean;
  customId?: string;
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
  onAddNonDinnerBogos
}: ShoppingListProps) {
  const [copied, setCopied] = useState(false);
  const [uncheckedOnly, setUncheckedOnly] = useState(false);
  const [shopMode, setShopMode] = useState(false);
  const [hideCheckedInShop, setHideCheckedInShop] = useState(true);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const [exportingNotes, setExportingNotes] = useState(false);
  const [exportBanner, setExportBanner] = useState<ExportBannerState | null>(null);

  const [extraName, setExtraName] = useState("");
  const [extraQty, setExtraQty] = useState("1");
  const [extraAisle, setExtraAisle] = useState<ShoppingAisle>("Other");
  const [extraPrice, setExtraPrice] = useState("");

  // Acquire Screen Wake Lock while Shop Mode is active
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
          wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void>; addEventListener?: (t: string, cb: () => void) => void }> };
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

  const allKeys = useMemo(
    () => [
      ...menu.shoppingList.bogo.map((i) => makeShoppingItemKey(i.kind, i.name)),
      ...menu.shoppingList.filler.map((i) => makeShoppingItemKey(i.kind, i.name)),
      ...menu.shoppingList.pantry.map((i) => makeShoppingItemKey(i.kind, i.name)),
      ...customItems.map((i) => makeShoppingItemKey("custom", i.name))
    ],
    [menu, customItems]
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

    const bogoTotal = sumCost(menu.shoppingList.bogo);
    const bogoSavings = sumSavings(menu.shoppingList.bogo);
    const fillerTotal = sumCost(menu.shoppingList.filler);
    const customTotal = sumCost(customItems);

    const remainingBogo = menu.shoppingList.bogo
      .filter((i) => !checkedKeys[makeShoppingItemKey(i.kind, i.name)])
      .reduce((acc, i) => acc + (i.estimatedCost ?? 0), 0);
    const remainingFiller = menu.shoppingList.filler
      .filter((i) => !checkedKeys[makeShoppingItemKey(i.kind, i.name)])
      .reduce((acc, i) => acc + (i.estimatedCost ?? 0), 0);
    const remainingCustom = customItems
      .filter((i) => !checkedKeys[makeShoppingItemKey("custom", i.name)])
      .reduce((acc, i) => acc + (i.estimatedCost ?? 0), 0);

    return {
      bogoTotal,
      bogoSavings,
      fillerTotal,
      customTotal,
      grandTotal: bogoTotal + fillerTotal + customTotal,
      remaining: remainingBogo + remainingFiller + remainingCustom
    };
  }, [menu, customItems, checkedKeys]);

  const fillerByAisle = useMemo(
    () => groupShoppingByAisle(menu.shoppingList.filler, aisleOrder),
    [menu.shoppingList.filler, aisleOrder]
  );

  const unifiedAisles = useMemo(() => {
    const map = new Map<ShoppingAisle, UnifiedAisleEntry[]>();
    const push = (entry: UnifiedAisleEntry) => {
      const list = map.get(entry.aisle) ?? [];
      list.push(entry);
      map.set(entry.aisle, list);
    };

    for (const item of menu.shoppingList.bogo) {
      push({
        key: makeShoppingItemKey(item.kind, item.name),
        name: item.name,
        detail: [
          item.quantity,
          item.usedInDays.map((d) => d.slice(0, 3)).join(", "),
          item.dealNote
        ]
          .filter(Boolean)
          .join(" · "),
        aisle: item.aisle,
        kind: "bogo",
        estimatedCost: item.estimatedCost,
        isBogo: true
      });
    }
    for (const item of menu.shoppingList.filler) {
      push({
        key: makeShoppingItemKey(item.kind, item.name),
        name: item.name,
        detail: `${item.quantity} · ${item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}`,
        aisle: item.aisle,
        kind: "filler",
        estimatedCost: item.estimatedCost
      });
    }
    for (const item of customItems) {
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
        const visible = hideCheckedInShop
          ? entries.filter((e) => !checkedKeys[e.key])
          : entries;
        return { aisle, allCount: entries.length, items: visible };
      })
      .filter((group) => group.allCount > 0);
  }, [menu, customItems, aisleOrder, hideCheckedInShop, checkedKeys]);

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
    () =>
      typeof navigator !== "undefined" &&
      /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent),
    []
  );

  const canWebShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleAddExtraSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = extraName.trim();
    if (!cleaned) return;
    const parsedPrice = extraPrice.trim() ? Number(extraPrice) : undefined;
    onAddCustomItem({
      name: cleaned,
      quantity: extraQty.trim() || "1",
      aisle: extraAisle,
      estimatedCost:
        parsedPrice !== undefined && Number.isFinite(parsedPrice) && parsedPrice >= 0
          ? parsedPrice
          : undefined
    });
    setExtraName("");
    setExtraQty("1");
    setExtraPrice("");
  };

  const handleCopy = async () => {
    const text = formatForMarkdown(menu, checkedKeys, uncheckedOnly, aisleOrder);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setExportBanner({
      tone: "info",
      message: uncheckedOnly
        ? "Copied unchecked items as a Markdown checklist."
        : "Copied full shopping list as a Markdown checklist."
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportGoogleKeep = async () => {
    const keepText = formatForGoogleKeep(menu, checkedKeys, uncheckedOnly, aisleOrder);
    await navigator.clipboard.writeText(keepText);
    window.open("https://keep.new", "_blank", "noopener,noreferrer");
    setExportBanner({
      tone: "info",
      message:
        "Copied for Google Keep & opened keep.new — 1) Paste (⌘V / Ctrl+V) into the note, then 2) click ⋮ → 'Show checkboxes' (or press L on Keep's home screen for a New List first) to turn every item into an interactive checklist!"
    });
  };

  const handleExportAppleNotes = async () => {
    const title = buildShoppingExportTitle(menu);
    const htmlBody = formatForAppleNotesHtml(menu, checkedKeys, uncheckedOnly, aisleOrder);
    const plainText = formatForAppleNotesText(menu, checkedKeys, uncheckedOnly, aisleOrder);

    if (appleNotesAvailable) {
      setExportingNotes(true);
      try {
        await exportToAppleNotes(title, htmlBody);
        setExportBanner({
          tone: "info",
          message: `Created "${title}" directly in Apple Notes!`
        });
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
      message:
        "Copied formatted shopping list for Apple Notes — open Notes and paste!",
      showNotesDeepLink: isAppleDevice
    });
  };

  const handleNativeShare = async () => {
    if (!canWebShare) return;
    try {
      await navigator.share({
        title: buildShoppingExportTitle(menu),
        text: formatForAppleNotesText(menu, checkedKeys, uncheckedOnly, aisleOrder)
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <div className="stack">
      <div className="card no-print export-card">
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
                Cart est.: <strong>{formatMoney(costStats.grandTotal)}</strong>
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
              {exportingNotes ? (
                <Loader2 size={15} className="spin" />
              ) : (
                <FileText size={15} />
              )}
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
        <div className="shop-aisle-list">
          {unifiedAisles.length === 0 ? (
            <div className="card empty-state">
              <p style={{ margin: 0 }}>No items on the list yet.</p>
            </div>
          ) : (
            unifiedAisles.map((group) => (
              <section key={group.aisle} className="shopping-section shop-aisle-card">
                <h3>
                  <span>{group.aisle}</span>
                  <span className="section-cost-pills">
                    <span className="badge">
                      {group.items.length} left
                    </span>
                    {onChangeAisleOrder && (
                      <span className="aisle-inline-btns no-print">
                        <button
                          type="button"
                          className="icon-btn"
                          disabled={aisleOrder.indexOf(group.aisle) === 0}
                          aria-label={`Move ${group.aisle} earlier`}
                          onClick={() => moveAisle(group.aisle, -1)}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          disabled={aisleOrder.indexOf(group.aisle) === aisleOrder.length - 1}
                          aria-label={`Move ${group.aisle} later`}
                          onClick={() => moveAisle(group.aisle, 1)}
                        >
                          <ArrowDown size={13} />
                        </button>
                      </span>
                    )}
                  </span>
                </h3>
                {group.items.length === 0 ? (
                  <p className="prep-empty-note">All items in {group.aisle} checked off!</p>
                ) : (
                  group.items.map((entry) => {
                    const checked = Boolean(checkedKeys[entry.key]);
                    return (
                      <div
                        key={entry.key}
                        className={`check-row shop-check-row check-row-actionable ${checked ? "checked" : ""}`}
                      >
                        <label className="check-label-main">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleKey(entry.key)}
                          />
                          <div className="check-content">
                            <div className="check-title-row">
                              <span className="check-title">{entry.name}</span>
                              {entry.isBogo && <span className="bogo-tag deal">BOGO</span>}
                              {typeof entry.estimatedCost === "number" && entry.estimatedCost > 0 && (
                                <span className="item-cost-pill">
                                  {formatMoney(entry.estimatedCost)}
                                </span>
                              )}
                            </div>
                            <div className="check-detail">{entry.detail}</div>
                          </div>
                        </label>
                        {entry.kind === "filler" && (
                          <button
                            type="button"
                            className="btn-have-it no-print"
                            onClick={() => onMarkAsPantry(entry.name)}
                          >
                            <PackageCheck size={13} />
                            Have it
                          </button>
                        )}
                        {entry.kind === "custom" && entry.customId && (
                          <button
                            type="button"
                            className="icon-btn no-print"
                            aria-label={`Remove ${entry.name}`}
                            onClick={() => onRemoveCustomItem(entry.customId!)}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </section>
            ))
          )}

          {menu.shoppingList.pantry.length > 0 && (
            <details className="shopping-section shop-pantry-details">
              <summary className="shop-pantry-summary">
                <span>Pantry Check ({menu.shoppingList.pantry.length} staples at home)</span>
              </summary>
              <div style={{ marginTop: 10 }}>
                {menu.shoppingList.pantry.map((item) => {
                  const key = makeShoppingItemKey(item.kind, item.name);
                  const checked = Boolean(checkedKeys[key]);
                  return (
                    <label key={key} className={`check-row shop-check-row ${checked ? "checked" : ""}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleKey(key)}
                      />
                      <div className="check-content">
                        <div className="check-title-row">
                          <span className="check-title">{item.name}</span>
                          {item.dealNote?.toLowerCase().includes("fridge") && (
                            <span className="bogo-tag fridge-tag">Fridge</span>
                          )}
                        </div>
                        <div className="check-detail">
                          {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                          {item.dealNote ? ` · ${item.dealNote}` : ""}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </details>
          )}
        </div>
      ) : (
        <div className="shopping-columns">
          <section className="shopping-section bogo-section">
            <h3>
              <span>Publix BOGO Deals</span>
              <span className="section-cost-pills">
                <span className="badge badge-green">
                  {formatMoney(costStats.bogoTotal)}
                </span>
                <span className="badge">{menu.shoppingList.bogo.length}</span>
              </span>
            </h3>
            <p className="shopping-sub">
              {menu.bogoRule === "half-price-singles"
                ? "Single items ring up 50% off — saves approx. "
                : "Grab 2-for-1 packs — saves approx. "}
              <strong>{formatMoney(costStats.bogoSavings)}</strong> this week.
            </p>
            {menu.shoppingList.bogo.map((item) => {
              const key = makeShoppingItemKey(item.kind, item.name);
              const checked = Boolean(checkedKeys[key]);
              return (
                <label key={key} className={`check-row ${checked ? "checked" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleKey(key)}
                  />
                  <div className="check-content">
                    <div className="check-title-row">
                      <span className="check-title">{item.name}</span>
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
            })}
          </section>

          <section className="shopping-section">
            <h3>
              <span>Filler Items (Non-BOGO)</span>
              <span className="section-cost-pills">
                <span className="badge badge-accent">
                  {formatMoney(costStats.fillerTotal)}
                </span>
                <span className="badge">{menu.shoppingList.filler.length}</span>
              </span>
            </h3>
            <p className="shopping-sub">
              Extra ingredients sorted by aisle. Click &ldquo;Have it&rdquo; if it&apos;s already in your pantry.
            </p>
            {fillerByAisle.length === 0 ? (
              <p style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
                Zero extra filler groceries required!
              </p>
            ) : (
              fillerByAisle.map(([aisle, aisleItems]) => (
                <div key={aisle}>
                  <div className="aisle-heading">{aisle}</div>
                  {aisleItems.map((item) => {
                    const key = makeShoppingItemKey(item.kind, item.name);
                    const checked = Boolean(checkedKeys[key]);
                    return (
                      <div key={key} className={`check-row check-row-actionable ${checked ? "checked" : ""}`}>
                        <label className="check-label-main">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleKey(key)}
                          />
                          <div className="check-content">
                            <div className="check-title-row">
                              <span className="check-title">{item.name}</span>
                              {typeof item.estimatedCost === "number" && item.estimatedCost > 0 && (
                                <span className="item-cost-pill">
                                  {formatMoney(item.estimatedCost)}
                                </span>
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
                <span className="badge">{menu.shoppingList.pantry.length}</span>
              </span>
            </h3>
            <p className="shopping-sub">
              Staples &amp; fridge items already at home — check before heading to Publix.
            </p>
            {menu.shoppingList.pantry.map((item) => {
              const key = makeShoppingItemKey(item.kind, item.name);
              const checked = Boolean(checkedKeys[key]);
              const isFridge = Boolean(item.dealNote?.toLowerCase().includes("fridge"));
              return (
                <label key={key} className={`check-row ${checked ? "checked" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleKey(key)}
                  />
                  <div className="check-content">
                    <div className="check-title-row">
                      <span className="check-title">{item.name}</span>
                      {isFridge && <span className="bogo-tag fridge-tag">Fridge</span>}
                    </div>
                    <div className="check-detail">
                      {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                      {item.dealNote ? ` · ${item.dealNote}` : ""}
                    </div>
                  </div>
                </label>
              );
            })}
          </section>
        </div>
      )}

      <section className="shopping-section extras-section">
        <h3>
          <span>Extras &amp; Non-Dinner Cart</span>
          <span className="section-cost-pills">
            {costStats.customTotal > 0 && (
              <span className="badge">{formatMoney(costStats.customTotal)}</span>
            )}
            <span className="badge">{customItems.length}</span>
          </span>
        </h3>
        <p className="shopping-sub">
          Add household staples, snacks, drinks, or non-dinner Publix BOGO deals so you have one master list.
        </p>

        {selectedNonDinnerBogos.length > 0 && (
          <div className="alert alert-info no-print" style={{ marginTop: 0, marginBottom: 14 }}>
            <div className="alert-content">
              <Sparkles size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                You selected <strong>{selectedNonDinnerBogos.length}</strong> non-dinner BOGO{" "}
                {selectedNonDinnerBogos.length === 1 ? "deal" : "deals"} (
                {selectedNonDinnerBogos.slice(0, 3).map((i) => i.name).join(", ")}
                {selectedNonDinnerBogos.length > 3 ? "…" : ""}).
              </span>
            </div>
            <div className="alert-actions">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => onAddNonDinnerBogos(selectedNonDinnerBogos)}
              >
                <Plus size={14} />
                Add {selectedNonDinnerBogos.length} Selected Non-Dinner BOGOs
              </button>
            </div>
          </div>
        )}

        <form className="extras-add-form no-print" onSubmit={handleAddExtraSubmit}>
          <input
            type="text"
            className="input"
            placeholder="Item name (e.g., Whole Milk, Paper Towels)"
            value={extraName}
            onChange={(e) => setExtraName(e.target.value)}
            aria-label="Extra shopping item name"
          />
          <input
            type="text"
            className="input extras-qty-input"
            placeholder="Qty"
            value={extraQty}
            onChange={(e) => setExtraQty(e.target.value)}
            aria-label="Extra shopping item quantity"
          />
          <select
            className="select"
            value={extraAisle}
            onChange={(e) => setExtraAisle(e.target.value as ShoppingAisle)}
            aria-label="Extra shopping item aisle"
          >
            {AISLE_ORDER.map((aisle) => (
              <option key={aisle} value={aisle}>
                {aisle}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            step="0.01"
            className="input inline-price-input"
            placeholder="Est. $"
            value={extraPrice}
            onChange={(e) => setExtraPrice(e.target.value)}
            aria-label="Optional estimated price in dollars"
          />
          <button
            type="submit"
            className="btn btn-sm btn-primary"
            disabled={!extraName.trim()}
          >
            <Plus size={14} />
            Add Item
          </button>
        </form>

        {customItems.length > 0 && (
          <div className="extras-list">
            {customItems.map((item) => {
              const key = makeShoppingItemKey("custom", item.name);
              const checked = Boolean(checkedKeys[key]);
              return (
                <div key={item.id} className={`check-row check-row-actionable ${checked ? "checked" : ""}`}>
                  <label className="check-label-main">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleKey(key)}
                    />
                    <div className="check-content">
                      <div className="check-title-row">
                        <span className="check-title">{item.name}</span>
                        {item.isBogo && <span className="bogo-tag deal">BOGO</span>}
                        {typeof item.estimatedCost === "number" && item.estimatedCost > 0 && (
                          <span className="item-cost-pill">{formatMoney(item.estimatedCost)}</span>
                        )}
                      </div>
                      <div className="check-detail">
                        {item.quantity} · {item.aisle}
                        {item.dealNote ? ` · ${item.dealNote}` : ""}
                      </div>
                    </div>
                  </label>
                  <button
                    type="button"
                    className="icon-btn no-print"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => onRemoveCustomItem(item.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
