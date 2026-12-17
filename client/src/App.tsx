import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ShoppingCart, Sparkles, Utensils } from "lucide-react";
import type {
  BogoItem,
  DayRecipe,
  MealPlanPreferences,
  WeeklyMenu
} from "../../shared/types";
import {
  fetchBogosByZip,
  fetchSampleBogos,
  generateMenu,
  getHealth,
  parsePastedBogos
} from "./api";
import { BogoList } from "./components/BogoList";
import { BogoLoader } from "./components/BogoLoader";
import { MenuControls } from "./components/MenuControls";
import { RecipeModal } from "./components/RecipeModal";
import { ShoppingList } from "./components/ShoppingList";
import { WeeklyMenuGrid } from "./components/WeeklyMenuGrid";

const STORAGE_KEYS = {
  zip: "cheapchef:zip",
  bogos: "cheapchef:bogos",
  meta: "cheapchef:meta",
  prefs: "cheapchef:prefs",
  menu: "cheapchef:menu",
  checks: "cheapchef:checks"
};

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
      setMenuNotice(res.fallbackNotice);
      setCheckedKeys({});
      setActiveView("menu");
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : "Failed to generate weekly menu.");
    } finally {
      setGeneratingMenu(false);
    }
  };

  const handleToggleCheck = (key: string) => {
    setCheckedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="app-shell">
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
                <h2 style={{ fontSize: "1.45rem" }}>Your 7-Day Publix BOGO Menu</h2>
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
                  Weekly Menu (7)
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

            {activeView === "menu" ? (
              <WeeklyMenuGrid
                days={menu.days}
                onSelectRecipe={(recipe) => setSelectedRecipe(recipe)}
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

      <RecipeModal recipe={selectedRecipe} onClose={() => setSelectedRecipe(null)} />
    </div>
  );
}
