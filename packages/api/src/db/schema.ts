import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  date,
  pgEnum,
} from "drizzle-orm/pg-core";

export const platformEnum = pgEnum("platform", [
  "twitter",
  "instagram",
  "youtube",
  "tiktok",
]);

export const communityPlatformEnum = pgEnum("community_platform", [
  "discord",
  "telegram",
  "reddit",
  "x_spaces",
  "other",
]);

export const submissionStatusEnum = pgEnum("submission_status", [
  "pending",
  "approved",
  "rejected",
]);

export const ambassadors = pgTable("ambassadors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  handle: text("handle").notNull().unique(),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  country: text("country"),
  followers: integer("followers"),
  affiliatedAmbassadors: integer("affiliated_ambassadors"),
  invitedUsers: integer("invited_users"),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
  manualEngagementOverride: integer("manual_engagement_override"),
});

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  ambassadorId: integer("ambassador_id")
    .notNull()
    .references(() => ambassadors.id, { onDelete: "cascade" }),
  platform: platformEnum("platform").notNull(),
  url: text("url"),
  content: text("content"),
  mediaUrl: text("media_url"),
  likes: integer("likes"),
  comments: integer("comments"),
  shares: integer("shares"),
  views: integer("views"),
  postedAt: timestamp("posted_at").notNull().defaultNow(),
});

export const officialPosts = pgTable("official_posts", {
  id: serial("id").primaryKey(),
  accountHandle: text("account_handle").notNull(),
  platform: platformEnum("platform").notNull(),
  url: text("url"),
  content: text("content"),
  mediaUrl: text("media_url"),
  likes: integer("likes"),
  comments: integer("comments"),
  shares: integer("shares"),
  views: integer("views"),
  postedAt: timestamp("posted_at").notNull().defaultNow(),
});

export const featureReleases = pgTable("feature_releases", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  version: text("version"),
  releasedAt: timestamp("released_at").notNull().defaultNow(),
});

export const communityChannels = pgTable("community_channels", {
  id: serial("id").primaryKey(),
  ambassadorId: integer("ambassador_id").references(() => ambassadors.id, {
    onDelete: "set null",
  }),
  platform: communityPlatformEnum("platform").notNull(),
  name: text("name").notNull(),
  url: text("url"),
  members: integer("members"),
});

export const submittedPosts = pgTable("submitted_posts", {
  id: serial("id").primaryKey(),
  platform: platformEnum("platform").notNull(),
  url: text("url").notNull(),
  handle: text("handle"),
  note: text("note"),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
  status: submissionStatusEnum("status").notNull().default("pending"),
});

export const leaderboardSettings = pgTable("leaderboard_settings", {
  id: serial("id").primaryKey(),
  visible: boolean("visible").notNull().default(true),
  displaySize: integer("display_size").notNull().default(10),
});

export const utmLinks = pgTable("utm_links", {
  id: serial("id").primaryKey(),
  ambassadorId: integer("ambassador_id")
    .notNull()
    .unique()
    .references(() => ambassadors.id, { onDelete: "cascade" }),
  link: text("link").notNull(),
  clicks: integer("clicks"),
  conversions: integer("conversions"),
  lastSyncedAt: timestamp("last_synced_at"),
});

export const utmDaily = pgTable("utm_daily", {
  id: serial("id").primaryKey(),
  ambassadorId: integer("ambassador_id")
    .notNull()
    .references(() => ambassadors.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  clicks: integer("clicks"),
  signups: integer("signups"),
  activatedUsers: integer("activated_users"),
  paidUsers: integer("paid_users"),
});
