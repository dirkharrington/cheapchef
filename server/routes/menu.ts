import { Router } from "express";
import {
  ExportAppleNotesRequestSchema,
  GenerateMenuRequestSchema,
  SwapDayRequestSchema
} from "../../shared/schemas.js";
import { createAppleNote, isAppleNotesSupported } from "../services/appleNotesService.js";
import {
  generateWeeklyMenu,
  getDefaultGeminiModel,
  isGeminiConfigured,
  swapSingleMenuDay
} from "../services/menuGenerator.js";
import { summarizeDayCost } from "../services/pricingService.js";

export const menuRouter = Router();

menuRouter.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    geminiAvailable: isGeminiConfigured(),
    appleNotesAvailable: isAppleNotesSupported(),
    defaultModel: getDefaultGeminiModel()
  });
});

menuRouter.post("/menu/generate", async (req, res) => {
  const parsed = GenerateMenuRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid menu generation request.",
      details: parsed.error.flatten()
    });
    return;
  }

  const selectedCount = parsed.data.bogoItems.filter((item) => item.selected).length;
  const allPreserved = parsed.data.preservedDays.length === 7;
  if (selectedCount === 0 && !allPreserved) {
    res.status(400).json({
      error: "Select at least one BOGO item before generating your weekly menu."
    });
    return;
  }

  try {
    const preservedDays = parsed.data.preservedDays.map((day) => ({
      ...day,
      costBreakdown: day.costBreakdown ?? summarizeDayCost(day.ingredients, day.servings)
    }));
    const result = await generateWeeklyMenu({
      ...parsed.data,
      preservedDays
    });
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Menu generation failed.";
    res.status(500).json({ error: message });
  }
});

menuRouter.post("/menu/swap-day", async (req, res) => {
  const parsed = SwapDayRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid swap day request.",
      details: parsed.error.flatten()
    });
    return;
  }

  const selectedCount = parsed.data.bogoItems.filter((item) => item.selected).length;
  if (selectedCount === 0) {
    res.status(400).json({
      error: "Select at least one BOGO item before swapping a dinner."
    });
    return;
  }

  try {
    const result = await swapSingleMenuDay(parsed.data);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to swap dinner.";
    res.status(500).json({ error: message });
  }
});

menuRouter.post("/export/apple-notes", async (req, res) => {
  const parsed = ExportAppleNotesRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Invalid Apple Notes export payload."
    });
    return;
  }

  if (!isAppleNotesSupported()) {
    res.status(501).json({
      error: "Direct Apple Notes creation is only available when running locally on macOS."
    });
    return;
  }

  try {
    await createAppleNote(parsed.data.title, parsed.data.htmlBody);
    res.json({ ok: true, title: parsed.data.title });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create note in Apple Notes.";
    res.status(500).json({ error: message });
  }
});
