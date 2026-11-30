import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  kitchenSchema as schema,
  type KitchenState as State,
} from "../types/state";
import { loadKitchen, storeKitchen } from "../services/storage";
import { type Item, type Recipe } from "../types/kitchen";
import { health } from "../services/api";
import { seed } from "../data/seed";
const blank = (): State => ({ pantry: [], saved: [], history: [], pins: [] });
const key = "pantrychef.kitchen.v1";
type Kitchen = {
  recipeDraft: Item[];
  setRecipeDraft: Dispatch<SetStateAction<Item[]>>;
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
  const [recipeDraft, setRecipeDraft] = useState<Item[]>([]);
  const [state, set] = useState<State>(blank),
    [ready, initialized] = useState(false),
    [mode, setMode] = useState("Connecting"),
    [message, notice] = useState(""),
    [diskError, setDiskError] = useState(false);
  const revision = useRef<number | null>(null),
    queue = useRef(Promise.resolve()),
    synced = useRef<State | null>(null);
  const [syncError, setSyncError] = useState("");
  const [retry, retrySave] = useState(0);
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
      try {
        const snapshot = await loadKitchen();
        if (snapshot.state) {
          next = snapshot.state;
          revision.current = snapshot.revision;
        } else {
          revision.current = await storeKitchen(next, 0);
        }
        synced.current = next;
      } catch (e) {
        setSyncError((e as Error).message);
      }
      if (!current) return;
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
    if (!ready || synced.current === state) return;
    queue.current = queue.current.then(async () => {
      try {
        if (revision.current === null) {
          const snapshot = await loadKitchen();
          if (snapshot.state)
            throw Error(
              "Kitchen already exists on the server. Reload to load its latest version.",
            );
          revision.current = 0;
        }
        revision.current = await storeKitchen(state, revision.current);
        synced.current = state;
        setSyncError("");
      } catch (e) {
        setSyncError((e as Error).message);
      }
    });
  }, [state, ready, retry]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => notice(""), 3500);
    return () => clearTimeout(t);
  }, [message]);
  function save(r: Recipe) {
    set((s) =>
      s.saved.some((x) => x.id === r.id)
        ? s
        : {
            ...s,
            saved: [
              {
                ...r,
                image: r.image || s.history.find((x) => x.id === r.id)?.image,
              },
              ...s.saved,
            ],
          },
    );
    notice("Recipe saved to your collection.");
  }
  function pin(r: Recipe) {
    set((s) => ({
      ...s,
      saved: s.saved.some((x) => x.id === r.id)
        ? s.saved
        : [
            {
              ...r,
              image: r.image || s.history.find((x) => x.id === r.id)?.image,
            },
            ...s.saved,
          ],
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
    <Context.Provider
      value={{
        state,
        set,
        mode,
        notice,
        save,
        pin,
        reset,
        recipeDraft,
        setRecipeDraft,
      }}
    >
      {ready ? (
        children
      ) : (
        <main className="initial">
          <div className="skeleton" />
          Opening your kitchen…
        </main>
      )}
      {syncError && (
        <div role="alert" className="sync-status">
          {syncError}{" "}
          <button className="text-link" onClick={() => retrySave((n) => n + 1)}>
            Retry database save
          </button>
        </div>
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
