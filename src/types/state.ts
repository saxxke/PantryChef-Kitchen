import { z } from "zod";
import { itemSchema, recipeSchema } from "./kitchen.ts";
export const kitchenSchema = z.object({
  pantry: z.array(itemSchema).max(1000),
  saved: z.array(recipeSchema).max(1000),
  history: z.array(recipeSchema).max(100),
  pins: z.array(z.string()).max(1000),
});
export type KitchenState = z.infer<typeof kitchenSchema>;
export const snapshotSchema = z.object({
  revision: z.number().int().nonnegative(),
  state: kitchenSchema.nullable(),
});
