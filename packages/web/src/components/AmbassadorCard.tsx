import { User } from "lucide-react";
import { cn, formatNumber } from "../lib/utils.js";
import type { Ambassador } from "@workspace/api-zod";

interface AmbassadorWithStats extends Ambassador {
  totalEngagement: number;
  postsCount: number;
}

interface Props {
  ambassador: AmbassadorWithStats;
  onClick: () => void;
}

export function AmbassadorCard({ ambassador, onClick }: Props) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "border border-gray-100 rounded-xl p-6 cursor-pointer",
        "hover:border-[#BCC8FF] hover:bg-[#E2E7FF]/20 transition-colors"
      )}
    >
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0">
          {ambassador.avatarUrl ? (
            <img
              src={ambassador.avatarUrl}
              alt={ambassador.name}
              className="w-12 h-12 rounded-full object-cover"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#E2E7FF] flex items-center justify-center">
              <User className="w-5 h-5 text-[#7890FF]" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-gray-900 truncate">
              {ambassador.name}
            </h3>
            {ambassador.country && (
              <span className="text-xs text-gray-400 flex-shrink-0">
                {ambassador.country}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 truncate">@{ambassador.handle}</p>
          {ambassador.bio && (
            <p className="text-sm text-gray-600 mt-2 line-clamp-2">
              {ambassador.bio}
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-gray-50 grid grid-cols-3 gap-4">
        <div>
          <div className="text-xs text-gray-400 mb-1">Followers</div>
          <div className="font-semibold text-gray-900 text-sm">
            {formatNumber(ambassador.followers)}
          </div>
        </div>
        <div>
          <div className="text-xs text-gray-400 mb-1">Engagement</div>
          <div className="font-semibold text-[#7890FF] text-sm">
            {formatNumber(Math.round(ambassador.totalEngagement))}
          </div>
        </div>
        <div>
          <div className="text-xs text-gray-400 mb-1">Posts</div>
          <div className="font-semibold text-gray-900 text-sm">
            {ambassador.postsCount}
          </div>
        </div>
      </div>
    </div>
  );
}
