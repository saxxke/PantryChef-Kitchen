import { useState } from "react";
import { Sparkles, Check } from "lucide-react";
import { useKitchen } from "../context/Kitchen";
import {
  cuisines,
  diets,
  levels,
  type Preferences,
  type Recipe,
} from "../types/kitchen";
import { generate } from "../services/api";
import { localDate, daysLeft } from "../utils/dates";
import { RecipeCard } from "../components/RecipeCard";
export function Generator() {
  const { state, set, mode } = useKitchen();
  const available = state.pantry
    .filter((i) => daysLeft(i.expiry) >= 0)
    .sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry));
  const [ids, select] = useState(available.map((i) => i.id)),
    [extra, enter] = useState(""),
    [p, prefs] = useState<
      Pick<
        Preferences,
        "cuisine" | "diet" | "otherDiet" | "minutes" | "servings" | "difficulty"
      >
    >({
      cuisine: "Any cuisine",
      diet: "Any diet",
      otherDiet: "",
      minutes: 45,
      servings: 2,
      difficulty: "Any difficulty",
    }),
    [busy, loading] = useState(false),
    [error, fail] = useState(""),
    [results, show] = useState<Recipe[] | null>(null),
    [source, setSource] = useState("");
  async function run() {
    loading(true);
    fail("");
    show(null);
    try {
      const output = await generate({
        ...p,
        pantry: state.pantry.filter(
          (i) => ids.includes(i.id) || daysLeft(i.expiry) < 0,
        ),
        extra: extra
          .split(",")
          .map((i) => i.trim())
          .filter(Boolean),
        today: localDate(),
      });
      show(output.recipes);
      setSource(output.source);
      set((s) => ({
        ...s,
        history: [...output.recipes, ...s.history].slice(0, 100),
      }));
    } catch (e) {
      fail((e as Error).message);
    } finally {
      loading(false);
    }
  }
  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">
            <span /> COOK WITH WHAT YOU HAVE
          </p>
          <h1>Recipe generator</h1>
          <p>Choose your ingredients and make the recipe fit your kitchen.</p>
        </div>
      </header>
      {mode === "Demo" && (
        <p className="mode-note">
          Demo Mode · Results come from a small collection of predefined
          recipes.
        </p>
      )}
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <h2>Available ingredients</h2>
        <p>Ingredients nearing expiry appear first.</p>
        <div className="chips">
          {available.map((i) => (
            <button
              key={i.id}
              type="button"
              aria-pressed={ids.includes(i.id)}
              className={"chip " + (ids.includes(i.id) ? "selected" : "")}
              onClick={() =>
                select(
                  ids.includes(i.id)
                    ? ids.filter((x) => x !== i.id)
                    : [...ids, i.id],
                )
              }
            >
              {ids.includes(i.id) && <Check size={14} />} {i.name}
            </button>
          ))}
        </div>
        <label>
          Additional ingredients
          <input
            placeholder="e.g. chickpeas, ginger, basil"
            maxLength={1000}
            value={extra}
            onChange={(e) => enter(e.target.value)}
          />
        </label>
        <hr />
        <h2>Cooking preferences</h2>
        <div className="form-grid three">
          {(
            [
              { key: "cuisine", label: "Cuisine", options: cuisines },
              { key: "diet", label: "Dietary preference", options: diets },
              {
                key: "difficulty",
                label: "Difficulty",
                options: ["Any difficulty", ...levels],
              },
            ] as const
          ).map((v) => (
            <label key={v.key}>
              {v.label}
              <select
                aria-label={v.label}
                value={p[v.key]}
                onChange={(e) => prefs({ ...p, [v.key]: e.target.value })}
              >
                {v.options.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          ))}
          {p.diet === "Other" && (
            <label>
              Dietary requirements
              <input
                required
                maxLength={160}
                value={p.otherDiet}
                onChange={(e) => prefs({ ...p, otherDiet: e.target.value })}
              />
            </label>
          )}
          <label>
            Maximum total time (minutes)
            <input
              type="number"
              required
              min={5}
              max={240}
              value={p.minutes || ""}
              onChange={(e) => prefs({ ...p, minutes: Number(e.target.value) })}
            />
          </label>
          <label>
            Servings
            <input
              type="number"
              required
              min={1}
              max={12}
              value={p.servings || ""}
              onChange={(e) =>
                prefs({ ...p, servings: Number(e.target.value) })
              }
            />
          </label>
        </div>
        <button
          className="btn green top"
          disabled={busy || (!ids.length && !extra.trim())}
        >
          <Sparkles />
          {busy ? "Finding recipes…" : "Generate recipes"}
        </button>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {busy && <div className="skeleton" aria-label="Generating recipes" />}
      {results && (
        <section className="block" aria-live="polite">
          <p className="eyebrow">
            {source === "Demo" ? "DEMO COLLECTION" : "GENERATED BY GEMINI"}
          </p>
          <h2>Your recipes</h2>
          {results.length ? (
            <div className="cards">
              {results.map((r) => (
                <RecipeCard key={r.id} r={r} />
              ))}
            </div>
          ) : (
            <div className="empty">
              No recipes match these ingredients and preferences. Try another
              cuisine or a longer cooking time.
            </div>
          )}
        </section>
      )}
    </>
  );
}
