import type { MealPlanPreferences, WeeklyPreset } from "../../../shared/types";

export const MAX_CUSTOM_PRESETS = 5;

export const BUILT_IN_PRESETS: WeeklyPreset[] = [
  {
    id: "busy-weeknight",
    name: "Busy Weeknight",
    cookNights: 5,
    maxPrepMinutes: 30,
    dietaryTags: [],
    cookingMethods: ["one-pot", "sheet-pan"],
    nutritionGoals: [],
    builtIn: true
  },
  {
    id: "high-protein-cut",
    name: "High-Protein Cut",
    cookNights: 5,
    dietaryTags: [],
    cookingMethods: [],
    nutritionGoals: ["high-protein", "light"],
    builtIn: true
  },
  {
    id: "budget-max",
    name: "Budget Max",
    cookNights: 4,
    dietaryTags: [],
    cookingMethods: [],
    nutritionGoals: [],
    weeklyBudget: 55,
    builtIn: true
  },
  {
    id: "classic-7",
    name: "Classic 7-Night",
    cookNights: 7,
    dietaryTags: [],
    cookingMethods: [],
    nutritionGoals: [],
    builtIn: true
  }
];

function sameStringSet(a: string[] = [], b: string[] = []): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a.map((v) => v.toLowerCase()));
  return b.every((v) => setA.has(v.toLowerCase()));
}

export function applyWeeklyPreset(
  current: MealPlanPreferences,
  preset: WeeklyPreset
): MealPlanPreferences {
  return {
    ...current,
    ...(typeof preset.servings === "number" ? { servings: preset.servings } : {}),
    cookNights: preset.cookNights ?? 7,
    maxPrepMinutes: preset.maxPrepMinutes,
    dietaryTags: [...preset.dietaryTags],
    cookingMethods: [...preset.cookingMethods],
    nutritionGoals: [...preset.nutritionGoals],
    weeklyBudget: preset.weeklyBudget,
    ...(typeof preset.avoidLastWeekRepeats === "boolean"
      ? { avoidLastWeekRepeats: preset.avoidLastWeekRepeats }
      : {})
  };
}

export function matchesWeeklyPreset(
  prefs: MealPlanPreferences,
  preset: WeeklyPreset
): boolean {
  const cookNights = prefs.cookNights ?? 7;
  const targetCook = preset.cookNights ?? 7;
  if (cookNights !== targetCook) return false;
  if (typeof preset.servings === "number" && prefs.servings !== preset.servings) return false;
  if ((prefs.maxPrepMinutes ?? undefined) !== (preset.maxPrepMinutes ?? undefined)) return false;
  if ((prefs.weeklyBudget ?? undefined) !== (preset.weeklyBudget ?? undefined)) return false;
  if (!sameStringSet(prefs.dietaryTags, preset.dietaryTags)) return false;
  if (!sameStringSet(prefs.cookingMethods ?? [], preset.cookingMethods)) return false;
  if (!sameStringSet(prefs.nutritionGoals ?? [], preset.nutritionGoals)) return false;
  if (
    typeof preset.avoidLastWeekRepeats === "boolean" &&
    Boolean(prefs.avoidLastWeekRepeats) !== preset.avoidLastWeekRepeats
  ) {
    return false;
  }
  return true;
}

export function createCustomPreset(
  rawName: string,
  prefs: MealPlanPreferences
): WeeklyPreset | null {
  const name = rawName.trim().slice(0, 40);
  if (name.length < 2) return null;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const cookRaw = prefs.cookNights ?? 7;
  const cookNights: 4 | 5 | 7 = cookRaw === 4 || cookRaw === 5 ? cookRaw : 7;

  return {
    id: `preset-${slug || "custom"}-${Date.now().toString(36)}`,
    name,
    servings: prefs.servings,
    cookNights,
    ...(prefs.maxPrepMinutes ? { maxPrepMinutes: prefs.maxPrepMinutes } : {}),
    dietaryTags: [...prefs.dietaryTags],
    cookingMethods: [...(prefs.cookingMethods ?? [])],
    nutritionGoals: [...(prefs.nutritionGoals ?? [])],
    ...(typeof prefs.weeklyBudget === "number" && prefs.weeklyBudget > 0
      ? { weeklyBudget: prefs.weeklyBudget }
      : {}),
    ...(prefs.avoidLastWeekRepeats ? { avoidLastWeekRepeats: true } : {}),
    builtIn: false
  };
}
