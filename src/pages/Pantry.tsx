import { useState, useEffect, useRef } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Carrot,
  Milk,
  Wheat,
  Apple,
  Egg,
  Flower2,
  Package,
} from "lucide-react";
import { useKitchen } from "../context/Kitchen";
import { categories, type Item, itemSchema } from "../types/kitchen";
import { ItemFields, newItem } from "../components/ItemFields";
import { daysLeft, expiryText } from "../utils/dates";
const icons = {
  Vegetables: Carrot,
  Fruits: Apple,
  Dairy: Milk,
  Grains: Wheat,
  Protein: Egg,
  Spices: Flower2,
  Others: Package,
};
export function Pantry({ soon }: { soon: boolean }) {
  const { state, set, notice } = useKitchen();
  const [search, query] = useState(""),
    [category, filter] = useState("All categories"),
    [scope, limit] = useState(soon ? "Due soon" : "All dates"),
    [edit, setEdit] = useState<Item | null>(null),
    [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (edit && !dialog.current?.open) dialog.current?.showModal();
  }, [edit]);
  const rows = state.pantry.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) &&
      (category === "All categories" || i.category === category) &&
      (scope === "All dates" ||
        (scope === "Expired"
          ? daysLeft(i.expiry) < 0
          : daysLeft(i.expiry) >= 0 && daysLeft(i.expiry) <= 3)),
  );
  function remove(i: Item) {
    if (confirm("Delete " + i.name + " from your pantry?"))
      set((s) => ({ ...s, pantry: s.pantry.filter((x) => x.id !== i.id) }));
  }
  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">
            <span /> INVENTORY
          </p>
          <h1>My pantry</h1>
          <p>Your ingredients, quantities and dates in one place.</p>
        </div>
        <button
          className="btn green"
          onClick={() => {
            setError("");
            setEdit(newItem());
          }}
        >
          <Plus />
          Add ingredient
        </button>
      </header>
      <div className="toolbar">
        <label className="search">
          <Search />
          <input
            aria-label="Search ingredients"
            placeholder="Search ingredients"
            value={search}
            onChange={(e) => query(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter category"
          value={category}
          onChange={(e) => filter(e.target.value)}
        >
          {["All categories", ...categories].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select
          aria-label="Filter expiry"
          value={scope}
          onChange={(e) => limit(e.target.value)}
        >
          {["All dates", "Due soon", "Expired"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <section className="panel pantry-list">
        {rows.map((i) => {
          const Icon = icons[i.category];
          return (
            <article key={i.id}>
              <div className="ingredient-icon">
                <Icon />
              </div>
              <div className="grow">
                <strong>{i.name}</strong>
                <small>{i.category}</small>
              </div>
              <span>
                {i.quantity} {i.unit}
              </span>
              <span
                title={i.expiry}
                className={
                  "pill " +
                  (daysLeft(i.expiry) < 0
                    ? "expired"
                    : daysLeft(i.expiry) <= 3
                      ? "warm"
                      : "")
                }
              >
                {expiryText(i.expiry)}
              </span>
              <div className="inline">
                <button
                  className="icon"
                  aria-label={"Edit " + i.name}
                  onClick={() => {
                    setError("");
                    setEdit(i);
                  }}
                >
                  <Pencil />
                </button>
                <button
                  className="icon"
                  aria-label={"Delete " + i.name}
                  onClick={() => remove(i)}
                >
                  <Trash2 />
                </button>
              </div>
            </article>
          );
        })}
        {!rows.length && (
          <div className="empty">
            <Package />
            No ingredients match. Add an ingredient or change your filters.
          </div>
        )}
      </section>
      {edit && (
        <dialog ref={dialog} onCancel={() => setEdit(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = itemSchema.safeParse(edit);
              if (!parsed.success) {
                setError("Enter a valid name, quantity, unit and date.");
                return;
              }
              set((s) => ({
                ...s,
                pantry: s.pantry.some((i) => i.id === edit.id)
                  ? s.pantry.map((i) => (i.id === edit.id ? parsed.data : i))
                  : [...s.pantry, parsed.data],
              }));
              setEdit(null);
              notice("Pantry updated.");
            }}
          >
            <h2>
              {state.pantry.some((i) => i.id === edit.id)
                ? "Edit ingredient"
                : "Add ingredient"}
            </h2>
            <ItemFields item={edit} onChange={setEdit} />
            {error && <p role="alert">{error}</p>}
            <div className="actions end">
              <button
                type="button"
                className="btn light"
                onClick={() => setEdit(null)}
              >
                Cancel
              </button>
              <button className="btn green">Save ingredient</button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
