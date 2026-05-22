import { Router, type Router as ExpressRouter } from "express";
import { db } from "../db/index.js";
import { ambassadors, posts } from "../db/schema.js";
import { eq } from "drizzle-orm";
import { computeEngagement } from "../lib/engagement.js";

const router: ExpressRouter = Router();

router.get("/", async (req, res) => {
  const rows = await db.select().from(ambassadors);
  const allPosts = await db.select().from(posts);

  const result = rows.map((a) => {
    const ambPosts = allPosts.filter((p) => p.ambassadorId === a.id);
    const computed = ambPosts.reduce(
      (sum, p) => sum + computeEngagement(p),
      0
    );
    const totalEngagement = a.manualEngagementOverride ?? computed;
    return { ...a, totalEngagement, postsCount: ambPosts.length };
  });

  res.json(result);
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id ?? "0");
  const [ambassador] = await db
    .select()
    .from(ambassadors)
    .where(eq(ambassadors.id, id));

  if (!ambassador) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const ambPosts = await db
    .select()
    .from(posts)
    .where(eq(posts.ambassadorId, id));

  const computed = ambPosts.reduce((sum, p) => sum + computeEngagement(p), 0);
  const totalEngagement = ambassador.manualEngagementOverride ?? computed;

  res.json({ ...ambassador, totalEngagement, postsCount: ambPosts.length });
});

export { router as ambassadorsRouter };
