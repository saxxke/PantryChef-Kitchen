import { useState, useEffect, useRef } from "react";
import { Sparkles, Check } from "lucide-react";
import { useKitchen } from "../context/Kitchen";
import {
  cuisines,
  diets,
  levels,
  languages,
  type Preferences,
  type Recipe,
} from "../types/kitchen";
import { generate } from "../services/api";
import { expiringSoon } from "../utils/expiry";
import { localDate, daysLeft, expiryText } from "../utils/dates";
import { Scanner } from "./Scanner";
import type { Item } from "../types/kitchen";
import { RecipeCard } from "../components/RecipeCard";
export function Generator() {
  const { state, set, mode, recipeDraft, setRecipeDraft } = useKitchen();
  const available = state.pantry
    .filter((i) => daysLeft(i.expiry) >= 0)
    .sort((a, b) => daysLeft(a.expiry) - daysLeft(b.expiry));
  const [ids, select] = useState<string[]>([]),
    [extra, enter] = useState(""),
    [scanned, setScanned] = useState<Item[]>(recipeDraft),
    [showScanner, toggleScanner] = useState(false),
    [p, prefs] = useState<
      Pick<
        Preferences,
        | "cuisine"
        | "diet"
        | "otherDiet"
        | "minutes"
        | "servings"
        | "difficulty"
        | "language"
        | "allowMissing"
      >
    >({
      language: "English",
      allowMissing: true,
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
  const priorityItems = expiringSoon(
    [...state.pantry.filter((i) => ids.includes(i.id)), ...scanned],
    localDate(),
  );
  const startedFromScan = useRef(false);
  useEffect(() => {
    if (recipeDraft.length && !startedFromScan.current) {
      startedFromScan.current = true;
      setRecipeDraft([]);
      void run();
    }
  }, []);
  async function run() {
    loading(true);
    fail("");
    show(null);
    try {
      const output = await generate({
        ...p,
        pantry: [
          ...state.pantry.filter((i) => ids.includes(i.id)),
          ...scanned,
        ].filter((i) => daysLeft(i.expiry) >= 0),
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
          recipes. Recipe language is English in Demo Mode.
        </p>
      )}
      <div className="actions">
        <button
          className="btn light"
          onClick={() => toggleScanner(!showScanner)}
        >
          {showScanner ? "Close scanner" : "Add ingredients from photo"}
        </button>
      </div>
      {showScanner && (
        <section className="panel top">
          <Scanner
            onConfirm={(items) => {
              setScanned(items);
              toggleScanner(false);
            }}
          />
        </section>
      )}
      {scanned.length > 0 && (
        <div className="panel top">
          <h3>Ingredients from your photo</h3>
          <div className="chips">
            {scanned.map((i) => (
              <button
                type="button"
                className="chip selected"
                key={i.id}
                onClick={() => setScanned(scanned.filter((x) => x.id !== i.id))}
              >
                {i.name} ×
              </button>
            ))}
          </div>
          <p>Click an ingredient to remove it from this recipe request.</p>
        </div>
      )}
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <h2>Choose from your pantry</h2>
        <p>
          Optional · Select ingredients you want to cook with. Ingredients
          nearing expiry appear first.
        </p>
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
              {daysLeft(i.expiry) <= 3 && (
                <small className="pill warm">{expiryText(i.expiry)}</small>
              )}
            </button>
          ))}
        </div>
        <div className="mode-note" role="status">
          {priorityItems.length
            ? "Expiry awareness · Prioritizing " +
              priorityItems.map((i) => i.name).join(", ")
            : "Expiry awareness · Select dated pantry ingredients or enter expiry dates when reviewing a photo to prioritize foods due within three days."}
        </div>
        <label>
          Your ingredients
          <input
            placeholder="e.g. chickpeas, ginger, basil"
            maxLength={1000}
            value={extra}
            onChange={(e) => enter(e.target.value)}
          />
        </label>
        <label className="checkrow">
          <input
            type="checkbox"
            checked={p.allowMissing}
            onChange={(e) => prefs({ ...p, allowMissing: e.target.checked })}
          />
          Include recipes that need extra ingredients
        </label>
        <p>Missing ingredients will have shopping links.</p>
        <hr />
        <h2>Cooking preferences</h2>
        <div className="form-grid three">
          {(
            [
              { key: "cuisine", label: "Cuisine", options: cuisines },
              {
                key: "language",
                label: "Recipe language",
                options: mode === "Demo" ? (["English"] as const) : languages,
              },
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
          disabled={busy || (!ids.length && !scanned.length && !extra.trim())}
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
