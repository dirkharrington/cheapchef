import { describe, expect, it } from "vitest";
import {
  classifyBogoItem,
  isBogoText,
  parsePastedBogos
} from "../server/services/bogoParser.js";

describe("isBogoText", () => {
  it("matches positive BOGO deal phrasings", () => {
    expect(isBogoText("BOGO")).toBe(true);
    expect(isBogoText("Buy 1, Get 1 Free")).toBe(true);
    expect(isBogoText("Buy One Get One Free!")).toBe(true);
    expect(isBogoText("B1G1 Save up to $5.99")).toBe(true);
  });

  it("rejects non-BOGO discounts and empty strings", () => {
    expect(isBogoText("")).toBe(false);
    expect(isBogoText("Buy 2 Get 1 Free")).toBe(false);
    expect(isBogoText("Buy 1 Get 1 50% Off")).toBe(false);
    expect(isBogoText("2 for $5.00")).toBe(false);
    expect(isBogoText("Save $1.00 on 2")).toBe(false);
  });
});

describe("classifyBogoItem", () => {
  it("classifies cooking ingredients accurately", () => {
    expect(classifyBogoItem("GreenWise Chicken Breasts")).toEqual({
      category: "protein",
      isCookingIngredient: true
    });
    expect(classifyBogoItem("Fresh Baby Spinach")).toEqual({
      category: "produce",
      isCookingIngredient: true
    });
    expect(classifyBogoItem("Rao's Marinara Sauce")).toEqual({
      category: "pantry",
      isCookingIngredient: true
    });
    expect(classifyBogoItem("Sargento Shredded Mozzarella")).toEqual({
      category: "dairy",
      isCookingIngredient: true
    });
  });

  it("marks non-dinner items as non-cooking", () => {
    expect(classifyBogoItem("Tide Pods Laundry Detergent")).toEqual({
      category: "household",
      isCookingIngredient: false
    });
    expect(classifyBogoItem("Coca-Cola 12-Pack")).toEqual({
      category: "beverage",
      isCookingIngredient: false
    });
    expect(classifyBogoItem("Ben & Jerry's Ice Cream")).toEqual({
      category: "snacks",
      isCookingIngredient: false
    });
    expect(classifyBogoItem("Old Wisconsin Snack Sticks Or Summer Sausage")).toEqual({
      category: "snacks",
      isCookingIngredient: false
    });
    expect(classifyBogoItem("Publix Buffalo-Style Chicken Breast Dip")).toEqual({
      category: "snacks",
      isCookingIngredient: false
    });
    expect(classifyBogoItem("Tyson Chicken Sliders")).toEqual({
      category: "snacks",
      isCookingIngredient: false
    });
  });

  it("distinguishes instant/frozen potatoes from fresh produce", () => {
    expect(classifyBogoItem("Idahoan Mashed Potatoes")).toEqual({
      category: "pantry",
      isCookingIngredient: true
    });
    expect(classifyBogoItem("Ore-Ida Potatoes")).toEqual({
      category: "frozen",
      isCookingIngredient: true
    });
    expect(classifyBogoItem("Peter Pan Peanut Butter")).toEqual({
      category: "pantry",
      isCookingIngredient: true
    });
  });
});

describe("parsePastedBogos", () => {
  it("strips UI boilerplate, extracts prices, deduplicates, and classifies items", () => {
    const pasted = `
      Add to List
      GreenWise Boneless Chicken Breasts
      16 oz tray
      Save up to $7.99
      Buy 1 Get 1 Free
      Rao's Marinara Sauce - BOGO $8.99
      Rao's Marinara Sauce
      Tide Pods Detergent
      Add to List
    `;

    const items = parsePastedBogos(pasted);
    expect(items).toHaveLength(3);

    expect(items[0]).toMatchObject({
      name: "GreenWise Boneless Chicken Breasts",
      description: "16 oz tray",
      price: 7.99,
      category: "protein",
      isCookingIngredient: true,
      selected: true
    });

    expect(items[1]).toMatchObject({
      name: "Rao's Marinara Sauce",
      price: 8.99,
      category: "pantry",
      selected: true
    });

    expect(items[2]).toMatchObject({
      name: "Tide Pods Detergent",
      category: "household",
      isCookingIngredient: false,
      selected: false
    });
  });
});
