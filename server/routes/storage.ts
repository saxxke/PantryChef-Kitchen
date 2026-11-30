import express, { Router } from "express";
import { z } from "zod";
import { kitchenSchema } from "../../src/types/state.ts";
import { openStorage } from "../services/storage.ts";
export function storageRoutes(storage: ReturnType<typeof openStorage>) {
  const router = Router();
  router.use((req, _res, next) => {
    z.uuid().parse(req.get("x-kitchen-id"));
    next();
  });
  router.get("/", (req, res) =>
    res.json(storage.read(req.get("x-kitchen-id")!)),
  );
  router.put("/", express.json({ limit: "5mb" }), (req, res) => {
    const input = z
      .object({
        revision: z.number().int().nonnegative(),
        state: kitchenSchema,
      })
      .parse(req.body);
    const id = req.get("x-kitchen-id")!;
    if (!storage.write(id, input.revision, input.state)) {
      res
        .status(409)
        .json({
          error:
            "Kitchen changed in another tab. Reload to load its latest changes. Your local backup remains available.",
        });
      return;
    }
    res.json({ revision: input.revision + 1 });
  });
  return router;
}
