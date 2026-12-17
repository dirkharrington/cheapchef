import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/index.js";

const app = createApp();

describe("CheapChef API", () => {
  it("GET /api/health reports service status", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "ok",
      defaultModel: expect.any(String)
    });
    expect(typeof res.body.geminiAvailable).toBe("boolean");
    expect(typeof res.body.appleNotesAvailable).toBe("boolean");
  });

  it("GET /api/bogos rejects invalid ZIP codes with 400", async () => {
    const res = await request(app).get("/api/bogos?zip=abc");
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("5-digit");
  });

  it("GET /api/bogos/sample returns sample BOGO deals", async () => {
    const res = await request(app).get("/api/bogos/sample");
    expect(res.status).toBe(200);
    expect(res.body.source).toBe("sample");
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThan(20);
  });

  it("POST /api/bogos/parse parses raw pasted text into BOGO items", async () => {
    const res = await request(app)
      .post("/api/bogos/parse")
      .send({
        rawText: "Boneless Chicken Breasts\nRao's Marinara Sauce\nBarilla Penne Pasta"
      });
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(3);
    expect(res.body.items[0].category).toBe("protein");
  });

  it("POST /api/menu/generate creates a 7-day menu in local mode and validates empty selections", async () => {
    const sampleRes = await request(app).get("/api/bogos/sample");
    const items = sampleRes.body.items;

    const menuRes = await request(app)
      .post("/api/menu/generate")
      .send({
        bogoItems: items,
        preferences: {
          servings: 4,
          dietaryTags: [],
          pantryStaples: ["olive oil", "garlic"]
        },
        mode: "local"
      });

    expect(menuRes.status).toBe(200);
    expect(menuRes.body.menu.days).toHaveLength(7);
    expect(menuRes.body.menu.shoppingList.bogo.length).toBeGreaterThan(0);
    expect(menuRes.body.menu.costSummary.totalEstimatedCost).toBeGreaterThan(0);
    expect(menuRes.body.menu.costSummary.totalBogoSavings).toBeGreaterThan(0);
    expect(menuRes.body.menu.days[0].costBreakdown.estimatedCost).toBeGreaterThan(0);

    const unselected = items.map((item: { selected: boolean }) => ({
      ...item,
      selected: false
    }));
    const badRes = await request(app)
      .post("/api/menu/generate")
      .send({
        bogoItems: unselected,
        preferences: { servings: 4, dietaryTags: [], pantryStaples: [] }
      });
    expect(badRes.status).toBe(400);
  });

  it("POST /api/export/apple-notes validates empty payloads with 400", async () => {
    const res = await request(app)
      .post("/api/export/apple-notes")
      .send({ title: "", htmlBody: "" });
    expect(res.status).toBe(400);
  });
});
