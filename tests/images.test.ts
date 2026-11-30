import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { catalog } from "../src/data/recipes.ts";
test("recipe images use the SDK, share concurrent requests and cache on disk", async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "pantrychef-images-"));
  process.env.PANTRYCHEF_IMAGE_DIR = dir;
  process.env.GEMINI_API_KEY = "test-placeholder";
  const { recipeImage } = await import("../server/services/recipeImages.ts");
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({
      id: "fixture",
      object: "interaction",
      status: "completed",
      steps: [
        {
          type: "model_output",
          content: [
            {
              type: "image",
              mime_type: "image/png",
              data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1kAAAAASUVORK5CYII=",
            },
          ],
        },
      ],
    });
  });
  try {
    const [first, second] = await Promise.all([
      recipeImage(catalog[0]),
      recipeImage(catalog[0]),
    ]);
    assert.equal(first, second);
    assert.equal(calls, 1);
    assert.match(first, /^\/api\/recipe-images\/[a-f0-9]{64}\.png$/);
    assert.equal(await recipeImage(catalog[0]), first);
    assert.equal(calls, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
