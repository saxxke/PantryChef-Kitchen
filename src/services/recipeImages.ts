import type { Recipe } from "../types/kitchen";
const requests = new Map<string, Promise<string>>();
let active = 0;
const waiting: (() => void)[] = [];
async function acquire() {
  if (active >= 2) await new Promise<void>((resolve) => waiting.push(resolve));
  active++;
}
function release() {
  active--;
  waiting.shift()?.();
}
export function getRecipeImage(recipe: Recipe) {
  const key = JSON.stringify([recipe.id, recipe.title, recipe.ingredients]);
  const cached = requests.get(key);
  if (cached) return cached;
  const request = (async () => {
    await acquire();
    try {
      const response = await fetch("/api/recipes/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recipe),
        signal: AbortSignal.timeout(52000),
      });
      if (!response.ok) throw Error("Recipe image unavailable");
      const result = await response.json();
      if (
        typeof result.image !== "string" ||
        (!/^\/api\/recipe-images\/[a-f0-9]{64}\.(png|jpeg|webp)$/.test(
          result.image,
        ) &&
          !/^\/images\/(pasta|rice|dal|harvest)\.jpg$/.test(result.image))
      )
        throw Error("Invalid image response");
      return result.image as string;
    } finally {
      release();
    }
  })();
  requests.set(key, request);
  request.catch(() => requests.delete(key));
  return request;
}
