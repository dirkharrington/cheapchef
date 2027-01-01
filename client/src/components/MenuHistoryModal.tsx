import { useEffect, useRef } from "react";
import { History, Trash2, X } from "lucide-react";
import type { WeeklyMenu } from "../../../shared/types";

interface MenuHistoryModalProps {
  open: boolean;
  history: WeeklyMenu[];
  currentMenuId?: string;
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

export function MenuHistoryModal({
  open,
  history,
  currentMenuId,
  onLoad,
  onDelete,
  onClose
}: MenuHistoryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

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

  return (
    <dialog
      ref={dialogRef}
      className="history-dialog"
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
              Saved Weeks
            </div>
            <h1 id="history-modal-title" style={{ fontSize: "1.4rem" }}>
              Menu History ({history.length})
            </h1>
            <p className="swap-current-subtitle">
              CheapChef stores your last 10 weekly menus locally in this browser.
            </p>
          </div>
          <button
            type="button"
            className="close-btn"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close menu history"
          >
            <X size={18} />
          </button>
        </div>

        {history.length === 0 ? (
          <div className="swap-empty">
            <History size={24} style={{ marginBottom: 8, opacity: 0.6 }} />
            <p style={{ margin: 0 }}>No saved menus yet. Generate a week to archive it here.</p>
          </div>
        ) : (
          <div className="swap-candidate-list">
            {history.map((item) => {
              const activeCount = item.days.filter((d) => !d.skipped).length;
              const isCurrent = item.id === currentMenuId;
              return (
                <article key={item.id} className={`swap-candidate-card ${isCurrent ? "history-current" : ""}`}>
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
                        ${item.costSummary.totalEstimatedCost.toFixed(2)} est.
                      </span>
                      <span className="bogo-tag">
                        Save ${item.costSummary.totalBogoSavings.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="swap-candidate-footer">
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      {item.estimatedBogoCount} BOGO deals · {item.days.filter((d) => !d.skipped).slice(0, 2).map((d) => d.title).join(", ")}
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
        )}
      </div>
    </dialog>
  );
}
