import {
  Archive,
  BookMarked,
  BookOpen,
  History,
  Moon,
  Search,
  Sparkles,
  Sun,
  Utensils,
  WifiOff
} from "lucide-react";
import type { WeeklyMenu } from "../../../shared/types";
import type { ResolvedTheme, ThemeOverride } from "../utils/theme";

interface AppHeaderProps {
  isOnline: boolean;
  hasBogos: boolean;
  selectedBogoCount: number;
  menu: WeeklyMenu | null;
  customRecipesCount: number;
  savedMenusCount: number;
  effectiveTheme: ResolvedTheme;
  themeOverride: ThemeOverride;
  onOpenPalette: () => void;
  onOpenCookbook: () => void;
  onOpenMyRecipes: () => void;
  onOpenHistory: () => void;
  onOpenBackup: () => void;
  onToggleTheme: () => void;
}

export function AppHeader({
  isOnline,
  hasBogos,
  selectedBogoCount,
  menu,
  customRecipesCount,
  savedMenusCount,
  effectiveTheme,
  themeOverride,
  onOpenPalette,
  onOpenCookbook,
  onOpenMyRecipes,
  onOpenHistory,
  onOpenBackup,
  onToggleTheme
}: AppHeaderProps) {
  return (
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
        {hasBogos && (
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
          className="btn btn-sm quick-jump-btn"
          onClick={onOpenPalette}
          title="Quick Jump (⌘K / Ctrl+K)"
        >
          <Search size={14} />
          <span className="quick-jump-label">Jump</span>
          <kbd className="kbd-hint" aria-hidden="true">⌘K</kbd>
        </button>
        <button type="button" className="btn btn-sm" onClick={onOpenCookbook}>
          <BookMarked size={14} />
          Cookbook
        </button>
        <button type="button" className="btn btn-sm" onClick={onOpenMyRecipes}>
          <BookOpen size={14} />
          My Recipes{customRecipesCount > 0 ? ` (${customRecipesCount})` : ""}
        </button>
        <button type="button" className="btn btn-sm" onClick={onOpenHistory}>
          <History size={14} />
          History{savedMenusCount > 0 ? ` (${savedMenusCount})` : ""}
        </button>
        <button type="button" className="btn btn-sm" onClick={onOpenBackup}>
          <Archive size={14} />
          Backup
        </button>
        <button
          type="button"
          className="icon-btn theme-toggle-btn"
          onClick={onToggleTheme}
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
  );
}
