import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  ListChecks,
  Loader2,
  Printer,
  RotateCcw,
  Share2
} from "lucide-react";
import type { WeeklyMenu } from "../../../shared/types";
import { exportToAppleNotes } from "../api";
import {
  buildShoppingExportTitle,
  formatForAppleNotesHtml,
  formatForAppleNotesText,
  formatForGoogleKeep,
  formatForGoogleKeepHtml,
  formatForMarkdown,
  groupShoppingByAisle,
  makeShoppingItemKey
} from "../utils/shoppingExport";

interface ShoppingListProps {
  menu: WeeklyMenu;
  checkedKeys: Record<string, boolean>;
  appleNotesAvailable?: boolean;
  onToggleKey: (key: string) => void;
  onClearChecks: () => void;
}

interface ExportBannerState {
  tone: "info" | "warning";
  message: string;
  showNotesDeepLink?: boolean;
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
  onToggleKey,
  onClearChecks
}: ShoppingListProps) {
  const [copied, setCopied] = useState(false);
  const [uncheckedOnly, setUncheckedOnly] = useState(false);
  const [exportingNotes, setExportingNotes] = useState(false);
  const [exportBanner, setExportBanner] = useState<ExportBannerState | null>(null);

  const allItems = useMemo(
    () => [
      ...menu.shoppingList.bogo,
      ...menu.shoppingList.filler,
      ...menu.shoppingList.pantry
    ],
    [menu]
  );

  const checkedCount = useMemo(
    () =>
      allItems.filter((item) => checkedKeys[makeShoppingItemKey(item.kind, item.name)]).length,
    [allItems, checkedKeys]
  );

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
    const keepHtml = formatForGoogleKeepHtml(menu, checkedKeys, uncheckedOnly);
    const keepText = formatForGoogleKeep(menu, checkedKeys, uncheckedOnly);
    await copyRichOrPlain(keepHtml, keepText);
    window.open("https://keep.google.com/#NOTE", "_blank", "noopener,noreferrer");
    setExportBanner({
      tone: "info",
      message:
        "Copied bulleted list with bold section headings for Google Keep & opened keep.google.com — paste (⌘V / Ctrl+V) into your new note!"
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
          <div>
            <strong>
              {checkedCount} of {allItems.length} items checked
            </strong>
            <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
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
              title="Copy bulleted list with bold section headings and open Google Keep"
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
            <span className="badge badge-green">{menu.shoppingList.bogo.length}</span>
          </h3>
          <p className="shopping-sub">
            Grab 2-for-1 packs — meals are planned to use them efficiently.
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
                <div>
                  <div className="check-title">{item.name}</div>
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
            <span className="badge badge-accent">{menu.shoppingList.filler.length}</span>
          </h3>
          <p className="shopping-sub">
            Extra ingredients needed to round out the week&apos;s dinners, sorted by aisle.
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
                    <label key={key} className={`check-row ${checked ? "checked" : ""}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleKey(key)}
                      />
                      <div>
                        <div className="check-title">{item.name}</div>
                        <div className="check-detail">
                          {item.quantity} · {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            ))
          )}
        </section>

        <section className="shopping-section">
          <h3>
            <span>Pantry Check</span>
            <span className="badge">{menu.shoppingList.pantry.length}</span>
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
                <div>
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
    </div>
  );
}
