import express, { Router } from "express";
import { recipeSchema } from "../../src/types/kitchen.ts";
import { recipeImage, imageDirectory } from "../services/recipeImages.ts";
import { illustrativePhoto } from "../../src/utils/recipePhoto.ts";
export const images = Router();
images.post(
  "/recipes/image",
  express.json({ limit: "128kb" }),
  async (req, res) => {
    const recipe = recipeSchema.parse(req.body);
    try {
      res.json({ image: await recipeImage(recipe) });
    } catch {
      res.json({ image: illustrativePhoto(recipe) });
    }
  },
);
images.get("/recipe-images/:filename", (req, res, next) => {
  if (!/^[a-f0-9]{64}\.(png|jpeg|webp)$/.test(req.params.filename)) {
    res.status(404).end();
    return;
  }
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  res.sendFile(req.params.filename, { root: imageDirectory }, (error) => {
    if (error) next(error);
  });
});
