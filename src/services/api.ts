import { z } from "zod";
import { recipeSchema, scanSchema, type Preferences } from "../types/kitchen";
const source = z.enum(["Demo", "Gemini"]);
async function request<T>(
  url: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
) {
  let response: Response;
  try {
    response = await fetch("/api/" + url, {
      ...init,
      signal: AbortSignal.timeout(52000),
    });
  } catch {
    throw new Error(
      "The kitchen server is unavailable. Check your connection and try again.",
    );
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      body.error || "The kitchen server could not finish this request.",
    );
  return schema.parse(body);
}
export const health = () => request("health", z.object({ mode: source }));
export const scan = (file: File) =>
  request("scan", scanSchema.extend({ source }), {
    method: "POST",
    headers: { "Content-Type": file.type },
    body: file,
  });
export const generate = (p: Preferences) =>
  request(
    "recipes/generate",
    z.object({ source, recipes: z.array(recipeSchema) }),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    },
  );

export const translateRecipe = (
  recipe: import("../types/kitchen").Recipe,
  language: string,
) =>
  request("recipes/translate", z.object({ recipe: recipeSchema }), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recipe, language }),
  });
