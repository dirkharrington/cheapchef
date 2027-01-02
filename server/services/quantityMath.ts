interface ParsedPackAmount {
  kind: "pack";
  count: number;
  baseLabel: string;
}

interface ParsedScalarAmount {
  kind: "scalar";
  value: number;
  unit: string;
  group: "volume" | "weight" | "other";
}

interface ParsedUnknownAmount {
  kind: "unknown";
  raw: string;
}

type ParsedAmount = ParsedPackAmount | ParsedScalarAmount | ParsedUnknownAmount;

const PACK_REGEX = /^(?:(\d+)\s*[×x]\s*)?(\d+(?:\.\d+)?\s*(?:oz|fl oz|lb|lbs)?\s*(?:jar|box|package|carton|can|bag|pouch)(?:e?s)?)$/i;

const SCALAR_REGEX = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*(.*)$/;

function parseFractionOrNumber(raw: string): number {
  const trimmed = raw.trim();
  const mixedMatch = trimmed.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    return den > 0 ? whole + num / den : whole;
  }
  const fracMatch = trimmed.match(/^(\d+)\/(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    return den > 0 ? num / den : num;
  }
  return Number(trimmed);
}

function normalizePackBase(rawLabel: string): string {
  return rawLabel
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\b(cans|jars|packages|cartons|bags)\b$/, (m) => m.slice(0, -1))
    .replace(/\bboxes\b$/, "box")
    .replace(/\bpouches\b$/, "pouch");
}

function pluralizePackLabel(baseLabel: string, count: number): string {
  if (count <= 1) return baseLabel;
  if (baseLabel.endsWith("box")) return `${baseLabel}es`;
  if (baseLabel.endsWith("pouch")) return `${baseLabel}es`;
  return `${baseLabel}s`;
}

function normalizeUnit(rawUnit: string): { unit: string; group: "volume" | "weight" | "other" } {
  const cleaned = rawUnit.trim().toLowerCase().replace(/\.$/, "");
  switch (cleaned) {
    case "tsp":
    case "tsps":
    case "teaspoon":
    case "teaspoons":
      return { unit: "tsp", group: "volume" };
    case "tbsp":
    case "tbsps":
    case "tablespoon":
    case "tablespoons":
      return { unit: "tbsp", group: "volume" };
    case "cup":
    case "cups":
      return { unit: "cup", group: "volume" };
    case "oz":
    case "ounce":
    case "ounces":
      return { unit: "oz", group: "weight" };
    case "lb":
    case "lbs":
    case "pound":
    case "pounds":
      return { unit: "lb", group: "weight" };
    case "clove":
    case "cloves":
      return { unit: "clove", group: "other" };
    case "slice":
    case "slices":
      return { unit: "slice", group: "other" };
    case "tortilla":
    case "tortillas":
      return { unit: "tortilla", group: "other" };
    case "bun":
    case "buns":
      return { unit: "bun", group: "other" };
    case "egg":
    case "eggs":
      return { unit: "egg", group: "other" };
    case "medium":
    case "large":
    case "small":
      return { unit: cleaned, group: "other" };
    default:
      return { unit: cleaned, group: "other" };
  }
}

function toTsp(value: number, unit: string): number {
  if (unit === "cup") return value * 48;
  if (unit === "tbsp") return value * 3;
  return value;
}

function toOz(value: number, unit: string): number {
  if (unit === "lb") return value * 16;
  return value;
}

export function formatFriendlyNumber(value: number): string {
  const rounded = Math.round(value * 4) / 4;
  if (rounded <= 0) return "0";
  const whole = Math.floor(rounded);
  const rem = rounded - whole;
  const frac =
    rem === 0.25
      ? "1/4"
      : rem === 0.5
        ? "1/2"
        : rem === 0.75
          ? "3/4"
          : "";
  if (whole === 0 && frac) return frac;
  if (frac) return `${whole} ${frac}`;
  return String(whole);
}

function formatUnitLabel(unit: string, value: number): string {
  if (!unit) return "";
  const rounded = Math.round(value * 4) / 4;
  if (rounded <= 1) return unit;
  if (unit === "cup") return "cups";
  if (unit === "lb") return "lbs";
  if (unit === "clove") return "cloves";
  if (unit === "slice") return "slices";
  if (unit === "tortilla") return "tortillas";
  if (unit === "bun") return "buns";
  if (unit === "egg") return "eggs";
  return unit;
}

export function parseSingleAmount(raw: string): ParsedAmount {
  const trimmed = raw.trim();
  if (!trimmed) return { kind: "unknown", raw: trimmed };

  const packMatch = trimmed.match(PACK_REGEX);
  if (packMatch) {
    const count = packMatch[1] ? Number(packMatch[1]) : 1;
    const baseLabel = normalizePackBase(packMatch[2]);
    if (Number.isFinite(count) && count > 0) {
      return { kind: "pack", count, baseLabel };
    }
  }

  const scalarMatch = trimmed.match(SCALAR_REGEX);
  if (scalarMatch) {
    const value = parseFractionOrNumber(scalarMatch[1]);
    if (Number.isFinite(value) && value > 0) {
      const { unit, group } = normalizeUnit(scalarMatch[2]);
      return { kind: "scalar", value, unit, group };
    }
  }

  return { kind: "unknown", raw: trimmed };
}

