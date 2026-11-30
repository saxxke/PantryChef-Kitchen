import { test } from "node:test";
import assert from "node:assert/strict";
import { rankByExpiry, expiringSoon } from "../src/utils/expiry.ts";
import { catalog } from "../src/data/recipes.ts";
import type { Item } from "../src/types/kitchen.ts";
const item = (name: string, expiry: string): Item => ({
  id: name,
  name,
  expiry,
  quantity: 1,
  unit: "piece",
  category: "Vegetables",
});
test("expiry window includes today through three days and excludes expired, undated and later foods", () => {
  assert.deepEqual(
    expiringSoon(
      [
        item("old", "2026-11-29"),
        item("today", "2026-11-30"),
        item("soon", "2026-12-03"),
        item("later", "2026-12-04"),
        item("unknown", ""),
      ],
      "2026-11-30",
    ).map((i) => i.name),
    ["today", "soon"],
  );
});
test("rank favors selected expiring ingredients including English names on translated recipes", () => {
  const rice = catalog.find((r) => r.id === "garden-rice")!;
  const pasta = catalog[0];
  const translated = {
    ...rice,
    ingredients: rice.ingredients.map((i) => ({
      ...i,
      name: "translated",
      searchName: i.name,
    })),
  };
  const ranked = rankByExpiry(
    [pasta, translated],
    [item("Rice", "2026-11-30"), item("Spinach", "2026-12-10")],
    "2026-11-30",
  );
  assert.equal(ranked[0].id, rice.id);
  assert.deepEqual(ranked[0].usesExpiringSoon, ["Rice"]);
  assert.deepEqual(
    rankByExpiry([pasta], [], "2026-11-30")[0].usesExpiringSoon,
    [],
  );
  assert.deepEqual(
    rankByExpiry([pasta], [item("Spinach", "2026-11-29")], "2026-11-30")[0]
      .usesExpiringSoon,
    [],
  );
});
