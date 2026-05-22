import { Router, type Router as ExpressRouter } from "express";
import { db } from "../db/index.js";
import {
  ambassadors,
  posts,
  officialPosts,
  featureReleases,
  communityChannels,
  submittedPosts,
  leaderboardSettings,
  utmLinks,
  utmDaily,
} from "../db/schema.js";
import { eq } from "drizzle-orm";
import { adminAuth } from "../lib/auth.js";
import {
  generatePresignedUploadUrl,
  getPublicUrl,
  isStorageConfigured,
} from "../lib/storage.js";
import { runSyncAndStore, getLastSyncResult } from "../lib/windsor.js";
import {
  createAmbassadorSchema,
  updateAmbassadorSchema,
  setEngagementOverrideSchema,
  createPostSchema,
  updatePostSchema,
  createOfficialPostSchema,
  createFeatureReleaseSchema,
  createCommunityChannelSchema,
  updateLeaderboardSettingsSchema,
  adminLoginSchema,
  presignedUrlRequestSchema,
} from "@workspace/api-zod";
import crypto from "crypto";

const router: ExpressRouter = Router();

// Login
router.post("/login", (req, res) => {
  const parsed = adminLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || parsed.data.password !== adminPassword) {
    res.status(401).json({ error: "Invalid password" });
    return;
  }
  res.json({ ok: true });
});

// All routes below require auth
router.use(adminAuth);

// --- Ambassadors ---
router.get("/ambassadors", async (_req, res) => {
  const rows = await db.select().from(ambassadors);
  res.json(rows);
});

router.post("/ambassadors", async (req, res) => {
  const parsed = createAmbassadorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const [row] = await db
    .insert(ambassadors)
    .values({
      ...data,
      joinedAt: data.joinedAt ? new Date(data.joinedAt) : new Date(),
    })
    .returning();
  res.status(201).json(row);
});

router.put("/ambassadors/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  const parsed = updateAmbassadorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const updateData: Record<string, unknown> = { ...data };
  if (data.joinedAt) {
    updateData.joinedAt = new Date(data.joinedAt);
  }
  // Never touch manualEngagementOverride here
  delete updateData.manualEngagementOverride;

  const [row] = await db
    .update(ambassadors)
    .set(updateData)
    .where(eq(ambassadors.id, id))
    .returning();

  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(row);
});

router.delete("/ambassadors/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  await db.delete(ambassadors).where(eq(ambassadors.id, id));
  res.json({ ok: true });
});

