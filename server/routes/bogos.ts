import { Router } from "express";
import { ParseBogosRequestSchema } from "../../shared/schemas.js";
import { SAMPLE_VALID_RANGE, getSampleBogos } from "../data/sampleBogos.js";
import { fetchPublixBogosByZip } from "../services/bogoFetcher.js";
import { parsePastedBogos } from "../services/bogoParser.js";

export const bogosRouter = Router();

bogosRouter.get("/", async (req, res) => {
  const zip = typeof req.query.zip === "string" ? req.query.zip.trim() : "";
  const refresh = req.query.refresh === "true";
  const flyerId =
    typeof req.query.flyerId === "string" && req.query.flyerId.trim()
      ? req.query.flyerId.trim()
      : undefined;

  if (!/^\d{5}$/.test(zip)) {
    res.status(400).json({
      error: "Please provide a valid 5-digit US ZIP code (e.g., 33101)."
    });
    return;
  }

  const data = await fetchPublixBogosByZip(zip, { refresh, flyerId });
  res.json(data);
});

bogosRouter.get("/sample", (_req, res) => {
  res.json({
    storeName: "Publix (Sample Weekly Ad)",
    validRange: SAMPLE_VALID_RANGE,
    source: "sample",
    items: getSampleBogos()
  });
});

bogosRouter.post("/parse", (req, res) => {
  const parsed = ParseBogosRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || "Invalid paste payload."
    });
    return;
  }

  const items = parsePastedBogos(parsed.data.rawText);
  if (items.length === 0) {
    res.status(400).json({
      error:
        "No recognizable BOGO item names were found. Try pasting one product per line (e.g., 'Chicken Breasts' or 'Rao's Marinara Sauce')."
    });
    return;
  }

  res.json({
    storeName: "Publix (Pasted Deals)",
    source: "manual",
    items
  });
});
