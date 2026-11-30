import {
  Bookmark,
  Clock3,
  ChartNoAxesColumnIncreasing,
  Utensils,
} from "lucide-react";
import { useKitchen } from "../context/Kitchen";
import type { Recipe } from "../types/kitchen";
import { useState } from "react";
export function Photo({ r }: { r: Recipe }) {
  const [broken, set] = useState(false);
  return r.source !== "Gemini" && r.image && !broken ? (
    <img src={r.image} onError={() => set(true)} alt={r.title} />
  ) : (
    <div className="food-fallback" aria-label="Recipe illustration">
      <Utensils size={42} />
    </div>
  );
}
export function RecipeCard({ r }: { r: Recipe }) {
  const { state, save } = useKitchen();
  const saved = state.saved.some((x) => x.id === r.id);
  return (
    <article className="recipe-card">
      <a href={"#/recipe/" + r.id} className="recipe-link">
        <div className="photo">
          <Photo r={r} />
        </div>
        <div className="recipe-copy">
          <small>
            {r.cuisine} · {r.diet}
          </small>
          <h3>{r.title}</h3>
          {!!r.usesExpiringSoon?.length && (
            <p className="expiry-recipe">
              Use soon · {r.usesExpiringSoon.join(", ")}
            </p>
          )}
          <p className="card-nutrition">
            {r.nutrients
              ? `${r.nutrients.calories} kcal · ${r.nutrients.protein} g protein per serving`
              : r.nutrition}{" "}
            · Estimated
          </p>
          <span className="metadata">
            <Clock3 />
            {r.prep + r.cook} min <i /> <ChartNoAxesColumnIncreasing />
            {r.difficulty}
          </span>
        </div>
      </a>
      <button
        className="round favorite"
        aria-label={saved ? "Already saved " + r.title : "Save " + r.title}
        onClick={() => save(r)}
      >
        <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
