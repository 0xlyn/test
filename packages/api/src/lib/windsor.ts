import { db } from "../db/index.js";
import { ambassadors, utmLinks, utmDaily } from "../db/schema.js";
import { eq } from "drizzle-orm";
import { logger } from "./logger.js";
import type { UtmSyncResult } from "@workspace/api-zod";

const WINDSOR_API_URL = "https://connectors.windsor.ai/all";

interface WindsorRow {
  date?: string;
  campaign?: string;
  sessions?: number;
  conversions?: number;
}

export async function syncWindsor(): Promise<UtmSyncResult> {
  const apiKey = process.env.WINDSOR_AI_API_KEY;
  if (!apiKey) {
    logger.warn("WINDSOR_AI_API_KEY not configured, skipping sync");
    return { matched: 0, unmatched: [], syncedAt: new Date().toISOString() };
  }

  const url = new URL(WINDSOR_API_URL);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("date_preset", "last_30d");
  url.searchParams.set("fields", "date,campaign,sessions,conversions");

  let rows: WindsorRow[];
  try {
    const res = await fetch(url.toString());
    if (!res.ok) {
      logger.error({ status: res.status }, "Windsor API error");
      return { matched: 0, unmatched: [], syncedAt: new Date().toISOString() };
    }
    const body = (await res.json()) as { data?: WindsorRow[] } | WindsorRow[];
    rows = Array.isArray(body) ? body : (body.data ?? []);
  } catch (err) {
    logger.error({ err }, "Failed to fetch Windsor data");
    return { matched: 0, unmatched: [], syncedAt: new Date().toISOString() };
  }

  const allAmbassadors = await db.select().from(ambassadors);
  const campaignToAmbassador = new Map(
    allAmbassadors.flatMap((a) => [
      [a.name.toLowerCase(), a],
      [a.handle.toLowerCase(), a],
    ])
  );

  const matchedAmbassadorIds = new Set<number>();
  const unmatched = new Set<string>();
  const dailyByAmbassador = new Map<
    number,
    Map<string, { clicks: number; conversions: number }>
  >();

  for (const row of rows) {
    const campaign = (row.campaign ?? "").toLowerCase();
    if (!campaign) continue;

    const amb = campaignToAmbassador.get(campaign);
    if (!amb) {
      unmatched.add(row.campaign ?? "unknown");
      continue;
    }

    matchedAmbassadorIds.add(amb.id);
    const date = row.date ?? new Date().toISOString().split("T")[0]!;
    if (!dailyByAmbassador.has(amb.id)) {
      dailyByAmbassador.set(amb.id, new Map());
    }
    const dayMap = dailyByAmbassador.get(amb.id)!;
    const existing = dayMap.get(date) ?? { clicks: 0, conversions: 0 };
    dayMap.set(date, {
      clicks: existing.clicks + (row.sessions ?? 0),
      conversions: existing.conversions + (row.conversions ?? 0),
    });
  }

  const syncedAt = new Date();

  for (const ambId of matchedAmbassadorIds) {
    const amb = allAmbassadors.find((a) => a.id === ambId)!;
    const utmLink = `https://neobrowser.ai?utm_source=ambassador&utm_medium=ambassador&utm_campaign=${encodeURIComponent(amb.name)}`;

    const dayMap = dailyByAmbassador.get(ambId)!;
    let totalClicks = 0;
    let totalConversions = 0;
    for (const { clicks, conversions } of dayMap.values()) {
      totalClicks += clicks;
      totalConversions += conversions;
    }

    await db
      .insert(utmLinks)
      .values({
        ambassadorId: ambId,
        link: utmLink,
        clicks: totalClicks,
        conversions: totalConversions,
        lastSyncedAt: syncedAt,
      })
      .onConflictDoUpdate({
        target: utmLinks.ambassadorId,
        set: {
          clicks: totalClicks,
          conversions: totalConversions,
          lastSyncedAt: syncedAt,
        },
      });

    await db.delete(utmDaily).where(eq(utmDaily.ambassadorId, ambId));

    for (const [date, { clicks, conversions }] of dayMap.entries()) {
      await db.insert(utmDaily).values({
        ambassadorId: ambId,
        date,
        clicks,
        signups: conversions,
        activatedUsers: null,
        paidUsers: null,
      });
    }
  }

  logger.info(
    { matched: matchedAmbassadorIds.size, unmatched: unmatched.size },
    "Windsor sync complete"
  );

  return {
    matched: matchedAmbassadorIds.size,
    unmatched: Array.from(unmatched),
    syncedAt: syncedAt.toISOString(),
  };
}

let lastSyncedAt: string | null = null;
let lastUnmatched: string[] = [];

export function getLastSyncResult() {
  return { lastSyncedAt, lastUnmatched };
}

export async function runSyncAndStore(): Promise<UtmSyncResult> {
  const result = await syncWindsor();
  lastSyncedAt = result.syncedAt;
  lastUnmatched = result.unmatched;
  return result;
}

export function startDailySync() {
  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
  runSyncAndStore().catch((err) =>
    logger.error({ err }, "Initial Windsor sync failed")
  );
  setInterval(() => {
    runSyncAndStore().catch((err) =>
      logger.error({ err }, "Scheduled Windsor sync failed")
    );
  }, TWENTY_FOUR_HOURS);
}
