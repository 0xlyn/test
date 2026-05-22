import { Router, type Router as ExpressRouter } from "express";
import {
  readObject,
  isStorageConfigured,
} from "../lib/storage.js";

const router: ExpressRouter = Router();

function extractPath(params: unknown): string | null {
  const p = (params as Record<string, string | string[]>)["path"];
  if (!p) return null;
  return Array.isArray(p) ? p.join("/") : p;
}

// Public object read
router.get("/public-objects/*path", async (req, res) => {
  const path = extractPath(req.params);
  if (!path || !isStorageConfigured()) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  try {
    const data = await readObject(path);
    res.set("Cache-Control", "public, max-age=86400");
    res.send(data);
  } catch {
    res.status(404).json({ error: "Not found" });
  }
});

// Object read (also public for avatars)
router.get("/objects/*path", async (req, res) => {
  const path = extractPath(req.params);
  if (!path || !isStorageConfigured()) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  try {
    const data = await readObject(path);
    res.send(data);
  } catch {
    res.status(404).json({ error: "Not found" });
  }
});

export { router as storageRouter };
