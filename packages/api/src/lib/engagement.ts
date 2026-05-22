export function computeEngagement(post: {
  likes: number | null;
  comments: number | null;
  shares: number | null;
  views: number | null;
}): number {
  return (
    (post.likes ?? 0) * 1 +
    (post.comments ?? 0) * 3 +
    (post.shares ?? 0) * 5 +
    (post.views ?? 0) * 0.01
  );
}
