import { useState } from "react";
import { Search, Bookmark, Trash2, Pin } from "lucide-react";
import { useKitchen } from "../context/Kitchen";
import { RecipeCard } from "../components/RecipeCard";
export function Saved() {
  const { state, set } = useKitchen();
  const [tab, switchTab] = useState("Saved"),
    [q, search] = useState(""),
    [filter, change] = useState("All cuisines");
  const all = tab === "History" ? state.history : state.saved;
  const rows = all
    .filter(
      (r) =>
        (tab !== "Pinned" || state.pins.includes(r.id)) &&
        r.title.toLowerCase().includes(q.toLowerCase()) &&
        (filter === "All cuisines" || r.cuisine === filter),
    )
    .sort(
      (a, b) =>
        Number(state.pins.includes(b.id)) - Number(state.pins.includes(a.id)),
    );
  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">
            <span /> RECIPE COLLECTION
          </p>
          <h1>Saved recipes</h1>
          <p>Your favorites and recent kitchen discoveries.</p>
        </div>
      </header>
      <div className="tabs">
        {["Saved", "Pinned", "History"].map((t) => (
          <button
            key={t}
            aria-pressed={t === tab}
            onClick={() => {
              switchTab(t);
              change("All cuisines");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="toolbar">
        <label className="search">
          <Search />
          <input
            aria-label="Search recipes"
            placeholder="Search recipes"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter recipes by cuisine"
          value={filter}
          onChange={(e) => change(e.target.value)}
        >
          {["All cuisines", ...new Set(all.map((r) => r.cuisine))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="cards">
        {rows.map((r) => (
          <div key={r.id}>
            <RecipeCard r={r} />
            <div className="card-actions">
              {state.pins.includes(r.id) && (
                <small>
                  <Pin size={13} />
                  Pinned
                </small>
              )}
              {tab !== "History" && (
                <button
                  className="text-link"
                  onClick={() => {
                    if (confirm("Remove " + r.title + " from saved recipes?"))
                      set((s) => ({
                        ...s,
                        saved: s.saved.filter((x) => x.id !== r.id),
                        pins: s.pins.filter((x) => x !== r.id),
                      }));
                  }}
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {!rows.length && (
        <div className="empty">
          <Bookmark size={30} />
          <h3>
            {tab === "History"
              ? "No matching recipe history"
              : tab === "Pinned"
                ? "No matching pinned recipes"
                : "No matching saved recipes"}
          </h3>
          <a className="text-link" href="#/generate">
            Explore the recipe generator
          </a>
        </div>
      )}
    </>
  );
}
