import "dotenv/config";
import express from "express";
import path from "node:path";
import { existsSync } from "node:fs";
import { api } from "./routes/api.ts";
import { errors } from "./middleware/errors.ts";
import { openStorage } from "./services/storage.ts";
import { storageRoutes } from "./routes/storage.ts";
import { images } from "./routes/images.ts";
const storage = openStorage();
const app = express();
app.disable("x-powered-by");
app.use("/api/kitchen", storageRoutes(storage));
app.use("/api", images);
app.use("/api", api);
app.use("/api", (_req, res) =>
  res.status(404).json({ error: "Unknown endpoint." }),
);
const dist = path.resolve("dist");
if (existsSync(path.join(dist, "index.html"))) {
  app.use(express.static(dist));
  app.get("/{*path}", (_req, res) =>
    res.sendFile(path.join(dist, "index.html")),
  );
}
app.use(errors);
const port = Number(process.env.PORT || 3001);
const server = app.listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log("PantryChef API on port " + port),
);
server.requestTimeout = 60000;
server.headersTimeout = 15000;
