import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Hash } from "lucide-react";
import { api } from "../lib/api.js";
import { PostCard } from "../components/PostCard.js";
import { formatNumber, formatDate, communityPlatformLabel } from "../lib/utils.js";
import type { CommunityChannel, OfficialPost } from "@workspace/api-zod";

export function Community() {
  const { data: channels } = useQuery<CommunityChannel[]>({
    queryKey: ["community-channels"],
    queryFn: () => api.get("/api/community-channels"),
  });

  const { data: officialPosts } = useQuery<OfficialPost[]>({
    queryKey: ["official-posts"],
    queryFn: () => api.get("/api/official-posts"),
  });

  const sortedPosts = officialPosts
    ?.slice()
    .sort(
      (a, b) =>
        new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
    );

  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">Community</h1>
        <p className="text-gray-500">
          Where the Norton Neo community lives and grows.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
        {/* Community channels */}
        <section className="lg:col-span-2">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            Community Channels
          </h2>
          <div className="space-y-3">
            {channels && channels.length > 0 ? (
              channels.map((ch) => (
                <a
                  key={ch.id}
                  href={ch.url ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 border border-gray-100 rounded-xl p-4 hover:border-[#BCC8FF] hover:bg-[#E2E7FF]/10 transition-colors group"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#E2E7FF] flex items-center justify-center flex-shrink-0">
                    <Hash className="w-5 h-5 text-[#7890FF]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-gray-900 text-sm truncate">
                      {ch.name}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {communityPlatformLabel(ch.platform)}
                      {ch.members != null &&
                        ` · ${formatNumber(ch.members)} members`}
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-gray-300 group-hover:text-[#7890FF] transition-colors flex-shrink-0" />
                </a>
              ))
            ) : (
              <p className="text-sm text-gray-400">No channels listed yet.</p>
            )}
          </div>
        </section>

        {/* Official posts */}
        <section className="lg:col-span-3">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            Norton Neo Official
          </h2>
          {sortedPosts && sortedPosts.length > 0 ? (
            <div className="space-y-4">
              {sortedPosts.map((post) => (
                <OfficialPostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No official posts yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function OfficialPostCard({ post }: { post: OfficialPost }) {
  const PLATFORM_COLORS: Record<string, string> = {
    twitter: "#1DA1F2",
    instagram: "#E1306C",
    youtube: "#FF0000",
    tiktok: "#010101",
  };

  const { platformLabel } = {
    platformLabel: (p: string) => {
      const map: Record<string, string> = {
        twitter: "X",
        instagram: "Instagram",
        youtube: "YouTube",
        tiktok: "TikTok",
      };
      return map[p] ?? p;
    },
  };

  return (
    <div className="border border-gray-100 rounded-xl p-5 hover:border-[#BCC8FF] transition-colors">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span
            className="text-xs font-semibold px-2 py-0.5 rounded-full text-white"
            style={{
              backgroundColor: PLATFORM_COLORS[post.platform] ?? "#7890FF",
            }}
          >
            {platformLabel(post.platform)}
          </span>
          <span className="text-xs text-gray-500">@{post.accountHandle}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">{formatDate(post.postedAt)}</span>
          {post.url && (
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-400 hover:text-[#7890FF] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
      {post.content && (
        <p className="text-sm text-gray-700">{post.content}</p>
      )}
    </div>
  );
}
