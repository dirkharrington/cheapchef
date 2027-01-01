import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  ShoppingCart,
  Sparkles,
  Undo2,
  Unlock,
  Utensils
} from "lucide-react";
import type {
  BogoItem,
  DayOfWeek,
  DayRecipe,
  MealPlanPreferences,
  SkipReason,
  WeeklyMenu
} from "../../shared/types";
import { getSwapCandidatesForDay } from "../../server/services/localMenuService";
import {
  moveDayByOffset,
  pruneCheckedKeys,
  replaceDayRecipe,
  restoreAllSkippedDays,
  setSkipReason,
  swapDaySlots,
  toggleLockDay,
  toggleSkipDay,
  unlockAllDays
} from "../../server/services/menuEditorService";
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
import { RecipeModal } from "./components/RecipeModal";
import { ShoppingList } from "./components/ShoppingList";
import { SwapRecipeModal } from "./components/SwapRecipeModal";
import { WeeklyMenuGrid } from "./components/WeeklyMenuGrid";

const STORAGE_KEYS = {
  zip: "cheapchef:zip",
  bogos: "cheapchef:bogos",
  meta: "cheapchef:meta",
  prefs: "cheapchef:prefs",
  menu: "cheapchef:menu",
  checks: "cheapchef:checks"
};

const MAX_UNDO_HISTORY = 15;

