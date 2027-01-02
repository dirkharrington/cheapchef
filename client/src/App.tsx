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
  Flame,
  History,
  Link2,
  Loader2,
  Lock,
  Moon,
  PackageCheck,
  Printer,
  RefreshCw,
  RotateCcw,
  ShoppingCart,
  Sparkles,
  Sun,
  Undo2,
  Unlock,
  Utensils,
  WifiOff,
  X
} from "lucide-react";
import type {
  BogoItem,
  CustomRecipe,
  DayOfWeek,
  DayRecipe,
  MealPlanPreferences,
  WeeklyMenu
} from "../../shared/types";
import { classifyBogoItem, slugifyId } from "../../server/services/bogoParser";
import { getSwapCandidatesForDay } from "../../server/services/localMenuService";
import { AISLE_ORDER, pruneCheckedKeys } from "../../server/services/menuEditorService";
import { summarizeWeeklyNutrition } from "../../server/services/nutritionService";
import { inferPublixBogoRuleFromZip } from "../../server/services/pricingService";
import { fetchBogosByZip, fetchSampleBogos, getHealth, parsePastedBogos } from "./api";
import { BogoList } from "./components/BogoList";
import { BogoLoader } from "./components/BogoLoader";
import { FridgeMenuPrintSheet } from "./components/FridgeMenuPrintSheet";
import { MenuControls } from "./components/MenuControls";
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
    recipeNotes,
    setRecipeNotes,
    menu,
    setMenu,
    checkedKeys,
    setCheckedKeys,
    savedMenus,
    setSavedMenus
  } = usePersistentState();

  const [loadingBogos, setLoadingBogos] = useState(false);
  const [swapPickerDay, setSwapPickerDay] = useState<DayOfWeek | null>(null);
  const [showAllCatalogInPicker, setShowAllCatalogInPicker] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [myRecipesOpen, setMyRecipesOpen] = useState(false);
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
    () => ({ ...preferences, customRecipes }),
    [preferences, customRecipes]
  );

  const editing = useMenuEditing({
    menu,
    setMenu,
    setSavedMenus,
    setCheckedKeys,
    setPreferences,
    setBogoRulePinned,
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
      themeOverride,
      recipeNotes
    }),
    [zipCode, bogoRulePinned, preferences, aisleOrder, customRecipes, savedMenus, menu, themeOverride, recipeNotes]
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

  return (
    <>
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
              onClick={() => {
                setForkDraft(null);
                setMyRecipesOpen(true);
              }}
            >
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
            onToggleItem={(id) =>
              setBogoItems((prev) =>
                prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
              )
            }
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
              defaultPantryStaples={DEFAULT_PANTRY_STAPLES}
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
                      {weeklyAvgMacros && (
                        <span className="badge avg-macro-badge">
                          <Flame size={12} />
                          Avg: <strong>{weeklyAvgMacros.calories} kcal · {weeklyAvgMacros.proteinG}g P</strong>{" "}
                          <span className="macro-sub">
                            ({weeklyAvgMacros.carbsG}g C / {weeklyAvgMacros.fatG}g F)
                          </span>
                        </span>
                      )}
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
                      onSelectRecipe={(recipe) => setSelectedRecipe(recipe)}
                      onToggleLock={editing.handleToggleLock}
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
            note={recipeNotes[getRecipeNoteKey(selectedRecipe)] ?? ""}
            onClose={() => setSelectedRecipe(null)}
            onToggleLock={editing.handleToggleLock}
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
      </Suspense>
    </>
  );
}
