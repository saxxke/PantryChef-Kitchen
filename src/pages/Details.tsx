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
import { translateRecipe } from "../services/api";
import { languages, type Recipe, languageCodes } from "../types/kitchen";
import { daysLeft } from "../utils/dates";
export function Details({ id }: { id: string }) {
  const { state, set, mode, save, pin, notice } = useKitchen();
  const [checked, tick] = useState<number[]>([]);
  const [translated, changeRecipe] = useState<Recipe | null>(null),
    [target, chooseLanguage] = useState("English"),
    [busy, loading] = useState(false),
    [error, fail] = useState("");
  const original =
    state.saved.find((x) => x.id === id) ||
    state.history.find((x) => x.id === id) ||
    catalog.find((x) => x.id === id);
  const r = translated || original;
  if (!r)
    return (
      <div className="empty">
        <h2>Recipe unavailable</h2>
        <a href="#/saved">Open your collection</a>
      </div>
    );
  async function translate() {
    if (!r) return;
    loading(true);
    fail("");
    try {
      const output = await translateRecipe(r, target);
      changeRecipe(output.recipe);
      set((s) => ({
        ...s,
        saved: s.saved.map((x) => (x.id === id ? output.recipe : x)),
        history: [output.recipe, ...s.history.filter((x) => x.id !== id)].slice(
          0,
          100,
        ),
      }));
    } catch (e) {
      fail((e as Error).message);
    } finally {
      loading(false);
    }
  }
  const ingredients =
    r.source === "Kitchen collection"
      ? r.ingredients.map((i) => ({
          ...i,
          missing: !state.pantry.some(
            (x) =>
              x.name.toLowerCase() === (i.searchName || i.name).toLowerCase() &&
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
    "Equipment",
    ...(r.equipment
      ? [
          ...r.equipment.cookware,
          ...r.equipment.utensils,
          ...r.equipment.serving,
        ]
      : []),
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
    <div
      lang={languageCodes[r.language || "English"]}
      dir={["Urdu", "Arabic"].includes(r.language || "") ? "rtl" : "ltr"}
    >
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
      {!!r.usesExpiringSoon?.length && (
        <p className="mode-note">
          Expiry awareness · Uses {r.usesExpiringSoon.join(", ")} from
          ingredients due soon when this recipe was recommended.
        </p>
      )}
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
      <section className="panel top" lang="en">
        <h2>Recipe language</h2>
        <div className="actions">
          <label>
            Translate instructions
            <select
              value={target}
              onChange={(e) => chooseLanguage(e.target.value)}
            >
              {languages.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <button
            className="btn green"
            disabled={busy || mode !== "Gemini"}
            onClick={translate}
          >
            {busy ? "Translating…" : "Translate recipe"}
          </button>
        </div>
        <p>
          Current language · {r.language || "English"}. Translation also updates
          this recipe in your saved collection.
        </p>
        {mode !== "Gemini" && <p>Connect Gemini to translate recipes.</p>}
        {error && <p role="alert">{error}</p>}
      </section>
      <section className="panel top">
        <h2>Cookware &amp; crockery</h2>
        {r.equipment ? (
          <div className="form-grid three">
            {(
              [
                ["Cookware", r.equipment.cookware],
                ["Preparation utensils", r.equipment.utensils],
                ["Serving crockery", r.equipment.serving],
              ] as const
            ).map(([label, items]) => (
              <div key={label}>
                <h3>{label}</h3>
                <ul className="equipment-list">
                  {items.map((item, k) => (
                    <li key={k}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <>
            <p>This older recipe has no equipment list yet.</p>
            <button
              className="btn light"
              disabled={busy || mode !== "Gemini"}
              onClick={translate}
            >
              Add equipment in selected language
            </button>
          </>
        )}
      </section>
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
