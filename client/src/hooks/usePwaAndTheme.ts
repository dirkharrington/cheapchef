import { useEffect, useState } from "react";
import { isStandaloneDisplayMode, type BeforeInstallPromptEvent } from "../utils/pwa";
import {
  applyColorSchemeMeta,
  getColorSchemeStorageKey,
  getEffectiveColorScheme,
  getStoredColorScheme,
  toggleComfortColorScheme,
  type ResolvedTheme,
  type ThemeOverride
} from "../utils/theme";

export function usePwaAndTheme(announce: (msg: string) => void) {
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

  const applyRestoredTheme = (override: ThemeOverride) => {
    const key = getColorSchemeStorageKey();
    try {
      if (override === null) localStorage.removeItem(key);
      else localStorage.setItem(key, override);
    } catch {
      // ignore storage failure
    }
    setThemeOverride(override);
    const resolved = getEffectiveColorScheme(override);
    setEffectiveTheme(resolved);
    applyColorSchemeMeta(override);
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

  const handleDismissInstall = () => setInstallPrompt(null);

  return {
    themeOverride,
    effectiveTheme,
    isOnline,
    installPrompt,
    handleToggleTheme,
    applyRestoredTheme,
    handleInstallApp,
    handleDismissInstall
  };
}
