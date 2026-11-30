import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import { z } from "zod";
import { itemSchema, recipeSchema, type Recipe } from "../types/kitchen";
import { health } from "../services/api";
import { seed } from "../data/seed";
const schema = z.object({
  pantry: z.array(itemSchema),
  saved: z.array(recipeSchema),
  history: z.array(recipeSchema),
  pins: z.array(z.string()),
});
type State = z.infer<typeof schema>;
const blank = (): State => ({ pantry: [], saved: [], history: [], pins: [] });
const key = "pantrychef.kitchen.v1";
type Kitchen = {
  state: State;
  set: Dispatch<SetStateAction<State>>;
  mode: string;
  notice: (s: string) => void;
  save: (r: Recipe) => void;
  pin: (r: Recipe) => void;
  reset: () => void;
};
const Context = createContext<Kitchen | null>(null);
export function KitchenProvider({ children }: { children: ReactNode }) {
  const [state, set] = useState<State>(blank),
    [ready, initialized] = useState(false),
    [mode, setMode] = useState("Connecting"),
    [message, notice] = useState(""),
    [diskError, setDiskError] = useState(false);
  useEffect(() => {
    let current = true;
    async function init() {
      let m = "Offline";
      try {
        m = (await health()).mode;
      } catch {}
      if (!current) return;
      let next = blank();
      try {
        const raw = localStorage.getItem(key);
        if (raw) next = schema.parse(JSON.parse(raw));
        else if (m === "Demo") next.pantry = seed();
      } catch {
        notice("Stored kitchen data could not be read.");
      }
      set(next);
      setMode(m);
      initialized(true);
    }
    init();
    return () => {
      current = false;
    };
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(key, JSON.stringify(state));
        setDiskError(false);
      } catch {
        setDiskError(true);
      }
  }, [state, ready]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => notice(""), 3500);
    return () => clearTimeout(t);
  }, [message]);
  function save(r: Recipe) {
    set((s) =>
      s.saved.some((x) => x.id === r.id) ? s : { ...s, saved: [r, ...s.saved] },
    );
    notice("Recipe saved to your collection.");
  }
  function pin(r: Recipe) {
    set((s) => ({
      ...s,
      saved: s.saved.some((x) => x.id === r.id) ? s.saved : [r, ...s.saved],
      pins: s.pins.includes(r.id)
        ? s.pins.filter((x) => x !== r.id)
        : [r.id, ...s.pins],
    }));
  }
  function reset() {
    if (
      mode === "Demo" &&
      confirm(
        "Reset the demo kitchen? This replaces your pantry, saved recipes and history.",
      )
    ) {
      set({ ...blank(), pantry: seed() });
      location.hash = "/";
      notice("Demo kitchen reset.");
    }
  }
  return (
    <Context.Provider value={{ state, set, mode, notice, save, pin, reset }}>
      {ready ? (
        children
      ) : (
        <main className="initial">
          <div className="skeleton" />
          Opening your kitchen…
        </main>
      )}
      {diskError && (
        <div role="alert" className="toast">
          Storage is full or unavailable. Changes last for this session.
        </div>
      )}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </Context.Provider>
  );
}
export function useKitchen() {
  const c = useContext(Context);
  if (!c) throw Error("Kitchen provider required");
  return c;
}
