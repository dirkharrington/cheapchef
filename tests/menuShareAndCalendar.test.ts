import { describe, expect, it } from "vitest";
import { getSampleBogos } from "../server/data/sampleBogos.js";
import { generateLocalWeeklyMenu } from "../server/services/localMenuService.js";
import { toggleSkipDay } from "../server/services/menuEditorService.js";
import { buildMenuCalendarIcs } from "../client/src/utils/calendarExport.js";
import {
  decodeMenuFromShareHash,
  encodeMenuToShareHash
} from "../client/src/utils/menuShare.js";

describe("menuShare and calendarExport", () => {
  it("encodes and decodes a weekly menu into a URL hash round-trip and rejects invalid hashes", async () => {
    const menu = generateLocalWeeklyMenu({
      bogoItems: getSampleBogos(),
      preferences: { servings: 4, dietaryTags: [], pantryStaples: ["olive oil"] },
      zipCode: "33101"
    });

    const hash = await encodeMenuToShareHash(menu);
    expect(hash.startsWith("#plan=")).toBe(true);

    const decoded = await decodeMenuFromShareHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.id).toBe(menu.id);
    expect(decoded?.days).toHaveLength(7);
    expect(decoded?.costSummary.totalEstimatedCost).toBe(menu.costSummary.totalEstimatedCost);

    expect(await decodeMenuFromShareHash("#plan=z1.not-valid")).toBeNull();
    expect(await decodeMenuFromShareHash("#other=123")).toBeNull();
    expect(await decodeMenuFromShareHash("")).toBeNull();
  });

  it("exports valid RFC 5545 .ics calendar events omitting skipped nights", () => {
    const bogos = getSampleBogos();
    const base = generateLocalWeeklyMenu({
      bogoItems: bogos,
      preferences: { servings: 4, dietaryTags: [], pantryStaples: ["olive oil"] }
    });
    const skipped = toggleSkipDay(base, "Wednesday", bogos, "eating-out");
    const monday = new Date(2027, 0, 4); // Monday Jan 4, 2027

    const ics = buildMenuCalendarIcs(skipped, monday);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("END:VCALENDAR");
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(6);
    expect(ics).toContain("DTSTART:20270104T180000");
    expect(ics).not.toContain("DTSTART:20270106T180000"); // Skipped Wed
    expect(ics).toContain(`SUMMARY:Dinner: ${base.days[0].title.replace(/,/g, "\\,")}`);
    expect(ics).toContain("\r\n");
  });
});
