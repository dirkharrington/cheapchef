import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import express from "express";
import { bogosRouter } from "./routes/bogos.js";
import { menuRouter } from "./routes/menu.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST_DIR = path.resolve(__dirname, "../dist/client");

export function createApp() {
  const app = express();

  app.use(express.json({ limit: "1mb" }));

  app.use("/api/bogos", bogosRouter);
  app.use("/api", menuRouter);

  const clientIndexPath = path.join(CLIENT_DIST_DIR, "index.html");
  if (fs.existsSync(clientIndexPath)) {
    app.use(
      express.static(CLIENT_DIST_DIR, {
        setHeaders(res, filePath) {
          if (filePath.endsWith(`${path.sep}sw.js`)) {
            res.setHeader("Cache-Control", "no-cache");
          } else if (filePath.endsWith(".webmanifest")) {
            res.setHeader("Content-Type", "application/manifest+json");
          }
        }
      })
    );
    app.use((req, res, next) => {
      if (req.method === "GET" && !req.path.startsWith("/api")) {
        res.sendFile(clientIndexPath);
        return;
      }
      next();
    });
  }

  return app;
}

const isMainModule =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainModule) {
  const port = Number(process.env.PORT) || 3001;
  const app = createApp();
  app.listen(port, () => {
    console.log(`CheapChef API listening on http://localhost:${port}`);
  });
}