const DEFAULT_PREFS: MealPlanPreferences = {
  servings: 4,
  dietaryTags: [],
  maxPrepMinutes: undefined,
  pantryStaples: ["olive oil", "salt", "pepper", "garlic", "butter"]
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const [zipCode, setZipCode] = useState<string>(() =>
    readStorage(STORAGE_KEYS.zip, "33101")
  );
  const [bogoItems, setBogoItems] = useState<BogoItem[]>(() =>
    readStorage(STORAGE_KEYS.bogos, [])
  );
  const [storeMeta, setStoreMeta] = useState<{
    storeName?: string;
    validRange?: string;
  }>(() => readStorage(STORAGE_KEYS.meta, {}));
  const [preferences, setPreferences] = useState<MealPlanPreferences>(() =>
    readStorage(STORAGE_KEYS.prefs, DEFAULT_PREFS)
  );
  const [menu, setMenu] = useState<WeeklyMenu | null>(() =>
    readStorage(STORAGE_KEYS.menu, null)
  );
  const [checkedKeys, setCheckedKeys] = useState<Record<string, boolean>>(() =>
    readStorage(STORAGE_KEYS.checks, {})
  );

  const [loadingBogos, setLoadingBogos] = useState(false);
  const [generatingMenu, setGeneratingMenu] = useState(false);
  const [rerollingUnlocked, setRerollingUnlocked] = useState(false);
  const [swappingDay, setSwappingDay] = useState<DayOfWeek | null>(null);
  const [swapPickerDay, setSwapPickerDay] = useState<DayOfWeek | null>(null);
  const [showAllCatalogInPicker, setShowAllCatalogInPicker] = useState(false);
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
  const [activeView, setActiveView] = useState<"menu" | "shopping">("menu");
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
    localStorage.setItem(STORAGE_KEYS.menu, JSON.stringify(menu));
  }, [menu]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.checks, JSON.stringify(checkedKeys));
  }, [checkedKeys]);

  const selectedBogoCount = useMemo(
    () => bogoItems.filter((item) => item.selected).length,
    [bogoItems]
  );

  const totalShoppingCount = useMemo(() => {
    if (!menu) return 0;
    return (
      menu.shoppingList.bogo.length +
      menu.shoppingList.filler.length +
      menu.shoppingList.pantry.length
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

  const swapCandidates = useMemo(() => {
    if (!menu || !swapPickerDay) return [];
    return getSwapCandidatesForDay({
      menu,
      day: swapPickerDay,
      bogoItems,
      preferences,
      includeRelaxed: showAllCatalogInPicker
    });
  }, [menu, swapPickerDay, bogoItems, preferences, showAllCatalogInPicker]);

  const currentSwapTargetRecipe = useMemo(() => {
    if (!menu || !swapPickerDay) return null;
    return menu.days.find((d) => d.day === swapPickerDay) ?? null;
  }, [menu, swapPickerDay]);

  const announce = (message: string) => {
    setStatusAnnouncement("");
    requestAnimationFrame(() => setStatusAnnouncement(message));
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

  const handleFetchZip = async (zip: string, refresh = false) => {
    setLoadingBogos(true);
    setBogoError(undefined);
    setBogoNotice(undefined);
    setZipCode(zip);
    try {
      const data = await fetchBogosByZip(zip, refresh);
      setBogoItems(data.items);
      setStoreMeta({ storeName: data.storeName, validRange: data.validRange });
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

  const handleGenerateMenu = async () => {
    setGeneratingMenu(true);
    setMenuError(undefined);
    setMenuNotice(undefined);
    try {
      const res = await generateMenu({
        bogoItems,
        preferences,
        zipCode,
        validRange: storeMeta.validRange,
        mode
      });
      setMenu(res.menu);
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
        preferences,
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
      setMenuNotice(res.fallbackNotice);
      commitMenuEdit(
        res.menu,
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
        preferences,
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
        </div>
      </header>

      <main className="stack">
        <BogoLoader
          zipCode={zipCode}
          loading={loadingBogos}
          storeName={storeMeta.storeName}
          validRange={storeMeta.validRange}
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
        />

        {bogoItems.length > 0 && (
          <MenuControls
            preferences={preferences}
            selectedBogoCount={selectedBogoCount}
            geminiAvailable={geminiAvailable}
            mode={mode}
            generating={generatingMenu}
            hasMenuEdits={hasMenuEdits}
            onChangePreferences={setPreferences}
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
              </div>

              <div className="view-tabs" role="tablist" aria-label="Plan views">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeView === "menu"}
                  className={`view-tab ${activeView === "menu" ? "active" : ""}`}
                  onClick={() => setActiveView("menu")}
                >
                  <CalendarDays size={16} />
                  Weekly Menu ({menuStats.activeCount})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeView === "shopping"}
                  className={`view-tab ${activeView === "shopping" ? "active" : ""}`}
                  onClick={() => setActiveView("shopping")}
                >
                  <ShoppingCart size={16} />
                  Shopping List ({totalShoppingCount})
                </button>
              </div>
            </div>

            {activeView === "menu" && (
              <div className="menu-edit-toolbar no-print" role="toolbar" aria-label="Menu editing actions">
                <div className="menu-edit-meta">
                  Lock favorite nights, swap meals, reorder days, or skip nights — your grocery list &amp; savings recalculate automatically.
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

            <div role="tabpanel" aria-label={activeView === "menu" ? "Weekly Menu" : "Shopping List"}>
              {activeView === "menu" ? (
                <WeeklyMenuGrid
                  days={menu.days}
                  swappingDay={swappingDay}
                  onSelectRecipe={(recipe) => setSelectedRecipe(recipe)}
                  onToggleLock={handleToggleLock}
                  onToggleSkip={handleToggleSkip}
                  onChangeSkipReason={handleChangeSkipReason}
                  onQuickSwap={handleQuickSwap}
                  onOpenSwapPicker={openSwapPicker}
                  onMoveDay={handleMoveDay}
                  onSwapDaySlots={handleSwapDaySlots}
                />
              ) : (
                <ShoppingList
                  menu={menu}
                  checkedKeys={checkedKeys}
                  appleNotesAvailable={appleNotesAvailable}
                  onToggleKey={handleToggleCheck}
                  onClearChecks={() => setCheckedKeys({})}
                />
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
        onClose={() => setSelectedRecipe(null)}
        onToggleLock={handleToggleLock}
        onQuickSwap={handleQuickSwap}
        onOpenSwapPicker={(day) => {
          setSelectedRecipe(null);
          openSwapPicker(day);
        }}
        onSkip={(day) => handleToggleSkip(day, "eating-out")}
      />

      <SwapRecipeModal
        targetDay={swapPickerDay}
        currentRecipe={currentSwapTargetRecipe}
        candidates={swapCandidates}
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
        onClose={() => setSwapPickerDay(null)}
      />
    </div>
  );
}
