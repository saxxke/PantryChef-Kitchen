import { useEffect, useRef, useState } from "react";
import { ScanLine, Upload, Camera, X, Check, Sparkles } from "lucide-react";
import { scan } from "../services/api";
import { useKitchen } from "../context/Kitchen";
import { ItemFields, newItem } from "../components/ItemFields";
import { itemSchema, type Item } from "../types/kitchen";
import { go } from "../hooks/useRoute";
export function Scanner({
  onConfirm,
}: {
  onConfirm?: (items: Item[]) => void;
}) {
  const { mode, set, notice, setRecipeDraft } = useKitchen();
  const [file, choose] = useState<File | null>(null),
    [url, preview] = useState(""),
    [busy, loading] = useState(false),
    [error, fail] = useState(""),
    [over, drag] = useState(false),
    [source, result] = useState(""),
    [rows, update] = useState<(Item & { confidence: string })[]>([]);
  const input = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!file) {
      preview("");
      return;
    }
    const u = URL.createObjectURL(file);
    preview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  function accept(f?: File) {
    if (!f || busy) return;
    fail("");
    choose(null);
    result("");
    update([]);
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(f.type) ||
      f.size > 5242880 ||
      !f.size
    ) {
      fail("Choose a JPEG, PNG or WebP image up to 5 MB.");
      return;
    }
    choose(f);
  }
  async function run() {
    if (!file) return;
    loading(true);
    fail("");
    try {
      const r = await scan(file);
      result(r.source);
      update(r.ingredients.map((i) => ({ ...newItem(), ...i })));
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
            <span /> INGREDIENT RECOGNITION
          </p>
          {onConfirm ? (
            <h2>Scan ingredients for this recipe</h2>
          ) : (
            <h1>Fridge scanner</h1>
          )}
          <p>Photograph your ingredients, then review the detected foods.</p>
        </div>
      </header>
      {mode === "Demo" && (
        <p className="mode-note">
          Demo Mode · Upload a photo to try a predefined sample scan.
        </p>
      )}
      <section
        className={"dropzone " + (over ? "drag" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          drag(true);
        }}
        onDragLeave={() => drag(false)}
        onDrop={(e) => {
          e.preventDefault();
          drag(false);
          accept(e.dataTransfer.files[0]);
        }}
      >
        {url ? (
          <img src={url} alt="Selected ingredient photograph" />
        ) : (
          <Upload size={35} />
        )}
        <h2>{file ? file.name : "Drop a kitchen photo here"}</h2>
        <p>JPEG, PNG or WebP · Up to 5 MB</p>
        <div className="actions">
          <button
            className="btn light"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            <Upload />
            Choose photo
          </button>
          <button
            disabled={busy}
            className="btn light"
            onClick={() => camera.current?.click()}
          >
            <Camera />
            Use camera
          </button>
        </div>
        <input
          ref={input}
          aria-label="Upload image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => {
            accept(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={camera}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          hidden
          onChange={(e) => {
            accept(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </section>
      {file && (
        <button className="btn green top" disabled={busy} onClick={run}>
          <ScanLine />
          {busy
            ? "Scanning…"
            : mode === "Demo"
              ? "Run sample scan"
              : "Scan ingredients"}
        </button>
      )}
      {busy && <div className="skeleton" aria-label="Scanning" />}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {source && !busy && (
        <form
          className="panel top"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = itemSchema.array().safeParse(rows);
            if (!parsed.success) {
              fail("Check the ingredient names, quantities and units.");
              return;
            }
            const submitter = (e.nativeEvent as SubmitEvent).submitter;
            if (
              !onConfirm &&
              submitter instanceof HTMLButtonElement &&
              submitter.value === "recipes"
            ) {
              setRecipeDraft(parsed.data);
              go("/generate");
              return;
            }
            if (onConfirm) {
              onConfirm(parsed.data);
              return;
            }
            set((s) => ({ ...s, pantry: [...s.pantry, ...parsed.data] }));
            notice("Ingredients added to your pantry.");
            go("/pantry");
          }}
        >
          <p className="eyebrow">
            {source === "Demo" ? "DEMO SAMPLE" : "GEMINI SCAN"}
          </p>
          <h2>Review ingredients</h2>
          <p>
            Confirm the names and enter quantities and dates yourself. Each row
            starts at one piece.
          </p>
          {!rows.length && <p>No ingredients to add. Try another photo.</p>}
          {rows.map((i, k) => (
            <fieldset key={i.id}>
              <legend>Ingredient {k + 1}</legend>
              <div className="section-head">
                <small>
                  {i.confidence === "Unknown"
                    ? "Confidence unavailable"
                    : i.confidence + " recognition confidence"}
                </small>
                <button
                  type="button"
                  className="icon"
                  aria-label={"Remove " + i.name}
                  onClick={() => update(rows.filter((x) => x.id !== i.id))}
                >
                  <X />
                </button>
              </div>
              <ItemFields
                item={i}
                onChange={(v) =>
                  update(rows.map((x) => (x.id === i.id ? { ...x, ...v } : x)))
                }
              />
            </fieldset>
          ))}
          <div className="actions">
            {!onConfirm && (
              <button
                className="btn green"
                type="submit"
                name="action"
                value="recipes"
                disabled={!rows.length}
              >
                <Sparkles />
                Find recipes with these ingredients
              </button>
            )}
            <button
              type="submit"
              className={onConfirm ? "btn green" : "btn light"}
              disabled={!rows.length}
            >
              <Check />
              {onConfirm
                ? "Use these ingredients"
                : "Confirm and add to pantry"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
