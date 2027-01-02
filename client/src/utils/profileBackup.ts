import { ProfileBackupSchema } from "../../../shared/schemas";
import type {
  CustomRecipe,
  MealPlanPreferences,
  ShoppingAisle,
  WeeklyMenu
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
  hasActiveMenu: boolean;
  zipCode?: string;
}

export function buildProfileBackup(state: CheapChefProfileData): CheapChefProfileBackup {
  return {
    schemaVersion: 1,
    app: "cheapchef",
    exportedAt: new Date().toISOString(),
    data: {
      zipCode: state.zipCode,
      bogoRulePinned: state.bogoRulePinned,
      preferences: {
        ...state.preferences,
        customRecipes: undefined
      },
      aisleOrder: state.aisleOrder,
      customRecipes: state.customRecipes.slice(0, 50),
      savedMenus: state.savedMenus.slice(0, 10),
      activeMenu: state.activeMenu,
      themeOverride: state.themeOverride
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

export function mergeProfileBackup(
  current: CheapChefProfileData,
  incoming: CheapChefProfileBackup,
  mode: "merge" | "replace"
): CheapChefProfileData {
  const d = incoming.data;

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
        excludedIngredients: d.preferences?.excludedIngredients ?? [],
        weeklyBudget: d.preferences?.weeklyBudget,
        favoriteRecipeIds: d.preferences?.favoriteRecipeIds ?? [],
        hiddenRecipeIds: d.preferences?.hiddenRecipeIds ?? [],
        bogoRule: d.preferences?.bogoRule ?? "true-bogo"
      },
      aisleOrder: d.aisleOrder && d.aisleOrder.length > 0 ? d.aisleOrder : current.aisleOrder,
      customRecipes: (d.customRecipes ?? []).slice(0, 50),
      savedMenus: (d.savedMenus ?? []).slice(0, 10),
      activeMenu: d.activeMenu !== undefined ? d.activeMenu : current.activeMenu,
      themeOverride: d.themeOverride !== undefined ? d.themeOverride : current.themeOverride
    };
  }

  // Merge mode: combine lists without losing existing saved items
  const recipeMap = new Map<string, CustomRecipe>();
  for (const r of current.customRecipes) recipeMap.set(r.id, r);
  for (const r of d.customRecipes ?? []) recipeMap.set(r.id, r);

  const menuMap = new Map<string, WeeklyMenu>();
  for (const m of d.savedMenus ?? []) menuMap.set(m.id, m);
  for (const m of current.savedMenus) {
    if (!menuMap.has(m.id)) menuMap.set(m.id, m);
  }
  const mergedMenus = Array.from(menuMap.values())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10);

  return {
    zipCode: current.zipCode || d.zipCode || "33101",
    bogoRulePinned: current.bogoRulePinned || Boolean(d.bogoRulePinned),
    preferences: {
      ...current.preferences,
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
      )
    },
    aisleOrder: current.aisleOrder,
    customRecipes: Array.from(recipeMap.values()).slice(0, 50),
    savedMenus: mergedMenus,
    activeMenu: current.activeMenu ?? d.activeMenu ?? null,
    themeOverride: current.themeOverride ?? d.themeOverride ?? null
  };
}
