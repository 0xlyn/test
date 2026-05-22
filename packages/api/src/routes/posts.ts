import { Router, type Router as ExpressRouter } from "express";
import { db } from "../db/index.js";
import {
  posts,
  officialPosts,
  communityChannels,
  featureReleases,
  submittedPosts,
} from "../db/schema.js";
import { eq, and } from "drizzle-orm";
import { createSubmittedPostSchema } from "@workspace/api-zod";

const router: ExpressRouter = Router();

// Posts
router.get("/", async (req, res) => {
  const { platform, ambassadorId } = req.query;
  let query = db.select().from(posts).$dynamic();

  const conditions = [];
  if (platform && typeof platform === "string") {
    conditions.push(eq(posts.platform, platform as "twitter" | "instagram" | "youtube" | "tiktok"));
  }
  if (ambassadorId && typeof ambassadorId === "string") {
    conditions.push(eq(posts.ambassadorId, parseInt(ambassadorId)));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const result = await query;
  res.json(result);
});

// Official posts
router.get("/official", async (_req, res) => {
  const result = await db.select().from(officialPosts);
  res.json(result);
});

// Community channels
router.get("/community-channels", async (_req, res) => {
  const result = await db.select().from(communityChannels);
  res.json(result);
});

// Feature releases
router.get("/features", async (_req, res) => {
  const result = await db.select().from(featureReleases);
  res.json(result);
});

// Submit a post (public)
router.post("/submitted", async (req, res) => {
  const parsed = createSubmittedPostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const [row] = await db
    .insert(submittedPosts)
    .values(parsed.data)
    .returning();
  res.status(201).json(row);
});

export { router as postsRouter };
