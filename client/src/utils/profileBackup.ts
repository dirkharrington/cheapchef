import { ProfileBackupSchema } from "../../../shared/schemas";
import type {
  CustomRecipe,
  MealPlanPreferences,
  ShoppingAisle,
  WeeklyMenu,
  WeeklyPreset
} from "../../../shared/types";
import type { ThemeOverride } from "./theme";

export interface CheapChefProfileData {
  zipCode: string;
  bogoRulePinned: boolean;
  preferences: MealPlanPreferences;
  aisleOrder: ShoppingAisle[];
  customRecipes: CustomRecipe[];
  savedMenus: WeeklyMenu[];
  activeMenu: WeeklyMenu | null;
  themeOverride: ThemeOverride;
  recipeNotes?: Record<string, string>;
  recipeRatings?: Record<string, number>;
  cookedRecipeIds?: string[];
  savedPresets?: WeeklyPreset[];
}

export interface CheapChefProfileBackup {
  schemaVersion: 1;
  app: "cheapchef";
  exportedAt: string;
  data: Partial<CheapChefProfileData>;
}

export interface ProfileBackupSummary {
  exportedAt: string;
  customRecipesCount: number;
  savedMenusCount: number;
  pantryCount: number;
  fridgeCount: number;
  favoritesCount: number;
  notesCount: number;
  ratingsCount: number;
  cookedCount: number;
  presetsCount: number;
  hasActiveMenu: boolean;
  zipCode?: string;
}

function capRatings(ratings: Record<string, number>): Record<string, number> {
  const entries = Object.entries(ratings)
    .filter(([, v]) => Number.isFinite(v) && v >= 1 && v <= 5)
    .map(([k, v]) => [k, Math.round(v)] as const)
    .slice(0, 200);
  return Object.fromEntries(entries);
}

export function buildProfileBackup(state: CheapChefProfileData): CheapChefProfileBackup {
  const cleanedNotes: Record<string, string> = {};
  for (const [k, v] of Object.entries(state.recipeNotes ?? {})) {
    const trimmed = v.trim();
    if (trimmed) cleanedNotes[k] = trimmed.slice(0, 500);
  }
  const cleanedRatings = capRatings(state.recipeRatings ?? {});
  return {
    schemaVersion: 1,
    app: "cheapchef",
    exportedAt: new Date().toISOString(),
    data: {
      zipCode: state.zipCode,
      bogoRulePinned: state.bogoRulePinned,
      preferences: {
        ...state.preferences,
        customRecipes: undefined,
        recipeRatings: undefined
      },
      aisleOrder: state.aisleOrder,
      customRecipes: state.customRecipes.slice(0, 50),
      savedMenus: state.savedMenus.slice(0, 20),
      activeMenu: state.activeMenu,
      themeOverride: state.themeOverride,
      recipeNotes: cleanedNotes,
      recipeRatings: cleanedRatings,
      cookedRecipeIds: Array.from(new Set(state.cookedRecipeIds ?? [])).slice(0, 200),
      savedPresets: (state.savedPresets ?? []).slice(0, 5)
    }
  };
}

