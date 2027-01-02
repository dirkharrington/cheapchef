import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Command, Search, X } from "lucide-react";

export interface PaletteItem {
  id: string;
  group: "Quick Actions" | "This Week's Dinners" | "Cookbook";
  title: string;
  subtitle?: string;
  keywords?: string;
  onSelect: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  items: PaletteItem[];
  onClose: () => void;
}

export function CommandPaletteModal({ open, items, onClose }: CommandPaletteModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const headingId = useId();
  const inputId = useId();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setQuery("");
      setActiveIndex(0);
      if (!dialog.open) dialog.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const actions = items.filter((i) => i.group === "Quick Actions");
      const dinners = items.filter((i) => i.group === "This Week's Dinners");
      const recipes = items.filter((i) => i.group === "Cookbook").slice(0, 8);
      return [...actions, ...dinners, ...recipes];
    }
    return items
      .filter((item) => {
        const hay = `${item.title} ${item.subtitle ?? ""} ${item.keywords ?? ""} ${item.group}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 28);
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const grouped = useMemo(() => {
    const order: PaletteItem["group"][] = [
      "Quick Actions",
      "This Week's Dinners",
      "Cookbook"
    ];
    return order
      .map((group) => ({
        group,
        entries: filtered
          .map((item, flatIndex) => ({ item, flatIndex }))
          .filter(({ item }) => item.group === group)
      }))
      .filter((g) => g.entries.length > 0);
  }, [filtered]);

  const triggerItem = (item: PaletteItem | undefined) => {
    if (!item) return;
    dialogRef.current?.close();
    item.onSelect();
  };

  return (
    <dialog
      ref={dialogRef}
      className="history-dialog cmd-palette-dialog"
      aria-labelledby={headingId}
      onClose={() => {
        if (open) onClose();
      }}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      <div className="cmd-palette-inner">
        <div className="cmd-palette-header">
          <div className="cmd-palette-search">
            <Search size={16} aria-hidden="true" />
            <label htmlFor={inputId} className="sr-only" id={headingId}>
              Quick Jump command palette
            </label>
            <input
              ref={inputRef}
              id={inputId}
              type="search"
              name="commandPaletteSearch"
              className="cmd-palette-input"
              placeholder="Jump to actions, this week's dinners, or 90+ recipes..."
              value={query}
              autoComplete="off"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActiveIndex((prev) =>
                    filtered.length === 0 ? 0 : (prev + 1) % filtered.length
                  );
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveIndex((prev) =>
                    filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length
                  );
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                  triggerItem(filtered[activeIndex]);
                }
              }}
            />
          </div>
          <button
            type="button"
            className="close-btn"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close quick jump"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cmd-palette-list" role="listbox" aria-label="Quick Jump results">
          {grouped.length === 0 ? (
            <div className="cmd-palette-empty">
              <Command size={20} style={{ opacity: 0.5, marginBottom: 6 }} />
              <div>No matching actions or recipes for &ldquo;{query}&rdquo;.</div>
            </div>
          ) : (
            grouped.map(({ group, entries }) => (
              <div key={group} className="cmd-palette-group">
                <div className="cmd-palette-group-label">{group}</div>
                {entries.map(({ item, flatIndex }) => {
                  const active = flatIndex === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      className={`cmd-palette-item ${active ? "active" : ""}`}
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={() => triggerItem(item)}
                    >
                      <span className="cmd-palette-item-title">{item.title}</span>
                      {item.subtitle && (
                        <span className="cmd-palette-item-sub">{item.subtitle}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="cmd-palette-footer">
          <span>↑↓ Navigate</span>
          <span>↵ Select</span>
          <span>Esc Close</span>
        </div>
      </div>
    </dialog>
  );
}
