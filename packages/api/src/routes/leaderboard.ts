import { Router, type Router as ExpressRouter } from "express";
import { db } from "../db/index.js";
import { ambassadors, posts, leaderboardSettings } from "../db/schema.js";
import { computeEngagement } from "../lib/engagement.js";

const router: ExpressRouter = Router();

router.get("/", async (_req, res) => {
  const settings = await db.select().from(leaderboardSettings).limit(1);
  const cfg = settings[0] ?? { visible: true, displaySize: 10 };

  if (!cfg.visible) {
    res.json([]);
    return;
  }

  const allAmbassadors = await db.select().from(ambassadors);
  const allPosts = await db.select().from(posts);

  const scored = allAmbassadors.map((a) => {
    const ambPosts = allPosts.filter((p) => p.ambassadorId === a.id);
    const computed = ambPosts.reduce((s, p) => s + computeEngagement(p), 0);
    const totalEngagement = a.manualEngagementOverride ?? computed;
    return { totalEngagement, postsCount: ambPosts.length };
  });

  scored.sort((a, b) => b.totalEngagement - a.totalEngagement);

  const rows = scored.slice(0, cfg.displaySize).map((s, i) => ({
    rank: i + 1,
    totalEngagement: s.totalEngagement,
    postsCount: s.postsCount,
  }));

  res.json(rows);
});

export { router as leaderboardRouter };
