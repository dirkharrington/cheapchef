import { useEffect, useState } from "react";
import type {
  BogoItem,
  CustomRecipe,
  MealPlanPreferences,
  PublixFlyerSummary,
  ShoppingAisle,
  WeeklyMenu,
  WeeklyPreset
} from "../../../shared/types";
import { AISLE_ORDER } from "../../../server/services/menuEditorService";

export const STORAGE_KEYS = {
  zip: "cheapchef:zip",
  bogos: "cheapchef:bogos",
  meta: "cheapchef:meta",
  prefs: "cheapchef:prefs",
  menu: "cheapchef:menu",
  checks: "cheapchef:checks",
  prepChecks: "cheapchef:prep-checks",
  presets: "cheapchef:presets",
  history: "cheapchef:history",
  aisleOrder: "cheapchef:aisle-order",
  customRecipes: "cheapchef:custom-recipes",
  bogoRulePinned: "cheapchef:bogo-rule-pinned",
  recipeNotes: "cheapchef:recipe-notes",
  recipeRatings: "cheapchef:recipe-ratings",
  cookedRecipes: "cheapchef:cooked-recipes"
};

export const DEFAULT_PANTRY_STAPLES = ["olive oil", "salt", "pepper", "garlic", "butter"];

export const DEFAULT_PREFS: MealPlanPreferences = {
  servings: 4,
  dietaryTags: [],
  maxPrepMinutes: undefined,
  pantryStaples: [...DEFAULT_PANTRY_STAPLES],
  fridgeItems: [],
  cookingMethods: [],
  cookNights: 7,
  nutritionGoals: [],
  mustUseBogoIds: [],
  avoidLastWeekRepeats: false,
  excludedIngredients: [],
  favoriteRecipeIds: [],
  hiddenRecipeIds: [],
  recipeRatings: {},
  bogoRule: "true-bogo"
};

export interface StoreMetaState {
  storeName?: string;
  validRange?: string;
  availableFlyers?: PublixFlyerSummary[];
  activeFlyerId?: string;
}

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function normalizeAisleOrder(raw: unknown): ShoppingAisle[] {
  if (!Array.isArray(raw)) return [...AISLE_ORDER];
  const validSet = new Set<ShoppingAisle>(AISLE_ORDER);
  const seen = new Set<ShoppingAisle>();
  const out: ShoppingAisle[] = [];
  for (const item of raw) {
    if (typeof item === "string" && validSet.has(item as ShoppingAisle) && !seen.has(item as ShoppingAisle)) {
      seen.add(item as ShoppingAisle);
      out.push(item as ShoppingAisle);
    }
  }
  for (const fallback of AISLE_ORDER) {
    if (!seen.has(fallback)) out.push(fallback);
  }
  return out;
}

export function usePersistentState() {
  const [zipCode, setZipCode] = useState<string>(() => readStorage(STORAGE_KEYS.zip, "33101"));
  const [bogoItems, setBogoItems] = useState<BogoItem[]>(() => readStorage(STORAGE_KEYS.bogos, []));
  const [storeMeta, setStoreMeta] = useState<StoreMetaState>(() => readStorage(STORAGE_KEYS.meta, {}));
  const [preferences, setPreferences] = useState<MealPlanPreferences>(() => ({
    ...DEFAULT_PREFS,
    ...readStorage<Partial<MealPlanPreferences>>(STORAGE_KEYS.prefs, {})
  }));
  const [bogoRulePinned, setBogoRulePinned] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.bogoRulePinned, false)
  );
  const [aisleOrder, setAisleOrder] = useState<ShoppingAisle[]>(() =>
    normalizeAisleOrder(readStorage(STORAGE_KEYS.aisleOrder, AISLE_ORDER))
  );
  const [customRecipes, setCustomRecipes] = useState<CustomRecipe[]>(() =>
    readStorage(STORAGE_KEYS.customRecipes, [])
  );
  const [recipeNotes, setRecipeNotes] = useState<Record<string, string>>(() =>
    readStorage(STORAGE_KEYS.recipeNotes, {})
  );
  const [recipeRatings, setRecipeRatings] = useState<Record<string, number>>(() =>
    readStorage(STORAGE_KEYS.recipeRatings, {})
  );
  const [cookedRecipeIds, setCookedRecipeIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.cookedRecipes, []).slice(0, 200)
  );
  const [savedPresets, setSavedPresets] = useState<WeeklyPreset[]>(() =>
    readStorage<WeeklyPreset[]>(STORAGE_KEYS.presets, []).slice(0, 5)
  );
  const [menu, setMenu] = useState<WeeklyMenu | null>(() => readStorage(STORAGE_KEYS.menu, null));
  const [checkedKeys, setCheckedKeys] = useState<Record<string, boolean>>(() =>
    readStorage(STORAGE_KEYS.checks, {})
  );
  const [prepChecks, setPrepChecks] = useState<Record<string, boolean>>(() =>
    readStorage(STORAGE_KEYS.prepChecks, {})
  );
  const [savedMenus, setSavedMenus] = useState<WeeklyMenu[]>(() =>
    readStorage(STORAGE_KEYS.history, [])
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.zip, JSON.stringify(zipCode));
  }, [zipCode]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bogos, JSON.stringify(bogoItems));
  }, [bogoItems]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.meta, JSON.stringify(storeMeta));
  }, [storeMeta]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(preferences));
  }, [preferences]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bogoRulePinned, JSON.stringify(bogoRulePinned));
  }, [bogoRulePinned]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.aisleOrder, JSON.stringify(aisleOrder));
  }, [aisleOrder]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customRecipes, JSON.stringify(customRecipes));
  }, [customRecipes]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.recipeNotes, JSON.stringify(recipeNotes));
  }, [recipeNotes]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.recipeRatings, JSON.stringify(recipeRatings));
  }, [recipeRatings]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cookedRecipes, JSON.stringify(cookedRecipeIds.slice(0, 200)));
  }, [cookedRecipeIds]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(savedPresets.slice(0, 5)));
  }, [savedPresets]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.menu, JSON.stringify(menu));
  }, [menu]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.checks, JSON.stringify(checkedKeys));
  }, [checkedKeys]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.prepChecks, JSON.stringify(prepChecks));
  }, [prepChecks]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(savedMenus));
  }, [savedMenus]);

  return {
    zipCode,
    setZipCode,
    bogoItems,
    setBogoItems,
    storeMeta,
    setStoreMeta,
    preferences,
    setPreferences,
    bogoRulePinned,
    setBogoRulePinned,
    aisleOrder,
    setAisleOrder,
    customRecipes,
    setCustomRecipes,
    recipeNotes,
    setRecipeNotes,
    recipeRatings,
    setRecipeRatings,
    cookedRecipeIds,
    setCookedRecipeIds,
    savedPresets,
    setSavedPresets,
    menu,
    setMenu,
    checkedKeys,
    setCheckedKeys,
    prepChecks,
    setPrepChecks,
    savedMenus,
    setSavedMenus
  };
}
