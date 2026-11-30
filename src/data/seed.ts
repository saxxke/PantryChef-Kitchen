import type { Item } from "../types/kitchen";
import { offsetDate } from "../utils/dates";
export function seed(): Item[] {
  const rows: [string, Item["category"], number, string, number?][] = [
    ["Spinach", "Vegetables", 1, "bunch", 1],
    ["Tomato", "Vegetables", 4, "pieces", 2],
    ["Carrot", "Vegetables", 3, "pieces", 3],
    ["Pasta", "Grains", 400, "g"],
    ["Rice", "Grains", 1, "kg"],
    ["Red lentils", "Protein", 350, "g"],
    ["Garlic", "Vegetables", 1, "bulb"],
    ["Olive oil", "Others", 200, "ml"],
    ["Cumin", "Spices", 30, "g"],
    ["Lemon", "Fruits", 2, "pieces", 7],
    ["Butter", "Dairy", 100, "g", 12],
    ["Spring onion", "Vegetables", 1, "bunch", 5],
  ];
  return rows.map(([name, category, quantity, unit, days]) => ({
    id: crypto.randomUUID(),
    name,
    category,
    quantity,
    unit,
    expiry: days ? offsetDate(days) : "",
  }));
}
