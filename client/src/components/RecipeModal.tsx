import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Ban,
  CalendarOff,
  CheckCircle2,
  ChefHat,
  Clock,
  CopyPlus,
  DollarSign,
  Flame,
  Heart,
  Loader2,
  Lock,
  Minus,
  PackageCheck,
  Pause,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Refrigerator,
  Repeat,
  Repeat2,
  RotateCcw,
  Sparkles,
  StickyNote,
  Sun,
  Timer,
  Unlock,
  Users,
  X
} from "lucide-react";
import type { DayOfWeek, DayRecipe } from "../../../shared/types";
import { getIngredientSubstitutions } from "../utils/ingredientSubstitutions";
import { getRecipeNoteKey } from "../utils/recipeFork";
import { extractTimersFromStep, formatCountdown } from "../utils/stepTimers";
import { CookModeView, type CookTimerState } from "./CookModeView";
import { StarRatingInput } from "./StarRating";

interface RecipeModalProps {
  recipe: DayRecipe | null;
  swapping?: boolean;
  isFavorite?: boolean;
  isHidden?: boolean;
  rating?: number;
  note?: string;
  onClose: () => void;
  onToggleLock?: (day: DayOfWeek) => void;
  onToggleCooked?: (day: DayOfWeek) => void;
  onRateRecipe?: (recipeKey: string, nextRating: number) => void;
  onChangeServings?: (day: DayOfWeek, nextServings: number) => void;
  onQuickSwap?: (day: DayOfWeek) => void;
  onOpenSwapPicker?: (day: DayOfWeek) => void;
  onSkip?: (day: DayOfWeek) => void;
  onToggleFavorite?: (recipeId: string, title: string) => void;
  onToggleHidden?: (recipeId: string, title: string) => void;
  onSaveNote?: (recipeKey: string, note: string) => void;
  onForkToMyRecipes?: (recipe: DayRecipe) => void;
  onMarkAsPantry?: (ingredientName: string) => void;
  onPrintRecipe?: () => void;
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.58);
    setTimeout(() => ctx.close().catch(() => {}), 700);
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}

