export type ThemeOverride = "light" | "dark" | null;
export type ResolvedTheme = "light" | "dark";

const COLOR_SCHEME_STORAGE_KEY = "color-scheme";

export function getStoredColorScheme(): ThemeOverride {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    return raw === "light" || raw === "dark" ? raw : null;
  } catch {
    return null;
  }
}

export function getSystemColorScheme(): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function getEffectiveColorScheme(override: ThemeOverride = getStoredColorScheme()): ResolvedTheme {
  return override ?? getSystemColorScheme();
}

export function applyColorSchemeMeta(override: ThemeOverride): void {
  if (typeof document === "undefined") return;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.appendChild(meta);
  }
  meta.content = override ?? "light dark";
}

export function toggleComfortColorScheme(): {
  override: ThemeOverride;
  resolved: ResolvedTheme;
} {
  const currentRendered = getEffectiveColorScheme();
  const target: ResolvedTheme = currentRendered === "dark" ? "light" : "dark";
  const system = getSystemColorScheme();

  const nextOverride: ThemeOverride = target === system ? null : target;
  if (typeof window !== "undefined") {
    try {
      if (nextOverride === null) {
        window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
      } else {
        window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, nextOverride);
      }
    } catch {
      // Storage unavailable; still apply in-memory meta update
    }
  }

  applyColorSchemeMeta(nextOverride);
  return { override: nextOverride, resolved: target };
}

export function getColorSchemeStorageKey(): string {
  return COLOR_SCHEME_STORAGE_KEY;
}
