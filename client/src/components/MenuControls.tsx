import { useState, type FormEvent } from "react";
import { ChefHat, ChevronDown, ChevronUp, Plus, Loader2, Refrigerator, RotateCcw, X } from "lucide-react";
import {
  COOKING_METHODS,
  NUTRITION_GOALS,
  type CookingMethod,
  type MealPlanPreferences,
  type NutritionGoal,
  type PublixBogoRule
} from "../../../shared/types";

interface MenuControlsProps {
  preferences: MealPlanPreferences;
  selectedBogoCount: number;
  geminiAvailable: boolean;
  mode: "auto" | "gemini" | "local";
  generating: boolean;
  hasMenuEdits?: boolean;
  defaultPantryStaples: string[];
  onChangePreferences: (next: MealPlanPreferences) => void;
  onChangeBogoRule?: (rule: PublixBogoRule) => void;
  onChangeMode: (next: "auto" | "gemini" | "local") => void;
  onGenerate: () => void;
}

const DIETARY_OPTIONS = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "gluten-free", label: "Gluten-Free" },
  { id: "dairy-free", label: "Dairy-Free" },
  { id: "kid-friendly", label: "Kid-Friendly" }
];

const QUICK_DISLIKES = ["mushrooms", "shrimp", "salmon", "sausage", "black beans", "broccoli"];
const QUICK_FRIDGE_ADDS = ["spinach", "bell peppers", "chicken", "mushrooms", "broccoli", "rice"];
const QUICK_PANTRY_ADDS = ["soy sauce", "cumin", "rice", "parmesan", "chicken broth", "lemon"];

