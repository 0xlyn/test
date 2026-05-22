import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Search, SlidersHorizontal } from "lucide-react";
import { api } from "../lib/api.js";
import { AmbassadorCard } from "../components/AmbassadorCard.js";
import type { Ambassador } from "@workspace/api-zod";

interface AmbassadorWithStats extends Ambassador {
  totalEngagement: number;
  postsCount: number;
}

type SortKey = "engagement" | "followers" | "posts" | "name";

export function Ambassadors() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("engagement");

  const { data: ambassadors, isLoading } = useQuery<AmbassadorWithStats[]>({
    queryKey: ["ambassadors"],
    queryFn: () => api.get("/api/ambassadors"),
  });

  const filtered = ambassadors
    ?.filter(
      (a) =>
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.handle.toLowerCase().includes(search.toLowerCase()) ||
        (a.country?.toLowerCase().includes(search.toLowerCase()) ?? false)
    )
    .sort((a, b) => {
      switch (sort) {
        case "engagement":
          return b.totalEngagement - a.totalEngagement;
        case "followers":
          return (b.followers ?? 0) - (a.followers ?? 0);
        case "posts":
          return b.postsCount - a.postsCount;
        case "name":
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">Ambassadors</h1>
        <p className="text-gray-500">
          The creators driving Norton Neo forward.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, handle, or country..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#7890FF] focus:ring-1 focus:ring-[#7890FF]"
          />
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-gray-400" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="border border-gray-200 rounded-lg text-sm px-3 py-2.5 focus:outline-none focus:border-[#7890FF]"
          >
            <option value="engagement">Sort by Engagement</option>
            <option value="followers">Sort by Followers</option>
            <option value="posts">Sort by Posts</option>
            <option value="name">Sort by Name</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="border border-gray-100 rounded-xl p-6 animate-pulse"
            >
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-gray-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-100 rounded w-2/3" />
                  <div className="h-3 bg-gray-100 rounded w-1/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filtered && filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ambassador) => (
            <AmbassadorCard
              key={ambassador.id}
              ambassador={ambassador}
              onClick={() => navigate(`/ambassadors/${ambassador.id}`)}
            />
          ))}
        </div>
      ) : (
        <div className="py-24 text-center text-gray-400">
          <p className="text-lg">No ambassadors found.</p>
          <p className="text-sm mt-1">Try a different search.</p>
        </div>
      )}
    </div>
  );
}
