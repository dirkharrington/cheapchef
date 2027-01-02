import {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useState,
  type KeyboardEvent as ReactKeyboardEvent
} from "react";
import {
  Archive,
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
  setDayServings,
  setLeftoversSource,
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
import { WeeklyMenuGrid } from "./components/WeeklyMenuGrid";
import { DEFAULT_PANTRY_STAPLES, normalizeAisleOrder, usePersistentState } from "./hooks/usePersistentState";
import { usePwaAndTheme } from "./hooks/usePwaAndTheme";
import { downloadMenuCalendarIcs } from "./utils/calendarExport";
import { decodeMenuFromShareHash, encodeMenuToShareHash } from "./utils/menuShare";
import {
  mergeProfileBackup,
  type CheapChefProfileBackup,
  type CheapChefProfileData
} from "./utils/profileBackup";

const ShoppingList = lazy(() =>
  import("./components/ShoppingList").then((m) => ({ default: m.ShoppingList }))
);
const PrepGuide = lazy(() =>
  import("./components/PrepGuide").then((m) => ({ default: m.PrepGuide }))
);
const RecipeModal = lazy(() =>
  import("./components/RecipeModal").then((m) => ({ default: m.RecipeModal }))
);
const SwapRecipeModal = lazy(() =>
  import("./components/SwapRecipeModal").then((m) => ({ default: m.SwapRecipeModal }))
);
const MenuHistoryModal = lazy(() =>
  import("./components/MenuHistoryModal").then((m) => ({ default: m.MenuHistoryModal }))
);
const MyRecipesModal = lazy(() =>
  import("./components/MyRecipesModal").then((m) => ({ default: m.MyRecipesModal }))
);
const ProfileBackupModal = lazy(() =>
  import("./components/ProfileBackupModal").then((m) => ({ default: m.ProfileBackupModal }))
);

const MAX_UNDO_HISTORY = 15;
const MAX_SAVED_MENUS = 10;

type ActiveView = "menu" | "shopping" | "prep";
const VIEW_ORDER: ActiveView[] = ["menu", "shopping", "prep"];

export function App() {
  const {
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
    menu,
    setMenu,
    checkedKeys,
    setCheckedKeys,
    savedMenus,
    setSavedMenus
  } = usePersistentState();

  const [loadingBogos, setLoadingBogos] = useState(false);
  const [generatingMenu, setGeneratingMenu] = useState(false);
  const [rerollingUnlocked, setRerollingUnlocked] = useState(false);
  const [swappingDay, setSwappingDay] = useState<DayOfWeek | null>(null);
  const [swapPickerDay, setSwapPickerDay] = useState<DayOfWeek | null>(null);
  const [showAllCatalogInPicker, setShowAllCatalogInPicker] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [myRecipesOpen, setMyRecipesOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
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

  const announce = (message: string) => {
    setStatusAnnouncement("");
    requestAnimationFrame(() => setStatusAnnouncement(message));
  };

  const {
    themeOverride,
    effectiveTheme,
    isOnline,
    installPrompt,
    handleToggleTheme,
    applyRestoredTheme,
    handleInstallApp
  } = usePwaAndTheme(announce);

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
      return {
        activeCount: 0,
        lockedCount: 0,
        skippedCount: 0,
        linkedLeftoverCount: 0,
        unlockedActiveCount: 0
      };
    }
    const activeNames = new Set(menu.days.filter((d) => !d.skipped).map((d) => d.day));
    let activeCount = 0;
    let lockedCount = 0;
    let skippedCount = 0;
    let linkedLeftoverCount = 0;
    let unlockedActiveCount = 0;
    for (const day of menu.days) {
      if (day.skipped) {
        skippedCount += 1;
        if (day.skipReason === "leftovers" && day.leftoversFromDay && activeNames.has(day.leftoversFromDay)) {
          linkedLeftoverCount += 1;
        }
      } else {
        activeCount += 1;
        if (day.locked) lockedCount += 1;
        else unlockedActiveCount += 1;
      }
    }
    return { activeCount, lockedCount, skippedCount, linkedLeftoverCount, unlockedActiveCount };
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

  const currentProfile = useMemo<CheapChefProfileData>(
    () => ({
      zipCode,
      bogoRulePinned,
      preferences,
      aisleOrder,
      customRecipes,
      savedMenus,
      activeMenu: menu,
      themeOverride
    }),
    [zipCode, bogoRulePinned, preferences, aisleOrder, customRecipes, savedMenus, menu, themeOverride]
  );

  const archiveMenu = (nextMenu: WeeklyMenu) => {
    setSavedMenus((prev) => [nextMenu, ...prev.filter((m) => m.id !== nextMenu.id)].slice(0, MAX_SAVED_MENUS));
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
    setBogoItems((prev) => prev.map((item) => ({ ...item, selected: item.isCookingIngredient })));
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
    const nextBogos = bogoItems.map((item) =>
      item.id === id
        ? { ...item, price, priceText: price !== null ? `BOGO · $${price.toFixed(2)}` : "BOGO" }
        : item
    );
    setBogoItems(nextBogos);
    if (menu) {
      commitMenuEdit(
        repriceMenuWithBogos(menu, nextBogos),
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
          ? { ...res.menu, shoppingList: { ...res.menu.shoppingList, custom: preservedCustom } }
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
      updated?.locked ? `Locked ${day} dinner: ${updated.title}.` : `Unlocked ${day} dinner.`
    );
  };

  const handleToggleSkip = (day: DayOfWeek, reason: SkipReason = "eating-out") => {
    if (!menu) return;
    const before = menu.days.find((d) => d.day === day);
    commitMenuEdit(
      toggleSkipDay(menu, day, bogoItems, reason),
      before?.skipped
        ? `Restored ${day} dinner: ${before.title}.`
        : `Skipped ${day} dinner. Shopping list and totals updated.`
    );
  };

  const handleChangeSkipReason = (day: DayOfWeek, reason: SkipReason) => {
    if (!menu) return;
    const label =
      reason === "leftovers" ? "Leftovers" : reason === "eating-out" ? "Eating Out" : "Night Off";
    commitMenuEdit(setSkipReason(menu, day, reason, bogoItems), `Updated ${day} skip reason to ${label}.`);
  };

  const handleSetDayServings = (day: DayOfWeek, nextServings: number) => {
    if (!menu) return;
    const nextMenu = setDayServings(menu, day, nextServings, bogoItems);
    if (nextMenu === menu) return;
    commitMenuEdit(nextMenu, `Updated ${day} servings to ${nextServings} and rescaled groceries.`);
  };

  const handleLinkLeftovers = (leftoverDay: DayOfWeek, sourceDay: DayOfWeek | undefined) => {
    if (!menu) return;
    const nextMenu = setLeftoversSource(menu, leftoverDay, sourceDay, bogoItems);
    commitMenuEdit(
      nextMenu,
      sourceDay
        ? `Linked ${leftoverDay} leftovers to ${sourceDay} (scaled batch automatically).`
        : `Unlinked ${leftoverDay} leftovers.`
    );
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
    commitMenuEdit(swapDaySlots(menu, fromDay, toDay, bogoItems), `Swapped ${fromDay} and ${toDay} dinners.`);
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
      commitMenuEdit(
        applyBogoRuleToMenu(menu, bogoItems, rule),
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
    const built = buildDayRecipeFromCustomRecipe(day, recipe, bogoItems, effectivePreferences);
    commitMenuEdit(replaceDayRecipe(menu, day, built, bogoItems), `Assigned ${recipe.title} to ${day}.`);
  };

  const handleRestoreProfileBackup = (
    backup: CheapChefProfileBackup,
    restoreMode: "merge" | "replace"
  ) => {
    const merged = mergeProfileBackup(currentProfile, backup, restoreMode);
    setZipCode(merged.zipCode);
    setBogoRulePinned(merged.bogoRulePinned);
    setPreferences(merged.preferences);
    setAisleOrder(normalizeAisleOrder(merged.aisleOrder));
    setCustomRecipes(merged.customRecipes);
    setSavedMenus(merged.savedMenus);
    setMenu(merged.activeMenu);
    if (merged.activeMenu) {
      setCheckedKeys((prev) => pruneCheckedKeys(prev, merged.activeMenu!));
    }
    applyRestoredTheme(merged.themeOverride);
    announce(
      restoreMode === "merge"
        ? "Merged profile backup into local data."
        : "Replaced local profile from backup."
    );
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
      exists ? `Unhid ${title} — eligible in future menus.` : `Hid ${title} — avoided in future menus.`
    );
  };

  const handleMarkAsPantry = (ingredientName: string) => {
    if (!menu) return;
    const norm = ingredientName.trim().toLowerCase();
    if (norm && !preferences.pantryStaples.includes(norm)) {
      setPreferences((prev) => ({ ...prev, pantryStaples: [...prev.pantryStaples, norm] }));
    }
    commitMenuEdit(
      markIngredientAsPantry(menu, ingredientName, bogoItems),
      `Moved ${ingredientName} to Pantry Check and updated totals.`
    );
  };

  const handleAddCustomItem = (item: Omit<CustomShoppingItem, "id">) => {
    if (!menu) return;
    const newItem: CustomShoppingItem = { ...item, id: slugifyId("extra", item.name, Date.now()) };
    commitMenuEdit(addCustomShoppingItem(menu, newItem), `Added ${item.name} to shopping list.`);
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
        estimatedCost: typeof bogo.price === "number" && bogo.price > 0 ? bogo.price : undefined,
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
    if (menu) setMenuHistory((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), menu]);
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
      document.getElementById(`tab-${nextView}`)?.focus();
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
          <button type="button" className="btn btn-sm" onClick={() => setMyRecipesOpen(true)}>
            <BookOpen size={14} />
            My Recipes{customRecipes.length > 0 ? ` (${customRecipes.length})` : ""}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setHistoryOpen(true)}>
            <History size={14} />
            History{savedMenus.length > 0 ? ` (${savedMenus.length})` : ""}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setBackupOpen(true)}>
            <Archive size={14} />
            Backup
          </button>
          {installPrompt && (
            <button type="button" className="btn btn-sm btn-primary" onClick={handleInstallApp}>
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
              <button type="button" className="btn btn-sm btn-primary" onClick={handleSaveSharedMenu}>
                Save to My Planner
              </button>
              <button type="button" className="btn btn-sm" onClick={handleDismissSharedMenu}>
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
                    ? menuStats.linkedLeftoverCount > 0
                      ? `Your ${menuStats.activeCount}-Cook + ${menuStats.linkedLeftoverCount}-Leftover Menu`
                      : `Your ${menuStats.activeCount}-Dinner Publix BOGO Menu`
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
                    {menuStats.linkedLeftoverCount > 0 && (
                      <span className="badge badge-green">
                        {menuStats.linkedLeftoverCount} leftovers
                      </span>
                    )}
                    {menuStats.skippedCount - menuStats.linkedLeftoverCount > 0 && (
                      <span className="badge">
                        {menuStats.skippedCount - menuStats.linkedLeftoverCount} skipped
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
                  Lock, swap, scale servings, link leftovers, or reorder nights — groceries &amp; prep cues update automatically.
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
                    {rerollingUnlocked ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
                    {rerollingUnlocked
                      ? "Rerolling..."
                      : `Reroll Unlocked (${menuStats.unlockedActiveCount})`}
                  </button>
                  {menuStats.lockedCount > 0 && (
                    <button type="button" className="btn btn-sm" onClick={handleUnlockAll}>
                      <Unlock size={14} />
                      Unlock All
                    </button>
                  )}
                  {menuStats.skippedCount > 0 && (
                    <button type="button" className="btn btn-sm" onClick={handleRestoreSkipped}>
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
              <Suspense
                fallback={
                  <div className="card empty-state">
                    <Loader2 size={20} className="spin" /> Loading view...
                  </div>
                }
              >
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
                    onChangeDayServings={handleSetDayServings}
                    onLinkLeftovers={handleLinkLeftovers}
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
              </Suspense>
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

      <Suspense fallback={null}>
        {selectedRecipe && (
          <RecipeModal
            recipe={selectedRecipe}
            swapping={swappingDay === selectedRecipe.day}
            isFavorite={Boolean(
              selectedRecipe.recipeId && favoriteRecipeIds.includes(selectedRecipe.recipeId)
            )}
            isHidden={Boolean(
              selectedRecipe.recipeId && hiddenRecipeIds.includes(selectedRecipe.recipeId)
            )}
            onClose={() => setSelectedRecipe(null)}
            onToggleLock={handleToggleLock}
            onChangeServings={handleSetDayServings}
            onQuickSwap={handleQuickSwap}
            onOpenSwapPicker={(day) => {
              setSelectedRecipe(null);
              openSwapPicker(day);
            }}
            onSkip={(day) => handleToggleSkip(day, "eating-out")}
            onToggleFavorite={handleToggleFavorite}
            onToggleHidden={handleToggleHidden}
          />
        )}

        {swapPickerDay && (
          <SwapRecipeModal
            targetDay={swapPickerDay}
            currentRecipe={currentSwapTargetRecipe}
            candidates={swapCandidates}
            favoriteRecipeIds={favoriteRecipeIds}
            geminiAvailable={geminiAvailable}
            mode={mode}
            swappingWithAi={swappingDay === swapPickerDay}
            showAllCatalog={showAllCatalogInPicker}
            onToggleShowAllCatalog={() => setShowAllCatalogInPicker((prev) => !prev)}
            onSelectCandidate={(recipe) => handleSelectSwapCandidate(swapPickerDay, recipe)}
            onGenerateAiAlternative={() => handleQuickSwap(swapPickerDay)}
            onOpenMyRecipes={() => {
              setSwapPickerDay(null);
              setMyRecipesOpen(true);
            }}
            onClose={() => setSwapPickerDay(null)}
          />
        )}

        {historyOpen && (
          <MenuHistoryModal
            open={historyOpen}
            history={savedMenus}
            currentMenuId={menu?.id}
            onLoad={handleLoadSavedMenu}
            onDelete={handleDeleteSavedMenu}
            onClose={() => setHistoryOpen(false)}
          />
        )}

        {myRecipesOpen && (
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
        )}

        {backupOpen && (
          <ProfileBackupModal
            open={backupOpen}
            currentProfile={currentProfile}
            onRestore={handleRestoreProfileBackup}
            onClose={() => setBackupOpen(false)}
          />
        )}
      </Suspense>
    </div>
  );
}
