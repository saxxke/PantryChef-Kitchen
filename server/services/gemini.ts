import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { HttpError } from "../middleware/errors.ts";
export function mode() {
  return process.env.GEMINI_API_KEY?.trim() ? "Gemini" : "Demo";
}
export async function structured<T>(
  prompt: string,
  schema: z.ZodType<T>,
  image?: { mimeType: string; data: string },
): Promise<T> {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { timeout: 45000 },
  });
  try {
    const result = await ai.interactions.create(
      {
        model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
        input: image
          ? [
              {
                type: "user_input",
                content: [
                  { type: "text", text: prompt },
                  {
                    type: "image",
                    mime_type: image.mimeType,
                    data: image.data,
                  },
                ],
              },
            ]
          : prompt,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: z.toJSONSchema(schema, {
            target: "draft-7",
            // Keep value bounds in local validation to reduce decoder complexity.
            override: ({ jsonSchema }) => {
              for (const bound of [
                "minLength",
                "maxLength",
                "minItems",
                "maxItems",
                "minimum",
                "maximum",
                "exclusiveMinimum",
                "exclusiveMaximum",
              ]) {
                delete jsonSchema[bound];
              }
            },
          }),
        },
      },
      { timeout_ms: 45000, signal: AbortSignal.timeout(45000) },
    );
    return schema.parse(JSON.parse(result.output_text || ""));
  } catch (error) {
    const status = Number((error as { status?: number }).status);
    if (status === 429)
      throw new HttpError(
        429,
        "Gemini is busy or its quota has been reached. Try again later.",
      );
    throw new HttpError(
      502,
      "Gemini could not complete this request. Check the server key and model, then try again.",
    );
  }
}
