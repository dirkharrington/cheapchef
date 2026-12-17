import type {
  BogoItem,
  GenerateMenuResponse,
  MealPlanPreferences
} from "../../shared/types.js";
import { generateGeminiWeeklyMenu } from "./geminiMenuService.js";
import { generateLocalWeeklyMenu } from "./localMenuService.js";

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
