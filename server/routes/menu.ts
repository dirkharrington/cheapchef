import { Router } from "express";
import { GenerateMenuRequestSchema } from "../../shared/schemas.js";
import {
  generateWeeklyMenu,
  getDefaultGeminiModel,
  isGeminiConfigured
} from "../services/menuGenerator.js";

export const menuRouter = Router();

menuRouter.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    geminiAvailable: isGeminiConfigured(),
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
  if (selectedCount === 0) {
    res.status(400).json({
      error: "Select at least one BOGO item before generating your weekly menu."
    });
    return;
  }

  try {
    const result = await generateWeeklyMenu(parsed.data);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Menu generation failed.";
    res.status(500).json({ error: message });
  }
});
