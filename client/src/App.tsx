import {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useState,
  type KeyboardEvent as ReactKeyboardEvent
} from "react";
import {
  CalendarPlus,
  Check,
  Download,
  Link2,
  Loader2,
  Printer,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  Undo2,
  Unlock,
  X
} from "lucide-react";
import type {
  BogoItem,
  CustomRecipe,
  DayOfWeek,
  DayRecipe,
  MealPlanPreferences,
  WeeklyMenu,
  WeeklyPreset
} from "../../shared/types";
import { countCatalogMatchesByBogo } from "../../server/services/bogoMatcher";
import { classifyBogoItem, slugifyId } from "../../server/services/bogoParser";
import {
  getCatalogExplorerEntries,
  getSwapCandidatesForDay
} from "../../server/services/localMenuService";
import { AISLE_ORDER, pruneCheckedKeys } from "../../server/services/menuEditorService";
import { summarizeWeeklyNutrition } from "../../server/services/nutritionService";
import { extractFridgeNameFromBogo } from "../../server/services/prepGuideService";
import { inferPublixBogoRuleFromZip } from "../../server/services/pricingService";
import { fetchBogosByZip, fetchSampleBogos, getHealth, parsePastedBogos } from "./api";
import { AppHeader } from "./components/AppHeader";
import { BogoList } from "./components/BogoList";
import { BogoLoader } from "./components/BogoLoader";
import type { PaletteItem } from "./components/CommandPaletteModal";
import { FridgeMenuPrintSheet } from "./components/FridgeMenuPrintSheet";
import { MenuControls } from "./components/MenuControls";
import { MenuResultsHeader, type ActiveView } from "./components/MenuResultsHeader";
import { WeeklyMenuGrid } from "./components/WeeklyMenuGrid";
import { useMenuEditing } from "./hooks/useMenuEditing";
import {
  DEFAULT_PANTRY_STAPLES,
  normalizeAisleOrder,
  usePersistentState
} from "./hooks/usePersistentState";
import { usePwaAndTheme } from "./hooks/usePwaAndTheme";
import { downloadMenuCalendarIcs } from "./utils/calendarExport";
import { decodeMenuFromShareHash, encodeMenuToShareHash } from "./utils/menuShare";
import {
  mergeProfileBackup,
  type CheapChefProfileBackup,
  type CheapChefProfileData
} from "./utils/profileBackup";
import { dayRecipeToCustomDraft, getRecipeNoteKey } from "./utils/recipeFork";
import { applyWeeklyPreset, createCustomPreset, MAX_CUSTOM_PRESETS } from "./utils/weeklyPresets";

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
const CookbookModal = lazy(() =>
  import("./components/CookbookModal").then((m) => ({ default: m.CookbookModal }))
);
const ProfileBackupModal = lazy(() =>
  import("./components/ProfileBackupModal").then((m) => ({ default: m.ProfileBackupModal }))
);
const CommandPaletteModal = lazy(() =>
  import("./components/CommandPaletteModal").then((m) => ({ default: m.CommandPaletteModal }))
);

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
  } = usePersistentState();

  const [loadingBogos, setLoadingBogos] = useState(false);
  const [swapPickerDay, setSwapPickerDay] = useState<DayOfWeek | null>(null);
  const [showAllCatalogInPicker, setShowAllCatalogInPicker] = useState(false);
  const [cookbookOpen, setCookbookOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [myRecipesOpen, setMyRecipesOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [forkDraft, setForkDraft] = useState<Omit<CustomRecipe, "id"> | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [sharedMenuPreview, setSharedMenuPreview] = useState<WeeklyMenu | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState("");
  const [bogoNotice, setBogoNotice] = useState<string | undefined>();
  const [bogoError, setBogoError] = useState<string | undefined>();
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
    handleInstallApp,
    handleDismissInstall
  } = usePwaAndTheme(announce);

  const effectivePreferences = useMemo<MealPlanPreferences>(
    () => ({ ...preferences, customRecipes, recipeRatings }),
    [preferences, customRecipes, recipeRatings]
  );

  const editing = useMenuEditing({
    menu,
    setMenu,
    savedMenus,
    setSavedMenus,
    setCheckedKeys,
    setPrepChecks,
    setPreferences,
    setBogoRulePinned,
    setCookedRecipeIds,
    bogoItems,
    effectivePreferences,
    zipCode,
    validRange: storeMeta.validRange,
    mode,
    setSelectedRecipe,
    setSwapPickerDay,
    setActiveView,
    announce
  });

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
      if (decoded) setSharedMenuPreview(decoded);
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const cleanupPrintMode = () => {
      delete document.documentElement.dataset.printMode;
    };
    window.addEventListener("afterprint", cleanupPrintMode);
    return () => window.removeEventListener("afterprint", cleanupPrintMode);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const triggerPrintMode = (printMode: "recipe" | "fridge-menu") => {
    document.documentElement.dataset.printMode = printMode;
    window.print();
    window.setTimeout(() => {
      if (document.documentElement.dataset.printMode === printMode) {
        delete document.documentElement.dataset.printMode;
      }
    }, 1000);
  };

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

  const weeklyAvgMacros = useMemo(
    () => (menu ? summarizeWeeklyNutrition(menu.days) : null),
    [menu]
  );

  const menuStats = useMemo(() => {
    if (!menu) {
      return {
        activeCount: 0,
        lockedCount: 0,
        cookedCount: 0,
        skippedCount: 0,
        linkedLeftoverCount: 0,
        unlockedActiveCount: 0
      };
    }
    const activeNames = new Set(menu.days.filter((d) => !d.skipped).map((d) => d.day));
    let activeCount = 0;
    let lockedCount = 0;
    let cookedCount = 0;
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
        if (day.cooked) cookedCount += 1;
        if (day.locked) lockedCount += 1;
        else unlockedActiveCount += 1;
      }
    }
    return {
      activeCount,
      lockedCount,
      cookedCount,
      skippedCount,
      linkedLeftoverCount,
      unlockedActiveCount
    };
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

  const matchCountsById = useMemo(
    () => countCatalogMatchesByBogo(bogoItems, customRecipes),
    [bogoItems, customRecipes]
  );

  const usedInMenuIds = useMemo(() => {
    const ids = new Set<string>();
    if (!menu) return ids;
    for (const day of menu.days) {
      if (day.skipped) continue;
      for (const ing of day.ingredients) {
        if (ing.isBogo && ing.bogoItemId) ids.add(ing.bogoItemId);
      }
    }
    return ids;
  }, [menu]);

  const cookbookEntries = useMemo(
    () =>
      cookbookOpen || paletteOpen
        ? getCatalogExplorerEntries(bogoItems, effectivePreferences)
        : [],
    [cookbookOpen, paletteOpen, bogoItems, effectivePreferences]
  );

  const currentProfile = useMemo<CheapChefProfileData>(
    () => ({
      zipCode,
      bogoRulePinned,
      preferences,
      aisleOrder,
      customRecipes,
      savedMenus,
      activeMenu: menu,
      themeOverride,
      recipeNotes,
      recipeRatings,
      cookedRecipeIds,
      savedPresets
    }),
    [
      zipCode,
      bogoRulePinned,
      preferences,
      aisleOrder,
      customRecipes,
      savedMenus,
      menu,
      themeOverride,
      recipeNotes,
      recipeRatings,
      cookedRecipeIds,
      savedPresets
    ]
  );

  const handleFetchZip = async (zip: string, refresh = false, flyerId?: string) => {
    setLoadingBogos(true);
    setBogoError(undefined);
    setBogoNotice(undefined);
    setZipCode(zip);
    if (!bogoRulePinned) {
      setPreferences((prev) => ({ ...prev, bogoRule: inferPublixBogoRuleFromZip(zip) }));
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
    editing.handleRepriceWithBogos(nextBogos, price);
  };

  const handleSaveRecipeNote = (recipeKey: string, text: string) => {
    setRecipeNotes((prev) => {
      if (!text.trim()) {
        if (!(recipeKey in prev)) return prev;
        const next = { ...prev };
        delete next[recipeKey];
        return next;
      }
      return { ...prev, [recipeKey]: text.slice(0, 500) };
    });
  };

  const handleRateRecipe = (recipeKey: string, nextRating: number) => {
    const rounded = Math.round(nextRating);
    setRecipeRatings((prev) => {
      if (rounded <= 0) {
        if (!(recipeKey in prev)) return prev;
        const next = { ...prev };
        delete next[recipeKey];
        return next;
      }
      return { ...prev, [recipeKey]: Math.min(5, Math.max(1, rounded)) };
    });
    announce(rounded > 0 ? `Rated recipe ${rounded} out of 5 stars.` : "Cleared recipe rating.");
  };

  const handleForkRecipeToMyRecipes = (recipe: DayRecipe) => {
    const draft = dayRecipeToCustomDraft(recipe);
    setSelectedRecipe(null);
    setForkDraft(draft);
    setMyRecipesOpen(true);
    announce(`Copied "${recipe.title}" into My Recipes editor.`);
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

  const handleImportCustomRecipes = (incoming: CustomRecipe[]) => {
    setCustomRecipes((prev) => {
      const byId = new Map(prev.map((r) => [r.id, r]));
      for (const item of incoming) byId.set(item.id, item);
      return Array.from(byId.values()).slice(0, 50);
    });
    announce(`Imported ${incoming.length} custom ${incoming.length === 1 ? "recipe" : "recipes"}.`);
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
    setRecipeNotes(merged.recipeNotes ?? {});
    setRecipeRatings(merged.recipeRatings ?? {});
    setCookedRecipeIds(merged.cookedRecipeIds ?? []);
    setSavedPresets((merged.savedPresets ?? []).slice(0, MAX_CUSTOM_PRESETS));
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

  const handleToggleMustUse = (bogoId: string) => {
    const target = bogoItems.find((item) => item.id === bogoId);
    const currentIds = preferences.mustUseBogoIds ?? [];
    const exists = currentIds.includes(bogoId);
    const nextIds = exists
      ? currentIds.filter((id) => id !== bogoId)
      : [...currentIds, bogoId].slice(0, 20);
    setPreferences((prev) => ({ ...prev, mustUseBogoIds: nextIds }));
    if (!exists && target && !target.selected) {
      setBogoItems((prev) =>
        prev.map((item) => (item.id === bogoId ? { ...item, selected: true } : item))
      );
    }
    if (target) {
      announce(
        exists
          ? `Removed Must-Use star from ${target.name}.`
          : `Starred ${target.name} as a Must-Use anchor deal.`
      );
    }
  };

  const handleSavePackToFridge = (bogoName: string) => {
    const token = extractFridgeNameFromBogo(bogoName);
    setPreferences((prev) => {
      const existing = prev.fridgeItems ?? [];
      if (existing.includes(token) || existing.length >= 25) return prev;
      return { ...prev, fridgeItems: [...existing, token] };
    });
    announce(`Saved "${token}" to next week's Use Up (Fridge) list.`);
  };

  const handleApplyPreset = (preset: WeeklyPreset) => {
    setPreferences((prev) => applyWeeklyPreset(prev, preset));
    announce(`Applied "${preset.name}" weekly preset.`);
  };

  const handleSaveCustomPreset = (name: string) => {
    const preset = createCustomPreset(name, preferences);
    if (!preset) return;
    setSavedPresets((prev) => [...prev, preset].slice(0, MAX_CUSTOM_PRESETS));
    announce(`Saved custom preset "${preset.name}".`);
  };

  const handleDeleteCustomPreset = (id: string) => {
    setSavedPresets((prev) => prev.filter((p) => p.id !== id));
    announce("Deleted custom preset.");
  };

  const canWebShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleSharePlanNative = async () => {
    if (!menu || !canWebShare) return;
    try {
      const hash = await encodeMenuToShareHash(menu);
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      const lines = menu.days.map((d) =>
        d.skipped
          ? `${d.day.slice(0, 3)}: ${d.leftoversFromDay ? `Leftovers (${d.leftoversFromDay.slice(0, 3)})` : d.skipReason ?? "Skipped"}`
          : `${d.day.slice(0, 3)}: ${d.title}`
      );
      await navigator.share({
        title: `CheapChef Weekly Menu (${menu.validRange ?? "This Week"})`,
        text: `${lines.join("\n")}\nEst. total: $${menu.costSummary.totalEstimatedCost.toFixed(2)}`,
        url
      });
    } catch {
      // User dismissed share sheet
    }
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

  const handleShareMenuLink = async () => {
    if (!menu) return;
    editing.setMenuError(undefined);
    try {
      const hash = await encodeMenuToShareHash(menu);
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      editing.setMenuNotice(
        "Shareable menu link copied to clipboard! Anyone opening it can view & save this week's plan."
      );
      announce("Shareable menu link copied.");
      window.setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      editing.setMenuError(
        "Could not copy shareable link to clipboard — clipboard permission may be blocked in this browser."
      );
    }
  };

  const handleSaveSharedMenu = () => {
    if (!sharedMenuPreview) return;
    setMenu(sharedMenuPreview);
    editing.archiveMenu(sharedMenuPreview);
    setCheckedKeys({});
    editing.resetEditingState();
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
    editing.commitMenuEdit(saved, "Loaded saved weekly menu.");
    setCheckedKeys({});
    setHistoryOpen(false);
    setActiveView("menu");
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

  const paletteItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = [
      {
        id: "action-sample",
        group: "Quick Actions",
        title: "Load Sample Publix BOGOs",
        subtitle: "Preview weekly deals",
        keywords: "deals flyer publix",
        onSelect: () => {
          handleLoadSample();
        }
      },
      {
        id: "action-cookbook",
        group: "Quick Actions",
        title: "Browse 90-Dinner Cookbook",
        subtitle: "Filter & search all recipes",
        keywords: "catalog recipes explore",
        onSelect: () => setCookbookOpen(true)
      },
      {
        id: "action-my-recipes",
        group: "Quick Actions",
        title: "Open My Recipes",
        subtitle: `${customRecipes.length} custom`,
        keywords: "custom fork create",
        onSelect: () => {
          setForkDraft(null);
          setMyRecipesOpen(true);
        }
      },
      {
        id: "action-history",
        group: "Quick Actions",
        title: "Open Past Menus & History",
        subtitle: `${savedMenus.length} saved`,
        keywords: "receipts spending insights",
        onSelect: () => setHistoryOpen(true)
      },
      {
        id: "action-backup",
        group: "Quick Actions",
        title: "Backup & Restore Profile",
        subtitle: "JSON export/import",
        keywords: "export import ratings",
        onSelect: () => setBackupOpen(true)
      },
      {
        id: "action-theme",
        group: "Quick Actions",
        title: `Switch Theme (${effectiveTheme === "dark" ? "Light" : "Dark"} mode)`,
        keywords: "dark light appearance",
        onSelect: handleToggleTheme
      }
    ];

    if (menu) {
      items.unshift(
        {
          id: "action-view-menu",
          group: "Quick Actions",
          title: "Go to Weekly Menu",
          subtitle: `${menuStats.activeCount} dinners`,
          onSelect: () => setActiveView("menu")
        },
        {
          id: "action-view-shopping",
          group: "Quick Actions",
          title: "Go to Shopping List",
          subtitle: `${totalShoppingCount} items`,
          keywords: "trip shop mode bogo cart",
          onSelect: () => setActiveView("shopping")
        },
        {
          id: "action-view-prep",
          group: "Quick Actions",
          title: "Go to Prep Guide",
          keywords: "cook ahead sunday batch",
          onSelect: () => setActiveView("prep")
        }
      );

      for (const day of menu.days) {
        if (day.skipped) continue;
        items.push({
          id: `dinner-${day.day}`,
          group: "This Week's Dinners",
          title: `${day.day}: ${day.title}`,
          subtitle: `${day.cooked ? "Cooked ✓ · " : ""}${day.prepMinutes + day.cookMinutes}m`,
          keywords: `${(day.cookingMethods ?? []).join(" ")} ${day.bogoItemsUsed.join(" ")}`,
          onSelect: () => {
            setActiveView("menu");
            setSelectedRecipe(day);
          }
        });
      }
    }

    if (paletteOpen) {
      for (const entry of cookbookEntries) {
        const rating = recipeRatings[entry.id] ?? 0;
        items.push({
          id: `catalog-${entry.id}`,
          group: "Cookbook",
          title: entry.title,
          subtitle: `${entry.totalMinutes}m${rating > 0 ? ` · ${rating}★` : ""}${entry.matchedBogoIds.length > 0 ? ` · ${entry.matchedBogoIds.length} BOGO` : ""}`,
          keywords: `${entry.cuisine} ${entry.primaryProtein} ${entry.dietaryTags.join(" ")} ${entry.cookingMethods.join(" ")}`,
          onSelect: () => {
            setSelectedRecipe(entry.preview);
          }
        });
      }
    }

    return items;
  }, [
    menu,
    menuStats.activeCount,
    totalShoppingCount,
    customRecipes.length,
    savedMenus.length,
    effectiveTheme,
    paletteOpen,
    cookbookEntries,
    recipeRatings
  ]);

  return (
    <>
      <div className="app-shell">
        <p className="sr-only" role="status" aria-live="polite">
          {statusAnnouncement}
        </p>

        <AppHeader
          isOnline={isOnline}
          hasBogos={bogoItems.length > 0}
          selectedBogoCount={selectedBogoCount}
          menu={menu}
          customRecipesCount={customRecipes.length}
          savedMenusCount={savedMenus.length}
          effectiveTheme={effectiveTheme}
          themeOverride={themeOverride}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenCookbook={() => setCookbookOpen(true)}
          onOpenMyRecipes={() => {
            setForkDraft(null);
            setMyRecipesOpen(true);
          }}
          onOpenHistory={() => setHistoryOpen(true)}
          onOpenBackup={() => setBackupOpen(true)}
          onToggleTheme={handleToggleTheme}
        />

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
            mustUseIds={preferences.mustUseBogoIds ?? []}
            matchCountsById={matchCountsById}
            usedInMenuIds={usedInMenuIds}
            onToggleItem={(id) =>
              setBogoItems((prev) =>
                prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
              )
            }
            onToggleMustUse={handleToggleMustUse}
            onSelectCookingOnly={() =>
              setBogoItems((prev) =>
                prev.map((item) => ({ ...item, selected: item.isCookingIngredient }))
              )
            }
            onClearSelection={() =>
              setBogoItems((prev) => prev.map((item) => ({ ...item, selected: false })))
            }
            onAddCustomBogo={handleAddCustomBogo}
            onUpdateBogoPrice={handleUpdateBogoPrice}
          />

          {bogoItems.length > 0 && (
            <MenuControls
              preferences={preferences}
              selectedBogoCount={selectedBogoCount}
              geminiAvailable={geminiAvailable}
              mode={mode}
              generating={editing.generatingMenu}
              hasMenuEdits={hasMenuEdits}
              hasLastWeekHistory={savedMenus.length > 0}
              defaultPantryStaples={DEFAULT_PANTRY_STAPLES}
              savedPresets={savedPresets}
              onApplyPreset={handleApplyPreset}
              onSaveCustomPreset={handleSaveCustomPreset}
              onDeleteCustomPreset={handleDeleteCustomPreset}
              onChangePreferences={setPreferences}
              onChangeBogoRule={editing.handleChangeBogoRule}
              onChangeMode={setMode}
              onGenerate={editing.handleGenerateMenu}
            />
          )}

          {editing.menuError && (
            <div className="alert alert-error no-print" role="alert">
              <div className="alert-content">{editing.menuError}</div>
            </div>
          )}

          {editing.menuNotice && (
            <div className="alert alert-warning no-print" role="status">
              <div className="alert-content">{editing.menuNotice}</div>
            </div>
          )}

          {menu ? (
            <section className="stack" aria-live="polite">
              <MenuResultsHeader
                menu={menu}
                activeView={activeView}
                menuStats={menuStats}
                totalShoppingCount={totalShoppingCount}
                weeklyAvgMacros={weeklyAvgMacros}
                weeklyBudget={preferences.weeklyBudget}
                budgetDiff={budgetDiff}
                onSelectView={setActiveView}
                onViewTabKeyDown={handleViewTabKeyDown}
              />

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
                        editing.rerollingUnlocked ||
                        editing.generatingMenu ||
                        editing.swappingDay !== null ||
                        menuStats.unlockedActiveCount === 0 ||
                        selectedBogoCount === 0
                      }
                      onClick={() => editing.handleRerollUnlocked(menuStats.unlockedActiveCount)}
                      title={
                        menuStats.unlockedActiveCount === 0
                          ? "Unlock at least one night to reroll"
                          : "Replace unlocked dinners while keeping locked and skipped nights"
                      }
                    >
                      {editing.rerollingUnlocked ? (
                        <Loader2 size={14} className="spin" />
                      ) : (
                        <RefreshCw size={14} />
                      )}
                      {editing.rerollingUnlocked
                        ? "Rerolling..."
                        : `Reroll Unlocked (${menuStats.unlockedActiveCount})`}
                    </button>
                    {menuStats.lockedCount > 0 && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => editing.handleUnlockAll(menuStats.lockedCount)}
                      >
                        <Unlock size={14} />
                        Unlock All
                      </button>
                    )}
                    {menuStats.skippedCount > 0 && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => editing.handleRestoreSkipped(menuStats.skippedCount)}
                      >
                        <RotateCcw size={14} />
                        Restore Skipped
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => triggerPrintMode("fridge-menu")}
                      title="Print a 1-page weekly dinner menu sheet for your fridge"
                    >
                      <Printer size={14} />
                      Fridge Menu
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${linkCopied ? "btn-locked-active" : ""}`}
                      onClick={handleShareMenuLink}
                      title="Copy a shareable link containing this entire weekly plan"
                    >
                      {linkCopied ? <Check size={14} /> : <Link2 size={14} />}
                      {linkCopied ? "Link Copied!" : "Share Link"}
                    </button>
                    {canWebShare && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={handleSharePlanNative}
                        title="Share this weekly menu via your device share sheet"
                      >
                        <Share2 size={14} />
                        Share Plan
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        downloadMenuCalendarIcs(menu);
                        announce("Downloaded weekly dinner calendar (.ics).");
                      }}
                      title="Download upcoming week dinners as an .ics calendar file"
                    >
                      <CalendarPlus size={14} />
                      .ics
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={editing.menuHistory.length === 0}
                      onClick={editing.handleUndo}
                      title="Undo the most recent menu edit"
                    >
                      <Undo2 size={14} />
                      Undo{editing.menuHistory.length > 0 ? ` (${editing.menuHistory.length})` : ""}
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
                      swappingDay={editing.swappingDay}
                      favoriteRecipeIds={favoriteRecipeIds}
                      recipeNotes={recipeNotes}
                      recipeRatings={recipeRatings}
                      onSelectRecipe={(recipe) => setSelectedRecipe(recipe)}
                      onToggleLock={editing.handleToggleLock}
                      onToggleCooked={editing.handleToggleCooked}
                      onToggleFavorite={handleToggleFavorite}
                      onToggleSkip={editing.handleToggleSkip}
                      onChangeSkipReason={editing.handleChangeSkipReason}
                      onChangeDayServings={editing.handleSetDayServings}
                      onLinkLeftovers={editing.handleLinkLeftovers}
                      onQuickSwap={editing.handleQuickSwap}
                      onOpenSwapPicker={openSwapPicker}
                      onMoveDay={editing.handleMoveDay}
                      onSwapDaySlots={editing.handleSwapDaySlots}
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
                      onToggleKey={(key) =>
                        setCheckedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                      onClearChecks={() => setCheckedKeys({})}
                      onMarkAsPantry={editing.handleMarkAsPantry}
                      onAddCustomItem={editing.handleAddCustomItem}
                      onRemoveCustomItem={editing.handleRemoveCustomItem}
                      onAddNonDinnerBogos={editing.handleAddNonDinnerBogos}
                      onUpdateCheckoutMetrics={editing.handleUpdateCheckoutMetrics}
                    />
                  ) : (
                    <PrepGuide
                      menu={menu}
                      prepChecks={prepChecks}
                      fridgeItems={preferences.fridgeItems ?? []}
                      onTogglePrepCheck={(id) =>
                        setPrepChecks((prev) => ({ ...prev, [id]: !prev[id] }))
                      }
                      onClearPrepChecks={() => setPrepChecks({})}
                      onSavePackToFridge={handleSavePackToFridge}
                    />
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
      </div>

      {installPrompt && (
        <div className="install-fab no-print" role="region" aria-label="Install CheapChef app">
          <button type="button" className="btn btn-sm btn-primary" onClick={handleInstallApp}>
            <Download size={14} />
            Install App
          </button>
          <button
            type="button"
            className="icon-btn install-fab-dismiss"
            onClick={handleDismissInstall}
            aria-label="Dismiss install prompt"
            title="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {menu && (
        <FridgeMenuPrintSheet
          menu={menu}
          recipeNotes={recipeNotes}
          storeName={storeMeta.storeName}
        />
      )}

      <Suspense fallback={null}>
        {selectedRecipe && (
          <RecipeModal
            recipe={selectedRecipe}
            swapping={editing.swappingDay === selectedRecipe.day}
            isFavorite={Boolean(
              selectedRecipe.recipeId && favoriteRecipeIds.includes(selectedRecipe.recipeId)
            )}
            isHidden={Boolean(
              selectedRecipe.recipeId && hiddenRecipeIds.includes(selectedRecipe.recipeId)
            )}
            rating={recipeRatings[getRecipeNoteKey(selectedRecipe)] ?? 0}
            note={recipeNotes[getRecipeNoteKey(selectedRecipe)] ?? ""}
            onClose={() => setSelectedRecipe(null)}
            onToggleLock={editing.handleToggleLock}
            onToggleCooked={editing.handleToggleCooked}
            onRateRecipe={handleRateRecipe}
            onChangeServings={editing.handleSetDayServings}
            onQuickSwap={editing.handleQuickSwap}
            onOpenSwapPicker={(day) => {
              setSelectedRecipe(null);
              openSwapPicker(day);
            }}
            onSkip={(day) => editing.handleToggleSkip(day, "eating-out")}
            onToggleFavorite={handleToggleFavorite}
            onToggleHidden={handleToggleHidden}
            onSaveNote={handleSaveRecipeNote}
            onForkToMyRecipes={handleForkRecipeToMyRecipes}
            onMarkAsPantry={editing.handleMarkAsPantry}
            onPrintRecipe={() => triggerPrintMode("recipe")}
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
            swappingWithAi={editing.swappingDay === swapPickerDay}
            showAllCatalog={showAllCatalogInPicker}
            onToggleShowAllCatalog={() => setShowAllCatalogInPicker((prev) => !prev)}
            onSelectCandidate={(recipe) => editing.handleSelectSwapCandidate(swapPickerDay, recipe)}
            onGenerateAiAlternative={() => editing.handleQuickSwap(swapPickerDay)}
            onOpenMyRecipes={() => {
              setSwapPickerDay(null);
              setForkDraft(null);
              setMyRecipesOpen(true);
            }}
            onClose={() => setSwapPickerDay(null)}
          />
        )}

        {cookbookOpen && (
          <CookbookModal
            open={cookbookOpen}
            entries={cookbookEntries}
            hasActiveMenu={Boolean(menu)}
            favoriteRecipeIds={favoriteRecipeIds}
            hiddenRecipeIds={hiddenRecipeIds}
            recipeNotes={recipeNotes}
            recipeRatings={recipeRatings}
            cookedRecipeIds={cookedRecipeIds}
            onToggleFavorite={handleToggleFavorite}
            onToggleHidden={handleToggleHidden}
            onViewRecipe={(preview) => {
              setCookbookOpen(false);
              setSelectedRecipe(preview);
            }}
            onAssignToDay={(recipeId, day) => {
              editing.handleAssignCatalogRecipeToDay(recipeId, day);
              setCookbookOpen(false);
              setActiveView("menu");
            }}
            onOpenMyRecipes={() => {
              setCookbookOpen(false);
              setForkDraft(null);
              setMyRecipesOpen(true);
            }}
            onClose={() => setCookbookOpen(false)}
          />
        )}

        {historyOpen && (
          <MenuHistoryModal
            open={historyOpen}
            history={savedMenus}
            currentMenuId={menu?.id}
            weeklyBudget={preferences.weeklyBudget}
            onLoad={handleLoadSavedMenu}
            onDelete={(id) => {
              setSavedMenus((prev) => prev.filter((m) => m.id !== id));
              announce("Deleted saved menu from history.");
            }}
            onUpdateReceipt={editing.handleUpdateHistoryReceipt}
            onClose={() => setHistoryOpen(false)}
          />
        )}

        {myRecipesOpen && (
          <MyRecipesModal
            open={myRecipesOpen}
            recipes={customRecipes}
            hasActiveMenu={Boolean(menu)}
            initialDraft={forkDraft}
            onClearInitialDraft={() => setForkDraft(null)}
            onSaveRecipe={handleSaveCustomRecipe}
            onDeleteRecipe={(id) => {
              setCustomRecipes((prev) => prev.filter((r) => r.id !== id));
              announce("Deleted custom recipe.");
            }}
            onImportRecipes={handleImportCustomRecipes}
            onAssignToDay={editing.handleAssignCustomRecipeToDay}
            onClose={() => {
              setForkDraft(null);
              setMyRecipesOpen(false);
            }}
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

        {paletteOpen && (
          <CommandPaletteModal
            open={paletteOpen}
            items={paletteItems}
            onClose={() => setPaletteOpen(false)}
          />
        )}
      </Suspense>
    </>
  );
}
