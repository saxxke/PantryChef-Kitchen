import { z } from "zod";
export const categories = [
  "Vegetables",
  "Fruits",
  "Dairy",
  "Grains",
  "Protein",
  "Spices",
  "Others",
] as const;
export const cuisines = [
  "Any cuisine",
  "Indian",
  "Bengali",
  "Italian",
  "Chinese",
  "Continental",
] as const;
export const diets = [
  "Any diet",
  "Vegetarian",
  "Vegan",
  "Non-vegetarian",
  "Other",
] as const;
export const levels = ["Easy", "Medium", "Advanced"] as const;
const name = z.string().trim().min(1).max(100);
export const itemSchema = z.object({
  id: z.string().min(1),
  name,
  category: z.enum(categories),
  quantity: z.number().positive().max(100000),
  unit: name,
  expiry: z.union([z.literal(""), z.iso.date()]),
});
export type Item = z.infer<typeof itemSchema>;
export const preferences = z.object({
  pantry: z.array(itemSchema).max(250),
  extra: z.array(name).max(30),
  cuisine: z.enum(cuisines),
  diet: z.enum(diets),
  otherDiet: z.string().trim().max(160),
  minutes: z.number().int().min(5).max(240),
  servings: z.number().int().min(1).max(12),
  difficulty: z.enum(["Any difficulty", ...levels]),
  today: z.iso.date(),
});
export type Preferences = z.infer<typeof preferences>;
export const dishSchema = z.object({
  title: name,
  description: z.string().min(1),
  cuisine: name,
  diet: name,
  difficulty: z.enum(levels),
  prep: z.number().int().nonnegative(),
  cook: z.number().int().nonnegative(),
  servings: z.number().int().positive(),
  ingredients: z
    .array(z.object({ name, amount: z.string().min(1), missing: z.boolean() }))
    .min(1),
  steps: z.array(z.string().min(1)).min(1),
  nutrition: z.string().min(1),
  tip: z.string().min(1),
});
export const recipeSchema = dishSchema.extend({
  id: z.string(),
  source: z.enum(["Demo", "Gemini", "Kitchen collection"]),
  image: z.string().optional(),
});
export type Recipe = z.infer<typeof recipeSchema>;
export const scanSchema = z.object({
  ingredients: z
    .array(
      z.object({
        name,
        category: z.enum(categories),
        confidence: z.enum(["High", "Medium", "Low", "Unknown"]),
      }),
    )
    .max(60),
});
export type Detection = z.infer<typeof scanSchema>["ingredients"][number];
