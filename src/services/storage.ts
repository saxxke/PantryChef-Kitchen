import { z } from "zod";
import { snapshotSchema, type KitchenState } from "../types/state";
let volatileId = crypto.randomUUID();
export function kitchenId() {
  try {
    const stored = localStorage.getItem("pantrychef.kitchen.id");
    if (stored && z.uuid().safeParse(stored).success) return stored;
    localStorage.setItem("pantrychef.kitchen.id", volatileId);
  } catch {}
  return volatileId;
}
export async function loadKitchen() {
  const res = await fetch("/api/kitchen", {
    headers: { "X-Kitchen-Id": kitchenId() },
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw Error("Kitchen storage is unavailable.");
  return snapshotSchema.parse(await res.json());
}
export async function storeKitchen(state: KitchenState, revision: number) {
  const res = await fetch("/api/kitchen", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "X-Kitchen-Id": kitchenId(),
    },
    body: JSON.stringify({ state, revision }),
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) {
    if (res.status === 409)
      throw Error(
        "Kitchen changed in another tab. Reload to get the latest version.",
      );
    throw Error(
      "Database save failed. Your browser backup is retained. Retry when the server is available.",
    );
  }
  return z
    .object({ revision: z.number().int().positive() })
    .parse(await res.json()).revision;
}
