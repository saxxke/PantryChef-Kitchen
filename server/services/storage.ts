import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { KitchenState } from "../../src/types/state.ts";
export function openStorage(
  filename = process.env.PANTRYCHEF_DB ||
    path.resolve("data/pantrychef.sqlite"),
) {
  if (filename !== ":memory:")
    mkdirSync(path.dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS kitchens (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, state TEXT NOT NULL)",
  );
  return {
    read(id: string) {
      const row = db
        .prepare("SELECT revision,state FROM kitchens WHERE id=?")
        .get(id);
      return row
        ? {
            revision: Number(row.revision),
            state: JSON.parse(String(row.state)),
          }
        : { revision: 0, state: null };
    },
    write(id: string, revision: number, state: KitchenState) {
      const result =
        revision === 0
          ? db
              .prepare(
                "INSERT OR IGNORE INTO kitchens(id,revision,state) VALUES (?,1,?)",
              )
              .run(id, JSON.stringify(state))
          : db
              .prepare(
                "UPDATE kitchens SET revision=revision+1,state=? WHERE id=? AND revision=?",
              )
              .run(JSON.stringify(state), id, revision);
      return Number(result.changes) === 1;
    },
    close() {
      db.close();
    },
  };
}
