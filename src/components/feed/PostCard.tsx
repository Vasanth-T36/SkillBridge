import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  MoreHorizontal,
  Trash2,
  Flag,
  Pin,
  Pencil,
  Sparkles,
  Briefcase,
  Trophy,
  Link as LinkIcon,
  Check,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Avatar } from "@/components/Avatar";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import {
  togglePostLike,
  toggleSavePost,
  deletePost,
  updatePost,
  reportPost,
  timeAgo,
  type FeedPost,
} from "@/lib/feed";
import { CommentSection } from "./CommentSection";

const KIND_ICON: Record<string, { icon: typeof Sparkles; color: string; label: string }> = {
  project: { icon: Briefcase, color: "text-brand", label: "New project" },
  project_completed: { icon: Check, color: "text-emerald-foreground", label: "Project completed" },
  achievement: { icon: Trophy, color: "text-amber-foreground", label: "Achievement" },
  milestone: { icon: Sparkles, color: "text-violet-500", label: "Milestone" },
  link: { icon: LinkIcon, color: "text-cyan-500", label: "Link" },
};

export function PostCard({ post }: { post: FeedPost }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showComments, setShowComments] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.content);
  const [copied, setCopied] = useState(false);

  const author = post.author;
  const isOwner = user?.id === post.author_id;
  const kindBadge = KIND_ICON[post.kind];

  const likeMutation = useMutation({
    mutationFn: () => togglePostLike(post.id, user!.id, post.liked_by_me),
    onMutate: () => {
      qc.setQueriesData<{ pages: { posts: FeedPost[] }[] } | undefined>(
        { queryKey: ["feed"] },
        (data) => {
          if (!data) return data;
          return {
            ...data,
            pages: data.pages.map((p) => ({
              ...p,
              posts: p.posts.map((x) =>
                x.id === post.id
                  ? {
                      ...x,
                      liked_by_me: !x.liked_by_me,
                      likes_count: x.likes_count + (x.liked_by_me ? -1 : 1),
                    }
                  : x,
              ),
            })),
          };
        },
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["feed"] }),
  });

  const saveMutation = useMutation({
    mutationFn: () => toggleSavePost(post.id, user!.id, post.saved_by_me),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["feed"] }),
  });

  const delMutation = useMutation({
    mutationFn: () => deletePost(post.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["feed"] }),
  });

  const pinMutation = useMutation({
    mutationFn: () => updatePost(post.id, { pinned: !post.pinned }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["feed"] }),
  });

  const editMutation = useMutation({
    mutationFn: () => updatePost(post.id, { content: draft }),
    onSuccess: () => {
      setEditing(false);
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  const reportMutation = useMutation({
    mutationFn: () => reportPost(post.id, user!.id, "Reported from feed"),
    onSuccess: () => setMenuOpen(false),
  });

  const share = async () => {
    const url = `${window.location.origin}/feed?post=${post.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <article className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <header className="flex items-start gap-3">
        <Avatar
          initials={initialsOf(author?.full_name ?? "?")}
          color={avatarColorFor(post.author_id)}
          size="lg"
          imageUrl={author?.avatar_url ?? null}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/profile" className="font-semibold hover:underline">
              {author?.full_name ?? "Unknown"}
            </Link>
            {author && (
              <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                {author.reputation} rep
              </span>
            )}
            {kindBadge && (
              <span className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase ${kindBadge.color}`}>
                <kindBadge.icon className="h-3 w-3" /> {kindBadge.label}
              </span>
            )}
            {post.pinned && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-foreground">
                <Pin className="h-3 w-3" /> Pinned
              </span>
            )}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {author?.department ? `${author.department} · ` : ""}
            {author?.college || ""} · {timeAgo(post.created_at)}
            {post.edited_at && " · edited"}
          </div>
        </div>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
            aria-label="Post menu"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-8 z-10 w-40 overflow-hidden rounded-lg border border-border bg-card shadow-lg">
              {isOwner && (
                <>
                  <button
                    onClick={() => {
                      setEditing(true);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-muted"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => {
                      pinMutation.mutate();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-muted"
                  >
                    <Pin className="h-3.5 w-3.5" /> {post.pinned ? "Unpin" : "Pin"}
                  </button>
                  <button
                    onClick={() => {
                      delMutation.mutate();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-destructive hover:bg-muted"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </>
              )}
              {!isOwner && (
                <button
                  onClick={() => reportMutation.mutate()}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-muted"
                >
                  <Flag className="h-3.5 w-3.5" /> Report
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {editing ? (
        <div className="mt-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-border bg-muted/50 px-3 py-2 text-sm outline-none focus:border-brand focus:bg-background"
          />
          <div className="mt-2 flex justify-end gap-2">
            <button
              onClick={() => {
                setEditing(false);
                setDraft(post.content);
              }}
              className="rounded-md border border-border px-3 py-1 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => editMutation.mutate()}
              disabled={editMutation.isPending || !draft.trim()}
              className="rounded-md bg-brand px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
            >
              Save
            </button>
          </div>
        </div>
      ) : (
        post.content && (
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
            {post.content}
          </p>
        )
      )}

      {post.media.length > 0 && (
        <div
          className={`mt-3 grid gap-2 overflow-hidden rounded-xl ${
            post.media.length === 1
              ? "grid-cols-1"
              : post.media.length === 2
              ? "grid-cols-2"
              : "grid-cols-2"
          }`}
        >
          {post.media.map((m) =>
            m.media_type === "video" ? (
              <video
                key={m.id}
                src={m.url}
                controls
                preload="metadata"
                className="max-h-[500px] w-full rounded-lg bg-black object-contain"
              />
            ) : (
              <img
                key={m.id}
                src={m.url}
                alt=""
                loading="lazy"
                className="max-h-[500px] w-full rounded-lg object-cover"
              />
            ),
          )}
        </div>
      )}

      {post.project && (
        <Link
          to="/projects/$projectId"
          params={{ projectId: post.project.id }}
          className="mt-3 flex items-start gap-3 rounded-xl border border-border p-3 transition hover:bg-muted/40"
        >
          <div className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-lg bg-brand/10">
            <Briefcase className="h-5 w-5 text-brand" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{post.project.title}</div>
            <p className="line-clamp-2 text-xs text-muted-foreground">{post.project.summary}</p>
          </div>
        </Link>
      )}

      {post.achievement && (
        <div className="mt-3 flex items-start gap-3 rounded-xl border border-amber/30 bg-amber/10 p-3">
          <div className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-lg bg-amber/20">
            <Trophy className="h-5 w-5 text-amber-foreground" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{post.achievement.title}</div>
            <p className="line-clamp-2 text-xs text-muted-foreground">{post.achievement.description}</p>
          </div>
        </div>
      )}

      {post.link_url && (
        <a
          href={post.link_url}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex items-start gap-3 rounded-xl border border-border p-3 transition hover:bg-muted/40"
        >
          {post.link_image_url && (
            <img src={post.link_image_url} alt="" className="h-16 w-24 rounded-lg object-cover" />
          )}
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">
              {post.link_title ?? post.link_url}
            </div>
            {post.link_description && (
              <p className="line-clamp-2 text-xs text-muted-foreground">{post.link_description}</p>
            )}
          </div>
        </a>
      )}

      <footer className="mt-4 flex items-center gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
        <button
          onClick={() => user && likeMutation.mutate()}
          className={`inline-flex items-center gap-1.5 transition hover:text-rose ${post.liked_by_me ? "text-rose" : ""}`}
        >
          <Heart className={`h-4 w-4 ${post.liked_by_me ? "fill-current" : ""}`} />
          {post.likes_count}
        </button>
        <button
          onClick={() => setShowComments((v) => !v)}
          className="inline-flex items-center gap-1.5 hover:text-brand"
        >
          <MessageCircle className="h-4 w-4" /> {post.comments_count}
        </button>
        <button onClick={share} className="inline-flex items-center gap-1.5 hover:text-foreground">
          <Share2 className="h-4 w-4" /> {copied ? "Copied" : "Share"}
        </button>
        <button
          onClick={() => user && saveMutation.mutate()}
          className={`ml-auto inline-flex items-center gap-1 transition hover:text-foreground ${post.saved_by_me ? "text-brand" : ""}`}
          aria-label="Save post"
        >
          <Bookmark className={`h-4 w-4 ${post.saved_by_me ? "fill-current" : ""}`} />
        </button>
      </footer>

      {showComments && <CommentSection postId={post.id} />}
    </article>
  );
}