import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Pause,
  Play,
  Repeat2,
  RotateCcw,
  Volume2,
  VolumeX
} from "lucide-react";
import type { DayRecipe } from "../../../shared/types";
import { getIngredientSubstitutions } from "../utils/ingredientSubstitutions";
import { formatCountdown, type StepTimerSpec } from "../utils/stepTimers";

export interface CookTimerState {
  remainingSeconds: number;
  running: boolean;
  finished: boolean;
}

interface CookModeViewProps {
  recipe: DayRecipe;
  checkedIngredients: Record<number, boolean>;
  checkedSteps: Record<number, boolean>;
  swappedIngredients: Record<number, string>;
  timerStates: Record<string, CookTimerState>;
  timersByStep: StepTimerSpec[][];
  onToggleIngredient: (idx: number) => void;
  onToggleStep: (idx: number) => void;
  onSetSwap: (idx: number, substitute: string | null) => void;
  onToggleTimer: (id: string, durationSeconds: number) => void;
  onResetTimer: (id: string, durationSeconds: number) => void;
  onFinishCooked?: () => void;
}

export function CookModeView({
  recipe,
  checkedIngredients,
  checkedSteps,
  swappedIngredients,
  timerStates,
  timersByStep,
  onToggleIngredient,
  onToggleStep,
  onSetSwap,
  onToggleTimer,
  onResetTimer,
  onFinishCooked
}: CookModeViewProps) {
  const [cookLayout, setCookLayout] = useState<"guided" | "all">("guided");
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [openSubIdx, setOpenSubIdx] = useState<number | null>(null);

  const supportsSpeech =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined";

  const stopSpeech = () => {
    if (supportsSpeech) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation errors
      }
    }
    setSpeaking(false);
  };

  useEffect(() => {
    setActiveStepIdx(0);
    setOpenSubIdx(null);
    stopSpeech();
  }, [recipe.day, recipe.title]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const stepCount = recipe.steps.length;
  const safeStepIdx = Math.max(0, Math.min(stepCount - 1, activeStepIdx));
  const completedStepsCount = recipe.steps.filter((_, idx) => Boolean(checkedSteps[idx])).length;
  const preppedCount = recipe.ingredients.filter((_, idx) => Boolean(checkedIngredients[idx])).length;
  const currentStep = recipe.steps[safeStepIdx] ?? "";
  const currentTimers = timersByStep[safeStepIdx] ?? [];
  const isCurrentDone = Boolean(checkedSteps[safeStepIdx]);
  const isLastStep = safeStepIdx === stepCount - 1;

  const goToStep = (nextIdx: number) => {
    stopSpeech();
    setActiveStepIdx(Math.max(0, Math.min(stepCount - 1, nextIdx)));
  };

  const toggleReadAloud = () => {
    if (!supportsSpeech) return;
    if (speaking) {
      stopSpeech();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        `Step ${safeStepIdx + 1} of ${stepCount}. ${currentStep}`
      );
      utterance.rate = 0.96;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeaking(false);
    }
  };

  useEffect(() => {
    if (cookLayout !== "guided") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/i.test(target.tagName)) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToStep(safeStepIdx - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToStep(safeStepIdx + 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cookLayout, safeStepIdx, stepCount]);

  const renderTimers = (specs: StepTimerSpec[]) => {
    if (specs.length === 0) return null;
    return (
      <div className="timer-chip-row no-print">
        {specs.map((spec) => {
          const st = timerStates[spec.id];
          const remaining = st ? st.remainingSeconds : spec.durationSeconds;
          const running = Boolean(st?.running);
          const finished = Boolean(st?.finished);
          return (
            <div key={spec.id} className="timer-chip-group">
              <button
                type="button"
                className={`timer-chip ${running ? "running" : ""} ${finished ? "done" : ""}`}
                onClick={() => onToggleTimer(spec.id, spec.durationSeconds)}
                aria-label={`${running ? "Pause" : "Start"} ${spec.label} timer`}
              >
                {running ? <Pause size={12} /> : <Play size={12} />}
                <span>{finished ? "Done!" : formatCountdown(remaining)}</span>
                <span className="timer-chip-label">({spec.label})</span>
              </button>
              {st && (
                <button
                  type="button"
                  className="timer-reset-btn"
                  aria-label={`Reset ${spec.label} timer`}
                  onClick={() => onResetTimer(spec.id, spec.durationSeconds)}
                >
                  <RotateCcw size={11} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderIngredientChecklist = () => (
    <ul className="ingredient-list">
      {recipe.ingredients.map((ing, idx) => {
        const isChecked = Boolean(checkedIngredients[idx]);
        const activeSwap = swappedIngredients[idx];
        const subs = getIngredientSubstitutions(ing.name);
        const isOpen = openSubIdx === idx;
        return (
          <li
            key={`${ing.name}-${idx}`}
            className={`ingredient-row ingredient-row-sub-wrap ${isChecked ? "cook-checked" : ""}`}
          >
            <div className="ingredient-row-top">
              <label className="cook-check-label" style={{ flex: 1, minWidth: 0 }}>
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleIngredient(idx)}
                />
                <span>
                  <strong>{ing.amount}</strong>{" "}
                  {activeSwap ? (
                    <>
                      <span className="price-strike">{ing.name}</span>{" "}
                      <span className="swapped-ing-name">→ {activeSwap}</span>
                    </>
                  ) : (
                    ing.name
                  )}
                </span>
              </label>
              <div className="ingredient-right">
                {activeSwap && (
                  <button
                    type="button"
                    className="btn-have-it no-print"
                    onClick={() => onSetSwap(idx, null)}
                  >
                    Reset
                  </button>
                )}
                {subs.length > 0 && (
                  <button
                    type="button"
                    className="btn-have-it no-print"
                    aria-expanded={isOpen}
                    onClick={() => setOpenSubIdx(isOpen ? null : idx)}
                  >
                    <Repeat2 size={11} />
                    Sub
                  </button>
                )}
              </div>
            </div>
            {isOpen && subs.length > 0 && (
              <div className="sub-panel no-print">
                {subs.map((opt) => (
                  <div key={opt.substitute} className="sub-option-row">
                    <div>
                      <strong>{opt.substitute}</strong>{" "}
                      <span className="check-detail">({opt.ratio})</span>
                      <div className="check-detail">{opt.note}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        onSetSwap(idx, opt.substitute);
                        setOpenSubIdx(null);
                      }}
                    >
                      Use tonight
                    </button>
                  </div>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="cook-mode-shell">
      <div className="cook-mode-topbar no-print">
        <div className="segmented" role="group" aria-label="Cook mode layout">
          <button
            type="button"
            className={cookLayout === "guided" ? "active" : ""}
            aria-pressed={cookLayout === "guided"}
            onClick={() => setCookLayout("guided")}
          >
            Step-by-Step
          </button>
          <button
            type="button"
            className={cookLayout === "all" ? "active" : ""}
            aria-pressed={cookLayout === "all"}
            onClick={() => {
              stopSpeech();
              setCookLayout("all");
            }}
          >
            All Steps
          </button>
        </div>
        <span className="badge badge-green">
          {completedStepsCount} / {stepCount} steps done
        </span>
      </div>

      <progress
        className="cook-progress"
        max={Math.max(1, stepCount)}
        value={completedStepsCount}
        aria-label="Cooking steps completion"
      />

      {cookLayout === "guided" ? (
        <>
          <details className="cook-ing-peek no-print">
            <summary className="cook-ing-peek-summary">
              <span>
                Ingredients Peek ({preppedCount}/{recipe.ingredients.length} prepped)
              </span>
            </summary>
            <div style={{ marginTop: 10 }}>{renderIngredientChecklist()}</div>
          </details>

          <article className="guided-step-card" aria-live="polite">
            <div className="guided-step-head">
              <span className="day-name">
                Step {safeStepIdx + 1} of {stepCount}
              </span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {supportsSpeech && (
                  <button
                    type="button"
                    className={`btn btn-sm ${speaking ? "btn-locked-active" : ""}`}
                    aria-pressed={speaking}
                    onClick={toggleReadAloud}
                  >
                    {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    {speaking ? "Stop" : "Read Aloud"}
                  </button>
                )}
                <button
                  type="button"
                  className={`btn btn-sm ${isCurrentDone ? "btn-primary" : ""}`}
                  aria-pressed={isCurrentDone}
                  onClick={() => onToggleStep(safeStepIdx)}
                >
                  <Check size={14} />
                  {isCurrentDone ? "Step Done" : "Mark Done"}
                </button>
              </div>
            </div>

            <p className={`guided-step-text ${isCurrentDone ? "cook-step-done" : ""}`}>
              {currentStep}
            </p>

            {renderTimers(currentTimers)}

            <div className="guided-step-nav no-print">
              <button
                type="button"
                className="btn btn-sm"
                disabled={safeStepIdx === 0}
                onClick={() => goToStep(safeStepIdx - 1)}
              >
                <ArrowLeft size={14} />
                Prev
              </button>
              {isLastStep ? (
                onFinishCooked && (
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      if (!isCurrentDone) onToggleStep(safeStepIdx);
                      onFinishCooked();
                    }}
                  >
                    <CheckCircle2 size={14} />
                    {recipe.cooked ? "Cooked ✓" : "Finish & Mark Cooked ✓"}
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => goToStep(safeStepIdx + 1)}
                >
                  Next Step
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </article>
        </>
      ) : (
        <>
          <h2 className="recipe-section-heading">Ingredients</h2>
          {renderIngredientChecklist()}
          <h2 className="recipe-section-heading">Instructions</h2>
          <ol className="steps-list cook-mode-steps">
            {recipe.steps.map((step, idx) => {
              const isDone = Boolean(checkedSteps[idx]);
              return (
                <li key={idx} className={isDone ? "cook-step-done" : ""}>
                  <label className="cook-check-label">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => onToggleStep(idx)}
                    />
                    <span>{step}</span>
                  </label>
                  {renderTimers(timersByStep[idx] ?? [])}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}
