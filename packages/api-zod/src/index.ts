import { z } from "zod";

export const platformSchema = z.enum([
  "twitter",
  "instagram",
  "youtube",
  "tiktok",
]);
export type Platform = z.infer<typeof platformSchema>;

export const communityPlatformSchema = z.enum([
  "discord",
  "telegram",
  "reddit",
  "x_spaces",
  "other",
]);
export type CommunityPlatform = z.infer<typeof communityPlatformSchema>;

// Ambassador schemas
export const ambassadorSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  handle: z.string(),
  avatarUrl: z.string().nullable(),
  bio: z.string().nullable(),
  country: z.string().nullable(),
  followers: z.number().int().nullable(),
  affiliatedAmbassadors: z.number().int().nullable(),
  invitedUsers: z.number().int().nullable(),
  joinedAt: z.string(),
  manualEngagementOverride: z.number().int().nullable(),
});
export type Ambassador = z.infer<typeof ambassadorSchema>;

export const createAmbassadorSchema = z.object({
  name: z.string().min(1),
  handle: z.string().min(1),
  avatarUrl: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  followers: z.number().int().nullable().optional(),
  affiliatedAmbassadors: z.number().int().nullable().optional(),
  invitedUsers: z.number().int().nullable().optional(),
  joinedAt: z.string().optional(),
});
export type CreateAmbassador = z.infer<typeof createAmbassadorSchema>;

export const updateAmbassadorSchema = createAmbassadorSchema.partial();
export type UpdateAmbassador = z.infer<typeof updateAmbassadorSchema>;

export const setEngagementOverrideSchema = z.object({
  manualEngagementOverride: z.number().int().nullable(),
});
export type SetEngagementOverride = z.infer<typeof setEngagementOverrideSchema>;

// Post schemas
export const postSchema = z.object({
  id: z.number().int(),
  ambassadorId: z.number().int(),
  platform: platformSchema,
  url: z.string().nullable(),
  content: z.string().nullable(),
  mediaUrl: z.string().nullable(),
  likes: z.number().int().nullable(),
  comments: z.number().int().nullable(),
  shares: z.number().int().nullable(),
  views: z.number().int().nullable(),
  postedAt: z.string(),
});
export type Post = z.infer<typeof postSchema>;

export const createPostSchema = z.object({
  ambassadorId: z.number().int(),
  platform: platformSchema,
  url: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  mediaUrl: z.string().nullable().optional(),
  likes: z.number().int().nullable().optional(),
  comments: z.number().int().nullable().optional(),
  shares: z.number().int().nullable().optional(),
  views: z.number().int().nullable().optional(),
  postedAt: z.string().optional(),
});
export type CreatePost = z.infer<typeof createPostSchema>;

export const updatePostSchema = createPostSchema.partial();
export type UpdatePost = z.infer<typeof updatePostSchema>;

// Official post schemas
export const officialPostSchema = z.object({
  id: z.number().int(),
  accountHandle: z.string(),
  platform: platformSchema,
  url: z.string().nullable(),
  content: z.string().nullable(),
  mediaUrl: z.string().nullable(),
  likes: z.number().int().nullable(),
  comments: z.number().int().nullable(),
  shares: z.number().int().nullable(),
  views: z.number().int().nullable(),
  postedAt: z.string(),
});
export type OfficialPost = z.infer<typeof officialPostSchema>;

export const createOfficialPostSchema = z.object({
  accountHandle: z.string().min(1),
  platform: platformSchema,
  url: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  mediaUrl: z.string().nullable().optional(),
  likes: z.number().int().nullable().optional(),
  comments: z.number().int().nullable().optional(),
  shares: z.number().int().nullable().optional(),
  views: z.number().int().nullable().optional(),
  postedAt: z.string().optional(),
});
export type CreateOfficialPost = z.infer<typeof createOfficialPostSchema>;

// Community channel schemas
export const communityChannelSchema = z.object({
  id: z.number().int(),
  ambassadorId: z.number().int().nullable(),
  platform: communityPlatformSchema,
  name: z.string(),
  url: z.string().nullable(),
  members: z.number().int().nullable(),
});
export type CommunityChannel = z.infer<typeof communityChannelSchema>;

export const createCommunityChannelSchema = z.object({
  ambassadorId: z.number().int().nullable().optional(),
  platform: communityPlatformSchema,
  name: z.string().min(1),
  url: z.string().nullable().optional(),
  members: z.number().int().nullable().optional(),
});
export type CreateCommunityChannel = z.infer<
  typeof createCommunityChannelSchema
