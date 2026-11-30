import { test } from "node:test";
import assert from "node:assert/strict";
import { structured } from "../server/services/gemini.ts";
import { scanSchema } from "../src/types/kitchen.ts";
test("Gemini SDK serializes image and schema and parses a fixture interaction response", async (t) => {
  process.env.GEMINI_API_KEY = "local-test-placeholder";
  const expected = {
    ingredients: [
      { name: "Spinach", category: "Vegetables", confidence: "High" },
    ],
  };
  let called = false;
  t.mock.method(
    globalThis,
    "fetch",
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      const body = await request.json();
      assert.equal(body.store, false);
      assert.equal(body.response_format.mime_type, "application/json");
      assert.deepEqual(body.input[0].content[1], {
        type: "image",
        mime_type: "image/jpeg",
        data: "fixture",
      });
      called = true;
      return Response.json({
        id: "fixture",
        object: "interaction",
        status: "completed",
        steps: [
          {
            type: "model_output",
            content: [{ type: "text", text: JSON.stringify(expected) }],
          },
        ],
      });
    },
  );
  const output = await structured("Identify visible ingredients.", scanSchema, {
    mimeType: "image/jpeg",
    data: "fixture",
  });
  assert.ok(called);
  assert.deepEqual(output, expected);
});
test("malformed model output fails without returning demo data", async (t) => {
  process.env.GEMINI_API_KEY = "local-test-placeholder";
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      id: "fixture",
      object: "interaction",
      status: "completed",
      steps: [
        {
          type: "model_output",
          content: [{ type: "text", text: '{"ingredients":[{"name":42}]}' }],
        },
      ],
    }),
  );
  await assert.rejects(() => structured("Identify ingredients.", scanSchema), {
    status: 502,
  });
});
