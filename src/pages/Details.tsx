import { useState } from "react";
import {
  Bookmark,
  Pin,
  Copy,
  Share2,
  Clock3,
  Users,
  Leaf,
  ChartNoAxesColumnIncreasing,
} from "lucide-react";
import { catalog } from "../data/recipes";
import { useKitchen } from "../context/Kitchen";
import { Photo } from "../components/RecipeCard";
import { languageCodes } from "../types/kitchen";
import { daysLeft } from "../utils/dates";
export function Details({ id }: { id: string }) {
  const { state, save, pin, notice } = useKitchen();
  const [checked, tick] = useState<number[]>([]);
  const r =
    state.saved.find((x) => x.id === id) ||
    state.history.find((x) => x.id === id) ||
    catalog.find((x) => x.id === id);
  if (!r)
    return (
      <div className="empty">
        <h2>Recipe unavailable</h2>
        <a href="#/saved">Open your collection</a>
      </div>
    );
  const ingredients =
    r.source === "Kitchen collection"
      ? r.ingredients.map((i) => ({
          ...i,
          missing: !state.pantry.some(
            (x) =>
              x.name.toLowerCase() === i.name.toLowerCase() &&
              daysLeft(x.expiry) >= 0,
          ),
        }))
      : r.ingredients;
  const text = [
    r.title,
    r.description,
    r.servings +
      " servings · " +
      r.prep +
      " min prep · " +
      r.cook +
      " min cooking",
    "Ingredients",
    ...ingredients.map(
      (i) => i.amount + " " + i.name + (i.missing ? " (missing)" : ""),
    ),
    "Method",
    ...r.steps.map((s, k) => k + 1 + ". " + s),
    "Estimated nutrition per serving: " + r.nutrition,
    ...(r.nutrients ? [JSON.stringify(r.nutrients)] : []),
    "Zero-waste tip: " + r.tip,
  ].join("\n");
  async function share(native: boolean) {
    try {
      if (native && navigator.share)
        await navigator.share({ title: r!.title, text });
      else {
        await navigator.clipboard.writeText(text);
        notice(native ? "Recipe copied for sharing." : "Recipe copied.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        notice("Sharing is unavailable in this browser.");
    }
  }
  return (
    <div lang={languageCodes[r.language || "English"]}>
      <a href="#/saved" className="text-link">
        Recipe collection
      </a>
      <div className="detail-cover">
        <Photo r={r} />
      </div>
      <p className="eyebrow">
        <span />
        {r.source.toUpperCase()} · {r.cuisine.toUpperCase()}
      </p>
      <h1>{r.title}</h1>
      <p className="intro">{r.description}</p>
      <div className="detail-meta">
        <span>
          <Clock3 />
          Prep {r.prep} min · Cook {r.cook} min
        </span>
        <span>
          <Users />
          {r.servings} servings
        </span>
        <span>
          <ChartNoAxesColumnIncreasing />
          {r.difficulty}
        </span>
      </div>
      <div className="actions">
        <button
          className="btn green"
          onClick={() => save({ ...r, ingredients })}
        >
          <Bookmark />
          {state.saved.some((x) => x.id === id) ? "Saved" : "Save recipe"}
        </button>
        <button
          className="btn light"
          onClick={() => pin({ ...r, ingredients })}
        >
          <Pin />
          {state.pins.includes(id) ? "Unpin" : "Pin recipe"}
        </button>
        <button className="btn light" onClick={() => share(false)}>
          <Copy />
          Copy
        </button>
        <button className="btn light" onClick={() => share(true)}>
          <Share2 />
          Share
        </button>
      </div>
      <div className="detail-grid">
        <section className="panel">
          <h2>Ingredients</h2>
          {ingredients.map((i, k) => (
            <label key={k} className="checkrow">
              <input
                type="checkbox"
                checked={checked.includes(k)}
                onChange={() =>
                  tick(
                    checked.includes(k)
                      ? checked.filter((n) => n !== k)
                      : [...checked, k],
                  )
                }
              />
              <span>
                {i.amount} {i.name}
              </span>
              {i.missing && <small className="pill warm">Missing</small>}
            </label>
          ))}
        </section>
        <section className="panel">
          <h2>Method</h2>
          <ol className="steps">
            {r.steps.map((s, k) => (
              <li key={k}>{s}</li>
            ))}
          </ol>
        </section>
      </div>
      {ingredients.some((i) => i.missing) && (
        <section className="panel top">
          <h2>Buy missing ingredients</h2>
          <p>
            Search your preferred store. Availability, prices and delivery
            depend on your location.
          </p>
          {ingredients
            .filter((i) => i.missing)
            .map((i, k) => (
              <div className="shopping-row" key={k}>
                <strong>{i.name}</strong>
                <div className="actions">
                  {[
                    ["Blinkit", "https://blinkit.com/s/?q="],
                    [
                      "Instamart",
                      "https://www.swiggy.com/instamart/search?custom_back=true&query=",
                    ],
                  ].map(([store, url]) => (
                    <a
                      className="btn light"
                      key={store}
                      href={url + encodeURIComponent(i.searchName || i.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={"Buy " + i.name + " on " + store}
                    >
                      {store}
                    </a>
                  ))}
                </div>
              </div>
            ))}
        </section>
      )}
      <section className="panel top">
        <h3>
          <Leaf size={18} /> Zero-waste tip
        </h3>
        <p>{r.tip}</p>
        <strong>Estimated nutrition per serving</strong>
        {r.nutrients ? (
          <div className="nutrition-grid">
            {[
              ["Energy", r.nutrients.calories, "kcal"],
              ["Protein", r.nutrients.protein, "g"],
              ["Carbohydrates", r.nutrients.carbohydrates, "g"],
              ["Fat", r.nutrients.fat, "g"],
              ["Fiber", r.nutrients.fiber, "g"],
            ].map(([label, value, unit]) => (
              <div key={label}>
                <b>
                  {value} {unit}
                </b>
                <span>{label}</span>
              </div>
            ))}
          </div>
        ) : (
          <p>{r.nutrition}</p>
        )}
        <p>Estimates vary with brands, quantities and preparation.</p>
      </section>
    </div>
  );
}