>;

// Feature release schemas
export const featureReleaseSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  description: z.string().nullable(),
  version: z.string().nullable(),
  releasedAt: z.string(),
});
export type FeatureRelease = z.infer<typeof featureReleaseSchema>;

export const createFeatureReleaseSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  version: z.string().nullable().optional(),
  releasedAt: z.string().optional(),
});
export type CreateFeatureRelease = z.infer<typeof createFeatureReleaseSchema>;

// Submitted post schemas
export const submittedPostSchema = z.object({
  id: z.number().int(),
  platform: platformSchema,
  url: z.string(),
  handle: z.string().nullable(),
  note: z.string().nullable(),
  submittedAt: z.string(),
  status: z.enum(["pending", "approved", "rejected"]),
});
export type SubmittedPost = z.infer<typeof submittedPostSchema>;

export const createSubmittedPostSchema = z.object({
  platform: platformSchema,
  url: z.string().url(),
  handle: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
});
export type CreateSubmittedPost = z.infer<typeof createSubmittedPostSchema>;

// Leaderboard schemas
export const leaderboardSettingsSchema = z.object({
  id: z.number().int(),
  visible: z.boolean(),
  displaySize: z.number().int(),
});
export type LeaderboardSettings = z.infer<typeof leaderboardSettingsSchema>;

export const updateLeaderboardSettingsSchema = z.object({
  visible: z.boolean().optional(),
  displaySize: z.number().int().min(1).optional(),
});
export type UpdateLeaderboardSettings = z.infer<
  typeof updateLeaderboardSettingsSchema
>;

export const leaderboardRowSchema = z.object({
  rank: z.number().int(),
  totalEngagement: z.number(),
  postsCount: z.number().int(),
});
export type LeaderboardRow = z.infer<typeof leaderboardRowSchema>;

// UTM schemas
export const utmLinkSchema = z.object({
  id: z.number().int(),
  ambassadorId: z.number().int(),
  link: z.string(),
  clicks: z.number().int().nullable(),
  conversions: z.number().int().nullable(),
  lastSyncedAt: z.string().nullable(),
});
export type UtmLink = z.infer<typeof utmLinkSchema>;

export const utmDailySchema = z.object({
  id: z.number().int(),
  ambassadorId: z.number().int(),
  date: z.string(),
  clicks: z.number().int().nullable(),
  signups: z.number().int().nullable(),
  activatedUsers: z.number().int().nullable(),
  paidUsers: z.number().int().nullable(),
});
export type UtmDaily = z.infer<typeof utmDailySchema>;

// Summary schema
export const summarySchema = z.object({
  totalAmbassadors: z.number().int(),
  totalEngagement: z.number(),
  totalReach: z.number().int(),
  totalPosts: z.number().int(),
});
export type Summary = z.infer<typeof summarySchema>;

// Admin login
export const adminLoginSchema = z.object({
  password: z.string().min(1),
});
export type AdminLogin = z.infer<typeof adminLoginSchema>;

// Storage presigned URL
export const presignedUrlRequestSchema = z.object({
  filename: z.string().min(1),
  contentType: z.string().min(1),
});
export type PresignedUrlRequest = z.infer<typeof presignedUrlRequestSchema>;

export const presignedUrlResponseSchema = z.object({
  uploadUrl: z.string(),
  objectPath: z.string(),
  publicUrl: z.string(),
});
export type PresignedUrlResponse = z.infer<typeof presignedUrlResponseSchema>;

// Fetch tweet
export const fetchedTweetSchema = z.object({
  content: z.string(),
  authorHandle: z.string().nullable(),
  authorName: z.string().nullable(),
});
export type FetchedTweet = z.infer<typeof fetchedTweetSchema>;

// UTM sync result
export const utmSyncResultSchema = z.object({
  matched: z.number().int(),
  unmatched: z.array(z.string()),
  syncedAt: z.string(),
});
export type UtmSyncResult = z.infer<typeof utmSyncResultSchema>;

export const utmConfigSchema = z.object({
  connected: z.boolean(),
  lastSyncedAt: z.string().nullable(),
  apiKeyConfigured: z.boolean(),
});
export type UtmConfig = z.infer<typeof utmConfigSchema>;
