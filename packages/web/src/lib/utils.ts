import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number | null | undefined): string {
  if (n == null) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function formatDate(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function platformLabel(p: string): string {
  const map: Record<string, string> = {
    twitter: "X",
    instagram: "Instagram",
    youtube: "YouTube",
    tiktok: "TikTok",
  };
  return map[p] ?? p;
}

export function communityPlatformLabel(p: string): string {
  const map: Record<string, string> = {
    discord: "Discord",
    telegram: "Telegram",
    reddit: "Reddit",
    x_spaces: "X Spaces",
    other: "Other",
  };
  return map[p] ?? p;
}
