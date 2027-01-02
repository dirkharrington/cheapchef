import { useEffect, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  BookOpen,
  CalendarDays,
  CalendarPlus,
  Check,
  Download,
  History,
  Link2,
  Loader2,
  Lock,
  Moon,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  ShoppingCart,
  Sparkles,
  Sun,
  Undo2,
  Unlock,
  Utensils,
  WifiOff
} from "lucide-react";
import type {
  BogoItem,
  CustomRecipe,
  CustomShoppingItem,
  DayOfWeek,
  DayRecipe,
  MealPlanPreferences,
  PublixBogoRule,
  PublixFlyerSummary,
  ShoppingAisle,
  SkipReason,
  WeeklyMenu
} from "../../shared/types";
import { classifyBogoItem, slugifyId } from "../../server/services/bogoParser";
import {
  buildDayRecipeFromCustomRecipe,
  getSwapCandidatesForDay
} from "../../server/services/localMenuService";
import {
  AISLE_ORDER,
  addCustomShoppingItem,
  applyBogoRuleToMenu,
  mapCategoryToAisle,
  markIngredientAsPantry,
  moveDayByOffset,
  pruneCheckedKeys,
  removeCustomShoppingItem,
  replaceDayRecipe,
  repriceMenuWithBogos,
  restoreAllSkippedDays,
  setSkipReason,
  swapDaySlots,
  toggleLockDay,
  toggleSkipDay,
  unlockAllDays
} from "../../server/services/menuEditorService";
import { inferPublixBogoRuleFromZip } from "../../server/services/pricingService";
import {
  fetchBogosByZip,
  fetchSampleBogos,
  generateMenu,
  getHealth,
  parsePastedBogos,
  swapMenuDay
} from "./api";
import { BogoList } from "./components/BogoList";
import { BogoLoader } from "./components/BogoLoader";
import { MenuControls } from "./components/MenuControls";
import { MenuHistoryModal } from "./components/MenuHistoryModal";
import { MyRecipesModal } from "./components/MyRecipesModal";
import { PrepGuide } from "./components/PrepGuide";
import { RecipeModal } from "./components/RecipeModal";
import { ShoppingList } from "./components/ShoppingList";
import { SwapRecipeModal } from "./components/SwapRecipeModal";
import { WeeklyMenuGrid } from "./components/WeeklyMenuGrid";
import { downloadMenuCalendarIcs } from "./utils/calendarExport";
import { decodeMenuFromShareHash, encodeMenuToShareHash } from "./utils/menuShare";
import { isStandaloneDisplayMode, type BeforeInstallPromptEvent } from "./utils/pwa";
import {
  applyColorSchemeMeta,
  getColorSchemeStorageKey,
  getEffectiveColorScheme,
  getStoredColorScheme,
  toggleComfortColorScheme,
  type ResolvedTheme,
  type ThemeOverride
} from "./utils/theme";

const STORAGE_KEYS = {
  zip: "cheapchef:zip",
  bogos: "cheapchef:bogos",
  meta: "cheapchef:meta",
  prefs: "cheapchef:prefs",
  menu: "cheapchef:menu",
  checks: "cheapchef:checks",
  history: "cheapchef:history",
  aisleOrder: "cheapchef:aisle-order",
  customRecipes: "cheapchef:custom-recipes",
  bogoRulePinned: "cheapchef:bogo-rule-pinned"
};

const MAX_UNDO_HISTORY = 15;
const MAX_SAVED_MENUS = 10;

const DEFAULT_PANTRY_STAPLES = ["olive oil", "salt", "pepper", "garlic", "butter"];

const DEFAULT_PREFS: MealPlanPreferences = {
  servings: 4,
  dietaryTags: [],
  maxPrepMinutes: undefined,
  pantryStaples: [...DEFAULT_PANTRY_STAPLES],
  excludedIngredients: [],
  favoriteRecipeIds: [],
  hiddenRecipeIds: [],
  bogoRule: "true-bogo"
};

type ActiveView = "menu" | "shopping" | "prep";
const VIEW_ORDER: ActiveView[] = ["menu", "shopping", "prep"];

