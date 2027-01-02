import { useState, type Dispatch, type SetStateAction } from "react";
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
} from "../../../shared/types";
import { slugifyId } from "../../../server/services/bogoParser";
import {
  buildDayRecipeFromCatalogId,
  buildDayRecipeFromCustomRecipe
} from "../../../server/services/localMenuService";
import {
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
  toggleCookedDay,
  toggleLockDay,
  toggleSkipDay,
  unlockAllDays
} from "../../../server/services/menuEditorService";
import { generateMenu, swapMenuDay } from "../api";
import { getRecipeNoteKey } from "../utils/recipeFork";

export const MAX_UNDO_HISTORY = 15;
export const MAX_SAVED_MENUS = 20;

interface UseMenuEditingParams {
  menu: WeeklyMenu | null;
  setMenu: Dispatch<SetStateAction<WeeklyMenu | null>>;
  savedMenus: WeeklyMenu[];
  setSavedMenus: Dispatch<SetStateAction<WeeklyMenu[]>>;
  setCheckedKeys: Dispatch<SetStateAction<Record<string, boolean>>>;
  setPrepChecks: Dispatch<SetStateAction<Record<string, boolean>>>;
  setPreferences: Dispatch<SetStateAction<MealPlanPreferences>>;
  setBogoRulePinned: Dispatch<SetStateAction<boolean>>;
  setCookedRecipeIds?: Dispatch<SetStateAction<string[]>>;
  bogoItems: BogoItem[];
  effectivePreferences: MealPlanPreferences;
  zipCode: string;
  validRange?: string;
  mode: "auto" | "gemini" | "local";
  setSelectedRecipe: Dispatch<SetStateAction<DayRecipe | null>>;
  setSwapPickerDay: Dispatch<SetStateAction<DayOfWeek | null>>;
  setActiveView: (view: "menu" | "shopping" | "prep") => void;
  announce: (message: string) => void;
}

