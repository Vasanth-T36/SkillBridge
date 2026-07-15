import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, Trash2, Send, Loader2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Avatar } from "@/components/Avatar";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import {
  listComments,
  createComment,
  deleteComment,
  toggleCommentLike,
  timeAgo,
  type FeedComment,
} from "@/lib/feed";

export function CommentSection({ postId }: { postId: string }) {
  const { user, profile } = useAuth();
  const qc = useQueryClient();

  const commentsQ = useQuery({
    queryKey: ["comments", postId],
    queryFn: () => listComments(postId, user?.id ?? null),
  });

  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!user || !body.trim()) return;
      await createComment({ postId, authorId: user.id, body, parentId: replyTo });
    },
    onSuccess: () => {
      setBody("");
      setReplyTo(null);
      qc.invalidateQueries({ queryKey: ["comments", postId] });
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  if (!user) return null;

  return (
    <div className="mt-3 border-t border-border pt-3">
      <div className="flex gap-2">
        <Avatar
          initials={initialsOf(profile?.full_name ?? "You")}
          color={avatarColorFor(user.id)}
          size="sm"
          imageUrl={profile?.avatar_url}
        />
        <div className="flex flex-1 items-end gap-2">
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && body.trim()) {
                e.preventDefault();
                addMutation.mutate();
              }
            }}
            placeholder={replyTo ? "Write a reply…" : "Add a comment…"}
            className="h-9 flex-1 rounded-full border border-border bg-muted/50 px-3 text-sm outline-none focus:border-brand focus:bg-background"
          />
          <button
            onClick={() => addMutation.mutate()}
            disabled={addMutation.isPending || !body.trim()}
            className="rounded-full bg-brand p-2 text-white disabled:opacity-50"
            aria-label="Send comment"
          >
            {addMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
      {replyTo && (
        <button
          onClick={() => setReplyTo(null)}
          className="mt-1 pl-10 text-[11px] text-muted-foreground hover:text-foreground"
        >
          Cancel reply
        </button>
      )}

      <div className="mt-3 space-y-3">
        {commentsQ.data?.map((c) => (
          <CommentItem
            key={c.id}
            comment={c}
            onReply={(id) => setReplyTo(id)}
          />
        ))}
        {commentsQ.data?.length === 0 && (
          <p className="text-center text-xs text-muted-foreground">Be the first to comment.</p>
        )}
      </div>
    </div>
  );
}

function CommentItem({
  comment,
  onReply,
  isReply,
}: {
  comment: FeedComment;
  onReply: (id: string) => void;
  isReply?: boolean;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const likeMutation = useMutation({
    mutationFn: () => toggleCommentLike(comment.id, user!.id, comment.liked_by_me),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments", comment.post_id] }),
  });
  const delMutation = useMutation({
    mutationFn: () => deleteComment(comment.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["comments", comment.post_id] });
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  const author = comment.author;

  return (
    <div className={isReply ? "ml-10" : ""}>
      <div className="flex gap-2">
        <Avatar
          initials={initialsOf(author?.full_name ?? "?")}
          color={avatarColorFor(comment.author_id)}
          size="sm"
          imageUrl={author?.avatar_url ?? null}
        />
        <div className="flex-1">
          <div className="rounded-2xl bg-muted/50 px-3 py-2">
            <Link
              to="/profile"
              className="text-xs font-semibold hover:underline"
            >
              {author?.full_name ?? "Unknown"}
            </Link>
            {author?.college && (
              <span className="ml-1 text-[10px] text-muted-foreground">· {author.college}</span>
            )}
            <p className="mt-1 text-sm text-foreground/90 whitespace-pre-line">{comment.body}</p>
          </div>
          <div className="mt-1 flex items-center gap-3 pl-3 text-[11px] text-muted-foreground">
            <span>{timeAgo(comment.created_at)}</span>
            <button
              onClick={() => likeMutation.mutate()}
              className={`inline-flex items-center gap-1 hover:text-rose ${comment.liked_by_me ? "text-rose" : ""}`}
            >
              <Heart className={`h-3 w-3 ${comment.liked_by_me ? "fill-current" : ""}`} />
              {comment.likes_count > 0 && comment.likes_count}
            </button>
            {!isReply && (
              <button onClick={() => onReply(comment.id)} className="hover:text-foreground">
                Reply
              </button>
            )}
            {user?.id === comment.author_id && (
              <button
                onClick={() => delMutation.mutate()}
                className="hover:text-destructive"
                aria-label="Delete comment"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
          {comment.replies.length > 0 && (
            <div className="mt-2 space-y-2">
              {comment.replies.map((r) => (
                <CommentItem key={r.id} comment={r} onReply={onReply} isReply />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}