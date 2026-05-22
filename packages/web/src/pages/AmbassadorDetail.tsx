import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, Users, Globe, Hash } from "lucide-react";
import { api } from "../lib/api.js";
import { PostCard } from "../components/PostCard.js";
import { formatNumber, formatDate, communityPlatformLabel } from "../lib/utils.js";
import type { Ambassador, Post, CommunityChannel } from "@workspace/api-zod";

interface AmbassadorWithStats extends Ambassador {
  totalEngagement: number;
  postsCount: number;
}

export function AmbassadorDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();

  const { data: ambassador, isLoading } = useQuery<AmbassadorWithStats>({
    queryKey: ["ambassador", id],
    queryFn: () => api.get(`/api/ambassadors/${id}`),
    enabled: !!id,
  });

  const { data: posts } = useQuery<Post[]>({
    queryKey: ["posts", { ambassadorId: id }],
    queryFn: () => api.get(`/api/posts?ambassadorId=${id}`),
    enabled: !!id,
  });

  const { data: channels } = useQuery<CommunityChannel[]>({
    queryKey: ["community-channels"],
    queryFn: () => api.get("/api/community-channels"),
  });

  const ambChannels = channels?.filter(
    (c) => c.ambassadorId === parseInt(id ?? "0")
  );

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-100 rounded w-1/4" />
          <div className="flex gap-6">
            <div className="w-24 h-24 rounded-full bg-gray-100" />
            <div className="flex-1 space-y-3">
              <div className="h-7 bg-gray-100 rounded w-1/3" />
              <div className="h-4 bg-gray-100 rounded w-1/4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!ambassador) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-24 text-center text-gray-400">
        Ambassador not found.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-16">
      <button
        onClick={() => navigate("/ambassadors")}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors mb-10"
      >
        <ArrowLeft className="w-4 h-4" />
        All ambassadors
      </button>

      {/* Profile header */}
      <div className="flex flex-col sm:flex-row items-start gap-6 mb-12">
        {ambassador.avatarUrl ? (
          <img
            src={ambassador.avatarUrl}
            alt={ambassador.name}
            className="w-24 h-24 rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div className="w-24 h-24 rounded-full bg-[#E2E7FF] flex items-center justify-center flex-shrink-0">
            <Users className="w-10 h-10 text-[#7890FF]" />
          </div>
        )}

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold text-gray-900">
              {ambassador.name}
            </h1>
            {ambassador.country && (
              <span className="flex items-center gap-1 text-sm text-gray-500">
                <Globe className="w-4 h-4" />
                {ambassador.country}
              </span>
            )}
          </div>
          <p className="text-gray-500 mb-3">@{ambassador.handle}</p>
          {ambassador.bio && (
            <p className="text-gray-700 text-sm leading-relaxed max-w-lg">
              {ambassador.bio}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-6">
            <div>
              <div className="text-xs text-gray-400 mb-0.5">Followers</div>
              <div className="font-semibold text-gray-900">
                {formatNumber(ambassador.followers)}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-400 mb-0.5">Total Engagement</div>
              <div className="font-semibold text-[#7890FF]">
                {formatNumber(Math.round(ambassador.totalEngagement))}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-400 mb-0.5">Posts</div>
              <div className="font-semibold text-gray-900">
                {ambassador.postsCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-400 mb-0.5">Joined</div>
              <div className="font-semibold text-gray-900">
                {formatDate(ambassador.joinedAt)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Community channels */}
      {ambChannels && ambChannels.length > 0 && (
        <section className="mb-12">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Community Channels
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ambChannels.map((ch) => (
              <a
                key={ch.id}
                href={ch.url ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 border border-gray-100 rounded-xl p-4 hover:border-[#BCC8FF] transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-[#E2E7FF] flex items-center justify-center">
                  <Hash className="w-4 h-4 text-[#7890FF]" />
                </div>
                <div>
                  <div className="font-medium text-gray-900 text-sm">
                    {ch.name}
                  </div>
                  <div className="text-xs text-gray-500">
                    {communityPlatformLabel(ch.platform)}
                    {ch.members != null &&
                      ` · ${formatNumber(ch.members)} members`}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Posts */}
      <section>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Posts</h2>
        {posts && posts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {posts
              .slice()
              .sort(
                (a, b) =>
                  new Date(b.postedAt).getTime() -
                  new Date(a.postedAt).getTime()
              )
              .map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400">No posts yet.</p>
        )}
      </section>
    </div>
  );
}
