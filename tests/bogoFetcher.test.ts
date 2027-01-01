import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearBogoCache, fetchPublixBogosByZip } from "../server/services/bogoFetcher.js";

function makeJsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

describe("fetchPublixBogosByZip", () => {
  beforeEach(() => {
    clearBogoCache();
  });

  it("fetches Publix flyer items, filters to BOGO deals, deduplicates, and caches", async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/flipp/flyers?")) {
        return makeJsonResponse({
          flyers: [
            { id: 101, merchant: "Walmart", name: "Weekly Ad" },
            { id: 201, merchant: "Publix", name: "Anuncio Semanal Español" },
            {
              id: 202,
              merchant: "Publix",
              name: "Weekly Ad",
              valid_from: "2026-12-16T00:00:00Z",
              valid_to: "2026-12-22T23:59:59Z"
            }
          ]
        });
      }
      if (url.endsWith("/flipp/flyers/202")) {
        return makeJsonResponse({
          items: [
            {
              id: 1,
              name: "Publix Chicken Breasts BOGO*",
              sale_story: "Buy 1, Get 1 Free",
              current_price: "7.99"
            },
            {
              id: 2,
              name: "Publix Chicken Breasts",
              sale_story: "BOGO",
              current_price: "7.99"
            },
            {
              id: 3,
              name: "2-Liter Soda",
              sale_story: "Buy 2 Get 1 Free",
              current_price: "3.49"
            },
            {
              id: 4,
              name: "Bounty Paper Towels BOGO*",
              sale_story: "BOGO",
              current_price: "14.99"
            },
            {
              id: 5,
              name: "Bertolli Sauce BOGO*",
              sale_story: "SAVE UP TO $6.49",
              current_price: null
            }
          ]
        });
      }
      return makeJsonResponse({}, 404);
    });

    const first = await fetchPublixBogosByZip("33101", {
      fetchImpl: mockFetch as unknown as typeof fetch
    });

    expect(first.items).toHaveLength(3);
    expect(first.items[0].name).toBe("Publix Chicken Breasts");
    expect(first.items[0].selected).toBe(true);
    expect(first.items[1].name).toBe("Bertolli Sauce");
    expect(first.items[1].price).toBe(6.49);
    expect(first.items[1].priceText).toContain("$6.49");
    expect(first.items[2].name).toBe("Bounty Paper Towels");
    expect(first.items[2].selected).toBe(false);
    expect(first.validRange).toContain("Dec 16");
    expect(mockFetch).toHaveBeenCalledTimes(2);

    // Second call should hit 30-min cache
    const second = await fetchPublixBogosByZip("33101", {
      fetchImpl: mockFetch as unknown as typeof fetch
    });
    expect(second.items).toHaveLength(3);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("returns helpful notice when no Publix circular exists for a ZIP", async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/flipp/flyers?")) {
        return makeJsonResponse({
          flyers: [{ id: 101, merchant: "Ralphs", name: "Weekly Ad" }]
        });
      }
      if (url.includes("/flipp/items/search?")) {
        return makeJsonResponse({ items: [] });
      }
      return makeJsonResponse({}, 404);
    });

    const res = await fetchPublixBogosByZip("90210", {
      fetchImpl: mockFetch as unknown as typeof fetch
    });

    expect(res.items).toHaveLength(0);
    expect(res.notice).toContain("No active Publix BOGO deals were found for ZIP 90210");
  });

  it("degrades gracefully with a notice on network failure", async () => {
    const mockFetch = vi.fn(async () => {
      throw new Error("Network timeout");
    });

    const res = await fetchPublixBogosByZip("32801", {
      fetchImpl: mockFetch as unknown as typeof fetch
    });

    expect(res.items).toHaveLength(0);
    expect(res.notice).toContain("Could not reach the live Publix circular feed");
  });

  it("discovers multiple Publix flyers, flags Sneak Peek, and caches per flyerId", async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/flipp/flyers?")) {
        return makeJsonResponse({
          flyers: [
            { id: 301, merchant: "Publix", name: "Extra Savings" },
            {
              id: 302,
              merchant: "Publix",
              name: "Weekly Ad",
              valid_from: "2026-12-30T00:00:00Z",
              valid_to: "2027-01-05T23:59:59Z"
            },
            {
              id: 303,
              merchant: "Publix",
              name: "Weekly Ad Sneak Peek",
              valid_from: "2027-01-06T00:00:00Z",
              valid_to: "2027-01-12T23:59:59Z"
            }
          ]
        });
      }
      if (url.endsWith("/flipp/flyers/302")) {
        return makeJsonResponse({
          items: [{ id: 1, name: "Chicken Breasts", sale_story: "BOGO", current_price: "7.99" }]
        });
      }
      if (url.endsWith("/flipp/flyers/303")) {
        return makeJsonResponse({
          items: [{ id: 2, name: "Atlantic Salmon", sale_story: "BOGO", current_price: "11.99" }]
        });
      }
      return makeJsonResponse({}, 404);
    });

    const primary = await fetchPublixBogosByZip("33602", {
      fetchImpl: mockFetch as unknown as typeof fetch
    });
    expect(primary.activeFlyerId).toBe("302");
    expect(primary.availableFlyers?.map((f) => f.id)).toEqual(["302", "303", "301"]);
    expect(primary.availableFlyers?.find((f) => f.id === "303")?.isSneakPeek).toBe(true);
    expect(primary.items[0].name).toBe("Chicken Breasts");

    const sneakPeek = await fetchPublixBogosByZip("33602", {
      flyerId: "303",
      fetchImpl: mockFetch as unknown as typeof fetch
    });
    expect(sneakPeek.activeFlyerId).toBe("303");
    expect(sneakPeek.items[0].name).toBe("Atlantic Salmon");
  });
});
