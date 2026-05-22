import express, { type Express } from "express";
import { pinoHttp } from "pino-http";
import { logger } from "./lib/logger.js";
import { ambassadorsRouter } from "./routes/ambassadors.js";
import { postsRouter } from "./routes/posts.js";
import { leaderboardRouter } from "./routes/leaderboard.js";
import { summaryRouter } from "./routes/summary.js";
import { storageRouter } from "./routes/storage.js";
import { adminRouter } from "./routes/admin.js";
import { startDailySync } from "./lib/windsor.js";
import { db } from "./db/index.js";
import { leaderboardSettings } from "./db/schema.js";

const app: Express = express();

app.use(pinoHttp({ logger }));
app.use(express.json());

// Public routes
app.use("/api/ambassadors", ambassadorsRouter);
app.use("/api/posts", postsRouter);
app.use("/api/official-posts", async (_req, res) => {
  const { officialPosts } = await import("./db/schema.js");
  const rows = await db.select().from(officialPosts);
  res.json(rows);
});
app.use("/api/community-channels", async (_req, res) => {
  const { communityChannels } = await import("./db/schema.js");
  const rows = await db.select().from(communityChannels);
  res.json(rows);
});
app.use("/api/features", async (_req, res) => {
  const { featureReleases } = await import("./db/schema.js");
  const rows = await db.select().from(featureReleases);
  res.json(rows);
});
app.use("/api/submitted-posts", async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  const { submittedPosts } = await import("./db/schema.js");
  const { createSubmittedPostSchema } = await import("@workspace/api-zod");
  const parsed = createSubmittedPostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const [row] = await db.insert(submittedPosts).values(parsed.data).returning();
  res.status(201).json(row);
});
app.use("/api/leaderboard", leaderboardRouter);
app.use("/api/summary", summaryRouter);
app.use("/api/storage", storageRouter);

// Admin routes
app.use("/api/admin", adminRouter);

const PORT = parseInt(process.env.PORT ?? "3001");

async function initDb() {
  // Ensure leaderboard settings row exists
  try {
    const existing = await db.select().from(leaderboardSettings).limit(1);
    if (existing.length === 0) {
      await db.insert(leaderboardSettings).values({ visible: true, displaySize: 10 });
    }
  } catch {
    // DB might not be ready yet, that's ok
  }
}

app.listen(PORT, async () => {
  logger.info({ port: PORT }, "Server started");
  await initDb();
  startDailySync();
});

export default app;
