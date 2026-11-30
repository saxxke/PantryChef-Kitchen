import {
  Bookmark,
  Clock3,
  ChartNoAxesColumnIncreasing,
  Utensils,
} from "lucide-react";
import { useKitchen } from "../context/Kitchen";
import type { Recipe } from "../types/kitchen";
import { useState, useEffect } from "react";
import { getRecipeImage } from "../services/recipeImages";
import { illustrativePhoto } from "../utils/recipePhoto";
export function Photo({ r }: { r: Recipe }) {
  const { set } = useKitchen();
  const [generated, setImage] = useState(""),
    [broken, setBroken] = useState(""),
    [failed, setFailed] = useState(false);
  const image = generated || r.image;
  const fallback = r.source === "Gemini" ? illustrativePhoto(r) : undefined;
  const displayImage =
    image && image !== broken
      ? image
      : fallback !== broken
        ? fallback
        : undefined;
  useEffect(() => {
    if (r.source !== "Gemini" || (image && image !== broken)) return;
    let current = true;
    setFailed(false);
    getRecipeImage(r)
      .then((url) => {
        if (!current) return;
        setImage(url);
        set((s) => ({
          ...s,
          saved: s.saved.map((x) => (x.id === r.id ? { ...x, image: url } : x)),
          history: s.history.map((x) =>
            x.id === r.id ? { ...x, image: url } : x,
          ),
        }));
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [r.id, r.image, broken]);
  return (
    <div className="recipe-visual">
      {displayImage ? (
        <img
          src={displayImage}
          onError={() => {
            setBroken(displayImage);
            setFailed(true);
          }}
          alt={r.title}
        />
      ) : (
        <div className="food-fallback" aria-label="Recipe illustration">
          <Utensils size={36} />
          <span>
            {r.source === "Gemini"
              ? failed
                ? "Image unavailable · refresh to retry"
                : "Creating dish image…"
              : "Recipe illustration"}
          </span>
        </div>
      )}
      {displayImage && r.source === "Gemini" && (
        <small className="image-caption">
          {displayImage.startsWith("/api/recipe-images/")
            ? "AI-generated serving suggestion"
            : displayImage.endsWith("harvest.jpg")
              ? "Ingredient inspiration photo"
              : "Illustrative serving photo"}
        </small>
      )}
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