export function useMenuEditing({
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
  validRange,
  mode,
  setSelectedRecipe,
  setSwapPickerDay,
  setActiveView,
  announce
}: UseMenuEditingParams) {
  const [generatingMenu, setGeneratingMenu] = useState(false);
  const [rerollingUnlocked, setRerollingUnlocked] = useState(false);
  const [swappingDay, setSwappingDay] = useState<DayOfWeek | null>(null);
  const [menuNotice, setMenuNotice] = useState<string | undefined>();
  const [menuError, setMenuError] = useState<string | undefined>();
  const [menuHistory, setMenuHistory] = useState<WeeklyMenu[]>([]);
  const [seenTitlesByDay, setSeenTitlesByDay] = useState<Partial<Record<DayOfWeek, string[]>>>({});
  const [rerollSeed, setRerollSeed] = useState(1);

  const archiveMenu = (nextMenu: WeeklyMenu) => {
    setSavedMenus((prev) =>
      [nextMenu, ...prev.filter((m) => m.id !== nextMenu.id)].slice(0, MAX_SAVED_MENUS)
    );
  };

  const resetEditingState = () => {
    setMenuHistory([]);
    setSeenTitlesByDay({});
    setRerollSeed(1);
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

  const handleGenerateMenu = async () => {
    setGeneratingMenu(true);
    setMenuError(undefined);
    setMenuNotice(undefined);
    try {
      let excludeRecipeIds: string[] | undefined;
      let excludeTitles: string[] | undefined;
      if (effectivePreferences.avoidLastWeekRepeats && savedMenus.length > 0) {
        const lastWeek = (menu ? savedMenus.find((m) => m.id !== menu.id) : undefined) ?? savedMenus[0];
        if (lastWeek) {
          const activeDays = lastWeek.days.filter((d) => !d.skipped);
          excludeRecipeIds = activeDays
            .map((d) => d.recipeId)
            .filter((id): id is string => Boolean(id));
          excludeTitles = activeDays.map((d) => d.title);
        }
      }

      const res = await generateMenu({
        bogoItems,
        preferences: effectivePreferences,
        zipCode,
        validRange,
        mode,
        ...(excludeRecipeIds && excludeRecipeIds.length > 0 ? { excludeRecipeIds } : {}),
        ...(excludeTitles && excludeTitles.length > 0 ? { excludeTitles } : {})
      });
      setMenu(res.menu);
      archiveMenu(res.menu);
      resetEditingState();
      setMenuNotice(res.fallbackNotice);
      setCheckedKeys({});
      setPrepChecks({});
      setSelectedRecipe(null);
      setSwapPickerDay(null);
      setActiveView("menu");
      const activeCount = res.menu.days.filter((d) => !d.skipped).length;
      const leftoverCount = res.menu.days.filter((d) => d.skipped && d.leftoversFromDay).length;
      announce(
        leftoverCount > 0
          ? `Built a ${activeCount}-cook + ${leftoverCount}-leftover dinner menu.`
          : "Built a fresh 7-day dinner menu."
      );
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : "Failed to generate weekly menu.");
    } finally {
      setGeneratingMenu(false);
    }
  };

  const handleRerollUnlocked = async (unlockedActiveCount: number) => {
    if (!menu || unlockedActiveCount === 0) return;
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
        validRange,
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

  const handleRepriceWithBogos = (nextBogos: BogoItem[], price: number | null) => {
    if (!menu) return;
    commitMenuEdit(
      repriceMenuWithBogos(menu, nextBogos),
      price !== null
        ? `Updated shelf price to $${price.toFixed(2)} and recalculated totals.`
        : "Cleared custom shelf price."
    );
  };

  const handleAssignCustomRecipeToDay = (recipe: CustomRecipe, day: DayOfWeek) => {
    if (!menu) return;
    const built = buildDayRecipeFromCustomRecipe(day, recipe, bogoItems, effectivePreferences);
    commitMenuEdit(replaceDayRecipe(menu, day, built, bogoItems), `Assigned ${recipe.title} to ${day}.`);
  };

  const handleAssignCatalogRecipeToDay = (recipeId: string, day: DayOfWeek) => {
    if (!menu) return;
    const built = buildDayRecipeFromCatalogId(day, recipeId, bogoItems, effectivePreferences);
    if (!built) return;
    commitMenuEdit(replaceDayRecipe(menu, day, built, bogoItems), `Assigned ${built.title} to ${day}.`);
  };

  const handleUpdateCheckoutMetrics = (
    couponSavings?: number,
    actualReceiptTotal?: number
  ) => {
    if (!menu) return;
    const updated: WeeklyMenu = {
      ...menu,
      ...(couponSavings !== undefined ? { couponSavings } : {}),
      ...(actualReceiptTotal !== undefined ? { actualReceiptTotal } : {})
    };
    if (couponSavings === undefined) delete updated.couponSavings;
    if (actualReceiptTotal === undefined) delete updated.actualReceiptTotal;
    setMenu(updated);
    setSavedMenus((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  const handleUpdateHistoryReceipt = (menuId: string, actualReceiptTotal?: number) => {
    setSavedMenus((prev) =>
      prev.map((m) => {
        if (m.id !== menuId) return m;
        const updated: WeeklyMenu = { ...m };
        if (actualReceiptTotal === undefined) delete updated.actualReceiptTotal;
        else updated.actualReceiptTotal = actualReceiptTotal;
        return updated;
      })
    );
    if (menu?.id === menuId) {
      const updated: WeeklyMenu = { ...menu };
      if (actualReceiptTotal === undefined) delete updated.actualReceiptTotal;
      else updated.actualReceiptTotal = actualReceiptTotal;
      setMenu(updated);
    }
    announce(
      actualReceiptTotal === undefined
        ? "Cleared logged receipt total."
        : `Logged actual receipt total of $${actualReceiptTotal.toFixed(2)}.`
    );
  };

  const handleMarkAsPantry = (ingredientName: string) => {
    if (!menu) return;
    const norm = ingredientName.trim().toLowerCase();
    setPreferences((prev) =>
      norm && !prev.pantryStaples.includes(norm)
        ? { ...prev, pantryStaples: [...prev.pantryStaples, norm] }
        : prev
    );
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

  const handleUnlockAll = (lockedCount: number) => {
    if (!menu || lockedCount === 0) return;
    commitMenuEdit(unlockAllDays(menu), "Unlocked all dinners.");
  };

  const handleToggleCooked = (day: DayOfWeek) => {
    if (!menu) return;
    const target = menu.days.find((d) => d.day === day);
    if (!target || target.skipped) return;
    const nextMenu = toggleCookedDay(menu, day);
    const updated = nextMenu.days.find((d) => d.day === day);
    setMenu(nextMenu);
    archiveMenu(nextMenu);
    setSelectedRecipe((prev) => (prev && prev.day === day && updated ? updated : prev));
    if (updated?.cooked && setCookedRecipeIds) {
      const key = getRecipeNoteKey(updated);
      setCookedRecipeIds((prev) => (prev.includes(key) ? prev : [key, ...prev].slice(0, 200)));
    }
    announce(
      updated?.cooked
        ? `Marked ${day}'s dinner (${updated.title}) as cooked.`
        : `Unmarked ${day}'s dinner as cooked.`
    );
  };

  const handleRestoreSkipped = (skippedCount: number) => {
    if (!menu || skippedCount === 0) return;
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

  return {
    generatingMenu,
    rerollingUnlocked,
    swappingDay,
    menuNotice,
    menuError,
    setMenuError,
    setMenuNotice,
    menuHistory,
    archiveMenu,
    resetEditingState,
    commitMenuEdit,
    handleGenerateMenu,
    handleRerollUnlocked,
    handleToggleLock,
    handleToggleCooked,
    handleToggleSkip,
    handleChangeSkipReason,
    handleSetDayServings,
    handleLinkLeftovers,
    handleMoveDay,
    handleSwapDaySlots,
    handleQuickSwap,
    handleSelectSwapCandidate,
    handleChangeBogoRule,
    handleRepriceWithBogos,
    handleAssignCustomRecipeToDay,
    handleAssignCatalogRecipeToDay,
    handleUpdateCheckoutMetrics,
    handleUpdateHistoryReceipt,
    handleMarkAsPantry,
    handleAddCustomItem,
    handleRemoveCustomItem,
    handleAddNonDinnerBogos,
    handleUnlockAll,
    handleRestoreSkipped,
    handleUndo
  };
}
