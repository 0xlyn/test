import { Router, type Router as ExpressRouter } from "express";
import { db } from "../db/index.js";
import { ambassadors, posts } from "../db/schema.js";
import { computeEngagement } from "../lib/engagement.js";

const router: ExpressRouter = Router();

router.get("/", async (_req, res) => {
  const allAmbassadors = await db.select().from(ambassadors);
  const allPosts = await db.select().from(posts);

  const totalAmbassadors = allAmbassadors.length;
  const totalPosts = allPosts.length;

  let totalEngagement = 0;
  for (const amb of allAmbassadors) {
    const ambPosts = allPosts.filter((p) => p.ambassadorId === amb.id);
    const computed = ambPosts.reduce((s, p) => s + computeEngagement(p), 0);
    totalEngagement += amb.manualEngagementOverride ?? computed;
  }

  const totalReach = allAmbassadors.reduce(
    (s, a) => s + (a.followers ?? 0),
    0
  );

  res.json({ totalAmbassadors, totalEngagement, totalReach, totalPosts });
});

export { router as summaryRouter };
