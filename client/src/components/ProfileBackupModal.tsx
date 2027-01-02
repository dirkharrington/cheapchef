import { useEffect, useId, useRef, useState } from "react";
import { Archive, Download, RefreshCw, Upload, X } from "lucide-react";
import {
  downloadProfileBackup,
  parseProfileBackup,
  summarizeProfileBackup,
  type CheapChefProfileBackup,
  type CheapChefProfileData
} from "../utils/profileBackup";

interface ProfileBackupModalProps {
  open: boolean;
  currentProfile: CheapChefProfileData;
  onRestore: (backup: CheapChefProfileBackup, mode: "merge" | "replace") => void;
  onClose: () => void;
}

export function ProfileBackupModal({
  open,
  currentProfile,
  onRestore,
  onClose
}: ProfileBackupModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const headingId = useId();

  const [pendingBackup, setPendingBackup] = useState<CheapChefProfileBackup | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "info" | "error"; text: string } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setFeedback(null);
      setPendingBackup(null);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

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

  const currentStats = {
    recipes: currentProfile.customRecipes.length,
    menus: currentProfile.savedMenus.length,
    pantry: currentProfile.preferences.pantryStaples.length,
    fridge: currentProfile.preferences.fridgeItems?.length ?? 0,
    favorites: currentProfile.preferences.favoriteRecipeIds?.length ?? 0,
    notes: Object.keys(currentProfile.recipeNotes ?? {}).length,
    ratings: Object.keys(currentProfile.recipeRatings ?? {}).length,
    cooked: currentProfile.cookedRecipeIds?.length ?? 0,
    presets: currentProfile.savedPresets?.length ?? 0
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setFeedback(null);
    try {
      const text = await file.text();
      const parsed = parseProfileBackup(text);
      if (!parsed.ok) {
        setPendingBackup(null);
        setFeedback({ tone: "error", text: parsed.error });
        return;
      }
      setPendingBackup(parsed.backup);
      setFeedback({ tone: "info", text: "Backup verified — choose Merge or Replace All below." });
    } catch {
      setPendingBackup(null);
      setFeedback({ tone: "error", text: "Could not read selected file." });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const pendingSummary = pendingBackup ? summarizeProfileBackup(pendingBackup) : null;

  return (
    <dialog
      ref={dialogRef}
      className="history-dialog backup-dialog"
      aria-labelledby={headingId}
      onClose={() => {
        if (open) onClose();
      }}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      <div className="swap-dialog-inner">
        <div className="modal-header">
          <div>
            <div className="day-name" style={{ marginBottom: 4 }}>
              Sync Without an Account
            </div>
            <h1 id={headingId} style={{ fontSize: "1.4rem" }}>
              Backup &amp; Restore Profile
            </h1>
            <p className="swap-current-subtitle">
              Export or restore your recipes, notes, ratings, presets, pantry, fridge items, favorites, aisle order, and saved menus.
            </p>
          </div>
          <button
            type="button"
            className="close-btn"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close Backup and Restore"
          >
            <X size={18} />
          </button>
        </div>

        <div className="backup-summary-grid" role="region" aria-label="Current local data">
          <div className="backup-stat">
            <span className="modal-cost-label">My Recipes</span>
            <strong>{currentStats.recipes}</strong>
          </div>
          <div className="backup-stat">
            <span className="modal-cost-label">Saved Menus</span>
            <strong>{currentStats.menus}</strong>
          </div>
          <div className="backup-stat">
            <span className="modal-cost-label">Pantry</span>
            <strong>{currentStats.pantry}</strong>
          </div>
          <div className="backup-stat">
            <span className="modal-cost-label">Fridge Items</span>
            <strong>{currentStats.fridge}</strong>
          </div>
          <div className="backup-stat">
            <span className="modal-cost-label">Favorites</span>
            <strong>{currentStats.favorites}</strong>
          </div>
          <div className="backup-stat">
            <span className="modal-cost-label">Recipe Notes</span>
            <strong>{currentStats.notes}</strong>
          </div>
          <div className="backup-stat">
            <span className="modal-cost-label">Ratings</span>
            <strong>{currentStats.ratings}</strong>
          </div>
          <div className="backup-stat">
            <span className="modal-cost-label">Saved Presets</span>
            <strong>{currentStats.presets}</strong>
          </div>
        </div>

        <div className="backup-action-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              downloadProfileBackup(currentProfile);
              setFeedback({ tone: "info", text: "Downloaded full CheapChef backup (.json)." });
            }}
          >
            <Download size={16} />
            Download Full Backup (.json)
          </button>

          <button
            type="button"
            className="btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} />
            Load Backup File
          </button>
          <input
            ref={fileInputRef}
            name="backupFile"
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
        </div>

        {feedback && (
          <div
            className={`alert ${feedback.tone === "error" ? "alert-error" : "alert-info"}`}
            role={feedback.tone === "error" ? "alert" : "status"}
            style={{ marginTop: 14, marginBottom: 0 }}
          >
            <div className="alert-content">{feedback.text}</div>
          </div>
        )}

        {pendingBackup && pendingSummary && (
          <div className="backup-preview-card">
            <div className="prep-item-head">
              <strong>
                <Archive size={14} style={{ marginRight: 5, verticalAlign: "-2px" }} />
                Backup Preview
              </strong>
              <span className="badge">
                {new Date(pendingSummary.exportedAt).toLocaleDateString()}
              </span>
            </div>
            <p className="check-detail" style={{ margin: "4px 0 12px" }}>
              {pendingSummary.customRecipesCount} recipes · {pendingSummary.savedMenusCount} saved menus ·{" "}
              {pendingSummary.pantryCount} pantry staples · {pendingSummary.fridgeCount} fridge items ·{" "}
              {pendingSummary.favoritesCount} favorites · {pendingSummary.notesCount} notes ·{" "}
              {pendingSummary.ratingsCount} ratings · {pendingSummary.cookedCount} cooked
              {pendingSummary.zipCode ? ` · ZIP ${pendingSummary.zipCode}` : ""}
              {pendingSummary.hasActiveMenu ? " · includes active menu" : ""}
            </p>
            <div className="backup-action-row">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  onRestore(pendingBackup, "merge");
                  setPendingBackup(null);
                  setFeedback({ tone: "info", text: "Merged backup into your existing profile." });
                }}
              >
                <RefreshCw size={14} />
                Merge into Current
              </button>
              <button
                type="button"
                className="btn btn-sm btn-accent"
                onClick={() => {
                  onRestore(pendingBackup, "replace");
                  setPendingBackup(null);
                  setFeedback({ tone: "info", text: "Replaced local profile with backup data." });
                }}
              >
                Replace Everything
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
