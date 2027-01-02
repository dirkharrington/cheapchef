import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  BookOpen,
  CalendarPlus,
  ClipboardPaste,
  Clock,
  Download,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X
} from "lucide-react";
import {
  COOKING_METHODS,
  DAYS_OF_WEEK,
  type CookingMethod,
  type CustomRecipe,
  type CustomRecipeIngredient,
  type DayOfWeek,
  type ShoppingAisle
} from "../../../shared/types";
import { CustomRecipeSchema } from "../../../shared/schemas";
import { AISLE_ORDER } from "../../../server/services/menuEditorService";
import { slugifyId } from "../../../server/services/bogoParser";
import { parsePastedRecipeText } from "../utils/recipeTextParser";

interface MyRecipesModalProps {
  open: boolean;
  recipes: CustomRecipe[];
  hasActiveMenu: boolean;
  initialDraft?: Omit<CustomRecipe, "id"> | null;
  onClearInitialDraft?: () => void;
  onSaveRecipe: (recipe: CustomRecipe) => void;
  onDeleteRecipe: (id: string) => void;
  onImportRecipes: (recipes: CustomRecipe[]) => void;
  onAssignToDay: (recipe: CustomRecipe, day: DayOfWeek) => void;
  onClose: () => void;
}

const DIETARY_TAGS = ["vegetarian", "gluten-free", "dairy-free", "kid-friendly"];

const EMPTY_INGREDIENT = (): CustomRecipeIngredient => ({
  name: "",
  quantityNum: 1,
  unit: "lb",
  aisle: "Meat & Seafood",
  isPantryStaple: false
});

function createRecipeId(title: string): string {
  const base = slugifyId("custom", title, Date.now()).slice(0, 48);
  return base || `custom-${Date.now()}`;
}