/**
 * Consolidates multiple ingredient amount strings into a clean summed grocery quantity.
 * Example: ["1 cup", "1 cup"] -> "2 cups"; ["8 tbsp", "1/2 cup"] -> "1 cup"; ["15 oz can", "15 oz can"] -> "2 × 15 oz cans".
 */
export function combineIngredientAmounts(amounts: string[]): string {
  const cleaned = amounts.map((a) => a.trim()).filter(Boolean);
  if (cleaned.length === 0) return "";
  if (cleaned.length === 1) return cleaned[0];

  const packs = new Map<string, number>();
  let volumeTsp = 0;
  let volumeCount = 0;
  let weightOz = 0;
  let weightCount = 0;
  let sawLb = false;
  const otherUnits = new Map<string, number>();
  const unknownParts: string[] = [];

  for (const raw of cleaned) {
    const parsed = parseSingleAmount(raw);
    if (parsed.kind === "pack") {
      packs.set(parsed.baseLabel, (packs.get(parsed.baseLabel) ?? 0) + parsed.count);
    } else if (parsed.kind === "scalar") {
      if (parsed.group === "volume") {
        volumeTsp += toTsp(parsed.value, parsed.unit);
        volumeCount += 1;
      } else if (parsed.group === "weight") {
        weightOz += toOz(parsed.value, parsed.unit);
        weightCount += 1;
        if (parsed.unit === "lb") sawLb = true;
      } else {
        otherUnits.set(parsed.unit, (otherUnits.get(parsed.unit) ?? 0) + parsed.value);
      }
    } else {
      unknownParts.push(parsed.raw);
    }
  }

  const parts: string[] = [];

  for (const [baseLabel, count] of packs.entries()) {
    const label = pluralizePackLabel(baseLabel, count);
    parts.push(count === 1 ? baseLabel : `${count} × ${label}`);
  }

  if (volumeCount > 0) {
    if (volumeTsp >= 12) {
      const cups = volumeTsp / 48;
      parts.push(`${formatFriendlyNumber(cups)} ${formatUnitLabel("cup", cups)}`.trim());
    } else if (volumeTsp >= 3) {
      const tbsp = volumeTsp / 3;
      parts.push(`${formatFriendlyNumber(tbsp)} tbsp`);
    } else {
      parts.push(`${formatFriendlyNumber(volumeTsp)} tsp`);
    }
  }

  if (weightCount > 0) {
    if (sawLb || weightOz >= 16) {
      const lbs = weightOz / 16;
      parts.push(`${formatFriendlyNumber(lbs)} ${formatUnitLabel("lb", lbs)}`.trim());
    } else {
      parts.push(`${formatFriendlyNumber(weightOz)} oz`);
    }
  }

  for (const [unit, total] of otherUnits.entries()) {
    const unitLabel = formatUnitLabel(unit, total);
    parts.push(unitLabel ? `${formatFriendlyNumber(total)} ${unitLabel}` : formatFriendlyNumber(total));
  }

  for (const raw of unknownParts) {
    parts.push(raw);
  }

  return parts.join(" + ");
}

/**
 * Scales a single ingredient amount string by a multiplier (e.g. for servings or batch cooking).
 * Always pass the unscaled baseAmount to avoid cumulative rounding drift.
 */
export function scaleIngredientAmount(rawAmount: string, factor: number): string {
  const trimmed = rawAmount.trim();
  if (!trimmed || !Number.isFinite(factor) || factor <= 0 || Math.abs(factor - 1) < 0.001) {
    return trimmed;
  }

  const parsed = parseSingleAmount(trimmed);
  if (parsed.kind === "pack") {
    const nextCount = Math.max(1, Math.round(parsed.count * factor));
    if (nextCount === 1) return parsed.baseLabel;
    return `${nextCount} × ${pluralizePackLabel(parsed.baseLabel, nextCount)}`;
  }

  if (parsed.kind === "scalar") {
    const scaled = parsed.value * factor;
    if (parsed.group === "volume") {
      const tsp = toTsp(scaled, parsed.unit);
      if (tsp >= 48 || (parsed.unit === "cup" && tsp >= 12) || tsp >= 48) {
        const cups = tsp / 48;
        return `${formatFriendlyNumber(cups)} ${formatUnitLabel("cup", cups)}`.trim();
      }
      if (tsp >= 3 && parsed.unit !== "cup") {
        const tbsp = tsp / 3;
        return `${formatFriendlyNumber(tbsp)} tbsp`;
      }
      if (parsed.unit === "cup") {
        const cups = tsp / 48;
        return `${formatFriendlyNumber(cups)} ${formatUnitLabel("cup", cups)}`.trim();
      }
      return `${formatFriendlyNumber(tsp)} tsp`;
    }
    if (parsed.group === "weight") {
      const oz = toOz(scaled, parsed.unit);
      if (parsed.unit === "lb" || oz >= 16) {
        const lbs = oz / 16;
        return `${formatFriendlyNumber(lbs)} ${formatUnitLabel("lb", lbs)}`.trim();
      }
      return `${formatFriendlyNumber(oz)} oz`;
    }
    const unitLabel = formatUnitLabel(parsed.unit, scaled);
    return unitLabel ? `${formatFriendlyNumber(scaled)} ${unitLabel}` : formatFriendlyNumber(scaled);
  }

  const multLabel = Number.isInteger(factor) ? `${factor}×` : `${Number(factor.toFixed(2))}×`;
  return `${trimmed} (${multLabel})`;
}
