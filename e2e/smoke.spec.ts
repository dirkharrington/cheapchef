import { expect, test } from "@playwright/test";

test.describe("CheapChef Wave 4 E2E smoke", () => {
  test("loads sample BOGOs, applies fridge & cooking method filters, and builds a 7-day menu", async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/");
    await page.getByRole("button", { name: /Try Sample Publix BOGOs/i }).click();
    await expect(page.getByText(/Customize Your 7-Day Dinner Plan/i)).toBeVisible();

    await page.getByRole("button", { name: "+ spinach" }).click();
    await page.getByRole("button", { name: "One-Pot", exact: true }).click();
    await page.getByRole("button", { name: "Sheet-Pan", exact: true }).click();

    await page.getByRole("button", { name: /Build 7-Day Menu/i }).click();
    await expect(page.locator(".day-card")).toHaveCount(7);
    await expect(page.locator(".macro-pill").first()).toBeVisible();

    await page.getByRole("tab", { name: /Shopping List/i }).click();
    await expect(page.getByText("Pantry & Fridge Check")).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("supports per-day servings stepper, linked 2x batch leftovers, Prep Guide cues, and Undo", async ({
    page
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Try Sample Publix BOGOs/i }).click();
    await page.getByRole("button", { name: /Build 7-Day Menu/i }).click();
    await expect(page.locator(".day-card")).toHaveCount(7);

    const monCard = page.locator(".day-card").first();
    const initialCost = await monCard.locator(".card-cost-value").textContent();

    await monCard.getByRole("button", { name: /Increase Monday servings/i }).click();
    await monCard.getByRole("button", { name: /Increase Monday servings/i }).click();
    await expect(monCard.locator(".stepper-val")).toContainText("6 srv");

    const scaledCost = await monCard.locator(".card-cost-value").textContent();
    expect(scaledCost).not.toBe(initialCost);

    const wedCard = page.locator(".day-card").nth(2);
    await wedCard.getByRole("button", { name: "Skip", exact: true }).click();
    await wedCard.getByRole("button", { name: "Leftovers", exact: true }).click();
    await wedCard.locator("select").selectOption("Monday");

    await expect(monCard.getByText(/2× Batch/i)).toBeVisible();
    await expect(wedCard.getByText(/Covered in Monday's 2× batch/i)).toBeVisible();

    await page.getByRole("tab", { name: /Prep Guide/i }).click();
    await expect(page.getByText("Cook-Once Batch & Leftovers")).toBeVisible();

    await page.getByRole("tab", { name: /Weekly Menu/i }).click();
    await page.getByRole("button", { name: /Undo/i }).click();
    await expect(monCard.getByText(/2× Batch/i)).toHaveCount(0);
  });

  test("parses a pasted recipe in My Recipes and opens Profile Backup modal", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /My Recipes/i }).click();
    await page.getByRole("button", { name: /Quick Paste/i }).click();
    await page.locator(".quick-paste-panel textarea").fill(
      [
        "Smoke Test Chicken Bake",
        "Serves 4",
        "Prep: 10 min",
        "Cook: 20 min",
        "",
        "Ingredients:",
        "- 1.5 lbs chicken breasts",
        "- 24 oz jar marinara sauce",
        "",
        "Steps:",
        "1. Sear chicken 6 minutes.",
        "2. Bake with marinara 15 minutes."
      ].join("\n")
    );
    await page.getByRole("button", { name: /Parse into Recipe Form/i }).click();
    await expect(page.getByLabel(/Recipe Title/i)).toHaveValue("Smoke Test Chicken Bake");
    await page.getByRole("button", { name: /^Save Recipe$/i }).click();
    await expect(page.getByRole("heading", { name: "Smoke Test Chicken Bake" })).toBeVisible();
    await page.getByRole("button", { name: /Close My Recipes/i }).click();

    await page.getByRole("button", { name: /Backup/i }).click();
    await expect(page.getByText("Backup & Restore Profile")).toBeVisible();
    await expect(page.locator(".backup-stat").first()).toContainText("1");
  });

  test("has zero horizontal overflow in Dark Mode across Menu, Shopping List, Shop Mode, and Prep Guide", async ({
    page
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Try Sample Publix BOGOs/i }).click();
    await page.getByRole("button", { name: /Build 7-Day Menu/i }).click();

    await page.getByRole("button", { name: /Switch to (dark|light) mode/i }).click();

    const checkNoOverflow = async () => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(1);
    };

    await checkNoOverflow();
    await page.getByRole("tab", { name: /Shopping List/i }).click();
    await checkNoOverflow();
    await page.getByRole("button", { name: /Shop Mode/i }).click();
    await expect(page.getByText("Aisle Walk Active")).toBeVisible();
    await checkNoOverflow();
    await page.getByRole("tab", { name: /Prep Guide/i }).click();
    await checkNoOverflow();
  });
});