// Engagement override (dedicated endpoint)
router.patch("/ambassadors/:id/engagement-override", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  const parsed = setEngagementOverrideSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const [row] = await db
    .update(ambassadors)
    .set({ manualEngagementOverride: parsed.data.manualEngagementOverride })
    .where(eq(ambassadors.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(row);
});

// --- Posts ---
router.get("/posts", async (_req, res) => {
  const rows = await db.select().from(posts);
  res.json(rows);
});

router.post("/posts", async (req, res) => {
  const parsed = createPostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const [row] = await db
    .insert(posts)
    .values({
      ...data,
      postedAt: data.postedAt ? new Date(data.postedAt) : new Date(),
    })
    .returning();
  res.status(201).json(row);
});

router.put("/posts/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  const parsed = updatePostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const updateData: Record<string, unknown> = { ...data };
  if (data.postedAt) updateData.postedAt = new Date(data.postedAt);
  const [row] = await db
    .update(posts)
    .set(updateData)
    .where(eq(posts.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(row);
});

router.delete("/posts/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  await db.delete(posts).where(eq(posts.id, id));
  res.json({ ok: true });
});

router.delete("/posts", async (_req, res) => {
  await db.delete(posts);
  res.json({ ok: true });
});

// Fetch tweet via oEmbed
router.get("/posts/fetch-tweet", async (req, res) => {
  const { url } = req.query;
  if (!url || typeof url !== "string") {
    res.status(400).json({ error: "url query param required" });
    return;
  }

  try {
    const oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&omit_script=true`;
    const response = await fetch(oembedUrl);
    if (!response.ok) {
      res.status(response.status).json({ error: "Failed to fetch tweet" });
      return;
    }
    const data = (await response.json()) as {
      html: string;
      author_name?: string;
      author_url?: string;
    };

    const htmlText = data.html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

    let authorHandle: string | null = null;
    if (data.author_url) {
      const match = data.author_url.match(/twitter\.com\/([^/?]+)/);
      if (match) authorHandle = match[1] ?? null;
    }

    res.json({
      content: htmlText,
      authorHandle,
      authorName: data.author_name ?? null,
    });
  } catch {
    res.status(500).json({ error: "Failed to fetch tweet" });
  }
});

// --- Official posts ---
router.get("/official-posts", async (_req, res) => {
  const rows = await db.select().from(officialPosts);
  res.json(rows);
});

router.post("/official-posts", async (req, res) => {
  const parsed = createOfficialPostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const [row] = await db
    .insert(officialPosts)
    .values({
      ...data,
      postedAt: data.postedAt ? new Date(data.postedAt) : new Date(),
    })
    .returning();
  res.status(201).json(row);
});

router.put("/official-posts/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  const parsed = createOfficialPostSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const updateData: Record<string, unknown> = { ...data };
  if (data.postedAt) updateData.postedAt = new Date(data.postedAt);
  const [row] = await db
    .update(officialPosts)
    .set(updateData)
    .where(eq(officialPosts.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(row);
});

router.delete("/official-posts/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  await db.delete(officialPosts).where(eq(officialPosts.id, id));
  res.json({ ok: true });
});

// --- Feature releases ---
router.get("/features", async (_req, res) => {
  const rows = await db.select().from(featureReleases);
  res.json(rows);
});

router.post("/features", async (req, res) => {
  const parsed = createFeatureReleaseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const [row] = await db
    .insert(featureReleases)
    .values({
      ...data,
      releasedAt: data.releasedAt ? new Date(data.releasedAt) : new Date(),
    })
    .returning();
  res.status(201).json(row);
});

router.put("/features/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  const parsed = createFeatureReleaseSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const updateData: Record<string, unknown> = { ...data };
  if (data.releasedAt) updateData.releasedAt = new Date(data.releasedAt);
  const [row] = await db
    .update(featureReleases)
    .set(updateData)
    .where(eq(featureReleases.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(row);
});

router.delete("/features/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  await db.delete(featureReleases).where(eq(featureReleases.id, id));
  res.json({ ok: true });
});

// --- Community channels ---
router.get("/community-channels", async (_req, res) => {
  const rows = await db.select().from(communityChannels);
  res.json(rows);
});

router.post("/community-channels", async (req, res) => {
  const parsed = createCommunityChannelSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const [row] = await db
    .insert(communityChannels)
    .values(parsed.data)
    .returning();
  res.status(201).json(row);
});

router.put("/community-channels/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  const parsed = createCommunityChannelSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const [row] = await db
    .update(communityChannels)
    .set(parsed.data)
    .where(eq(communityChannels.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(row);
});

router.delete("/community-channels/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  await db.delete(communityChannels).where(eq(communityChannels.id, id));
  res.json({ ok: true });
});

// --- Submitted posts ---
router.get("/submitted-posts", async (_req, res) => {
  const rows = await db.select().from(submittedPosts);
  res.json(rows);
});

router.patch("/submitted-posts/:id/status", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  const { status } = req.body as { status: "approved" | "rejected" };
  if (!["approved", "rejected"].includes(status)) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }
  const [row] = await db
    .update(submittedPosts)
    .set({ status })
    .where(eq(submittedPosts.id, id))
    .returning();
  res.json(row);
});

// --- Leaderboard settings ---
router.get("/leaderboard-settings", async (_req, res) => {
  const [settings] = await db.select().from(leaderboardSettings).limit(1);
  res.json(settings ?? { id: 1, visible: true, displaySize: 10 });
});

router.put("/leaderboard-settings", async (req, res) => {
  const parsed = updateLeaderboardSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await db.select().from(leaderboardSettings).limit(1);
  if (existing.length === 0) {
    const [row] = await db
      .insert(leaderboardSettings)
      .values({ visible: true, displaySize: 10, ...parsed.data })
      .returning();
    res.json(row);
  } else {
    const [row] = await db
      .update(leaderboardSettings)
      .set(parsed.data)
      .where(eq(leaderboardSettings.id, existing[0]!.id))
      .returning();
    res.json(row);
  }
});

// --- UTM ---
router.get("/utm", async (_req, res) => {
  const links = await db.select().from(utmLinks);
  const daily = await db.select().from(utmDaily);
  const { lastSyncedAt, lastUnmatched } = getLastSyncResult();
  res.json({ links, daily, lastSyncedAt, unmatched: lastUnmatched });
});

router.get("/utm/config", async (_req, res) => {
  const { lastSyncedAt } = getLastSyncResult();
  res.json({
    connected: !!process.env.WINDSOR_AI_API_KEY,
    lastSyncedAt,
    apiKeyConfigured: !!process.env.WINDSOR_AI_API_KEY,
  });
});

router.post("/utm/sync", async (_req, res) => {
  const result = await runSyncAndStore();
  res.json(result);
});

// --- Storage ---
router.post("/storage/uploads/request-url", async (req, res) => {
  const parsed = presignedUrlRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  if (!isStorageConfigured()) {
    res.status(503).json({ error: "Storage not configured" });
    return;
  }

  const ext = parsed.data.filename.split(".").pop() ?? "bin";
  const objectPath = `avatars/${crypto.randomUUID()}.${ext}`;
  const uploadUrl = await generatePresignedUploadUrl(
    objectPath,
    parsed.data.contentType
  );
  const publicUrl = await getPublicUrl(objectPath);

  res.json({ uploadUrl, objectPath, publicUrl });
});

router.post("/storage", async (req, res) => {
  const { path: objectPath } = req.body as { path: string };
  if (!objectPath) {
    res.status(400).json({ error: "path required" });
    return;
  }
  const publicUrl = await getPublicUrl(objectPath);
  res.json({ publicUrl });
});

export { router as adminRouter };
