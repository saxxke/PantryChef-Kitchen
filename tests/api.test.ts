import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { readFile } from "node:fs/promises";
import { api } from "../server/routes/api.ts";
import { errors } from "../server/middleware/errors.ts";
import type { Preferences } from "../src/types/kitchen.ts";
let server: Server, url: string;
const p: Preferences = {
  pantry: [],
  extra: ["tomato", "red lentils"],
  cuisine: "Indian",
  diet: "Vegan",
  otherDiet: "",
  minutes: 40,
  servings: 4,
  difficulty: "Easy",
  today: "2026-01-02",
};
const post = (data: unknown) =>
  fetch(url + "/recipes/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
before(async () => {
  delete process.env.GEMINI_API_KEY;
  const app = express();
  app.use("/api", api);
  app.use(errors);
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  url = "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/api";
});
after(() => new Promise<void>((done) => server.close(() => done())));
test("health explicitly reports demo mode", async () => {
  assert.deepEqual(await (await fetch(url + "/health")).json(), {
    status: "ok",
    mode: "Demo",
  });
});
test("recipes respect preferences, scale quantities and flag missing ingredients", async () => {
  const r = await post(p);
  assert.equal(r.status, 200);
  const data = await r.json();
  assert.equal(data.source, "Demo");
  assert.equal(data.recipes.length, 1);
  assert.equal(data.recipes[0].servings, 4);
  assert.equal(data.recipes[0].ingredients[0].amount, "4 pieces");
  assert.equal(data.recipes[0].ingredients[0].missing, false);
  assert.equal(data.recipes[0].ingredients.at(-1).missing, true);
});
test("expired pantry ingredients are excluded", async () => {
  const r = await post({
    ...p,
    extra: ["cumin"],
    pantry: [
      {
        id: "1",
        name: "Tomato",
        category: "Vegetables",
        quantity: 2,
        unit: "pieces",
        expiry: "2026-01-01",
      },
    ],
  });
  assert.deepEqual((await r.json()).recipes, []);
});
test("unmatched diet or time returns an empty result", async () => {
  for (const change of [
    { diet: "Other", otherDiet: "gluten-free" },
    { minutes: 5 },
  ]) {
    assert.deepEqual(
      (await (await post({ ...p, ...change })).json()).recipes,
      [],
    );
  }
});
test("invalid request and empty selection are rejected", async () => {
  for (const data of [
    { ...p, servings: 0 },
    { ...p, extra: [] },
  ])
    assert.equal((await post(data)).status, 400);
});
test("sample scan confirms its origin and omits quantity and expiry", async () => {
  const b = await readFile("public/images/harvest.jpg");
  const r = await fetch(url + "/scan", {
    method: "POST",
    headers: { "Content-Type": "image/jpeg" },
    body: new Uint8Array(b),
  });
  const data = await r.json();
  assert.equal(data.source, "Demo");
  assert.ok(data.ingredients.length > 0);
  assert.equal(data.ingredients[0].expiry, undefined);
  assert.equal(data.ingredients[0].quantity, undefined);
});
test("incorrect signatures and oversized uploads are rejected", async () => {
  for (const [body, expected] of [
    [new Uint8Array(6), 415],
    [new Uint8Array(5242881), 413],
  ] as const) {
    const r = await fetch(url + "/scan", {
      method: "POST",
      headers: { "Content-Type": "image/png" },
      body,
    });
    assert.equal(r.status, expected);
  }
});

test("strict available-only mode excludes recipes requiring purchases", async () => {
  const r = await post({ ...p, allowMissing: false });
  assert.deepEqual((await r.json()).recipes, []);
});
test("demo rejects unsupported language and includes nutrient estimates", async () => {
  assert.equal((await post({ ...p, language: "Bengali" })).status, 400);
  const data = await (await post(p)).json();
  assert.ok(data.recipes[0].nutrients.carbohydrates > 0);
});
