import type { Item, Recipe } from "../types/kitchen.ts";
export function expiringSoon(items: Item[], today: string) {
  return items
    .filter(
      (i) =>
        i.expiry &&
        i.expiry >= today &&
        (Date.parse(i.expiry) - Date.parse(today)) / 86400000 <= 3,
    )
    .sort((a, b) => a.expiry.localeCompare(b.expiry));
}
export function rankByExpiry(recipes: Recipe[], items: Item[], today: string) {
  const soon = expiringSoon(items, today);
  const matches = (r: Recipe) =>
    soon.filter((item) =>
      r.ingredients.some(
        (i) =>
          !i.missing &&
          (i.searchName || i.name).trim().toLowerCase() ===
            item.name.trim().toLowerCase(),
      ),
    );
  const score = (r: Recipe) =>
    matches(r).reduce(
      (total, i) =>
        total + 4 - (Date.parse(i.expiry) - Date.parse(today)) / 86400000,
      0,
    );
  return [...recipes]
    .sort((a, b) => score(b) - score(a))
    .map((r) => ({
      ...r,
      usesExpiringSoon: [...new Set(matches(r).map((i) => i.name))],
    }));
}