export function downloadProfileBackup(state: CheapChefProfileData): void {
  const backup = buildProfileBackup(state);
  const datePart = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `cheapchef-backup-${datePart}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function summarizeProfileBackup(backup: CheapChefProfileBackup): ProfileBackupSummary {
  const d = backup.data;
  return {
    exportedAt: backup.exportedAt,
    customRecipesCount: d.customRecipes?.length ?? 0,
    savedMenusCount: d.savedMenus?.length ?? 0,
    pantryCount: d.preferences?.pantryStaples?.length ?? 0,
    fridgeCount: d.preferences?.fridgeItems?.length ?? 0,
    favoritesCount: d.preferences?.favoriteRecipeIds?.length ?? 0,
    notesCount: Object.keys(d.recipeNotes ?? {}).length,
    ratingsCount: Object.keys(d.recipeRatings ?? d.preferences?.recipeRatings ?? {}).length,
    cookedCount: d.cookedRecipeIds?.length ?? 0,
    presetsCount: d.savedPresets?.length ?? 0,
    hasActiveMenu: Boolean(d.activeMenu),
    zipCode: d.zipCode
  };
}

export function parseProfileBackup(
  rawJson: string
): { ok: true; backup: CheapChefProfileBackup } | { ok: false; error: string } {
  try {
    const parsedJson = JSON.parse(rawJson);
    const result = ProfileBackupSchema.safeParse(parsedJson);
    if (!result.success) {
      return {
        ok: false,
        error: "Invalid CheapChef backup format. Choose a JSON file exported from CheapChef Backup."
      };
    }
    return {
      ok: true,
      backup: result.data as CheapChefProfileBackup
    };
  } catch {
    return {
      ok: false,
      error: "Could not parse JSON file. Check that the file is valid JSON."
    };
  }
}

function dedupeStrings(a: string[] = [], b: string[] = []): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...a, ...b]) {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item.trim());
  }
  return out;
}

function capNotes(notes: Record<string, string>): Record<string, string> {
  const entries = Object.entries(notes)
    .map(([k, v]) => [k, v.trim().slice(0, 500)] as const)
    .filter(([, v]) => v.length > 0)
    .slice(0, 200);
  return Object.fromEntries(entries);
}

export function mergeProfileBackup(
  current: CheapChefProfileData,
  incoming: CheapChefProfileBackup,
  mode: "merge" | "replace"
): CheapChefProfileData {
  const d = incoming.data;
  const incomingRatings = d.recipeRatings ?? d.preferences?.recipeRatings ?? {};

  if (mode === "replace") {
    return {
      zipCode: d.zipCode ?? current.zipCode,
      bogoRulePinned: d.bogoRulePinned ?? false,
      preferences: {
        servings: d.preferences?.servings ?? 4,
        dietaryTags: d.preferences?.dietaryTags ?? [],
        maxPrepMinutes: d.preferences?.maxPrepMinutes,
        pantryStaples: d.preferences?.pantryStaples ?? [],
        fridgeItems: d.preferences?.fridgeItems ?? [],
        cookingMethods: d.preferences?.cookingMethods ?? [],
        cookNights: d.preferences?.cookNights ?? 7,
        nutritionGoals: d.preferences?.nutritionGoals ?? [],
        mustUseBogoIds: d.preferences?.mustUseBogoIds ?? [],
        avoidLastWeekRepeats: d.preferences?.avoidLastWeekRepeats ?? false,
        excludedIngredients: d.preferences?.excludedIngredients ?? [],
        weeklyBudget: d.preferences?.weeklyBudget,
        favoriteRecipeIds: d.preferences?.favoriteRecipeIds ?? [],
        hiddenRecipeIds: d.preferences?.hiddenRecipeIds ?? [],
        bogoRule: d.preferences?.bogoRule ?? "true-bogo"
      },
      aisleOrder: d.aisleOrder && d.aisleOrder.length > 0 ? d.aisleOrder : current.aisleOrder,
      customRecipes: (d.customRecipes ?? []).slice(0, 50),
      savedMenus: (d.savedMenus ?? []).slice(0, 20),
      activeMenu: d.activeMenu !== undefined ? d.activeMenu : current.activeMenu,
      themeOverride: d.themeOverride !== undefined ? d.themeOverride : current.themeOverride,
      recipeNotes: capNotes(d.recipeNotes ?? {}),
      recipeRatings: capRatings(incomingRatings),
      cookedRecipeIds: dedupeStrings(d.cookedRecipeIds ?? []).slice(0, 200),
      savedPresets: (d.savedPresets ?? []).slice(0, 5)
    };
  }

  // Merge mode: combine lists without losing existing saved items
  const recipeMap = new Map<string, CustomRecipe>();
  for (const r of current.customRecipes) recipeMap.set(r.id, r);
  for (const r of d.customRecipes ?? []) recipeMap.set(r.id, r);

  const presetMap = new Map<string, WeeklyPreset>();
  for (const p of current.savedPresets ?? []) presetMap.set(p.id, p);
  for (const p of d.savedPresets ?? []) presetMap.set(p.id, p);

  const menuMap = new Map<string, WeeklyMenu>();
  for (const m of d.savedMenus ?? []) menuMap.set(m.id, m);
  for (const m of current.savedMenus) {
    if (!menuMap.has(m.id)) menuMap.set(m.id, m);
  }
  const mergedMenus = Array.from(menuMap.values())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20);

  return {
    zipCode: current.zipCode || d.zipCode || "33101",
    bogoRulePinned: current.bogoRulePinned || Boolean(d.bogoRulePinned),
    preferences: {
      ...current.preferences,
      cookNights: current.preferences.cookNights ?? d.preferences?.cookNights ?? 7,
      avoidLastWeekRepeats:
        current.preferences.avoidLastWeekRepeats ?? d.preferences?.avoidLastWeekRepeats ?? false,
      mustUseBogoIds: dedupeStrings(
        current.preferences.mustUseBogoIds,
        d.preferences?.mustUseBogoIds
      ).slice(0, 20),
      pantryStaples: dedupeStrings(current.preferences.pantryStaples, d.preferences?.pantryStaples),
      fridgeItems: dedupeStrings(current.preferences.fridgeItems, d.preferences?.fridgeItems).slice(0, 25),
      excludedIngredients: dedupeStrings(
        current.preferences.excludedIngredients,
        d.preferences?.excludedIngredients
      ),
      favoriteRecipeIds: dedupeStrings(
        current.preferences.favoriteRecipeIds,
        d.preferences?.favoriteRecipeIds
      ),
      hiddenRecipeIds: dedupeStrings(
        current.preferences.hiddenRecipeIds,
        d.preferences?.hiddenRecipeIds
      ),
      cookingMethods: Array.from(
        new Set([...(current.preferences.cookingMethods ?? []), ...(d.preferences?.cookingMethods ?? [])])
      ),
      nutritionGoals: Array.from(
        new Set([...(current.preferences.nutritionGoals ?? []), ...(d.preferences?.nutritionGoals ?? [])])
      )
    },
    aisleOrder: current.aisleOrder,
    customRecipes: Array.from(recipeMap.values()).slice(0, 50),
    savedMenus: mergedMenus,
    activeMenu: current.activeMenu ?? d.activeMenu ?? null,
    themeOverride: current.themeOverride ?? d.themeOverride ?? null,
    recipeNotes: capNotes({ ...(current.recipeNotes ?? {}), ...(d.recipeNotes ?? {}) }),
    recipeRatings: capRatings({ ...incomingRatings, ...(current.recipeRatings ?? {}) }),
    cookedRecipeIds: dedupeStrings(current.cookedRecipeIds, d.cookedRecipeIds).slice(0, 200),
    savedPresets: Array.from(presetMap.values()).slice(0, 5)
  };
}
