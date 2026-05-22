import { ExternalLink, Heart, MessageSquare, Share2, Eye } from "lucide-react";
import { formatNumber, formatDate, platformLabel } from "../lib/utils.js";
import type { Post } from "@workspace/api-zod";

interface Props {
  post: Post;
  ambassadorName?: string;
}

const PLATFORM_COLORS: Record<string, string> = {
  twitter: "#1DA1F2",
  instagram: "#E1306C",
  youtube: "#FF0000",
  tiktok: "#010101",
};

export function PostCard({ post, ambassadorName }: Props) {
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
          {ambassadorName && (
            <span className="text-xs text-gray-500">{ambassadorName}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">{formatDate(post.postedAt)}</span>
          {post.url && (
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-gray-400 hover:text-[#7890FF] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {post.content && (
        <p className="text-sm text-gray-700 mb-4 line-clamp-3">{post.content}</p>
      )}

      <div className="flex items-center gap-4 text-xs text-gray-500">
        {post.likes != null && (
          <span className="flex items-center gap-1">
            <Heart className="w-3.5 h-3.5" />
            {formatNumber(post.likes)}
          </span>
        )}
        {post.comments != null && (
          <span className="flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5" />
            {formatNumber(post.comments)}
          </span>
        )}
        {post.shares != null && (
          <span className="flex items-center gap-1">
            <Share2 className="w-3.5 h-3.5" />
            {formatNumber(post.shares)}
          </span>
        )}
        {post.views != null && (
          <span className="flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            {formatNumber(post.views)}
          </span>
        )}
      </div>
    </div>
  );
}