export function MyRecipesModal({
  open,
  recipes,
  hasActiveMenu,
  initialDraft,
  onClearInitialDraft,
  onSaveRecipe,
  onDeleteRecipe,
  onImportRecipes,
  onAssignToDay,
  onClose
}: MyRecipesModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formId = useId();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "form" | "paste">("list");
  const [pasteText, setPasteText] = useState("");
  const [assignDay, setAssignDay] = useState<DayOfWeek>("Monday");
  const [feedback, setFeedback] = useState<{ tone: "info" | "error"; text: string } | null>(null);

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [cuisine, setCuisine] = useState("American");
  const [primaryProtein, setPrimaryProtein] = useState("chicken");
  const [baseServings, setBaseServings] = useState(4);
  const [prepMinutes, setPrepMinutes] = useState(10);
  const [cookMinutes, setCookMinutes] = useState(20);
  const [dietaryTags, setDietaryTags] = useState<string[]>([]);
  const [cookingMethods, setCookingMethods] = useState<CookingMethod[]>([]);
  const [ingredients, setIngredients] = useState<CustomRecipeIngredient[]>([
    EMPTY_INGREDIENT()
  ]);
  const [stepsText, setStepsText] = useState("");
  const [chefTip, setChefTip] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setFormErrors({});
      if (initialDraft) {
        setEditingId(null);
        setTitle(initialDraft.title);
        setSummary(initialDraft.summary);
        setCuisine(initialDraft.cuisine);
        setPrimaryProtein(initialDraft.primaryProtein);
        setBaseServings(initialDraft.baseServings);
        setPrepMinutes(initialDraft.prepMinutes);
        setCookMinutes(initialDraft.cookMinutes);
        setDietaryTags(initialDraft.dietaryTags);
        setCookingMethods(initialDraft.cookingMethods ?? []);
        setIngredients(
          initialDraft.ingredients.length > 0
            ? initialDraft.ingredients.map((i) => ({ ...i }))
            : [EMPTY_INGREDIENT()]
        );
        setStepsText(initialDraft.steps.join("\n"));
        setChefTip(initialDraft.chefTip ?? "");
        setFeedback({
          tone: "info",
          text: `Copied "${initialDraft.title}" into the editor — tweak anything and click Save Recipe!`
        });
        setViewMode("form");
      } else {
        setFeedback(null);
        setViewMode(recipes.length === 0 ? "form" : "list");
      }
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, recipes.length, initialDraft]);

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

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSummary("");
    setCuisine("American");
    setPrimaryProtein("chicken");
    setBaseServings(4);
    setPrepMinutes(10);
    setCookMinutes(20);
    setDietaryTags([]);
    setCookingMethods([]);
    setIngredients([EMPTY_INGREDIENT()]);
    setStepsText("");
    setChefTip("");
    setFormErrors({});
  };

  const openNewForm = () => {
    resetForm();
    setFeedback(null);
    setViewMode("form");
  };

  const openEditForm = (recipe: CustomRecipe) => {
    setEditingId(recipe.id);
    setTitle(recipe.title);
    setSummary(recipe.summary);
    setCuisine(recipe.cuisine);
    setPrimaryProtein(recipe.primaryProtein);
    setBaseServings(recipe.baseServings);
    setPrepMinutes(recipe.prepMinutes);
    setCookMinutes(recipe.cookMinutes);
    setDietaryTags(recipe.dietaryTags);
    setCookingMethods(recipe.cookingMethods ?? []);
    setIngredients(recipe.ingredients.map((i) => ({ ...i })));
    setStepsText(recipe.steps.join("\n"));
    setChefTip(recipe.chefTip ?? "");
    setFormErrors({});
    setFeedback(null);
    setViewMode("form");
  };

  const handleParsePaste = () => {
    if (!pasteText.trim()) {
      setFeedback({ tone: "error", text: "Paste a recipe or JSON-LD block first." });
      return;
    }
    const parsed = parsePastedRecipeText(pasteText);
    setEditingId(null);
    setTitle(parsed.title);
    setSummary(parsed.summary);
    setCuisine(parsed.cuisine);
    setPrimaryProtein(parsed.primaryProtein);
    setBaseServings(parsed.baseServings);
    setPrepMinutes(parsed.prepMinutes);
    setCookMinutes(parsed.cookMinutes);
    setDietaryTags(parsed.dietaryTags);
    setCookingMethods(parsed.cookingMethods);
    setIngredients(parsed.ingredients.length > 0 ? parsed.ingredients : [EMPTY_INGREDIENT()]);
    setStepsText(parsed.steps.join("\n"));
    setChefTip(parsed.chefTip ?? "");
    setFormErrors({});
    setViewMode("form");
    setFeedback({
      tone: parsed.warnings.length > 0 ? "info" : "info",
      text:
        parsed.warnings.length > 0
          ? `Parsed "${parsed.title}" (${parsed.warnings.join(" ")})`
          : `Parsed "${parsed.title}" — ${parsed.ingredients.length} ingredients & ${parsed.steps.length} steps ready to review!`
    });
  };

  const toggleDietary = (tag: string) => {
    setDietaryTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleMethod = (method: CookingMethod) => {
    setCookingMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
    );
  };

  const updateIngredient = <K extends keyof CustomRecipeIngredient>(
    idx: number,
    key: K,
    value: CustomRecipeIngredient[K]
  ) => {
    setIngredients((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [key]: value } : item))
    );
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanedIngredients = ingredients
      .map((i) => ({
        ...i,
        name: i.name.trim(),
        unit: i.unit.trim() || "unit"
      }))
      .filter((i) => i.name.length > 0);
    const cleanedSteps = stepsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const nextErrors: Record<string, string> = {};
    if (!title.trim()) nextErrors.title = "Enter a recipe title.";
    if (!summary.trim()) nextErrors.summary = "Add a short 1-sentence description.";
    if (cleanedIngredients.length === 0) {
      nextErrors.ingredients = "Add at least one ingredient with a name.";
    }
    if (cleanedSteps.length === 0) {
      nextErrors.steps = "Add at least one cooking step (one per line).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    const candidate: CustomRecipe = {
      id: editingId ?? createRecipeId(title),
      title: title.trim(),
      summary: summary.trim(),
      cuisine: cuisine.trim() || "American",
      primaryProtein: primaryProtein.trim().toLowerCase() || "vegetarian",
      baseServings: Math.max(1, Math.min(12, Math.round(baseServings) || 4)),
      prepMinutes: Math.max(0, Math.round(prepMinutes) || 0),
      cookMinutes: Math.max(0, Math.round(cookMinutes) || 0),
      dietaryTags,
      ...(cookingMethods.length > 0 ? { cookingMethods } : {}),
      ingredients: cleanedIngredients,
      steps: cleanedSteps,
      ...(chefTip.trim() ? { chefTip: chefTip.trim() } : {})
    };

    const parsed = CustomRecipeSchema.safeParse(candidate);
    if (!parsed.success) {
      setFormErrors({ form: "Check recipe fields — quantities must be positive numbers." });
      return;
    }

    onSaveRecipe(parsed.data);
    setFeedback({
      tone: "info",
      text: editingId
        ? `Updated "${parsed.data.title}".`
        : `Saved "${parsed.data.title}" — it will now match weekly Publix BOGOs!`
    });
    resetForm();
    onClearInitialDraft?.();
    setViewMode("list");
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(recipes, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cheapchef-my-recipes.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setFeedback({ tone: "info", text: `Exported ${recipes.length} saved recipes as JSON.` });
  };

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      const list = Array.isArray(raw) ? raw : [raw];
      const valid: CustomRecipe[] = [];
      for (const item of list) {
        const parsed = CustomRecipeSchema.safeParse(item);
        if (parsed.success) valid.push(parsed.data);
      }
      if (valid.length === 0) {
        setFeedback({ tone: "error", text: "No valid recipes found in that JSON file." });
        return;
      }
      onImportRecipes(valid);
      setFeedback({
        tone: "info",
        text: `Imported ${valid.length} ${valid.length === 1 ? "recipe" : "recipes"}.`
      });
      setViewMode("list");
    } catch {
      setFeedback({ tone: "error", text: "Could not parse JSON file. Check file formatting." });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="my-recipes-dialog"
      aria-labelledby={`${formId}-heading`}
      onClose={() => {
        onClearInitialDraft?.();
        if (open) onClose();
      }}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      <div className="swap-dialog-inner">
        <div className="modal-header">
          <div>
            <div className="day-name" style={{ marginBottom: 4 }}>
              Personal Cookbook
            </div>
            <h1 id={`${formId}-heading`} style={{ fontSize: "1.4rem" }}>
              My Recipes ({recipes.length})
            </h1>
            <p className="swap-current-subtitle">
              Add family favorites — CheapChef automatically matches them to weekly Publix BOGOs.
            </p>
          </div>
          <button
            type="button"
            className="close-btn"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close My Recipes"
          >
            <X size={18} />
          </button>
        </div>

        <div className="recipe-modal-tabs">
          <div className="segmented" role="group" aria-label="My Recipes view">
            <button
              type="button"
              className={viewMode === "list" ? "active" : ""}
              onClick={() => setViewMode("list")}
            >
              <BookOpen size={14} style={{ marginRight: 5, verticalAlign: "-2px" }} />
              Saved ({recipes.length})
            </button>
            <button
              type="button"
              className={viewMode === "form" ? "active" : ""}
              onClick={openNewForm}
            >
              <Plus size={14} style={{ marginRight: 4, verticalAlign: "-2px" }} />
              {editingId ? "Edit Recipe" : "New Recipe"}
            </button>
            <button
              type="button"
              className={viewMode === "paste" ? "active" : ""}
              onClick={() => {
                setFeedback(null);
                setViewMode("paste");
              }}
            >
              <ClipboardPaste size={14} style={{ marginRight: 4, verticalAlign: "-2px" }} />
              Quick Paste
            </button>
          </div>

          <div className="recipe-backup-actions">
            {recipes.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={handleExportJson}>
                <Download size={14} />
                Export JSON
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => handleImportJson(e.target.files?.[0])}
            />
          </div>
        </div>

        {feedback && (
          <div
            className={`alert ${feedback.tone === "error" ? "alert-error" : "alert-info"}`}
            role={feedback.tone === "error" ? "alert" : "status"}
            style={{ marginBottom: 14, marginTop: 0 }}
          >
            <div className="alert-content">{feedback.text}</div>
          </div>
        )}

        {viewMode === "paste" ? (
          <div className="quick-paste-panel">
            <label htmlFor={`${formId}-paste`} className="control-label">
              Paste plain-text recipe or Schema.org Recipe JSON-LD
            </label>
            <span className="field-hint">
              Works with blog text (Title, Serves 4, Ingredients:, Steps:) or JSON-LD copied from recipe sites. You can edit every field before saving.
            </span>
            <textarea
              id={`${formId}-paste`}
              className="textarea"
              rows={9}
              placeholder={"Garlic Butter Chicken Skillet\nServes 4\nPrep: 10 min\nCook: 20 min\n\nIngredients:\n- 1.5 lbs chicken breasts\n- 2 tbsp butter\n- 1 cup baby spinach\n\nSteps:\n1. Sear chicken in butter for 6 minutes per side.\n2. Stir in spinach until wilted."}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
            />
            <div className="recipe-form-actions">
              <button
                type="button"
                className="btn"
                onClick={() => setViewMode(recipes.length > 0 ? "list" : "form")}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleParsePaste}
              >
                <ClipboardPaste size={15} />
                Parse into Recipe Form
              </button>
            </div>
          </div>
        ) : viewMode === "list" ? (
          recipes.length === 0 ? (
            <div className="swap-empty">
              <p>No saved recipes yet. Add a favorite dinner to blend it into your weekly plan.</p>
              <button type="button" className="btn btn-sm btn-primary" onClick={openNewForm}>
                <Plus size={14} />
                Add Your First Recipe
              </button>
            </div>
          ) : (
            <div className="swap-candidate-list">
              {hasActiveMenu && (
                <div className="assign-day-bar">
                  <label htmlFor={`${formId}-assign-day`} className="control-label">
                    Quick-assign day:
                  </label>
                  <select
                    id={`${formId}-assign-day`}
                    className="select"
                    value={assignDay}
                    onChange={(e) => setAssignDay(e.target.value as DayOfWeek)}
                  >
                    {DAYS_OF_WEEK.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {recipes.map((recipe) => (
                <article key={recipe.id} className="swap-candidate-card">
                  <div className="swap-candidate-body">
                    <div className="swap-candidate-top">
                      <h2 className="swap-candidate-title">{recipe.title}</h2>
                      <div className="swap-candidate-badges">
                        <span className="bogo-tag deal">My Recipe</span>
                        <span className="time-pill">
                          <Clock size={12} />
                          {recipe.prepMinutes + recipe.cookMinutes}m
                        </span>
                        <span className="bogo-tag">{recipe.cuisine}</span>
                      </div>
                    </div>
                    <p className="swap-candidate-summary">{recipe.summary}</p>
                    <div className="check-detail">
                      {recipe.ingredients.length} ingredients · {recipe.baseServings} servings
                      {recipe.dietaryTags.length > 0 ? ` · ${recipe.dietaryTags.join(", ")}` : ""}
                    </div>
                  </div>
                  <div className="swap-candidate-footer">
                    <div className="recipe-row-actions">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => openEditForm(recipe)}
                      >
                        <Pencil size={13} />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onDeleteRecipe(recipe.id)}
                      >
                        <Trash2 size={13} />
                        Delete
                      </button>
                    </div>
                    {hasActiveMenu && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          onAssignToDay(recipe, assignDay);
                          setFeedback({
                            tone: "info",
                            text: `Assigned "${recipe.title}" to ${assignDay}.`
                          });
                        }}
                      >
                        <CalendarPlus size={14} />
                        Use on {assignDay.slice(0, 3)}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )
        ) : (
          <form className="custom-recipe-form" onSubmit={handleSubmit} noValidate>
            {formErrors.form && (
              <div className="field-error" role="alert">
                {formErrors.form}
              </div>
            )}

            <div className="form-grid-2">
              <div className="field-stack">
                <label htmlFor={`${formId}-title`} className="control-label">
                  Recipe Title *
                </label>
                <span id={`${formId}-title-hint`} className="field-hint">
                  e.g., Grandma&apos;s Chicken &amp; Rice Bake
                </span>
                <input
                  id={`${formId}-title`}
                  name="recipeTitle"
                  type="text"
                  className="input"
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formErrors.title) setFormErrors((p) => ({ ...p, title: "" }));
                  }}
                  aria-invalid={formErrors.title ? "true" : "false"}
                  aria-describedby={
                    formErrors.title
                      ? `${formId}-title-hint ${formId}-title-err`
                      : `${formId}-title-hint`
                  }
                />
                {formErrors.title && (
                  <span id={`${formId}-title-err`} className="field-error">
                    Error: {formErrors.title}
                  </span>
                )}
              </div>

              <div className="field-stack">
                <label htmlFor={`${formId}-cuisine`} className="control-label">
                  Cuisine
                </label>
                <span className="field-hint">Used to diversify back-to-back nights</span>
                <input
                  id={`${formId}-cuisine`}
                  name="recipeCuisine"
                  type="text"
                  className="input"
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                />
              </div>
            </div>

            <div className="field-stack">
              <label htmlFor={`${formId}-summary`} className="control-label">
                Short Description *
              </label>
              <span id={`${formId}-summary-hint`} className="field-hint">
                One sentence shown on the weekly menu card
              </span>
              <input
                id={`${formId}-summary`}
                name="recipeSummary"
                type="text"
                className="input"
                required
                value={summary}
                onChange={(e) => {
                  setSummary(e.target.value);
                  if (formErrors.summary) setFormErrors((p) => ({ ...p, summary: "" }));
                }}
                aria-invalid={formErrors.summary ? "true" : "false"}
                aria-describedby={
                  formErrors.summary
                    ? `${formId}-summary-hint ${formId}-summary-err`
                    : `${formId}-summary-hint`
                }
              />
              {formErrors.summary && (
                <span id={`${formId}-summary-err`} className="field-error">
                  Error: {formErrors.summary}
                </span>
              )}
            </div>

            <div className="form-grid-4">
              <div className="field-stack">
                <label htmlFor={`${formId}-protein`} className="control-label">
                  Main Protein
                </label>
                <input
                  id={`${formId}-protein`}
                  name="recipeProtein"
                  type="text"
                  className="input"
                  placeholder="chicken, vegetarian..."
                  value={primaryProtein}
                  onChange={(e) => setPrimaryProtein(e.target.value)}
                />
              </div>
              <div className="field-stack">
                <label htmlFor={`${formId}-servings`} className="control-label">
                  Servings
                </label>
                <input
                  id={`${formId}-servings`}
                  name="recipeServings"
                  type="number"
                  min={1}
                  max={12}
                  className="input"
                  value={baseServings}
                  onChange={(e) => setBaseServings(Number(e.target.value))}
                />
              </div>
              <div className="field-stack">
                <label htmlFor={`${formId}-prep`} className="control-label">
                  Prep (min)
                </label>
                <input
                  id={`${formId}-prep`}
                  name="recipePrepMinutes"
                  type="number"
                  min={0}
                  max={240}
                  className="input"
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(Number(e.target.value))}
                />
              </div>
              <div className="field-stack">
                <label htmlFor={`${formId}-cook`} className="control-label">
                  Cook (min)
                </label>
                <input
                  id={`${formId}-cook`}
                  name="recipeCookMinutes"
                  type="number"
                  min={0}
                  max={600}
                  className="input"
                  value={cookMinutes}
                  onChange={(e) => setCookMinutes(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="field-stack">
              <span className="control-label">Dietary Tags</span>
              <div className="tag-chip-row">
                {DIETARY_TAGS.map((tag) => {
                  const active = dietaryTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      className={`chip-btn ${active ? "active" : ""}`}
                      aria-pressed={active}
                      onClick={() => toggleDietary(tag)}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field-stack">
              <span className="control-label">Cooking Methods</span>
              <div className="tag-chip-row">
                {COOKING_METHODS.map((method) => {
                  const active = cookingMethods.includes(method.id);
                  return (
                    <button
                      key={method.id}
                      type="button"
                      className={`chip-btn ${active ? "active" : ""}`}
                      aria-pressed={active}
                      onClick={() => toggleMethod(method.id)}
                    >
                      {method.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field-stack">
              <div className="section-mini-head">
                <span className="control-label">Ingredients *</span>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setIngredients((prev) => [...prev, EMPTY_INGREDIENT()])}
                >
                  <Plus size={13} />
                  Add Row
                </button>
              </div>
              <span className="field-hint">
                Include plain product names (e.g., Chicken breasts, Marinara sauce) so BOGO matching hits automatically.
              </span>
              {ingredients.map((ing, idx) => (
                <div key={idx} className="recipe-ing-row">
                  <input
                    type="text"
                    name={`ingredientName-${idx}`}
                    className="input"
                    placeholder="Ingredient name"
                    aria-label={`Ingredient ${idx + 1} name`}
                    value={ing.name}
                    onChange={(e) => {
                      updateIngredient(idx, "name", e.target.value);
                      if (formErrors.ingredients) {
                        setFormErrors((p) => ({ ...p, ingredients: "" }));
                      }
                    }}
                  />
                  <input
                    type="number"
                    name={`ingredientQty-${idx}`}
                    min={0.1}
                    step="0.25"
                    className="input ing-qty-input"
                    aria-label={`Ingredient ${idx + 1} quantity`}
                    value={ing.quantityNum}
                    onChange={(e) =>
                      updateIngredient(idx, "quantityNum", Math.max(0.1, Number(e.target.value) || 1))
                    }
                  />
                  <input
                    type="text"
                    name={`ingredientUnit-${idx}`}
                    className="input ing-unit-input"
                    placeholder="unit"
                    aria-label={`Ingredient ${idx + 1} unit`}
                    value={ing.unit}
                    onChange={(e) => updateIngredient(idx, "unit", e.target.value)}
                  />
                  <select
                    name={`ingredientAisle-${idx}`}
                    className="select"
                    aria-label={`Ingredient ${idx + 1} aisle`}
                    value={ing.aisle}
                    onChange={(e) =>
                      updateIngredient(idx, "aisle", e.target.value as ShoppingAisle)
                    }
                  >
                    {AISLE_ORDER.map((aisle) => (
                      <option key={aisle} value={aisle}>
                        {aisle}
                      </option>
                    ))}
                  </select>
                  <label className="ing-pantry-check" title="Mark as pantry staple ($0)">
                    <input
                      type="checkbox"
                      name={`ingredientPantry-${idx}`}
                      checked={ing.isPantryStaple}
                      onChange={(e) =>
                        updateIngredient(idx, "isPantryStaple", e.target.checked)
                      }
                    />
                    Pantry
                  </label>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={ingredients.length === 1}
                    aria-label={`Remove ingredient ${idx + 1}`}
                    onClick={() =>
                      setIngredients((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {formErrors.ingredients && (
                <span className="field-error">Error: {formErrors.ingredients}</span>
              )}
            </div>

            <div className="field-stack">
              <label htmlFor={`${formId}-steps`} className="control-label">
                Cooking Steps (one per line) *
              </label>
              <span id={`${formId}-steps-hint`} className="field-hint">
                Include times like &ldquo;simmer 10 minutes&rdquo; for automatic Cook Mode timers.
              </span>
              <textarea
                id={`${formId}-steps`}
                name="recipeSteps"
                className="textarea"
                rows={4}
                required
                placeholder={"Brown chicken in olive oil for 6 minutes.\nPour in marinara and simmer 10 minutes."}
                value={stepsText}
                onChange={(e) => {
                  setStepsText(e.target.value);
                  if (formErrors.steps) setFormErrors((p) => ({ ...p, steps: "" }));
                }}
                aria-invalid={formErrors.steps ? "true" : "false"}
                aria-describedby={
                  formErrors.steps
                    ? `${formId}-steps-hint ${formId}-steps-err`
                    : `${formId}-steps-hint`
                }
              />
              {formErrors.steps && (
                <span id={`${formId}-steps-err`} className="field-error">
                  Error: {formErrors.steps}
                </span>
              )}
            </div>

            <div className="field-stack">
              <label htmlFor={`${formId}-tip`} className="control-label">
                Chef Tip (optional)
              </label>
              <input
                id={`${formId}-tip`}
                name="recipeChefTip"
                type="text"
                className="input"
                placeholder="Great way to use the second BOGO pack..."
                value={chefTip}
                onChange={(e) => setChefTip(e.target.value)}
              />
            </div>

            <div className="recipe-form-actions">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  resetForm();
                  setViewMode("list");
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingId ? "Save Changes" : "Save Recipe"}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
