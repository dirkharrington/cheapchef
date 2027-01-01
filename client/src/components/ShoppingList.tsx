import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  ListChecks,
  Loader2,
  PackageCheck,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  Sparkles,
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
  onToggleKey,
  onClearChecks,
  onMarkAsPantry,
  onAddCustomItem,
  onRemoveCustomItem,
  onAddNonDinnerBogos
}: ShoppingListProps) {
  const [copied, setCopied] = useState(false);
  const [uncheckedOnly, setUncheckedOnly] = useState(false);
  const [exportingNotes, setExportingNotes] = useState(false);
  const [exportBanner, setExportBanner] = useState<ExportBannerState | null>(null);

  const [extraName, setExtraName] = useState("");
  const [extraQty, setExtraQty] = useState("1");
  const [extraAisle, setExtraAisle] = useState<ShoppingAisle>("Other");
  const [extraPrice, setExtraPrice] = useState("");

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
    () => groupShoppingByAisle(menu.shoppingList.filler),
    [menu.shoppingList.filler]
  );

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
    const text = formatForMarkdown(menu, checkedKeys, uncheckedOnly);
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
    const keepText = formatForGoogleKeep(menu, checkedKeys, uncheckedOnly);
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
    const htmlBody = formatForAppleNotesHtml(menu, checkedKeys, uncheckedOnly);
    const plainText = formatForAppleNotesText(menu, checkedKeys, uncheckedOnly);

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
        text: formatForAppleNotesText(menu, checkedKeys, uncheckedOnly)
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
              Export to Google Keep, Apple Notes, clipboard, or print before heading to Publix.
            </div>
          </div>

          <div className="export-toolbar">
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
            Grab 2-for-1 packs — saves approx.{" "}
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
            <span>Pantry Check</span>
            <span className="section-cost-pills">
              <span className="badge">$0.00</span>
              <span className="badge">{menu.shoppingList.pantry.length}</span>
            </span>
          </h3>
          <p className="shopping-sub">
            Staples you likely already have — check before heading to Publix.
          </p>
          {menu.shoppingList.pantry.map((item) => {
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
                  <div className="check-title">{item.name}</div>
                  <div className="check-detail">
                    {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                  </div>
                </div>
              </label>
            );
          })}
        </section>
      </div>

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