export function MenuControls({
  preferences,
  selectedBogoCount,
  geminiAvailable,
  mode,
  generating,
  hasMenuEdits = false,
  defaultPantryStaples,
  onChangePreferences,
  onChangeBogoRule,
  onChangeMode,
  onGenerate
}: MenuControlsProps) {
  const [pantryOpen, setPantryOpen] = useState(false);
  const [pantryInput, setPantryInput] = useState("");
  const [fridgeInput, setFridgeInput] = useState("");
  const [dislikeInput, setDislikeInput] = useState("");

  const excludedIngredients = preferences.excludedIngredients ?? [];
  const fridgeItems = preferences.fridgeItems ?? [];
  const selectedMethods = preferences.cookingMethods ?? [];
  const selectedNutritionGoals = preferences.nutritionGoals ?? [];
  const cookNights = preferences.cookNights ?? 7;
  const budgetValue = preferences.weeklyBudget;
  const bogoRule: PublixBogoRule = preferences.bogoRule ?? "true-bogo";

  const handleSelectBogoRule = (rule: PublixBogoRule) => {
    if (onChangeBogoRule) {
      onChangeBogoRule(rule);
    } else {
      onChangePreferences({ ...preferences, bogoRule: rule });
    }
  };

  const toggleDietary = (tag: string) => {
    const exists = preferences.dietaryTags.includes(tag);
    const nextTags = exists
      ? preferences.dietaryTags.filter((t) => t !== tag)
      : [...preferences.dietaryTags, tag];
    onChangePreferences({ ...preferences, dietaryTags: nextTags });
  };

  const toggleCookingMethod = (method: CookingMethod) => {
    const exists = selectedMethods.includes(method);
    const nextMethods = exists
      ? selectedMethods.filter((m) => m !== method)
      : [...selectedMethods, method];
    onChangePreferences({ ...preferences, cookingMethods: nextMethods });
  };

  const toggleNutritionGoal = (goal: NutritionGoal) => {
    const exists = selectedNutritionGoals.includes(goal);
    const nextGoals = exists
      ? selectedNutritionGoals.filter((g) => g !== goal)
      : [...selectedNutritionGoals, goal];
    onChangePreferences({ ...preferences, nutritionGoals: nextGoals });
  };

  const addFridgeItem = (raw: string) => {
    const cleaned = raw.trim().toLowerCase();
    if (!cleaned || fridgeItems.includes(cleaned) || fridgeItems.length >= 25) return;
    onChangePreferences({
      ...preferences,
      fridgeItems: [...fridgeItems, cleaned]
    });
  };

  const removeFridgeItem = (target: string) => {
    onChangePreferences({
      ...preferences,
      fridgeItems: fridgeItems.filter((item) => item !== target)
    });
  };

  const handleFridgeSubmit = (e: FormEvent) => {
    e.preventDefault();
    addFridgeItem(fridgeInput);
    setFridgeInput("");
  };

  const addDislike = (raw: string) => {
    const cleaned = raw.trim().toLowerCase();
    if (!cleaned || excludedIngredients.includes(cleaned)) return;
    onChangePreferences({
      ...preferences,
      excludedIngredients: [...excludedIngredients, cleaned]
    });
  };

  const removeDislike = (target: string) => {
    onChangePreferences({
      ...preferences,
      excludedIngredients: excludedIngredients.filter((item) => item !== target)
    });
  };

  const toggleQuickDislike = (item: string) => {
    if (excludedIngredients.includes(item)) removeDislike(item);
    else addDislike(item);
  };

  const addPantryStaple = (raw: string) => {
    const cleaned = raw.trim().toLowerCase();
    if (!cleaned || preferences.pantryStaples.includes(cleaned)) return;
    onChangePreferences({
      ...preferences,
      pantryStaples: [...preferences.pantryStaples, cleaned]
    });
  };

  const removePantryStaple = (target: string) => {
    onChangePreferences({
      ...preferences,
      pantryStaples: preferences.pantryStaples.filter((item) => item !== target)
    });
  };

  const handleDislikeSubmit = (e: FormEvent) => {
    e.preventDefault();
    addDislike(dislikeInput);
    setDislikeInput("");
  };

  const handlePantrySubmit = (e: FormEvent) => {
    e.preventDefault();
    addPantryStaple(pantryInput);
    setPantryInput("");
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
          <span className="control-label">Publix BOGO Rule</span>
          <div className="segmented" role="group" aria-label="Publix BOGO pricing rule">
            <button
              type="button"
              className={bogoRule === "true-bogo" ? "active" : ""}
              aria-pressed={bogoRule === "true-bogo"}
              title="Florida Publix: Buy 2 to get 2nd free (prioritizes reusing 2-for-1 packs)"
              onClick={() => handleSelectBogoRule("true-bogo")}
            >
              FL Buy 2
            </button>
            <button
              type="button"
              className={bogoRule === "half-price-singles" ? "active" : ""}
              aria-pressed={bogoRule === "half-price-singles"}
              title="GA, NC, SC, TN, AL, VA, KY: Single items ring up 50% off"
              onClick={() => handleSelectBogoRule("half-price-singles")}
            >
              Half-Off 1
            </button>
          </div>
        </div>

        <div className="control-group control-group-budget">
          <span className="control-label">Weekly Budget</span>
          <div className="budget-control-row">
            <div className="segmented" role="group" aria-label="Weekly budget presets">
              {[
                { label: "Any", value: undefined },
                { label: "$50", value: 50 },
                { label: "$75", value: 75 },
                { label: "$100", value: 100 }
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  className={budgetValue === opt.value ? "active" : ""}
                  onClick={() =>
                    onChangePreferences({ ...preferences, weeklyBudget: opt.value })
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <input
              type="number"
              name="weeklyBudget"
              min="15"
              max="500"
              step="5"
              className="input budget-input"
              placeholder="Custom $"
              aria-label="Custom weekly budget in dollars"
              value={budgetValue ?? ""}
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (!raw) {
                  onChangePreferences({ ...preferences, weeklyBudget: undefined });
                  return;
                }
                const num = Number(raw);
                if (Number.isFinite(num) && num > 0) {
                  onChangePreferences({ ...preferences, weeklyBudget: num });
                }
              }}
            />
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Cook Nights / Week</span>
          <div className="segmented" role="group" aria-label="Cook nights per week">
            {[
              { count: 7, label: "7", title: "Cook 7 different dinners" },
              { count: 5, label: "5", title: "Cook 5 nights (Mon & Thu 2× batch cover Tue & Fri)" },
              { count: 4, label: "4", title: "Cook 4 nights (Mon, Wed & Fri 2× batch cover Tue, Thu & Sat)" }
            ].map((opt) => (
              <button
                key={opt.count}
                type="button"
                className={cookNights === opt.count ? "active" : ""}
                aria-pressed={cookNights === opt.count}
                title={opt.title}
                onClick={() => onChangePreferences({ ...preferences, cookNights: opt.count })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group control-group-cta">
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
              ? "Planning Dinners..."
              : cookNights < 7
                ? `Build ${cookNights}-Cook + ${7 - cookNights}-Leftover Menu (${selectedBogoCount} BOGOs)`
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
              aria-pressed={active}
              onClick={() => toggleDietary(opt.id)}
            >
              {opt.label}
            </button>
          );
        })}
        <button
          type="button"
          className="chip-btn pantry-toggle-btn"
          aria-expanded={pantryOpen}
          onClick={() => setPantryOpen((prev) => !prev)}
        >
          My Pantry ({preferences.pantryStaples.length})
          {pantryOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>

      <div className="pref-sub-row">
        <span className="control-label">Nutrition Goals:</span>
        <div className="tag-chip-row" role="group" aria-label="Nutrition goals">
          {NUTRITION_GOALS.map((goal) => {
            const active = selectedNutritionGoals.includes(goal.id);
            return (
              <button
                key={goal.id}
                type="button"
                className={`chip-btn ${active ? "active" : ""}`}
                aria-pressed={active}
                title={goal.description}
                onClick={() => toggleNutritionGoal(goal.id)}
              >
                {goal.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pref-sub-row">
        <span className="control-label">Cooking Method:</span>
        <div className="tag-chip-row" role="group" aria-label="Cooking method filters">
          {COOKING_METHODS.map((method) => {
            const active = selectedMethods.includes(method.id);
            return (
              <button
                key={method.id}
                type="button"
                className={`chip-btn ${active ? "active" : ""}`}
                aria-pressed={active}
                onClick={() => toggleCookingMethod(method.id)}
              >
                {method.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pref-sub-row">
        <span className="control-label">
          <Refrigerator size={13} style={{ marginRight: 4, verticalAlign: "-2px" }} />
          Use Up (Fridge):
        </span>
        <form className="inline-tag-form" onSubmit={handleFridgeSubmit}>
          <input
            type="text"
            name="fridgeItem"
            className="input input-compact"
            placeholder="e.g. spinach, rice"
            value={fridgeInput}
            onChange={(e) => setFridgeInput(e.target.value)}
            aria-label="Add fridge item to use up"
          />
          <button
            type="submit"
            className="btn btn-sm"
            disabled={!fridgeInput.trim()}
          >
            <Plus size={13} />
            Use
          </button>
        </form>
        <div className="tag-chip-row">
          {fridgeItems.map((item) => (
            <button
              key={item}
              type="button"
              className="chip-btn chip-fridge"
              onClick={() => removeFridgeItem(item)}
              aria-label={`Remove ${item} from fridge items`}
            >
              {item}
              <X size={12} />
            </button>
          ))}
          {QUICK_FRIDGE_ADDS.filter((item) => !fridgeItems.includes(item)).map((item) => (
            <button
              key={item}
              type="button"
              className="chip-btn"
              onClick={() => addFridgeItem(item)}
            >
              + {item}
            </button>
          ))}
        </div>
      </div>

      <div className="pref-sub-row">
        <span className="control-label">Skip Ingredients:</span>
        <form className="inline-tag-form" onSubmit={handleDislikeSubmit}>
          <input
            type="text"
            name="excludedIngredient"
            className="input input-compact"
            placeholder="e.g. olives, mushrooms"
            value={dislikeInput}
            onChange={(e) => setDislikeInput(e.target.value)}
            aria-label="Add ingredient to skip"
          />
          <button
            type="submit"
            className="btn btn-sm"
            disabled={!dislikeInput.trim()}
          >
            <Plus size={13} />
            Skip
          </button>
        </form>
        <div className="tag-chip-row">
          {excludedIngredients.map((item) => (
            <button
              key={item}
              type="button"
              className="chip-btn chip-exclude"
              onClick={() => removeDislike(item)}
              aria-label={`Remove ${item} from skipped ingredients`}
            >
              {item}
              <X size={12} />
            </button>
          ))}
          {QUICK_DISLIKES.filter((item) => !excludedIngredients.includes(item)).map((item) => (
            <button
              key={item}
              type="button"
              className="chip-btn"
              onClick={() => toggleQuickDislike(item)}
            >
              + {item}
            </button>
          ))}
        </div>
      </div>

      {pantryOpen && (
        <div className="pantry-editor">
          <div className="pref-sub-row" style={{ marginTop: 0, borderTop: "none", paddingTop: 0 }}>
            <span className="control-label">On Hand:</span>
            <form className="inline-tag-form" onSubmit={handlePantrySubmit}>
              <input
                type="text"
                name="pantryStaple"
                className="input input-compact"
                placeholder="Add pantry staple..."
                value={pantryInput}
                onChange={(e) => setPantryInput(e.target.value)}
                aria-label="Add pantry staple"
              />
              <button
                type="submit"
                className="btn btn-sm"
                disabled={!pantryInput.trim()}
              >
                <Plus size={13} />
                Add
              </button>
            </form>
            <button
              type="button"
              className="btn btn-sm btn-subtle"
              onClick={() =>
                onChangePreferences({
                  ...preferences,
                  pantryStaples: [...defaultPantryStaples]
                })
              }
            >
              <RotateCcw size={13} />
              Reset defaults
            </button>
          </div>
          <div className="tag-chip-row">
            {preferences.pantryStaples.map((item) => (
              <button
                key={item}
                type="button"
                className="chip-btn active"
                onClick={() => removePantryStaple(item)}
                aria-label={`Remove ${item} from pantry staples`}
              >
                {item}
                <X size={12} />
              </button>
            ))}
            {QUICK_PANTRY_ADDS.filter((item) => !preferences.pantryStaples.includes(item)).map((item) => (
              <button
                key={item}
                type="button"
                className="chip-btn"
                onClick={() => addPantryStaple(item)}
              >
                + {item}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
