import { categories, type Item } from "../types/kitchen";
export const newItem = (): Item => ({
  id: crypto.randomUUID(),
  name: "",
  category: "Vegetables",
  quantity: 1,
  unit: "piece",
  expiry: "",
});
export function ItemFields({
  item,
  onChange,
}: {
  item: Item;
  onChange: (i: Item) => void;
}) {
  const field = (key: keyof Item, value: string | number) =>
    onChange({ ...item, [key]: value });
  return (
    <div className="form-grid">
      <label>
        Ingredient name
        <input
          required
          maxLength={100}
          value={item.name}
          onChange={(e) => field("name", e.target.value)}
        />
      </label>
      <label>
        Category
        <select
          value={item.category}
          onChange={(e) => field("category", e.target.value)}
        >
          {categories.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        Quantity
        <input
          type="number"
          min="0.001"
          max="100000"
          step="any"
          required
          value={item.quantity || ""}
          onChange={(e) => field("quantity", Number(e.target.value))}
        />
      </label>
      <label>
        Unit
        <input
          required
          maxLength={100}
          value={item.unit}
          onChange={(e) => field("unit", e.target.value)}
        />
      </label>
      <label>
        Expiry date (optional)
        <input
          type="date"
          value={item.expiry}
          onChange={(e) => field("expiry", e.target.value)}
        />
      </label>
    </div>
  );
}
