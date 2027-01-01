import type {
  BogoItem,
  DayOfWeek,
  DayRecipe,
  GenerateMenuResponse,
  MealPlanPreferences,
  SwapDayResponse,
  WeeklyMenu
} from "../../shared/types.js";
import {
  generateGeminiReplacementDay,
  generateGeminiWeeklyMenu
} from "./geminiMenuService.js";
import {
  generateLocalWeeklyMenu,
  swapLocalMenuDay
} from "./localMenuService.js";
import { replaceDayRecipe } from "./menuEditorService.js";

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getDefaultGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
}

export async function generateWeeklyMenu(input: {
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
  const mode = input.mode ?? "auto";
  const shouldUseGemini =
    mode === "gemini" || (mode === "auto" && isGeminiConfigured());

  if (shouldUseGemini) {
    if (!isGeminiConfigured()) {
      const menu = generateLocalWeeklyMenu(input);
      return {
        menu,
        fallbackNotice:
          "GEMINI_API_KEY is not set on the server, so your menu was generated with the built-in local recipe matcher."
      };
    }

    try {
      const menu = await generateGeminiWeeklyMenu(input);
      return { menu };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown Gemini error";
      console.warn("Gemini menu generation failed, falling back to local matcher:", message);
      const menu = generateLocalWeeklyMenu(input);
      return {
        menu,
        fallbackNotice:
          `Gemini AI was unavailable (${message}); generated your menu with the local recipe matcher instead.`
      };
    }
  }

  return {
    menu: generateLocalWeeklyMenu(input)
  };
}

export async function swapSingleMenuDay(input: {
  menu: WeeklyMenu;
  day: DayOfWeek;
  bogoItems: BogoItem[];
  preferences: MealPlanPreferences;
  excludeRecipeIds?: string[];
  excludeTitles?: string[];
  mode?: "auto" | "gemini" | "local";
}): Promise<SwapDayResponse> {
  const mode = input.mode ?? "auto";
  const shouldUseGemini =
    mode === "gemini" || (mode === "auto" && isGeminiConfigured());

  if (shouldUseGemini) {
    if (!isGeminiConfigured()) {
      return {
        ...swapLocalMenuDay(input),
        fallbackNotice:
          "GEMINI_API_KEY is not set on the server, so this dinner was swapped using the local recipe matcher."
      };
    }

    try {
      const replacement = await generateGeminiReplacementDay(input);
      const menu = replaceDayRecipe(input.menu, input.day, replacement, input.bogoItems);
      const swappedDay = menu.days.find((d) => d.day === input.day) ?? replacement;
      return { menu, swappedDay };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown Gemini error";
      console.warn("Gemini single-day swap failed, falling back to local matcher:", message);
      return {
        ...swapLocalMenuDay(input),
        fallbackNotice:
          `Gemini AI was unavailable (${message}); swapped ${input.day} using the local recipe matcher instead.`
      };
    }
  }

  return swapLocalMenuDay(input);
}
