import { useQuery } from "@tanstack/react-query";
import { Users, TrendingUp, Globe, FileText } from "lucide-react";
import { api } from "../lib/api.js";
import { formatNumber, formatDate, platformLabel } from "../lib/utils.js";
import { PostCard } from "../components/PostCard.js";
import type { Summary, Ambassador, Post } from "@workspace/api-zod";

interface AmbassadorWithStats extends Ambassador {
  totalEngagement: number;
  postsCount: number;
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
}) {
  return (
    <div className="border border-gray-100 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm text-gray-500">{label}</span>
        <div className="w-8 h-8 rounded-lg bg-[#E2E7FF] flex items-center justify-center">
          <Icon className="w-4 h-4 text-[#7890FF]" />
        </div>
      </div>
      <div className="text-3xl font-bold text-gray-900">{value}</div>
    </div>
  );
}

export function Dashboard() {
  const { data: summary } = useQuery<Summary>({
    queryKey: ["summary"],
    queryFn: () => api.get("/api/summary"),
  });

  const { data: ambassadors } = useQuery<AmbassadorWithStats[]>({
    queryKey: ["ambassadors"],
    queryFn: () => api.get("/api/ambassadors"),
  });

  const { data: posts } = useQuery<Post[]>({
    queryKey: ["posts"],
    queryFn: () => api.get("/api/posts"),
  });

  const featured = ambassadors
    ?.slice()
    .sort((a, b) => b.totalEngagement - a.totalEngagement)
    .slice(0, 3);

  const recentPosts = posts
    ?.slice()
    .sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime())
    .slice(0, 6);

  const ambassadorMap = new Map(
    ambassadors?.map((a) => [a.id, a.name]) ?? []
  );

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-gray-100 py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-6"
              style={{ backgroundColor: "#E2E7FF", color: "#7890FF" }}
            >
              Ambassador Program
            </div>
            <h1 className="text-5xl font-bold text-gray-900 leading-tight mb-4">
              Creator Leaderboard
            </h1>
            <p className="text-xl text-gray-500 leading-relaxed">
              Tracking the people who bring Norton Neo to the world. Real engagement, real reach.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mt-12">
            <StatCard
              label="Ambassadors"
              value={formatNumber(summary?.totalAmbassadors)}
              icon={Users}
            />
            <StatCard
              label="Total Engagement"
              value={formatNumber(Math.round(summary?.totalEngagement ?? 0))}
              icon={TrendingUp}
            />
            <StatCard
              label="Total Reach"
              value={formatNumber(summary?.totalReach)}
              icon={Globe}
            />
            <StatCard
              label="Posts"
              value={formatNumber(summary?.totalPosts)}
              icon={FileText}
            />
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Featured ambassadors */}
        <section className="lg:col-span-1">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Top Ambassadors</h2>
          <div className="space-y-4">
            {featured?.map((amb, i) => (
              <a href={`/ambassadors/${amb.id}`} key={amb.id} className="block">
                <div className="border border-gray-100 rounded-xl p-4 hover:border-[#BCC8FF] hover:bg-[#E2E7FF]/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                      style={{ backgroundColor: "#7890FF" }}
                    >
                      {i + 1}
                    </div>
                    {amb.avatarUrl ? (
                      <img
                        src={amb.avatarUrl}
                        alt={amb.name}
                        className="w-9 h-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#E2E7FF] flex items-center justify-center">
                        <Users className="w-4 h-4 text-[#7890FF]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-900 text-sm truncate">
                        {amb.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatNumber(Math.round(amb.totalEngagement))} engagement
                      </div>
                    </div>
                  </div>
                </div>
              </a>
            ))}
            {(!featured || featured.length === 0) && (
              <p className="text-sm text-gray-400">No ambassadors yet.</p>
            )}
          </div>
          <div className="mt-6">
            <a
              href="/ambassadors"
              className="text-sm font-medium text-[#7890FF] hover:text-[#5a72e0] transition-colors"
            >
              View all ambassadors
            </a>
          </div>
        </section>

        {/* Recent posts */}
        <section className="lg:col-span-2">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Recent Posts</h2>
          {recentPosts && recentPosts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recentPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  ambassadorName={ambassadorMap.get(post.ambassadorId)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No posts yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
