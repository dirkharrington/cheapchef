import type { DayOfWeek, ShoppingAisle, ShoppingListItem } from "../../../shared/types";

export type ShoppingTripFilter = "all" | "early" | "late";

export const EARLY_DAYS: ReadonlySet<DayOfWeek> = new Set<DayOfWeek>([
  "Monday",
  "Tuesday",
  "Wednesday"
]);

export const LATE_DAYS: ReadonlySet<DayOfWeek> = new Set<DayOfWeek>([
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
]);

const PERISHABLE_AISLES: ReadonlySet<ShoppingAisle> = new Set<ShoppingAisle>([
  "Produce",
  "Meat & Seafood",
  "Bakery"
]);

export interface QuickStapleItem {
  name: string;
  quantity: string;
  aisle: ShoppingAisle;
  estimatedCost?: number;
}

export const QUICK_STAPLES: QuickStapleItem[] = [
  { name: "Whole Milk", quantity: "1 gal", aisle: "Dairy & Eggs", estimatedCost: 4.59 },
  { name: "Large Eggs (12 ct)", quantity: "1 dozen", aisle: "Dairy & Eggs", estimatedCost: 3.99 },
  { name: "Bananas", quantity: "1 bunch", aisle: "Produce", estimatedCost: 1.49 },
  { name: "Artisan Bread", quantity: "1 loaf", aisle: "Bakery", estimatedCost: 3.99 },
  { name: "Coffee", quantity: "1 bag", aisle: "Pantry & Pasta", estimatedCost: 8.99 },
  { name: "Greek Yogurt", quantity: "32 oz tub", aisle: "Dairy & Eggs", estimatedCost: 5.49 }
];

export function itemMatchesTrip(
  usedInDays: DayOfWeek[],
  trip: ShoppingTripFilter
): boolean {
  if (trip === "all") return true;
  if (trip === "early") {
    return usedInDays.some((day) => EARLY_DAYS.has(day));
  }
  return usedInDays.some((day) => LATE_DAYS.has(day));
}

export function isLateFreshItem(
  item: Pick<ShoppingListItem, "aisle" | "usedInDays">
): boolean {
  if (!PERISHABLE_AISLES.has(item.aisle)) return false;
  if (item.usedInDays.length === 0) return false;
  return item.usedInDays.every((day) => LATE_DAYS.has(day));
}

export function getTripLabel(trip: ShoppingTripFilter): string {
  if (trip === "early") return "Mon–Wed";
  if (trip === "late") return "Thu–Sun";
  return "All Week";
}
