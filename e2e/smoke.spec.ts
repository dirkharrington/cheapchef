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

  test("supports Cook 5 auto-leftovers, High-Protein goal, recipe notes, fork copy, and History Insights", async ({
    page
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Try Sample Publix BOGOs/i }).click();
    await page.getByRole("group", { name: "Cook nights per week" }).getByRole("button", { name: "5" }).click();
    await page.getByRole("button", { name: /High-Protein \(35g\+\)/i }).click();
    await page.getByRole("button", { name: /Build 5-Cook \+ 2-Leftover Menu/i }).click();

    await expect(page.getByText(/Your 5-Cook \+ 2-Leftover Menu/i)).toBeVisible();
    await expect(page.locator(".avg-macro-badge")).toBeVisible();
    await expect(page.locator(".day-card.leftover-linked")).toHaveCount(2);

    // Save a personal kitchen note and fork into My Recipes
    await page.locator(".day-card").first().getByRole("button", { name: "Recipe", exact: true }).click();
    await page.getByLabel(/My Kitchen Notes/i).fill("Kids loved extra garlic!");
    await page.getByRole("button", { name: /Customize Copy/i }).click();
    await expect(page.getByLabel(/Recipe Title/i)).toHaveValue(/\(My Version\)/);
    await page.getByRole("button", { name: /^Save Recipe$/i }).click();
    await page.getByRole("button", { name: /Close My Recipes/i }).click();
    await expect(page.locator(".note-indicator-pill").first()).toBeVisible();

    // Verify History Insights KPIs, SVG chart, and CSV export button
    await page.getByRole("button", { name: /History/i }).click();
    await expect(page.getByText("Lifetime BOGO Savings")).toBeVisible();
    await expect(page.locator("svg.insights-chart-svg")).toBeVisible();
    await expect(page.getByRole("button", { name: /Export CSV/i })).toBeVisible();
  });

  test("keeps initial Cumulative Layout Shift (CLS) under 0.05 even with delayed webfont load", async ({
    page
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __clsTotal: number }).__clsTotal = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
          if (!entry.hadRecentInput && typeof entry.value === "number") {
            (window as unknown as { __clsTotal: number }).__clsTotal += entry.value;
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    await page.route("https://fonts.gstatic.com/**", async (route) => {
      await new Promise((r) => setTimeout(r, 400));
      await route.continue().catch(() => {});
    });

    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      const evt = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
        prompt: () => Promise<void>;
        userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
      };
      evt.prompt = async () => {};
      evt.userChoice = Promise.resolve({ outcome: "dismissed" });
      window.dispatchEvent(evt);
    });
    await expect(page.getByRole("button", { name: /Install App/i })).toBeVisible();
    await page.waitForTimeout(250);
    const cls = await page.evaluate(() => (window as unknown as { __clsTotal: number }).__clsTotal);
    expect(cls).toBeLessThan(0.05);
  });

  test("supports Must-Use BOGO star, Weekly Preset, Cookbook assign, Prep Guide checklist/fridge loop, and Checkout Coupons/Receipt", async ({
    page
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Try Sample Publix BOGOs/i }).click();

    // Star first cooking BOGO deal as Must-Use
    await page.locator(".bogo-star-btn").first().click();
    await expect(page.getByRole("button", { name: /Must-Use \(1\)/i })).toBeVisible();

    // Apply Busy Weeknight preset and verify Cook 5 menu builds
    await page.getByRole("button", { name: "Busy Weeknight", exact: true }).click();
    await page.getByRole("button", { name: /Build 5-Cook \+ 2-Leftover Menu/i }).click();
    await expect(page.getByText(/Your 5-Cook \+ 2-Leftover Menu/i)).toBeVisible();

    // Open Cookbook modal, search a Wave 6 beef dinner, and assign it to Sunday
    await page.getByRole("button", { name: /^Cookbook$/i }).click();
    await expect(page.getByRole("heading", { name: /Cookbook \(75 of 75\)/i })).toBeVisible();
    await page.getByLabel("Search Cookbook recipes").fill("Beef & Broccoli");
    await expect(page.locator(".cookbook-card")).toHaveCount(1);
    await page.locator(".cookbook-card").first().locator('select[name="assignDay"]').selectOption("Sunday");
    await page.locator(".cookbook-card").first().getByRole("button", { name: /Put on Sun/i }).click();
    await expect(page.locator(".day-card").nth(6)).toContainText("Slow-Cooker Beef & Broccoli Bowls");

    // Check off first task in Prep Guide and save a bonus 2nd pack to fridge if present
    await page.getByRole("tab", { name: /Prep Guide/i }).click();
    const firstPrepCheck = page.locator('input[name="prepTask"]').first();
    if ((await firstPrepCheck.count()) > 0) {
      await firstPrepCheck.check();
      await expect(firstPrepCheck).toBeChecked();
    }
    const savePackBtn = page.getByRole("button", { name: /Save 2nd Pack/i }).first();
    if ((await savePackBtn.count()) > 0) {
      await savePackBtn.click();
      await expect(page.getByRole("button", { name: /Saved in Fridge/i }).first()).toBeVisible();
    }

    // Enter Digital Coupons & Actual Receipt on Shopping List and verify in History
    await page.getByRole("tab", { name: /Shopping List/i }).click();
    await page.getByLabel(/Publix digital coupons savings/i).fill("4.50");
    await expect(page.getByText(/Net est\.:/i)).toBeVisible();
    await page.getByLabel(/Actual Publix receipt total/i).fill("52.00");

    await page.getByRole("button", { name: /History/i }).click();
    await expect(page.getByText(/Avg Actual Receipt/i)).toBeVisible();
    await expect(page.getByText("Actual $52.00")).toBeVisible();
  });
});
