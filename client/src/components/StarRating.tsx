import { useId, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

interface StarRatingInputProps {
  value: number;
  label: string;
  onChange: (nextRating: number) => void;
}

export function StarRatingInput({ value, label, onChange }: StarRatingInputProps) {
  const inputId = useId();
  const safeVal = Math.max(0, Math.min(5, Math.round(value)));
  const valueText = safeVal > 0 ? `${safeVal} out of 5 stars` : "Not rated";

  const handlePointerMove = (e: ReactPointerEvent<HTMLInputElement>) => {
    if (e.pointerType === "touch" || e.currentTarget.disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const isRtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const x = isRtl ? rect.right - e.clientX : e.clientX - rect.left;
    const norm = Math.min(1, Math.max(0, x / rect.width));
    e.currentTarget.style.setProperty("--pointer-x", String(norm));
  };

  const clearPreview = (el: HTMLInputElement) => {
    el.style.removeProperty("--pointer-x");
  };

  return (
    <div className="rating-control-wrap no-print">
      <label htmlFor={inputId} className="control-label">
        {label}
      </label>
      <div className="rating-input-row">
        <input
          id={inputId}
          type="range"
          name="familyRating"
          className="rating"
          min={0}
          max={5}
          step={1}
          value={safeVal}
          aria-valuetext={valueText}
          style={{ ["--control-value" as string]: safeVal } as CSSProperties}
          onChange={(e) => {
            const next = Number(e.target.value);
            e.currentTarget.style.setProperty("--control-value", String(next));
            clearPreview(e.currentTarget);
            onChange(next);
          }}
          onPointerMove={handlePointerMove}
          onPointerLeave={(e) => clearPreview(e.currentTarget)}
          onPointerCancel={(e) => clearPreview(e.currentTarget)}
          onBlur={(e) => clearPreview(e.currentTarget)}
        />
        <output htmlFor={inputId} aria-hidden="true" className="rating-output">
          {safeVal > 0 ? `${safeVal} / 5` : "Unrated"}
        </output>
        {safeVal > 0 && (
          <button
            type="button"
            className="btn btn-sm btn-subtle"
            onClick={() => onChange(0)}
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

interface StarRatingMeterProps {
  value: number;
  label?: string;
}

export function StarRatingMeter({ value, label }: StarRatingMeterProps) {
  const safeVal = Math.max(0, Math.min(5, Math.round(value)));
  if (safeVal <= 0) return null;
  const text = `${safeVal} out of 5 stars`;
  return (
    <span className="rating-meter-wrap" title={label ? `${label}: ${text}` : text}>
      <meter
        className="rating rating-sm"
        min={0}
        max={5}
        value={safeVal}
        aria-label={label ? `${label}: ${text}` : text}
        aria-valuetext={text}
        style={{ ["--control-value" as string]: safeVal } as CSSProperties}
      >
        {text}
      </meter>
      <span className="rating-meter-num" aria-hidden="true">
        {safeVal}
      </span>
    </span>
  );
}
