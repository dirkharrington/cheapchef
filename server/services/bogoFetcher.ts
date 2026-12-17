import type { BogoFetchResponse, BogoItem } from "../../shared/types.js";
import { classifyBogoItem, isBogoText, normalizeItemKey, slugifyId } from "./bogoParser.js";

const FLIPP_BASE = "https://backflipp.wishabi.com/flipp";
const CACHE_TTL_MS = 30 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;

interface CacheEntry {
  expiresAt: number;
  data: BogoFetchResponse;
}

const bogoCache = new Map<string, CacheEntry>();

export function clearBogoCache(): void {
  bogoCache.clear();
}

interface FlippFlyer {
  id?: number | string;
  name?: string;
  merchant?: string;
  merchant_name?: string;
  valid_from?: string;
  valid_to?: string;
}

interface FlippItem {
  id?: number | string;
  flyer_item_id?: number | string;
  name?: string;
  description?: string;
  sale_story?: string | null;
  pre_price_text?: string | null;
  price_text?: string | null;
  post_price_text?: string | null;
  current_price?: string | number | null;
  merchant_name?: string;
  merchant?: string;
  flyer_id?: number | string;
  clean_image_url?: string | null;
  cutout_image_url?: string | null;
  valid_from?: string | null;
  valid_to?: string | null;
}

function formatDateRange(from?: string | null, to?: string | null): string | undefined {
  if (!from && !to) return undefined;
  const fmt = (iso?: string | null) => {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC"
    });
  };
  const start = fmt(from);
  const end = fmt(to);
  if (start && end) return `${start} – ${end}`;
  return start || end || undefined;
}

function extractArray<T>(payload: unknown, keys: string[]): T[] {
  if (Array.isArray(payload)) {
    return payload as T[];
  }
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) {
        return obj[key] as T[];
      }
    }
  }
  return [];
}

function pickPublixFlyer(flyers: FlippFlyer[]): FlippFlyer | undefined {
  const publixFlyers = flyers.filter((flyer) => {
    const merchant = `${flyer.merchant ?? ""} ${flyer.merchant_name ?? ""} ${flyer.name ?? ""}`;
    return /publix/i.test(merchant);
  });
  if (publixFlyers.length === 0) return undefined;

  const nonSpecialty = publixFlyers.filter(
    (f) => !/\b(liquor|pharmacy|catering|aprons|espa[nñ]ol|spanish)\b/i.test(f.name ?? "")
  );
  const candidates = nonSpecialty.length > 0 ? nonSpecialty : publixFlyers;
  return (
    candidates.find((f) => /^weekly\s*ad$/i.test((f.name ?? "").trim())) ??
    candidates.find((f) => /weekly\s*ad/i.test(f.name ?? "")) ??
    candidates[0]
  );
}

