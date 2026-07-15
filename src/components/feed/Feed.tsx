import { useEffect, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Loader2, Newspaper } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { listFeed, FEED_PAGE_SIZE, type FeedPost } from "@/lib/feed";
import { PostCard } from "./PostCard";

type FeedOptions = {
  authorId?: string;
  savedByUserId?: string;
  emptyLabel?: string;
};

export function Feed({ authorId, savedByUserId, emptyLabel }: FeedOptions) {
  const { user } = useAuth();
  const viewerId = user?.id ?? null;

  const query = useInfiniteQuery({
    queryKey: ["feed", { authorId, savedByUserId, viewerId }],
    queryFn: ({ pageParam }) =>
      listFeed({
        cursor: pageParam,
        viewerId,
        authorId,
        savedByUserId,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && query.hasNextPage && !query.isFetchingNextPage) {
          query.fetchNextPage();
        }
      },
      { rootMargin: "400px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [query]);

  if (query.isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse rounded-2xl border border-border bg-card p-5 shadow-soft"
          >
            <div className="flex gap-3">
              <div className="h-10 w-10 rounded-full bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-32 rounded bg-muted" />
                <div className="h-3 w-48 rounded bg-muted" />
              </div>
            </div>
            <div className="mt-4 h-16 rounded bg-muted" />
          </div>
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
        Failed to load feed: {(query.error as Error).message}
      </div>
    );
  }

  const posts: FeedPost[] = query.data?.pages.flatMap((p) => p.posts) ?? [];

  if (posts.length === 0) {
    return (
      <div className="grid place-items-center rounded-2xl border border-dashed border-border bg-card p-10 text-center">
        <Newspaper className="h-8 w-8 text-muted-foreground" />
        <p className="mt-3 text-sm font-semibold">{emptyLabel ?? "Nothing here yet"}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Posts will show up here once people share updates.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      <div ref={sentinelRef} className="grid place-items-center py-6">
        {query.isFetchingNextPage && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
        {!query.hasNextPage && posts.length >= FEED_PAGE_SIZE && (
          <p className="text-xs text-muted-foreground">You're all caught up ✨</p>
        )}
      </div>
    </div>
  );
}