export function RecipeModal({
  recipe,
  swapping = false,
  isFavorite = false,
  isHidden = false,
  rating = 0,
  note = "",
  onClose,
  onToggleLock,
  onToggleCooked,
  onRateRecipe,
  onChangeServings,
  onQuickSwap,
  onOpenSwapPicker,
  onSkip,
  onToggleFavorite,
  onToggleHidden,
  onSaveNote,
  onForkToMyRecipes,
  onMarkAsPantry,
  onPrintRecipe
}: RecipeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const [cookMode, setCookMode] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockDesired, setWakeLockDesired] = useState(false);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [swappedIngredients, setSwappedIngredients] = useState<Record<number, string>>({});
  const [openSubIdx, setOpenSubIdx] = useState<number | null>(null);
  const [timerStates, setTimerStates] = useState<Record<string, CookTimerState>>({});
  const [timerNotice, setTimerNotice] = useState("");
  const [noteDraft, setNoteDraft] = useState(note);

  const supportsWakeLock = typeof navigator !== "undefined" && "wakeLock" in navigator;

  const timersByStep = useMemo(() => {
    if (!recipe) return [];
    return recipe.steps.map((step, idx) => extractTimersFromStep(step, idx));
  }, [recipe]);

  useEffect(() => {
    setCheckedIngredients({});
    setCheckedSteps({});
    setSwappedIngredients({});
    setOpenSubIdx(null);
    setTimerStates({});
    setTimerNotice("");
    setNoteDraft(note);
    if (!recipe) {
      setCookMode(false);
      setWakeLockDesired(false);
    }
  }, [recipe?.day, recipe?.title, Boolean(recipe), note]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (recipe) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [recipe]);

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

  useEffect(() => {
    if (!supportsWakeLock) return;

    const release = () => {
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
      setWakeLockActive(false);
    };

    const acquire = async () => {
      try {
        const sentinel = await (
          navigator as Navigator & {
            wakeLock: {
              request: (
                type: "screen"
              ) => Promise<{
                release: () => Promise<void>;
                addEventListener: (e: string, cb: () => void) => void;
              }>;
            };
          }
        ).wakeLock.request("screen");
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener("release", () => setWakeLockActive(false));
      } catch {
        setWakeLockActive(false);
      }
    };

    if (recipe && wakeLockDesired) {
      acquire();
      const onVisibility = () => {
        if (document.visibilityState === "visible" && recipe && wakeLockDesired) {
          acquire();
        }
      };
      document.addEventListener("visibilitychange", onVisibility);
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        release();
      };
    }

    release();
    return undefined;
  }, [recipe, wakeLockDesired, supportsWakeLock]);

  const anyTimerRunning = Object.values(timerStates).some((t) => t.running);
  useEffect(() => {
    if (!anyTimerRunning) return;
    const interval = window.setInterval(() => {
      setTimerStates((prev) => {
        let finishedLabel = "";
        const next: Record<string, CookTimerState> = { ...prev };
        for (const [id, st] of Object.entries(prev)) {
          if (!st.running) continue;
          const remaining = Math.max(0, st.remainingSeconds - 1);
          if (remaining === 0) {
            next[id] = { remainingSeconds: 0, running: false, finished: true };
            finishedLabel = id;
          } else {
            next[id] = { ...st, remainingSeconds: remaining };
          }
        }
        if (finishedLabel) {
          playGentleChime();
          setTimerNotice("Step timer finished!");
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [anyTimerRunning]);

  const toggleTimer = (id: string, durationSeconds: number) => {
    setTimerNotice("");
    setTimerStates((prev) => {
      const current = prev[id];
      if (!current || current.finished || current.remainingSeconds === 0) {
        return {
          ...prev,
          [id]: { remainingSeconds: durationSeconds, running: true, finished: false }
        };
      }
      return {
        ...prev,
        [id]: { ...current, running: !current.running }
      };
    });
  };

  const resetTimer = (id: string, durationSeconds: number) => {
    setTimerStates((prev) => ({
      ...prev,
      [id]: { remainingSeconds: durationSeconds, running: false, finished: false }
    }));
  };

  const handleSetSwap = (idx: number, substitute: string | null) => {
    setSwappedIngredients((prev) => {
      const next = { ...prev };
      if (substitute) next[idx] = substitute;
      else delete next[idx];
      return next;
    });
  };

  const cost = recipe?.costBreakdown;
  const isLocked = Boolean(recipe?.locked && !recipe?.skipped);
  const isCooked = Boolean(recipe?.cooked && !recipe?.skipped);
  const recipeKey = recipe ? getRecipeNoteKey(recipe) : "";

  return (
    <dialog
      ref={dialogRef}
      className="recipe-dialog"
      aria-labelledby="recipe-modal-title"
      onClose={() => {
        if (recipe) onClose();
      }}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      {recipe && (
        <div className="recipe-dialog-inner">
          <div className="modal-header">
            <div>
              <div className="day-name" style={{ marginBottom: 4 }}>
                {recipe.day} Dinner
              </div>
              <h1 id="recipe-modal-title" style={{ fontSize: "1.45rem" }}>
                {recipe.title}
              </h1>
            </div>
            <button
              type="button"
              className="close-btn"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close recipe"
            >
              <X size={18} />
            </button>
          </div>

          <p style={{ marginTop: 0, color: "var(--text-muted)" }}>{recipe.summary}</p>

          <div className="recipe-meta-row">
            <span className="badge">
              <Clock size={14} /> Prep {recipe.prepMinutes}m · Cook {recipe.cookMinutes}m (Total{" "}
              {recipe.totalMinutes}m)
            </span>
            {onChangeServings && !recipe.skipped ? (
              <div
                className="servings-stepper no-print"
                role="group"
                aria-label={`Adjust ${recipe.day} servings`}
              >
                <Users size={13} style={{ marginRight: 2 }} />
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={recipe.servings <= 1}
                  aria-label="Decrease servings"
                  onClick={() => onChangeServings(recipe.day, recipe.servings - 1)}
                >
                  <Minus size={11} />
                </button>
                <span className="stepper-val">{recipe.servings} srv</span>
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={recipe.servings >= 12}
                  aria-label="Increase servings"
                  onClick={() => onChangeServings(recipe.day, recipe.servings + 1)}
                >
                  <Plus size={11} />
                </button>
              </div>
            ) : (
              <span className="badge">
                <Users size={14} /> {recipe.servings} servings
              </span>
            )}
            <span className="badge badge-green">
              {recipe.bogoItemsUsed.length} BOGO{" "}
              {recipe.bogoItemsUsed.length === 1 ? "item" : "items"}
            </span>
            <button
              type="button"
              className={`chip-btn ${cookMode ? "active" : ""}`}
              aria-pressed={cookMode}
              onClick={() => setCookMode((prev) => !prev)}
            >
              <ChefHat size={13} style={{ marginRight: 4, verticalAlign: "-2px" }} />
              Cook Mode
            </button>
            {supportsWakeLock && cookMode && (
              <button
                type="button"
                className={`chip-btn ${wakeLockActive ? "active" : ""}`}
                aria-pressed={wakeLockActive}
                onClick={() => setWakeLockDesired((prev) => !prev)}
              >
                <Sun size={13} style={{ marginRight: 4, verticalAlign: "-2px" }} />
                {wakeLockActive ? "Screen Awake On" : "Keep Screen Awake"}
              </button>
            )}
          </div>

          {(recipe.batchMultiplier ?? 1) >= 2 && (
            <div className="alert alert-info" role="status" style={{ marginTop: 0, marginBottom: 14 }}>
              <div className="alert-content">
                <Repeat size={16} />
                <span>
                  Cooking a <strong>{recipe.batchMultiplier}× batch</strong> — quantities &amp; costs
                  below are already scaled to cover linked leftover night(s).
                </span>
              </div>
            </div>
          )}

          {(onToggleLock ||
            onToggleCooked ||
            onQuickSwap ||
            onOpenSwapPicker ||
            onSkip ||
            onToggleFavorite ||
            onToggleHidden) && (
            <div
              className="modal-edit-actions no-print"
              role="group"
              aria-label={`Edit ${recipe.day} dinner`}
            >
              {onToggleCooked && !recipe.skipped && (
                <button
                  type="button"
                  className={`btn btn-sm ${isCooked ? "btn-primary" : ""}`}
                  aria-pressed={isCooked}
                  onClick={() => onToggleCooked(recipe.day)}
                >
                  <CheckCircle2 size={14} />
                  {isCooked ? "Cooked ✓" : "Mark Cooked"}
                </button>
              )}
              {onToggleFavorite && recipe.recipeId && (
                <button
                  type="button"
                  className={`btn btn-sm ${isFavorite ? "btn-favorite-active" : ""}`}
                  aria-pressed={isFavorite}
                  onClick={() => onToggleFavorite(recipe.recipeId!, recipe.title)}
                >
                  <Heart size={14} fill={isFavorite ? "currentColor" : "none"} />
                  {isFavorite ? "Favorited" : "Favorite"}
                </button>
              )}
              {onToggleLock && (
                <button
                  type="button"
                  className={`btn btn-sm ${isLocked ? "btn-locked-active" : ""}`}
                  aria-pressed={isLocked}
                  onClick={() => onToggleLock(recipe.day)}
                >
                  {isLocked ? <Lock size={14} /> : <Unlock size={14} />}
                  {isLocked ? "Locked" : "Lock Night"}
                </button>
              )}
              {onQuickSwap && (
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={swapping}
                  onClick={() => onQuickSwap(recipe.day)}
                >
                  {swapping ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
                  {swapping ? "Swapping..." : "Swap"}
                </button>
              )}
              {onOpenSwapPicker && (
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={swapping}
                  onClick={() => onOpenSwapPicker(recipe.day)}
                >
                  <ArrowLeftRight size={14} />
                  Pick Another
                </button>
              )}
              {onSkip && (
                <button
                  type="button"
                  className="btn btn-sm btn-subtle"
                  onClick={() => onSkip(recipe.day)}
                >
                  <CalendarOff size={14} />
                  Skip Night
                </button>
              )}
              {onForkToMyRecipes && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onForkToMyRecipes(recipe)}
                  title="Copy this recipe into My Recipes to customize it"
                >
                  <CopyPlus size={14} />
                  Customize Copy
                </button>
              )}
              {onPrintRecipe && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={onPrintRecipe}
                  title="Print this recipe card cleanly"
                >
                  <Printer size={14} />
                  Print Recipe
                </button>
              )}
              {onToggleHidden && recipe.recipeId && (
                <button
                  type="button"
                  className={`btn btn-sm btn-subtle ${isHidden ? "btn-locked-active" : ""}`}
                  aria-pressed={isHidden}
                  onClick={() => onToggleHidden(recipe.recipeId!, recipe.title)}
                  title="Avoid recommending this recipe in future weeks"
                >
                  <Ban size={14} />
                  {isHidden ? "Hidden" : "Hide"}
                </button>
              )}
            </div>
          )}

          {timerNotice && (
            <div className="alert alert-info" role="status" style={{ marginTop: 0, marginBottom: 14 }}>
              <div className="alert-content">
                <Timer size={16} />
                <span>{timerNotice}</span>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => setTimerNotice("")}>
                Dismiss
              </button>
            </div>
          )}

          {cookMode ? (
            <CookModeView
              recipe={recipe}
              checkedIngredients={checkedIngredients}
              checkedSteps={checkedSteps}
              swappedIngredients={swappedIngredients}
              timerStates={timerStates}
              timersByStep={timersByStep}
              onToggleIngredient={(idx) =>
                setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }))
              }
              onToggleStep={(idx) =>
                setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
              }
              onSetSwap={handleSetSwap}
              onToggleTimer={toggleTimer}
              onResetTimer={resetTimer}
              onFinishCooked={
                onToggleCooked && !recipe.skipped
                  ? () => {
                      if (!recipe.cooked) onToggleCooked(recipe.day);
                    }
                  : undefined
              }
            />
          ) : (
            <>
              {cost && (
                <div className="modal-cost-box">
                  <div className="modal-cost-grid">
                    <div className="modal-cost-stat">
                      <span className="modal-cost-label">Est. Meal Cost</span>
                      <strong className="modal-cost-number">
                        {formatMoney(cost.estimatedCost)}
                      </strong>
                    </div>
                    <div className="modal-cost-stat">
                      <span className="modal-cost-label">Regular Price</span>
                      <strong className="modal-cost-number muted">
                        {formatMoney(cost.regularCost)}
                      </strong>
                    </div>
                    <div className="modal-cost-stat">
                      <span className="modal-cost-label">BOGO Savings</span>
                      <strong className="modal-cost-number savings">
                        -{formatMoney(cost.bogoSavings)}
                      </strong>
                    </div>
                    <div className="modal-cost-stat">
                      <span className="modal-cost-label">Per Serving</span>
                      <strong className="modal-cost-number">
                        {formatMoney(cost.costPerServing)}
                      </strong>
                    </div>
                  </div>
                  {cost.hasEstimatedPrices && (
                    <div className="modal-cost-note">
                      <DollarSign size={12} style={{ verticalAlign: "middle", marginRight: 3 }} />
                      Includes typical Publix retail estimates where circular prices aren&apos;t
                      listed; BOGO reflects 50% savings per unit.
                    </div>
                  )}
                </div>
              )}

              {recipe.nutrition && (
                <div
                  className="nutrition-strip"
                  role="region"
                  aria-label="Estimated nutrition per serving"
                >
                  <div className="modal-cost-stat">
                    <span className="modal-cost-label">
                      <Flame size={11} style={{ marginRight: 3, verticalAlign: "-1px" }} />
                      Calories
                    </span>
                    <strong className="modal-cost-number">{recipe.nutrition.calories} kcal</strong>
                  </div>
                  <div className="modal-cost-stat">
                    <span className="modal-cost-label">Protein</span>
                    <strong className="modal-cost-number">{recipe.nutrition.proteinG}g</strong>
                  </div>
                  <div className="modal-cost-stat">
                    <span className="modal-cost-label">Carbs</span>
                    <strong className="modal-cost-number">{recipe.nutrition.carbsG}g</strong>
                  </div>
                  <div className="modal-cost-stat">
                    <span className="modal-cost-label">Fat</span>
                    <strong className="modal-cost-number">{recipe.nutrition.fatG}g</strong>
                  </div>
                </div>
              )}

              <h2 className="recipe-section-heading">Ingredients</h2>
              <ul className="ingredient-list">
                {recipe.ingredients.map((ing, idx) => {
                  const hasPricing = typeof ing.finalCost === "number";
                  const activeSwap = swappedIngredients[idx];
                  const subs = getIngredientSubstitutions(ing.name);
                  const isOpen = openSubIdx === idx;
                  return (
                    <li
                      key={`${ing.name}-${idx}`}
                      className="ingredient-row ingredient-row-sub-wrap"
                    >
                      <div className="ingredient-row-top">
                        <div className="ingredient-main">
                          <strong>{ing.amount}</strong>{" "}
                          {activeSwap ? (
                            <>
                              <span className="price-strike">{ing.name}</span>{" "}
                              <span className="swapped-ing-name">→ {activeSwap}</span>
                            </>
                          ) : (
                            ing.name
                          )}
                        </div>
                        <div className="ingredient-right">
                          {hasPricing && (
                            <span className="ingredient-price">
                              {ing.isFridgeItem ? (
                                <span className="price-pantry">In fridge ($0.00)</span>
                              ) : ing.isPantryStaple ? (
                                <span className="price-pantry">On hand ($0.00)</span>
                              ) : ing.isBogo && ing.bogoSavings > 0 ? (
                                <>
                                  <span className="price-strike">
                                    {formatMoney(ing.regularCost)}
                                  </span>
                                  <span className="price-final">
                                    {formatMoney(ing.finalCost)}
                                  </span>
                                  <span className="price-save">
                                    Save {formatMoney(ing.bogoSavings)}
                                  </span>
                                </>
                              ) : (
                                <span className="price-final">{formatMoney(ing.finalCost)}</span>
                              )}
                            </span>
                          )}
                          {ing.isFridgeItem ? (
                            <span className="bogo-tag fridge-tag">
                              <Refrigerator size={11} style={{ marginRight: 3, verticalAlign: "-1px" }} />
                              Fridge · $0
                            </span>
                          ) : ing.isBogo ? (
                            <span className="bogo-tag deal">BOGO</span>
                          ) : ing.isPantryStaple ? (
                            <span className="bogo-tag">Pantry</span>
                          ) : (
                            <>
                              <span
                                className="bogo-tag"
                                style={{
                                  background: "var(--accent-soft)",
                                  color: "var(--accent-text)"
                                }}
                              >
                                Filler
                              </span>
                              {onMarkAsPantry && (
                                <button
                                  type="button"
                                  className="btn-have-it no-print"
                                  title="Move to Pantry Check ($0) and save to My Pantry Staples"
                                  onClick={() => onMarkAsPantry(ing.name)}
                                >
                                  <PackageCheck size={11} />
                                  Have it
                                </button>
                              )}
                            </>
                          )}
                          {activeSwap && (
                            <button
                              type="button"
                              className="btn-have-it no-print"
                              onClick={() => handleSetSwap(idx, null)}
                            >
                              Reset
                            </button>
                          )}
                          {subs.length > 0 && (
                            <button
                              type="button"
                              className="btn-have-it no-print"
                              aria-expanded={isOpen}
                              title="Show smart kitchen substitutions"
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
                                  handleSetSwap(idx, opt.substitute);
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

              <h2 className="recipe-section-heading">Instructions</h2>
              <ol className="steps-list">
                {recipe.steps.map((step, idx) => {
                  const stepTimers = timersByStep[idx] ?? [];
                  return (
                    <li key={idx}>
                      <span>{step}</span>
                      {stepTimers.length > 0 && (
                        <div className="timer-chip-row no-print">
                          {stepTimers.map((spec) => {
                            const st = timerStates[spec.id];
                            const remaining = st ? st.remainingSeconds : spec.durationSeconds;
                            const running = Boolean(st?.running);
                            const finished = Boolean(st?.finished);
                            return (
                              <div key={spec.id} className="timer-chip-group">
                                <button
                                  type="button"
                                  className={`timer-chip ${running ? "running" : ""} ${finished ? "done" : ""}`}
                                  onClick={() => toggleTimer(spec.id, spec.durationSeconds)}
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
                                    onClick={() => resetTimer(spec.id, spec.durationSeconds)}
                                  >
                                    <RotateCcw size={11} />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </>
          )}

          {recipe.chefTip && (
            <div className="chef-tip">
              <strong
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  marginRight: 6
                }}
              >
                <Sparkles size={15} /> BOGO Stretch Tip:
              </strong>
              {recipe.chefTip}
            </div>
          )}

          {onRateRecipe && !recipe.skipped && (
            <StarRatingInput
              value={rating}
              label="Family Rating (influences future menus)"
              onChange={(next) => onRateRecipe(recipeKey, next)}
            />
          )}

          {onSaveNote && (
            <div className="recipe-notes-box no-print">
              <div className="recipe-notes-head">
                <label htmlFor="recipe-kitchen-note" className="control-label">
                  <StickyNote size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
                  My Kitchen Notes
                </label>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  {noteDraft.trim() && <span className="check-detail">Saved locally</span>}
                  {noteDraft && (
                    <button
                      type="button"
                      className="btn btn-sm btn-subtle"
                      onClick={() => {
                        setNoteDraft("");
                        onSaveNote(recipeKey, "");
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <textarea
                id="recipe-kitchen-note"
                name="recipeNote"
                className="textarea recipe-note-textarea"
                rows={2}
                maxLength={500}
                placeholder="e.g., Kids loved extra mozzarella; swap jalapeno for sweet pepper next time."
                value={noteDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setNoteDraft(val);
                  onSaveNote(recipeKey, val);
                }}
              />
            </div>
          )}

          {noteDraft.trim() && (
            <div className="recipe-notes-print">
              <strong>Kitchen Notes:</strong> {noteDraft.trim()}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
