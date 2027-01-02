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

  it("POST /api/menu/generate preserves locked/skipped days and POST /api/menu/swap-day replaces one day", async () => {
    const sampleRes = await request(app).get("/api/bogos/sample");
    const items = sampleRes.body.items;
    const preferences = {
      servings: 4,
      dietaryTags: [],
      pantryStaples: ["olive oil", "garlic"]
    };

    const firstRes = await request(app)
      .post("/api/menu/generate")
      .send({ bogoItems: items, preferences, mode: "local" });
    expect(firstRes.status).toBe(200);
    const firstMenu = firstRes.body.menu;

    const rerollRes = await request(app)
      .post("/api/menu/generate")
      .send({
        bogoItems: items,
        preferences,
        mode: "local",
        preservedDays: [
          { ...firstMenu.days[0], locked: true },
          { ...firstMenu.days[2], skipped: true, skipReason: "leftovers" }
        ],
        excludeTitles: [firstMenu.days[1].title],
        variationSeed: 3
      });
    expect(rerollRes.status).toBe(200);
    expect(rerollRes.body.menu.days[0].title).toBe(firstMenu.days[0].title);
    expect(rerollRes.body.menu.days[0].locked).toBe(true);
    expect(rerollRes.body.menu.days[2].skipped).toBe(true);
    expect(rerollRes.body.menu.days[2].skipReason).toBe("leftovers");

    const swapRes = await request(app)
      .post("/api/menu/swap-day")
      .send({
        menu: firstMenu,
        day: "Tuesday",
        bogoItems: items,
        preferences,
        mode: "local"
      });
    expect(swapRes.status).toBe(200);
    expect(swapRes.body.swappedDay.day).toBe("Tuesday");
    expect(swapRes.body.swappedDay.title).not.toBe(firstMenu.days[1].title);
    expect(swapRes.body.menu.days[1].title).toBe(swapRes.body.swappedDay.title);

    const badSwapRes = await request(app)
      .post("/api/menu/swap-day")
      .send({
        menu: firstMenu,
        day: "Funday",
        bogoItems: items,
        preferences
      });
    expect(badSwapRes.status).toBe(400);
  });

  it("POST /api/menu/generate accepts excludedIngredients, weeklyBudget, favoriteRecipeIds, and hiddenRecipeIds", async () => {
    const sampleRes = await request(app).get("/api/bogos/sample");
    const res = await request(app)
      .post("/api/menu/generate")
      .send({
        bogoItems: sampleRes.body.items,
        preferences: {
          servings: 4,
          dietaryTags: [],
          pantryStaples: ["olive oil"],
          excludedIngredients: ["mushrooms"],
          weeklyBudget: 65,
          favoriteRecipeIds: ["turkey-taco-skillet"],
          hiddenRecipeIds: ["meatball-marinara-baked-pasta"]
        },
        mode: "local"
      });
    expect(res.status).toBe(200);
    expect(res.body.menu.days).toHaveLength(7);
    expect(res.body.menu.shoppingList.custom).toEqual([]);
    for (const day of res.body.menu.days) {
      expect(day.recipeId).not.toBe("meatball-marinara-baked-pasta");
      expect(
        `${day.title} ${day.ingredients.map((i: { name: string }) => i.name).join(" ")}`.toLowerCase()
      ).not.toContain("mushroom");
    }
  });

  it("POST /api/menu/generate accepts bogoRule half-price-singles and customRecipes", async () => {
    const sampleRes = await request(app).get("/api/bogos/sample");
    const res = await request(app)
      .post("/api/menu/generate")
      .send({
        bogoItems: sampleRes.body.items,
        preferences: {
          servings: 4,
          dietaryTags: [],
          pantryStaples: ["olive oil"],
          bogoRule: "half-price-singles",
          customRecipes: [
            {
              id: "custom-api-chicken",
              title: "API Custom Garlic Chicken",
              summary: "Quick seared chicken with marinara.",
              cuisine: "Italian",
              primaryProtein: "chicken",
              baseServings: 4,
              prepMinutes: 8,
              cookMinutes: 16,
              dietaryTags: ["gluten-free"],
              ingredients: [
                {
                  name: "Chicken breasts",
                  quantityNum: 1.5,
                  unit: "lbs",
                  aisle: "Meat & Seafood",
                  isPantryStaple: false
                }
              ],
              steps: ["Sear chicken until golden and 165°F."]
            }
          ]
        },
        mode: "local"
      });
    expect(res.status).toBe(200);
    expect(res.body.menu.days).toHaveLength(7);
    expect(res.body.menu.bogoRule).toBe("half-price-singles");
  });

  it("POST /api/menu/generate accepts fridgeItems and cookingMethods", async () => {
    const sampleRes = await request(app).get("/api/bogos/sample");
    const res = await request(app)
      .post("/api/menu/generate")
      .send({
        bogoItems: sampleRes.body.items,
        preferences: {
          servings: 4,
          dietaryTags: [],
          pantryStaples: ["olive oil"],
          fridgeItems: ["spinach"],
          cookingMethods: ["one-pot", "skillet"]
        },
        mode: "local"
      });
    expect(res.status).toBe(200);
    expect(res.body.menu.days).toHaveLength(7);
    for (const day of res.body.menu.days) {
      expect(day.nutrition?.calories).toBeGreaterThan(0);
      expect(
        day.cookingMethods?.includes("one-pot") || day.cookingMethods?.includes("skillet")
      ).toBe(true);
    }
  });

  it("POST /api/menu/generate accepts cookNights and nutritionGoals", async () => {
    const sampleRes = await request(app).get("/api/bogos/sample");
    const res = await request(app)
      .post("/api/menu/generate")
      .send({
        bogoItems: sampleRes.body.items,
        preferences: {
          servings: 4,
          cookNights: 5,
          nutritionGoals: ["high-protein"],
          dietaryTags: [],
          pantryStaples: ["olive oil"]
        },
        mode: "local"
      });
    expect(res.status).toBe(200);
    const active = res.body.menu.days.filter((d: { skipped?: boolean }) => !d.skipped);
    const leftovers = res.body.menu.days.filter(
      (d: { skipped?: boolean; leftoversFromDay?: string }) => d.skipped && d.leftoversFromDay
    );
    expect(active).toHaveLength(5);
    expect(leftovers).toHaveLength(2);
    for (const day of active) {
      expect(day.nutrition?.proteinG).toBeGreaterThanOrEqual(35);
    }
  });

  it("POST /api/menu/generate accepts mustUseBogoIds and avoidLastWeekRepeats", async () => {
    const sampleRes = await request(app).get("/api/bogos/sample");
    const salmon = sampleRes.body.items.find((i: { name: string }) => /salmon/i.test(i.name));
    expect(salmon).toBeDefined();

    const res = await request(app)
      .post("/api/menu/generate")
      .send({
        bogoItems: sampleRes.body.items,
        preferences: {
          servings: 4,
          dietaryTags: [],
          pantryStaples: ["olive oil"],
          mustUseBogoIds: [salmon.id],
          avoidLastWeekRepeats: true
        },
        mode: "local"
      });
    expect(res.status).toBe(200);
    expect(res.body.menu.days).toHaveLength(7);
    const usedSalmon = res.body.menu.days.some((d: { ingredients: Array<{ bogoItemId?: string }> }) =>
      d.ingredients.some((ing) => ing.bogoItemId === salmon.id)
    );
    expect(usedSalmon).toBe(true);
  });

  it("POST /api/menu/generate accepts recipeRatings and favors 5-star dinners", async () => {
    const sampleRes = await request(app).get("/api/bogos/sample");
    const res = await request(app)
      .post("/api/menu/generate")
      .send({
        bogoItems: sampleRes.body.items,
        preferences: {
          servings: 4,
          dietaryTags: [],
          pantryStaples: ["olive oil"],
          recipeRatings: {
            "sheet-pan-lemon-garlic-cod-green-beans": 5,
            "meatball-marinara-baked-pasta": 1
          }
        },
        mode: "local"
      });
    expect(res.status).toBe(200);
    expect(res.body.menu.days).toHaveLength(7);
    expect(
      res.body.menu.days.some((d: { recipeId?: string }) => d.recipeId === "meatball-marinara-baked-pasta")
    ).toBe(false);
  });
});
