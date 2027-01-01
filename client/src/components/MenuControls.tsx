import { ChefHat, Loader2 } from "lucide-react";
import type { MealPlanPreferences } from "../../../shared/types";

interface MenuControlsProps {
  preferences: MealPlanPreferences;
  selectedBogoCount: number;
  geminiAvailable: boolean;
  mode: "auto" | "gemini" | "local";
  generating: boolean;
  hasMenuEdits?: boolean;
  onChangePreferences: (next: MealPlanPreferences) => void;
  onChangeMode: (next: "auto" | "gemini" | "local") => void;
  onGenerate: () => void;
}

const DIETARY_OPTIONS = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "gluten-free", label: "Gluten-Free" },
  { id: "dairy-free", label: "Dairy-Free" },
  { id: "kid-friendly", label: "Kid-Friendly" }
];

export function MenuControls({
  preferences,
  selectedBogoCount,
  geminiAvailable,
  mode,
  generating,
  hasMenuEdits = false,
  onChangePreferences,
  onChangeMode,
  onGenerate
}: MenuControlsProps) {
  const toggleDietary = (tag: string) => {
    const exists = preferences.dietaryTags.includes(tag);
    const nextTags = exists
      ? preferences.dietaryTags.filter((t) => t !== tag)
      : [...preferences.dietaryTags, tag];
    onChangePreferences({ ...preferences, dietaryTags: nextTags });
  };

  return (
    <section className="card no-print">
      <div className="section-header">
        <div className="section-title">
          <span className="step-pill">3</span>
          <h2>Customize Your 7-Day Dinner Plan</h2>
        </div>
        <span className="badge">
          {geminiAvailable ? "Gemini AI Ready" : "Local Recipe Matcher"}
        </span>
      </div>

      <div className="controls-grid">
        <div className="control-group">
          <span className="control-label">Servings per Dinner</span>
          <div className="segmented" role="group" aria-label="Servings">
            {[2, 4, 6].map((count) => (
              <button
                key={count}
                type="button"
                className={preferences.servings === count ? "active" : ""}
                onClick={() => onChangePreferences({ ...preferences, servings: count })}
              >
                {count}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Max Time</span>
          <div className="segmented" role="group" aria-label="Maximum prep and cook time">
            {[
              { label: "Any", value: undefined },
              { label: "≤ 30m", value: 30 },
              { label: "≤ 45m", value: 45 }
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                className={preferences.maxPrepMinutes === opt.value ? "active" : ""}
                onClick={() =>
                  onChangePreferences({ ...preferences, maxPrepMinutes: opt.value })
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Menu Engine</span>
          <div className="segmented" role="group" aria-label="Menu generator engine">
            <button
              type="button"
              className={mode !== "local" ? "active" : ""}
              onClick={() => onChangeMode("auto")}
              title={
                geminiAvailable
                  ? "Use Gemini AI with local fallback"
                  : "Uses Gemini when API key is configured, otherwise local matcher"
              }
            >
              Auto {geminiAvailable ? "(AI)" : ""}
            </button>
            <button
              type="button"
              className={mode === "local" ? "active" : ""}
              onClick={() => onChangeMode("local")}
            >
              Local
            </button>
          </div>
        </div>

        <div className="control-group">
          <button
            type="button"
            className="btn btn-accent"
            style={{ width: "100%", padding: "11px 18px" }}
            disabled={generating || selectedBogoCount === 0}
            onClick={onGenerate}
          >
            {generating ? (
              <Loader2 size={18} className="spin" />
            ) : (
              <ChefHat size={18} />
            )}
            {generating
              ? "Planning 7 Dinners..."
              : hasMenuEdits
                ? `Build Fresh 7-Day Menu (${selectedBogoCount} BOGOs)`
                : `Build 7-Day Menu (${selectedBogoCount} BOGOs)`}
          </button>
        </div>
      </div>

      <div className="dietary-row">
        <span className="control-label" style={{ marginRight: 4 }}>
          Dietary Filters:
        </span>
        {DIETARY_OPTIONS.map((opt) => {
          const active = preferences.dietaryTags.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              className={`chip-btn ${active ? "active" : ""}`}
              onClick={() => toggleDietary(opt.id)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