function parsePrice(raw: string | number | null | undefined): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const cleaned = raw.replace(/[^0-9.]/g, "");
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function cleanFlippItemName(rawName: string): string {
  return rawName
    .replace(/\bBOGO\*?/gi, "")
    .replace(/[†*]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function convertFlippItems(rawItems: FlippItem[], fallbackFrom?: string, fallbackTo?: string): BogoItem[] {
  const seen = new Set<string>();
  const results: BogoItem[] = [];

  for (const raw of rawItems) {
    const rawName = (raw.name ?? "").trim();
    if (!rawName) continue;

    const dealFields = [
      raw.sale_story ?? "",
      raw.pre_price_text ?? "",
      raw.price_text ?? "",
      raw.post_price_text ?? "",
      raw.description ?? "",
      rawName
    ].join(" ");

    if (!isBogoText(dealFields)) continue;

    const name = cleanFlippItemName(rawName);
    if (!name) continue;

    const key = normalizeItemKey(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const { category, isCookingIngredient } = classifyBogoItem(name, raw.description ?? "");
    const story =
      raw.sale_story?.trim() ||
      [raw.pre_price_text, raw.price_text, raw.post_price_text]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      "Buy 1 Get 1 Free";

    let price = parsePrice(raw.current_price);
    if (price === null) {
      const storyDollarMatch = story.match(/\$\s*(\d+(?:\.\d{2})?)/);
      if (storyDollarMatch) {
        const extracted = Number(storyDollarMatch[1]);
        if (Number.isFinite(extracted) && extracted > 0) {
          price = extracted;
        }
      }
    }

    const priceText =
      price !== null
        ? /save/i.test(story)
          ? `BOGO · ${story}`
          : `BOGO · $${price.toFixed(2)}`
        : "BOGO";

    results.push({
      id: raw.id ? `flipp-${raw.id}` : slugifyId("flipp", name, results.length + 1),
      name,
      description: raw.description?.trim() || undefined,
      saleStory: story,
      price,
      priceText,
      category,
      isCookingIngredient,
      imageUrl: raw.clean_image_url || raw.cutout_image_url || undefined,
      validFrom: raw.valid_from ?? fallbackFrom,
      validTo: raw.valid_to ?? fallbackTo,
      source: "flipp",
      selected: isCookingIngredient
    });
  }

  return results.sort((a, b) => Number(b.isCookingIngredient) - Number(a.isCookingIngredient));
}

async function fetchJson(url: string, fetchImpl: typeof fetch): Promise<unknown> {
  const headers: Record<string, string> = {
    Accept: "application/json"
  };
  if (typeof window === "undefined") {
    headers["User-Agent"] = "CheapChef/1.0 (+https://github.com/cheapchef)";
  }

  const signal =
    typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
      ? AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      : undefined;

  const response = await fetchImpl(url, {
    headers,
    signal
  });

  if (!response.ok) {
    throw new Error(`Upstream HTTP ${response.status}`);
  }
  return response.json();
}

export async function fetchPublixBogosByZip(
  zipCode: string,
  options: { refresh?: boolean; fetchImpl?: typeof fetch } = {}
): Promise<BogoFetchResponse> {
  const trimmedZip = zipCode.trim();
  if (!/^\d{5}$/.test(trimmedZip)) {
    throw new Error("ZIP code must be a 5-digit US postal code.");
  }

  if (!options.refresh) {
    const cached = bogoCache.get(trimmedZip);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch;

  try {
    const flyersUrl = `${FLIPP_BASE}/flyers?locale=en-us&postal_code=${encodeURIComponent(trimmedZip)}`;
    const flyersPayload = await fetchJson(flyersUrl, fetchImpl);
    const flyers = extractArray<FlippFlyer>(flyersPayload, ["flyers"]);
    const publixFlyer = pickPublixFlyer(flyers);

    let items: BogoItem[] = [];
    let validRange: string | undefined;
    let storeName = "Publix";

    if (publixFlyer?.id) {
      storeName = publixFlyer.merchant || publixFlyer.merchant_name || "Publix";
      validRange = formatDateRange(publixFlyer.valid_from, publixFlyer.valid_to);
      const flyerDetailUrls = [
        `${FLIPP_BASE}/flyers/${encodeURIComponent(String(publixFlyer.id))}`,
        `${FLIPP_BASE}/flyers/${encodeURIComponent(String(publixFlyer.id))}/flyer_items`
      ];
      for (const flyerUrl of flyerDetailUrls) {
        try {
          const flyerItemsPayload = await fetchJson(flyerUrl, fetchImpl);
          const rawItems = extractArray<FlippItem>(flyerItemsPayload, ["items", "flyer_items"]);
          items = convertFlippItems(
            rawItems,
            publixFlyer.valid_from ?? undefined,
            publixFlyer.valid_to ?? undefined
          );
          if (items.length > 0) break;
        } catch {
          // Try next endpoint variant
        }
      }
    }

    if (items.length === 0) {
      const searchUrl = `${FLIPP_BASE}/items/search?locale=en-us&postal_code=${encodeURIComponent(trimmedZip)}&q=Publix`;
      const searchPayload = await fetchJson(searchUrl, fetchImpl);
      const searchItems = extractArray<FlippItem>(searchPayload, ["items", "flyer_items"]).filter(
        (item) => /publix/i.test(`${item.merchant_name ?? ""} ${item.merchant ?? ""}`)
      );

      if (searchItems.length > 0) {
        items = convertFlippItems(searchItems);
        if (!validRange) {
          const firstWithDates = searchItems.find((i) => i.valid_from || i.valid_to);
          validRange = formatDateRange(firstWithDates?.valid_from, firstWithDates?.valid_to);
        }
      }
    }

    if (items.length === 0) {
      return {
        zipCode: trimmedZip,
        storeName,
        validRange,
        source: "flipp",
        items: [],
        notice:
          `No active Publix BOGO deals were found for ZIP ${trimmedZip}. ` +
          "Publix operates primarily in the Southeast US — try a Southeast ZIP (e.g. 33101, 32801, 30309), paste deals from publix.com, or load Sample Deals."
      };
    }

    const result: BogoFetchResponse = {
      zipCode: trimmedZip,
      storeName,
      validRange,
      source: "flipp",
      items
    };

    bogoCache.set(trimmedZip, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      data: result
    });

    return result;
  } catch {
    return {
      zipCode: trimmedZip,
      source: "flipp",
      items: [],
      notice:
        "Could not reach the live Publix circular feed right now. You can paste deals directly from publix.com or load Sample Deals below."
    };
  }
}
