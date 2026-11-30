import type { Recipe } from "../types/kitchen.ts";
export function illustrativePhoto(recipe: Recipe) {
  const text = [
    recipe.title,
    ...recipe.ingredients.map((i) => i.searchName || i.name),
  ]
    .join(" ")
    .toLowerCase();
  if (/pasta|spaghetti|penne|fettuccine/.test(text)) return "/images/pasta.jpg";
  if (/rice|biryani|pulao/.test(text)) return "/images/rice.jpg";
  if (/lentil|dal|curry/.test(text)) return "/images/dal.jpg";
  return "/images/harvest.jpg";
}