interface StoreMetaState {
  storeName?: string;
  validRange?: string;
  availableFlyers?: PublixFlyerSummary[];
  activeFlyerId?: string;
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeAisleOrder(raw: unknown): ShoppingAisle[] {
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

export function App() {
  const [zipCode, setZipCode] = useState<string>(() =>
    readStorage(STORAGE_KEYS.zip, "33101")
  );
  const [bogoItems, setBogoItems] = useState<BogoItem[]>(() =>
    readStorage(STORAGE_KEYS.bogos, [])
  );
  const [storeMeta, setStoreMeta] = useState<StoreMetaState>(() =>
    readStorage(STORAGE_KEYS.meta, {})
  );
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
  const [menu, setMenu] = useState<WeeklyMenu | null>(() =>
    readStorage(STORAGE_KEYS.menu, null)
  );
  const [checkedKeys, setCheckedKeys] = useState<Record<string, boolean>>(() =>
    readStorage(STORAGE_KEYS.checks, {})
  );
  const [savedMenus, setSavedMenus] = useState<WeeklyMenu[]>(() =>
    readStorage(STORAGE_KEYS.history, [])
  );

  const [themeOverride, setThemeOverride] = useState<ThemeOverride>(() =>
    getStoredColorScheme()
  );
  const [effectiveTheme, setEffectiveTheme] = useState<ResolvedTheme>(() =>
    getEffectiveColorScheme()
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const [loadingBogos, setLoadingBogos] = useState(false);
  const [generatingMenu, setGeneratingMenu] = useState(false);
  const [rerollingUnlocked, setRerollingUnlocked] = useState(false);
  const [swappingDay, setSwappingDay] = useState<DayOfWeek | null>(null);
  const [swapPickerDay, setSwapPickerDay] = useState<DayOfWeek | null>(null);
  const [showAllCatalogInPicker, setShowAllCatalogInPicker] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [myRecipesOpen, setMyRecipesOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [sharedMenuPreview, setSharedMenuPreview] = useState<WeeklyMenu | null>(null);
  const [menuHistory, setMenuHistory] = useState<WeeklyMenu[]>([]);
  const [seenTitlesByDay, setSeenTitlesByDay] = useState<Partial<Record<DayOfWeek, string[]>>>({});
  const [rerollSeed, setRerollSeed] = useState(1);
  const [statusAnnouncement, setStatusAnnouncement] = useState("");

  const [bogoNotice, setBogoNotice] = useState<string | undefined>();
  const [bogoError, setBogoError] = useState<string | undefined>();
  const [menuNotice, setMenuNotice] = useState<string | undefined>();
  const [menuError, setMenuError] = useState<string | undefined>();
  const [geminiAvailable, setGeminiAvailable] = useState(false);
  const [appleNotesAvailable, setAppleNotesAvailable] = useState(false);
  const [mode, setMode] = useState<"auto" | "gemini" | "local">("auto");
  const [activeView, setActiveView] = useState<ActiveView>("menu");
  const [selectedRecipe, setSelectedRecipe] = useState<DayRecipe | null>(null);

  useEffect(() => {
    getHealth()
      .then((res) => {
        setGeminiAvailable(res.geminiAvailable);
        setAppleNotesAvailable(res.appleNotesAvailable);
      })
      .catch(() => {
        setGeminiAvailable(false);
        setAppleNotesAvailable(false);
      });
  }, []);

  // Track system color-scheme & cross-tab override changes (never clears stored override)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const syncTheme = () => {
      const stored = getStoredColorScheme();
      setThemeOverride(stored);
      setEffectiveTheme(getEffectiveColorScheme(stored));
      applyColorSchemeMeta(stored);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === getColorSchemeStorageKey() || e.key === null) syncTheme();
    };
    mq?.addEventListener?.("change", syncTheme);
    window.addEventListener("storage", onStorage);
    return () => {
      mq?.removeEventListener?.("change", syncTheme);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // Track online/offline state & optional install prompt
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      if (isStandaloneDisplayMode()) return;
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Load shared menu preview if URL contains #plan=...
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (!hash.startsWith("#plan=")) return;
    decodeMenuFromShareHash(hash).then((decoded) => {
      if (decoded) {
        setSharedMenuPreview(decoded);
      }
    });
  }, []);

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
    localStorage.setItem(STORAGE_KEYS.menu, JSON.stringify(menu));
  }, [menu]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.checks, JSON.stringify(checkedKeys));
  }, [checkedKeys]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(savedMenus));
  }, [savedMenus]);

  const effectivePreferences = useMemo<MealPlanPreferences>(
    () => ({
      ...preferences,
      customRecipes
    }),
    [preferences, customRecipes]
  );

  const selectedBogoCount = useMemo(
    () => bogoItems.filter((item) => item.selected).length,
    [bogoItems]
  );

  const selectedNonDinnerBogos = useMemo(() => {
    if (!menu) return [];
    const usedNames = new Set([
      ...menu.shoppingList.bogo.map((i) => i.name.toLowerCase()),
      ...(menu.shoppingList.custom ?? []).map((i) => i.name.toLowerCase())
    ]);
    return bogoItems.filter(
      (item) => item.selected && !item.isCookingIngredient && !usedNames.has(item.name.toLowerCase())
    );
  }, [bogoItems, menu]);

  const totalShoppingCount = useMemo(() => {
    if (!menu) return 0;
    return (
      menu.shoppingList.bogo.length +
      menu.shoppingList.filler.length +
      menu.shoppingList.pantry.length +
      (menu.shoppingList.custom?.length ?? 0)
    );
  }, [menu]);

  const menuStats = useMemo(() => {
    if (!menu) {
      return { activeCount: 0, lockedCount: 0, skippedCount: 0, unlockedActiveCount: 0 };
    }
    let activeCount = 0;
    let lockedCount = 0;
    let skippedCount = 0;
    let unlockedActiveCount = 0;
    for (const day of menu.days) {
      if (day.skipped) {
        skippedCount += 1;
      } else {
        activeCount += 1;
        if (day.locked) lockedCount += 1;
        else unlockedActiveCount += 1;
      }
    }
    return { activeCount, lockedCount, skippedCount, unlockedActiveCount };
  }, [menu]);

  const hasMenuEdits = menuStats.lockedCount > 0 || menuStats.skippedCount > 0;

  const favoriteRecipeIds = preferences.favoriteRecipeIds ?? [];
  const hiddenRecipeIds = preferences.hiddenRecipeIds ?? [];

  const swapCandidates = useMemo(() => {
    if (!menu || !swapPickerDay) return [];
    return getSwapCandidatesForDay({
      menu,
      day: swapPickerDay,
      bogoItems,
      preferences: effectivePreferences,
      includeRelaxed: showAllCatalogInPicker
    });
  }, [menu, swapPickerDay, bogoItems, effectivePreferences, showAllCatalogInPicker]);

  const currentSwapTargetRecipe = useMemo(() => {
    if (!menu || !swapPickerDay) return null;
    return menu.days.find((d) => d.day === swapPickerDay) ?? null;
  }, [menu, swapPickerDay]);

  const announce = (message: string) => {
    setStatusAnnouncement("");
    requestAnimationFrame(() => setStatusAnnouncement(message));
  };

  const archiveMenu = (nextMenu: WeeklyMenu) => {
    setSavedMenus((prev) => [
      nextMenu,
      ...prev.filter((m) => m.id !== nextMenu.id)
    ].slice(0, MAX_SAVED_MENUS));
  };

  const commitMenuEdit = (nextMenu: WeeklyMenu, announcement: string) => {
    if (menu) {
      setMenuHistory((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), menu]);
    }
    setMenu(nextMenu);
    setCheckedKeys((prev) => pruneCheckedKeys(prev, nextMenu));
    setSelectedRecipe((prev) => {
      if (!prev) return null;
      const updated = nextMenu.days.find((d) => d.day === prev.day);
      if (!updated || updated.skipped) return null;
      return updated;
    });
    announce(announcement);
  };

  const handleFetchZip = async (zip: string, refresh = false, flyerId?: string) => {
    setLoadingBogos(true);
    setBogoError(undefined);
    setBogoNotice(undefined);
    setZipCode(zip);
    if (!bogoRulePinned) {
      const inferredRule = inferPublixBogoRuleFromZip(zip);
      setPreferences((prev) => ({ ...prev, bogoRule: inferredRule }));
    }
    try {
      const data = await fetchBogosByZip(zip, refresh, flyerId);
      setBogoItems(data.items);
      setStoreMeta({
        storeName: data.storeName,
        validRange: data.validRange,
        availableFlyers: data.availableFlyers,
        activeFlyerId: data.activeFlyerId
      });
      setBogoNotice(data.notice);
    } catch (err) {
      setBogoError(err instanceof Error ? err.message : "Failed to fetch Publix BOGOs.");
    } finally {
      setLoadingBogos(false);
    }
  };

  const handleParsePaste = async (rawText: string) => {
    setLoadingBogos(true);
    setBogoError(undefined);
    setBogoNotice(undefined);
    try {
      const data = await parsePastedBogos(rawText);
      setBogoItems(data.items);
      setStoreMeta({ storeName: data.storeName, validRange: data.validRange });
    } catch (err) {
      setBogoError(err instanceof Error ? err.message : "Could not parse BOGO text.");
    } finally {
      setLoadingBogos(false);
    }
  };

  const handleLoadSample = async () => {
    setLoadingBogos(true);
    setBogoError(undefined);
    setBogoNotice(undefined);
    try {
      const data = await fetchSampleBogos();
      setBogoItems(data.items);
      setStoreMeta({ storeName: data.storeName, validRange: data.validRange });
    } catch (err) {
      setBogoError(err instanceof Error ? err.message : "Could not load sample BOGOs.");
    } finally {
      setLoadingBogos(false);
    }
  };

  const handleToggleItem = (id: string) => {
    setBogoItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  const handleSelectCookingOnly = () => {
    setBogoItems((prev) =>
      prev.map((item) => ({ ...item, selected: item.isCookingIngredient }))
    );
  };

  const handleClearSelection = () => {
    setBogoItems((prev) => prev.map((item) => ({ ...item, selected: false })));
  };

  const handleAddCustomBogo = (name: string, price: number | null) => {
    const { category, isCookingIngredient } = classifyBogoItem(name);
    const newItem: BogoItem = {
      id: slugifyId("custom", name, Date.now()),
      name,
      price,
      priceText: price !== null ? `BOGO · $${price.toFixed(2)}` : "BOGO",
      saleStory: "Buy 1 Get 1 Free",
      category,
      isCookingIngredient,
      source: "manual",
      selected: true
    };
    setBogoItems((prev) => [newItem, ...prev]);
    announce(`Added custom BOGO deal: ${name}.`);
  };

  const handleUpdateBogoPrice = (id: string, price: number | null) => {
    const nextBogos = bogoItems.map((item) => {
      if (item.id !== id) return item;
      return {
        ...item,
        price,
        priceText: price !== null ? `BOGO · $${price.toFixed(2)}` : "BOGO"
      };
    });
    setBogoItems(nextBogos);
    if (menu) {
      const repriced = repriceMenuWithBogos(menu, nextBogos);
      commitMenuEdit(
        repriced,
        price !== null
          ? `Updated shelf price to $${price.toFixed(2)} and recalculated totals.`
          : "Cleared custom shelf price."
      );
    }
  };

  const handleGenerateMenu = async () => {
    setGeneratingMenu(true);
    setMenuError(undefined);
    setMenuNotice(undefined);
    try {
      const res = await generateMenu({
        bogoItems,
        preferences: effectivePreferences,
        zipCode,
        validRange: storeMeta.validRange,
        mode
      });
      setMenu(res.menu);
      archiveMenu(res.menu);
      setMenuHistory([]);
      setSeenTitlesByDay({});
      setRerollSeed(1);
      setMenuNotice(res.fallbackNotice);
      setCheckedKeys({});
      setSelectedRecipe(null);
      setSwapPickerDay(null);
      setActiveView("menu");
      announce("Built a fresh 7-day dinner menu.");
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : "Failed to generate weekly menu.");
    } finally {
      setGeneratingMenu(false);
    }
  };

  const handleRerollUnlocked = async () => {
    if (!menu || menuStats.unlockedActiveCount === 0) return;
    setRerollingUnlocked(true);
    setMenuError(undefined);
    setMenuNotice(undefined);
    const preservedDays = menu.days.filter((d) => d.locked || d.skipped);
    const unlockedDays = menu.days.filter((d) => !d.locked && !d.skipped);
    const nextSeed = rerollSeed;
    setRerollSeed((s) => s + 1);

    try {
      const res = await generateMenu({
        bogoItems,
        preferences: effectivePreferences,
        zipCode,
        validRange: storeMeta.validRange,
        mode,
        preservedDays,
        excludeRecipeIds: unlockedDays
          .map((d) => d.recipeId)
          .filter((id): id is string => Boolean(id)),
        excludeTitles: unlockedDays.map((d) => d.title),
        variationSeed: nextSeed
      });
      const preservedCustom = menu.shoppingList.custom ?? [];
      const mergedMenu =
        preservedCustom.length > 0
          ? {
              ...res.menu,
              shoppingList: { ...res.menu.shoppingList, custom: preservedCustom }
            }
          : res.menu;
      setMenuNotice(res.fallbackNotice);
      commitMenuEdit(
        mergedMenu,
        `Rerolled ${unlockedDays.length} unlocked ${unlockedDays.length === 1 ? "dinner" : "dinners"} while keeping locked and skipped nights.`
      );
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : "Failed to reroll unlocked dinners.");
    } finally {
      setRerollingUnlocked(false);
    }
  };

  const handleToggleLock = (day: DayOfWeek) => {
    if (!menu) return;
    const nextMenu = toggleLockDay(menu, day);
    const updated = nextMenu.days.find((d) => d.day === day);
    commitMenuEdit(
      nextMenu,
      updated?.locked
        ? `Locked ${day} dinner: ${updated.title}.`
        : `Unlocked ${day} dinner.`
    );
  };

  const handleToggleSkip = (day: DayOfWeek, reason: SkipReason = "eating-out") => {
    if (!menu) return;
    const before = menu.days.find((d) => d.day === day);
    const nextMenu = toggleSkipDay(menu, day, bogoItems, reason);
    commitMenuEdit(
      nextMenu,
      before?.skipped
        ? `Restored ${day} dinner: ${before.title}.`
        : `Skipped ${day} dinner. Shopping list and totals updated.`
    );
  };

  const handleChangeSkipReason = (day: DayOfWeek, reason: SkipReason) => {
    if (!menu) return;
    const nextMenu = setSkipReason(menu, day, reason);
    const label =
      reason === "leftovers" ? "Leftovers" : reason === "eating-out" ? "Eating Out" : "Night Off";
    commitMenuEdit(nextMenu, `Updated ${day} skip reason to ${label}.`);
  };

  const handleMoveDay = (day: DayOfWeek, offset: -1 | 1) => {
    if (!menu) return;
    const nextMenu = moveDayByOffset(menu, day, offset, bogoItems);
    if (nextMenu === menu) return;
    commitMenuEdit(
      nextMenu,
      offset < 0 ? `Moved ${day} dinner one day earlier.` : `Moved ${day} dinner one day later.`
    );
  };

  const handleSwapDaySlots = (fromDay: DayOfWeek, toDay: DayOfWeek) => {
    if (!menu || fromDay === toDay) return;
    const nextMenu = swapDaySlots(menu, fromDay, toDay, bogoItems);
    commitMenuEdit(nextMenu, `Swapped ${fromDay} and ${toDay} dinners.`);
  };

  const handleQuickSwap = async (day: DayOfWeek) => {
    if (!menu) return;
    const currentDay = menu.days.find((d) => d.day === day);
    const excludeTitles = Array.from(
      new Set([
        ...(seenTitlesByDay[day] ?? []),
        ...(currentDay && !currentDay.skipped ? [currentDay.title] : [])
      ])
    );

    setSwappingDay(day);
    setMenuError(undefined);
    setMenuNotice(undefined);
    try {
      const res = await swapMenuDay({
        menu,
        day,
        bogoItems,
        preferences: effectivePreferences,
        excludeTitles,
        mode
      });
      setSeenTitlesByDay((prev) => ({
        ...prev,
        [day]: Array.from(new Set([...excludeTitles, res.swappedDay.title])).slice(-12)
      }));
      setMenuNotice(res.fallbackNotice);
      commitMenuEdit(res.menu, `Swapped ${day} dinner to ${res.swappedDay.title}.`);
      setSwapPickerDay((prev) => (prev === day ? null : prev));
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : `Failed to swap ${day} dinner.`);
    } finally {
      setSwappingDay(null);
    }
  };

  const handleSelectSwapCandidate = (day: DayOfWeek, recipe: DayRecipe) => {
    if (!menu) return;
    const nextMenu = replaceDayRecipe(menu, day, recipe, bogoItems);
    setSeenTitlesByDay((prev) => ({
      ...prev,
      [day]: Array.from(new Set([...(prev[day] ?? []), recipe.title])).slice(-12)
    }));
    setSwapPickerDay(null);
    commitMenuEdit(nextMenu, `Replaced ${day} dinner with ${recipe.title}.`);
  };

  const handleChangeBogoRule = (rule: PublixBogoRule) => {
    setBogoRulePinned(true);
    setPreferences((prev) => ({ ...prev, bogoRule: rule }));
    if (menu) {
      const updated = applyBogoRuleToMenu(menu, bogoItems, rule);
      commitMenuEdit(
        updated,
        rule === "half-price-singles"
          ? "Switched to Half-Off Singles pricing (non-FL Publix)."
          : "Switched to FL Buy-2-Get-1-Free BOGO pricing."
      );
    } else {
      announce(
        rule === "half-price-singles"
          ? "Selected Half-Off Singles pricing (non-FL Publix)."
          : "Selected FL Buy-2-Get-1-Free BOGO pricing."
      );
    }
  };

  const handleToggleTheme = () => {
    const { override, resolved } = toggleComfortColorScheme();
    setThemeOverride(override);
    setEffectiveTheme(resolved);
    announce(
      override === null
        ? `Following system ${resolved} appearance.`
        : `Switched to ${resolved} mode.`
    );
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch {
      // Prompt dismissed or unavailable
    } finally {
      setInstallPrompt(null);
    }
  };

  const handleSaveCustomRecipe = (recipe: CustomRecipe) => {
    setCustomRecipes((prev) => {
      const idx = prev.findIndex((r) => r.id === recipe.id);
      if (idx === -1) return [recipe, ...prev];
      const next = [...prev];
      next[idx] = recipe;
      return next;
    });
    announce(`Saved custom recipe: ${recipe.title}.`);
  };

  const handleDeleteCustomRecipe = (id: string) => {
    setCustomRecipes((prev) => prev.filter((r) => r.id !== id));
    announce("Deleted custom recipe.");
  };

  const handleImportCustomRecipes = (incoming: CustomRecipe[]) => {
    setCustomRecipes((prev) => {
      const byId = new Map(prev.map((r) => [r.id, r]));
      for (const item of incoming) byId.set(item.id, item);
      return Array.from(byId.values()).slice(0, 50);
    });
    announce(`Imported ${incoming.length} custom ${incoming.length === 1 ? "recipe" : "recipes"}.`);
  };

  const handleAssignCustomRecipeToDay = (recipe: CustomRecipe, day: DayOfWeek) => {
    if (!menu) return;
    const built = buildDayRecipeFromCustomRecipe(
      day,
      recipe,
      bogoItems,
      effectivePreferences
    );
    const nextMenu = replaceDayRecipe(menu, day, built, bogoItems);
    commitMenuEdit(nextMenu, `Assigned ${recipe.title} to ${day}.`);
  };

  const handleToggleFavorite = (recipeId: string, title: string) => {
    const exists = favoriteRecipeIds.includes(recipeId);
    const nextFavs = exists
      ? favoriteRecipeIds.filter((id) => id !== recipeId)
      : [...favoriteRecipeIds, recipeId];
    setPreferences((prev) => ({ ...prev, favoriteRecipeIds: nextFavs }));
    announce(exists ? `Removed ${title} from favorites.` : `Added ${title} to favorites.`);
  };

  const handleToggleHidden = (recipeId: string, title: string) => {
    const exists = hiddenRecipeIds.includes(recipeId);
    const nextHidden = exists
      ? hiddenRecipeIds.filter((id) => id !== recipeId)
      : [...hiddenRecipeIds, recipeId];
    setPreferences((prev) => ({ ...prev, hiddenRecipeIds: nextHidden }));
    announce(
      exists
        ? `Unhid ${title} — eligible in future menus.`
        : `Hid ${title} — avoided in future menus.`
    );
  };

  const handleMarkAsPantry = (ingredientName: string) => {
    if (!menu) return;
    const norm = ingredientName.trim().toLowerCase();
    if (norm && !preferences.pantryStaples.includes(norm)) {
      setPreferences((prev) => ({
        ...prev,
        pantryStaples: [...prev.pantryStaples, norm]
      }));
    }
    const nextMenu = markIngredientAsPantry(menu, ingredientName, bogoItems);
    commitMenuEdit(
      nextMenu,
      `Moved ${ingredientName} to Pantry Check and updated totals.`
    );
  };

  const handleAddCustomItem = (item: Omit<CustomShoppingItem, "id">) => {
    if (!menu) return;
    const newItem: CustomShoppingItem = {
      ...item,
      id: slugifyId("extra", item.name, Date.now())
    };
    commitMenuEdit(
      addCustomShoppingItem(menu, newItem),
      `Added ${item.name} to shopping list.`
    );
  };

  const handleRemoveCustomItem = (id: string) => {
    if (!menu) return;
    commitMenuEdit(removeCustomShoppingItem(menu, id), "Removed custom item from shopping list.");
  };

  const handleAddNonDinnerBogos = (items: BogoItem[]) => {
    if (!menu || items.length === 0) return;
    let nextMenu = menu;
    items.forEach((bogo, idx) => {
      nextMenu = addCustomShoppingItem(nextMenu, {
        id: `bogo-extra-${bogo.id}-${Date.now()}-${idx}`,
        name: bogo.name,
        quantity: "1 deal (Get 2nd free)",
        aisle: mapCategoryToAisle(bogo.category),
        estimatedCost:
          typeof bogo.price === "number" && bogo.price > 0 ? bogo.price : undefined,
        isBogo: true,
        dealNote: bogo.priceText || "Buy 1 Get 1 Free"
      });
    });
    commitMenuEdit(
      nextMenu,
      `Added ${items.length} non-dinner BOGO ${items.length === 1 ? "deal" : "deals"} to your shopping list.`
    );
  };

  const handleShareMenuLink = async () => {
    if (!menu) return;
    setMenuError(undefined);
    try {
      const hash = await encodeMenuToShareHash(menu);
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setMenuNotice("Shareable menu link copied to clipboard! Anyone opening it can view & save this week's plan.");
      announce("Shareable menu link copied.");
      window.setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      setMenuError("Could not copy shareable link to clipboard — clipboard permission may be blocked in this browser.");
    }
  };

  const handleExportCalendar = () => {
    if (!menu) return;
    downloadMenuCalendarIcs(menu);
    announce("Downloaded weekly dinner calendar (.ics).");
  };

  const handleSaveSharedMenu = () => {
    if (!sharedMenuPreview) return;
    setMenu(sharedMenuPreview);
    archiveMenu(sharedMenuPreview);
    setCheckedKeys({});
    setMenuHistory([]);
    setSharedMenuPreview(null);
    setActiveView("menu");
    if (window.location.hash.startsWith("#plan=")) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    announce("Saved shared menu to your planner.");
  };

  const handleDismissSharedMenu = () => {
    setSharedMenuPreview(null);
    if (window.location.hash.startsWith("#plan=")) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  };

  const handleLoadSavedMenu = (saved: WeeklyMenu) => {
    if (menu) {
      setMenuHistory((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), menu]);
    }
    setMenu(saved);
    setCheckedKeys({});
    setSelectedRecipe(null);
    setHistoryOpen(false);
    setActiveView("menu");
    announce("Loaded saved weekly menu.");
  };

  const handleDeleteSavedMenu = (id: string) => {
    setSavedMenus((prev) => prev.filter((m) => m.id !== id));
    announce("Deleted saved menu from history.");
  };

  const handleUnlockAll = () => {
    if (!menu || menuStats.lockedCount === 0) return;
    commitMenuEdit(unlockAllDays(menu), "Unlocked all dinners.");
  };

  const handleRestoreSkipped = () => {
    if (!menu || menuStats.skippedCount === 0) return;
    commitMenuEdit(
      restoreAllSkippedDays(menu, bogoItems),
      "Restored all skipped dinners and rebuilt shopping list."
    );
  };

  const handleUndo = () => {
    if (menuHistory.length === 0) return;
    const previous = menuHistory[menuHistory.length - 1];
    setMenuHistory((prev) => prev.slice(0, -1));
    setMenu(previous);
    setCheckedKeys((prev) => pruneCheckedKeys(prev, previous));
    setSelectedRecipe((prev) => {
      if (!prev) return null;
      const restored = previous.days.find((d) => d.day === prev.day);
      return restored && !restored.skipped ? restored : null;
    });
    announce("Undid last menu change.");
  };

  const handleToggleCheck = (key: string) => {
    setCheckedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const openSwapPicker = (day: DayOfWeek) => {
    setShowAllCatalogInPicker(false);
    setSwapPickerDay(day);
  };

  const handleViewTabKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const idx = VIEW_ORDER.indexOf(activeView);
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % VIEW_ORDER.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + VIEW_ORDER.length) % VIEW_ORDER.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = VIEW_ORDER.length - 1;
    if (nextIdx !== -1) {
      e.preventDefault();
      const nextView = VIEW_ORDER[nextIdx];
      setActiveView(nextView);
      const tabEl = document.getElementById(`tab-${nextView}`);
      tabEl?.focus();
    }
  };

  const budgetDiff =
    menu && typeof preferences.weeklyBudget === "number"
      ? preferences.weeklyBudget - menu.costSummary.totalEstimatedCost
      : undefined;

  return (
    <div className="app-shell">
      <p className="sr-only" role="status" aria-live="polite">
        {statusAnnouncement}
      </p>

      <header className="hero-header no-print">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Utensils size={24} />
          </div>
          <div>
            <h1>CheapChef</h1>
            <p>Turn this week&apos;s Publix BOGO deals into 7 easy dinners &amp; one smart grocery list.</p>
          </div>
        </div>
        <div className="header-status">
          {!isOnline && (
            <span className="badge badge-accent" role="status">
              <WifiOff size={13} />
              Offline (saved data ready)
            </span>
          )}
          {bogoItems.length > 0 && (
            <span className="badge badge-green">
              {selectedBogoCount} BOGO ingredients active
            </span>
          )}
          {menu && (
            <span className="badge">
              <Sparkles size={13} />
              {menu.generator === "gemini" ? `Gemini (${menu.modelUsed})` : "Local Matcher"}
            </span>
          )}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setMyRecipesOpen(true)}
          >
            <BookOpen size={14} />
            My Recipes{customRecipes.length > 0 ? ` (${customRecipes.length})` : ""}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setHistoryOpen(true)}
          >
            <History size={14} />
            History{savedMenus.length > 0 ? ` (${savedMenus.length})` : ""}
          </button>
          {installPrompt && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleInstallApp}
            >
              <Download size={14} />
              Install App
            </button>
          )}
          <button
            type="button"
            className="icon-btn theme-toggle-btn"
            onClick={handleToggleTheme}
            aria-label={effectiveTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={
              themeOverride === null
                ? `Following system (${effectiveTheme}) — click to switch to ${effectiveTheme === "dark" ? "light" : "dark"} mode`
                : `Pinned to ${themeOverride} mode — click to switch`
            }
          >
            {effectiveTheme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      <main className="stack">
        {sharedMenuPreview && (
          <div className="alert alert-info no-print" role="status" style={{ marginTop: 0 }}>
            <div className="alert-content">
              <Link2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Viewing a shared CheapChef menu ({sharedMenuPreview.days.filter((d) => !d.skipped).length} dinners, est. $
                {sharedMenuPreview.costSummary.totalEstimatedCost.toFixed(2)}).
              </span>
            </div>
            <div className="alert-actions">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={handleSaveSharedMenu}
              >
                Save to My Planner
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={handleDismissSharedMenu}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <BogoLoader
          zipCode={zipCode}
          loading={loadingBogos}
          storeName={storeMeta.storeName}
          validRange={storeMeta.validRange}
          availableFlyers={storeMeta.availableFlyers}
          activeFlyerId={storeMeta.activeFlyerId}
          notice={bogoNotice}
          error={bogoError}
          onFetchZip={handleFetchZip}
          onParsePaste={handleParsePaste}
          onLoadSample={handleLoadSample}
        />

        <BogoList
          items={bogoItems}
          onToggleItem={handleToggleItem}
          onSelectCookingOnly={handleSelectCookingOnly}
          onClearSelection={handleClearSelection}
          onAddCustomBogo={handleAddCustomBogo}
          onUpdateBogoPrice={handleUpdateBogoPrice}
        />

        {bogoItems.length > 0 && (
          <MenuControls
            preferences={preferences}
            selectedBogoCount={selectedBogoCount}
            geminiAvailable={geminiAvailable}
            mode={mode}
            generating={generatingMenu}
            hasMenuEdits={hasMenuEdits}
            defaultPantryStaples={DEFAULT_PANTRY_STAPLES}
            onChangePreferences={setPreferences}
            onChangeBogoRule={handleChangeBogoRule}
            onChangeMode={setMode}
            onGenerate={handleGenerateMenu}
          />
        )}

        {menuError && (
          <div className="alert alert-error no-print" role="alert">
            <div className="alert-content">{menuError}</div>
          </div>
        )}

        {menuNotice && (
          <div className="alert alert-warning no-print" role="status">
            <div className="alert-content">{menuNotice}</div>
          </div>
        )}

        {menu ? (
          <section className="stack" aria-live="polite">
            <div className="results-header no-print">
              <div>
                <h2 style={{ fontSize: "1.45rem" }}>
                  {menuStats.skippedCount > 0
                    ? `Your ${menuStats.activeCount}-Dinner Publix BOGO Menu`
                    : "Your 7-Day Publix BOGO Menu"}
                </h2>
                <p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: "0.94rem" }}>
                  {menu.summary}
                </p>
                {menu.costSummary && (
                  <div className="weekly-cost-pills">
                    <span className="badge">
                      Est. Week Total: <strong>${menu.costSummary.totalEstimatedCost.toFixed(2)}</strong>
                    </span>
                    {menu.costSummary.totalBogoSavings > 0 && (
                      <span className="badge badge-green">
                        BOGO Savings: <strong>${menu.costSummary.totalBogoSavings.toFixed(2)}</strong>
                      </span>
                    )}
                    <span className="badge">
                      Avg: <strong>${menu.costSummary.averageCostPerServing.toFixed(2)}/serving</strong>
                    </span>
                    {menuStats.lockedCount > 0 && (
                      <span className="badge badge-green">
                        <Lock size={12} />
                        {menuStats.lockedCount} locked
                      </span>
                    )}
                    {menuStats.skippedCount > 0 && (
                      <span className="badge">
                        {menuStats.skippedCount} skipped
                      </span>
                    )}
                  </div>
                )}

                {typeof preferences.weeklyBudget === "number" && budgetDiff !== undefined && (
                  <div className="budget-meter-wrap">
                    <div className="budget-meter-labels">
                      <span>
                        Budget: <strong>${menu.costSummary.totalEstimatedCost.toFixed(2)}</strong> / ${preferences.weeklyBudget.toFixed(2)}
                      </span>
                      <span className={budgetDiff >= 0 ? "budget-under" : "budget-over"}>
                        {budgetDiff >= 0
                          ? `$${budgetDiff.toFixed(2)} under budget`
                          : `$${Math.abs(budgetDiff).toFixed(2)} over budget`}
                      </span>
                    </div>
                    <meter
                      className="budget-meter"
                      min={0}
                      max={Math.max(preferences.weeklyBudget * 1.25, menu.costSummary.totalEstimatedCost)}
                      low={preferences.weeklyBudget * 0.85}
                      high={preferences.weeklyBudget}
                      optimum={preferences.weeklyBudget * 0.65}
                      value={menu.costSummary.totalEstimatedCost}
                      aria-label="Weekly budget progress"
                    />
                  </div>
                )}
              </div>

              <div
                className="view-tabs"
                role="tablist"
                aria-label="Plan views"
                onKeyDown={handleViewTabKeyDown}
              >
                <button
                  id="tab-menu"
                  type="button"
                  role="tab"
                  tabIndex={activeView === "menu" ? 0 : -1}
                  aria-selected={activeView === "menu"}
                  className={`view-tab ${activeView === "menu" ? "active" : ""}`}
                  onClick={() => setActiveView("menu")}
                >
                  <CalendarDays size={16} />
                  Weekly Menu ({menuStats.activeCount})
                </button>
                <button
                  id="tab-shopping"
                  type="button"
                  role="tab"
                  tabIndex={activeView === "shopping" ? 0 : -1}
                  aria-selected={activeView === "shopping"}
                  className={`view-tab ${activeView === "shopping" ? "active" : ""}`}
                  onClick={() => setActiveView("shopping")}
                >
                  <ShoppingCart size={16} />
                  Shopping List ({totalShoppingCount})
                </button>
                <button
                  id="tab-prep"
                  type="button"
                  role="tab"
                  tabIndex={activeView === "prep" ? 0 : -1}
                  aria-selected={activeView === "prep"}
                  className={`view-tab ${activeView === "prep" ? "active" : ""}`}
                  onClick={() => setActiveView("prep")}
                >
                  <PackageCheck size={16} />
                  Prep Guide
                </button>
              </div>
            </div>

            {activeView === "menu" && (
              <div className="menu-edit-toolbar no-print" role="toolbar" aria-label="Menu editing actions">
                <div className="menu-edit-meta">
                  Lock, swap, reorder, favorite, or skip nights — grocery quantities, savings &amp; prep cues update automatically.
                </div>
                <div className="menu-edit-actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={
                      rerollingUnlocked ||
                      generatingMenu ||
                      swappingDay !== null ||
                      menuStats.unlockedActiveCount === 0 ||
                      selectedBogoCount === 0
                    }
                    onClick={handleRerollUnlocked}
                    title={
                      menuStats.unlockedActiveCount === 0
                        ? "Unlock at least one night to reroll"
                        : "Replace unlocked dinners while keeping locked and skipped nights"
                    }
                  >
                    {rerollingUnlocked ? (
                      <Loader2 size={14} className="spin" />
                    ) : (
                      <RefreshCw size={14} />
                    )}
                    {rerollingUnlocked
                      ? "Rerolling..."
                      : `Reroll Unlocked (${menuStats.unlockedActiveCount})`}
                  </button>
                  {menuStats.lockedCount > 0 && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={handleUnlockAll}
                    >
                      <Unlock size={14} />
                      Unlock All
                    </button>
                  )}
                  {menuStats.skippedCount > 0 && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={handleRestoreSkipped}
                    >
                      <RotateCcw size={14} />
                      Restore Skipped
                    </button>
                  )}
                  <button
                    type="button"
                    className={`btn btn-sm ${linkCopied ? "btn-locked-active" : ""}`}
                    onClick={handleShareMenuLink}
                    title="Copy a shareable link containing this entire weekly plan"
                  >
                    {linkCopied ? <Check size={14} /> : <Link2 size={14} />}
                    {linkCopied ? "Link Copied!" : "Share Link"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={handleExportCalendar}
                    title="Download upcoming week dinners as an .ics calendar file"
                  >
                    <CalendarPlus size={14} />
                    .ics
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={menuHistory.length === 0}
                    onClick={handleUndo}
                    title="Undo the most recent menu edit"
                  >
                    <Undo2 size={14} />
                    Undo{menuHistory.length > 0 ? ` (${menuHistory.length})` : ""}
                  </button>
                </div>
              </div>
            )}

            <div role="tabpanel" aria-labelledby={`tab-${activeView}`}>
              {activeView === "menu" ? (
                <WeeklyMenuGrid
                  days={menu.days}
                  swappingDay={swappingDay}
                  favoriteRecipeIds={favoriteRecipeIds}
                  onSelectRecipe={(recipe) => setSelectedRecipe(recipe)}
                  onToggleLock={handleToggleLock}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleSkip={handleToggleSkip}
                  onChangeSkipReason={handleChangeSkipReason}
                  onQuickSwap={handleQuickSwap}
                  onOpenSwapPicker={openSwapPicker}
                  onMoveDay={handleMoveDay}
                  onSwapDaySlots={handleSwapDaySlots}
                />
              ) : activeView === "shopping" ? (
                <ShoppingList
                  menu={menu}
                  checkedKeys={checkedKeys}
                  appleNotesAvailable={appleNotesAvailable}
                  selectedNonDinnerBogos={selectedNonDinnerBogos}
                  aisleOrder={aisleOrder}
                  onChangeAisleOrder={setAisleOrder}
                  onResetAisleOrder={() => setAisleOrder([...AISLE_ORDER])}
                  onToggleKey={handleToggleCheck}
                  onClearChecks={() => setCheckedKeys({})}
                  onMarkAsPantry={handleMarkAsPantry}
                  onAddCustomItem={handleAddCustomItem}
                  onRemoveCustomItem={handleRemoveCustomItem}
                  onAddNonDinnerBogos={handleAddNonDinnerBogos}
                />
              ) : (
                <PrepGuide menu={menu} />
              )}
            </div>
          </section>
        ) : (
          bogoItems.length === 0 && (
            <div className="card empty-state no-print">
              <h2 style={{ fontSize: "1.25rem", marginBottom: 8 }}>
                Ready to plan a week of BOGO dinners?
              </h2>
              <p style={{ maxWidth: 520, margin: "0 auto 16px" }}>
                Enter your 5-digit Publix ZIP code above, paste deals from Publix&apos;s Weekly Ad, or load our sample BOGO haul to preview a full 7-night dinner menu.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleLoadSample}
                disabled={loadingBogos}
              >
                <Sparkles size={16} />
                Try Sample Publix BOGOs
              </button>
            </div>
          )
        )}
      </main>

      <RecipeModal
        recipe={selectedRecipe}
        swapping={selectedRecipe ? swappingDay === selectedRecipe.day : false}
        isFavorite={Boolean(
          selectedRecipe?.recipeId && favoriteRecipeIds.includes(selectedRecipe.recipeId)
        )}
        isHidden={Boolean(
          selectedRecipe?.recipeId && hiddenRecipeIds.includes(selectedRecipe.recipeId)
        )}
        onClose={() => setSelectedRecipe(null)}
        onToggleLock={handleToggleLock}
        onQuickSwap={handleQuickSwap}
        onOpenSwapPicker={(day) => {
          setSelectedRecipe(null);
          openSwapPicker(day);
        }}
        onSkip={(day) => handleToggleSkip(day, "eating-out")}
        onToggleFavorite={handleToggleFavorite}
        onToggleHidden={handleToggleHidden}
      />

      <SwapRecipeModal
        targetDay={swapPickerDay}
        currentRecipe={currentSwapTargetRecipe}
        candidates={swapCandidates}
        favoriteRecipeIds={favoriteRecipeIds}
        geminiAvailable={geminiAvailable}
        mode={mode}
        swappingWithAi={swapPickerDay !== null && swappingDay === swapPickerDay}
        showAllCatalog={showAllCatalogInPicker}
        onToggleShowAllCatalog={() => setShowAllCatalogInPicker((prev) => !prev)}
        onSelectCandidate={(recipe) => {
          if (swapPickerDay) handleSelectSwapCandidate(swapPickerDay, recipe);
        }}
        onGenerateAiAlternative={() => {
          if (swapPickerDay) handleQuickSwap(swapPickerDay);
        }}
        onOpenMyRecipes={() => {
          setSwapPickerDay(null);
          setMyRecipesOpen(true);
        }}
        onClose={() => setSwapPickerDay(null)}
      />

      <MenuHistoryModal
        open={historyOpen}
        history={savedMenus}
        currentMenuId={menu?.id}
        onLoad={handleLoadSavedMenu}
        onDelete={handleDeleteSavedMenu}
        onClose={() => setHistoryOpen(false)}
      />

      <MyRecipesModal
        open={myRecipesOpen}
        recipes={customRecipes}
        hasActiveMenu={Boolean(menu)}
        onSaveRecipe={handleSaveCustomRecipe}
        onDeleteRecipe={handleDeleteCustomRecipe}
        onImportRecipes={handleImportCustomRecipes}
        onAssignToDay={handleAssignCustomRecipeToDay}
        onClose={() => setMyRecipesOpen(false)}
      />
    </div>
  );
}
