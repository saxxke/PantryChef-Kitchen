import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { openStorage } from "../server/services/storage.ts";
test("SQLite persists kitchens across restart and rejects stale writes", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pantrychef-"));
  const filename = path.join(dir, "test.sqlite");
  const state = { pantry: [], saved: [], history: [], pins: [] };
  let db = openStorage(filename);
  try {
    assert.equal(db.read("first").state, null);
    assert.equal(db.write("first", 0, state), true);
    assert.equal(db.write("first", 0, state), false);
    assert.equal(db.read("other").state, null);
    db.close();
    db = openStorage(filename);
    assert.deepEqual(db.read("first"), { revision: 1, state });
    assert.equal(db.write("first", 1, state), true);
    assert.equal(db.write("first", 1, state), false);
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
