import type {
  BogoFetchResponse,
  BogoItem,
  DayOfWeek,
  DayRecipe,
  GenerateMenuResponse,
  HealthResponse,
  MealPlanPreferences,
  SwapDayResponse,
  WeeklyMenu
} from "../../shared/types";
import { SAMPLE_VALID_RANGE, getSampleBogos } from "../../server/data/sampleBogos";
import { fetchPublixBogosByZip } from "../../server/services/bogoFetcher";
import { parsePastedBogos as parsePastedBogosText } from "../../server/services/bogoParser";
import {
  generateLocalWeeklyMenu,
  swapLocalMenuDay
} from "../../server/services/localMenuService";

const IS_STATIC_MODE = import.meta.env.VITE_STATIC_MODE === "true";

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === "string" ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function getHealth(): Promise<HealthResponse> {
  if (IS_STATIC_MODE) {
    return {
      status: "ok",
      geminiAvailable: false,
      appleNotesAvailable: false,
      defaultModel: "local"
    };
  }
  const res = await fetch("/api/health");
  return handleJson<HealthResponse>(res);
}

export async function fetchBogosByZip(
  zipCode: string,
  refresh = false,
  flyerId?: string
): Promise<BogoFetchResponse> {
  if (IS_STATIC_MODE) {
    return fetchPublixBogosByZip(zipCode, { refresh, flyerId });
  }
  const params = new URLSearchParams({ zip: zipCode.trim() });
  if (refresh) params.set("refresh", "true");
  if (flyerId) params.set("flyerId", flyerId);
  const res = await fetch(`/api/bogos?${params.toString()}`);
  return handleJson<BogoFetchResponse>(res);
}

export async function fetchSampleBogos(): Promise<BogoFetchResponse> {
  if (IS_STATIC_MODE) {
    return {
      storeName: "Publix (Sample Weekly Ad)",
      validRange: SAMPLE_VALID_RANGE,
      source: "sample",
      items: getSampleBogos()
    };
  }
  const res = await fetch("/api/bogos/sample");
  return handleJson<BogoFetchResponse>(res);
}

export async function parsePastedBogos(rawText: string): Promise<BogoFetchResponse> {
  if (IS_STATIC_MODE) {
    const items = parsePastedBogosText(rawText);
    if (items.length === 0) {
      throw new Error(
        "No recognizable BOGO item names were found. Try pasting one product per line (e.g., 'Chicken Breasts' or 'Rao's Marinara Sauce')."
      );
    }
    return {
      storeName: "Publix (Pasted Deals)",
      source: "manual",
      items
    };
  }
  const res = await fetch("/api/bogos/parse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rawText })
  });
  return handleJson<BogoFetchResponse>(res);
}

export async function generateMenu(payload: {
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  zipCode?: string;
  validRange?: string;
  mode?: "auto" | "gemini" | "local";
  preservedDays?: DayRecipe[];
  excludeRecipeIds?: string[];
  excludeTitles?: string[];
  variationSeed?: number;
}): Promise<GenerateMenuResponse> {
  if (IS_STATIC_MODE) {
    const selectedCount = payload.bogoItems.filter((item) => item.selected).length;
    const allPreserved = (payload.preservedDays?.length ?? 0) === 7;
    if (selectedCount === 0 && !allPreserved) {
      throw new Error("Select at least one BOGO item before generating your weekly menu.");
    }
    return {
      menu: generateLocalWeeklyMenu(payload)
    };
  }
  const res = await fetch("/api/menu/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return handleJson<GenerateMenuResponse>(res);
}

export async function swapMenuDay(payload: {
  menu: WeeklyMenu;
  day: DayOfWeek;
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  excludeRecipeIds?: string[];
  excludeTitles?: string[];
  mode?: "auto" | "gemini" | "local";
}): Promise<SwapDayResponse> {
  if (IS_STATIC_MODE) {
    const selectedCount = payload.bogoItems.filter((item) => item.selected).length;
    if (selectedCount === 0) {
      throw new Error("Select at least one BOGO item before swapping a dinner.");
    }
    return swapLocalMenuDay(payload);
  }
  const res = await fetch("/api/menu/swap-day", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return handleJson<SwapDayResponse>(res);
}

export async function exportToAppleNotes(
  title: string,
  htmlBody: string
): Promise<{ ok: true; title: string }> {
  if (IS_STATIC_MODE) {
    throw new Error("Direct Apple Notes creation is only available on the local macOS server.");
  }
  const res = await fetch("/api/export/apple-notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, htmlBody })
  });
  return handleJson<{ ok: true; title: string }>(res);
}
