import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type PostKind =
  | "text"
  | "image"
  | "video"
  | "link"
  | "project"
  | "achievement"
  | "project_completed"
  | "milestone";

export type PostVisibility = "public" | "followers" | "private";
export type MediaKind = "image" | "video";

export type PostRow = Database["public"]["Tables"]["posts"]["Row"];
export type PostMediaRow = Database["public"]["Tables"]["post_media"]["Row"];
export type CommentRow = Database["public"]["Tables"]["comments"]["Row"];

export type PostAuthor = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  college: string | null;
  department: string | null;
  reputation: number;
  credits: number;
};

export type PostMedia = {
  id: string;
  storage_path: string;
  media_type: MediaKind;
  url: string;
};

export type FeedPost = {
  id: string;
  author_id: string;
  kind: PostKind;
  content: string;
  visibility: PostVisibility;
  project_id: string | null;
  achievement_id: string | null;
  link_url: string | null;
  link_title: string | null;
  link_description: string | null;
  link_image_url: string | null;
  pinned: boolean;
  edited_at: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  author: PostAuthor | null;
  media: PostMedia[];
  project?: { id: string; title: string; summary: string; cover_image_url: string | null } | null;
  achievement?: { id: string; title: string; icon: string; description: string } | null;
  liked_by_me: boolean;
  saved_by_me: boolean;
};

const MEDIA_BUCKET = "post-media";

async function signMediaUrl(path: string): Promise<string> {
  const { data } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, 60 * 60 * 24);
  return data?.signedUrl ?? "";
}

async function signMediaUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const out: Record<string, string> = {};
  await Promise.all(
    paths.map(async (p) => {
      out[p] = await signMediaUrl(p);
    }),
  );
  return out;
}

type RawPost = PostRow & {
  author: PostAuthor | null;
  media: PostMediaRow[];
  project: { id: string; title: string; summary: string; cover_image_url: string | null } | null;
  achievement: { id: string; title: string; icon: string; description: string } | null;
};

async function hydratePosts(
  raw: RawPost[],
  viewerId: string | null,
): Promise<FeedPost[]> {
  if (raw.length === 0) return [];

  const postIds = raw.map((p) => p.id);

  const [likesRes, savesRes] = await Promise.all([
    viewerId
      ? supabase
          .from("post_likes")
          .select("post_id")
          .eq("user_id", viewerId)
          .in("post_id", postIds)
      : Promise.resolve({ data: [] as { post_id: string }[], error: null as null }),
    viewerId
      ? supabase
          .from("saved_posts")
          .select("post_id")
          .eq("user_id", viewerId)
          .in("post_id", postIds)
      : Promise.resolve({ data: [] as { post_id: string }[], error: null as null }),
  ]);

  const likedSet = new Set((likesRes.data ?? []).map((r) => r.post_id));
  const savedSet = new Set((savesRes.data ?? []).map((r) => r.post_id));

  const allPaths = raw.flatMap((p) => p.media.map((m) => m.storage_path));
  const urlMap = await signMediaUrls(allPaths);

  return raw.map((p) => ({
    id: p.id,
    author_id: p.author_id,
    kind: p.kind as PostKind,
    content: p.content,
    visibility: p.visibility as PostVisibility,
    project_id: p.project_id,
    achievement_id: p.achievement_id,
    link_url: p.link_url,
    link_title: p.link_title,
    link_description: p.link_description,
    link_image_url: p.link_image_url,
    pinned: p.pinned,
    edited_at: p.edited_at,
    likes_count: p.likes_count,
    comments_count: p.comments_count,
    created_at: p.created_at,
    author: p.author,
    media: p.media
      .sort((a, b) => a.position - b.position)
      .map((m) => ({
        id: m.id,
        storage_path: m.storage_path,
        media_type: m.media_type as MediaKind,
        url: urlMap[m.storage_path] ?? "",
      })),
    project: p.project,
    achievement: p.achievement,
    liked_by_me: likedSet.has(p.id),
    saved_by_me: savedSet.has(p.id),
  }));
}

const POST_SELECT = `
  *,
  author:profiles!posts_author_id_fkey (
    id, full_name, avatar_url, college, department, reputation, credits
  ),
  media:post_media (*),
  project:projects (id, title, summary, cover_image_url),
  achievement:achievements (id, title, icon, description)
`;

export const FEED_PAGE_SIZE = 10;

export async function listFeed({
  cursor,
  viewerId,
  authorId,
  savedByUserId,
}: {
  cursor?: string | null;
  viewerId: string | null;
  authorId?: string;
  savedByUserId?: string;
}): Promise<{ posts: FeedPost[]; nextCursor: string | null }> {
  let query = supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("is_deleted", false)
    .order("created_at", { ascending: false })
    .limit(FEED_PAGE_SIZE + 1);

  if (cursor) query = query.lt("created_at", cursor);
  if (authorId) query = query.eq("author_id", authorId);

  if (savedByUserId) {
    const { data: saves } = await supabase
      .from("saved_posts")
      .select("post_id")
      .eq("user_id", savedByUserId);
    const ids = (saves ?? []).map((s) => s.post_id);
    if (ids.length === 0) return { posts: [], nextCursor: null };
    query = query.in("id", ids);
  }

  const { data, error } = await query;
  if (error) throw error;

  const rows = (data ?? []) as unknown as RawPost[];
  let nextCursor: string | null = null;
  if (rows.length > FEED_PAGE_SIZE) {
    nextCursor = rows[FEED_PAGE_SIZE - 1].created_at;
    rows.length = FEED_PAGE_SIZE;
  }
  const posts = await hydratePosts(rows, viewerId);
  return { posts, nextCursor };
}

export async function getPostById(id: string, viewerId: string | null): Promise<FeedPost | null> {
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("id", id)
    .eq("is_deleted", false)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [post] = await hydratePosts([data as unknown as RawPost], viewerId);
  return post ?? null;
}

export type CreatePostInput = {
  authorId: string;
  content: string;
  kind?: PostKind;
  visibility?: PostVisibility;
  projectId?: string | null;
  linkUrl?: string | null;
  linkTitle?: string | null;
  linkDescription?: string | null;
  linkImageUrl?: string | null;
  mediaFiles?: File[];
};

export async function createPost(input: CreatePostInput): Promise<string> {
  const kind = input.kind ?? (input.mediaFiles && input.mediaFiles.length > 0
    ? (input.mediaFiles[0].type.startsWith("video/") ? "video" : "image")
    : input.linkUrl ? "link" : "text");

  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      author_id: input.authorId,
      content: input.content.trim(),
      kind,
      visibility: input.visibility ?? "public",
      project_id: input.projectId ?? null,
      link_url: input.linkUrl ?? null,
      link_title: input.linkTitle ?? null,
      link_description: input.linkDescription ?? null,
      link_image_url: input.linkImageUrl ?? null,
    })
    .select("id")
    .single();
  if (error) throw error;

  if (input.mediaFiles && input.mediaFiles.length > 0) {
    await uploadPostMedia(post.id, input.authorId, input.mediaFiles);
  }
  return post.id;
}

export async function uploadPostMedia(
  postId: string,
  authorId: string,
  files: File[],
): Promise<void> {
  const inserts: Database["public"]["Tables"]["post_media"]["Insert"][] = [];
  let position = 0;
  for (const file of files) {
    const ext = file.name.split(".").pop() ?? "bin";
    const path = `${authorId}/${postId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw error;
    inserts.push({
      post_id: postId,
      storage_path: path,
      media_type: file.type.startsWith("video/") ? "video" : "image",
      position: position++,
    });
  }
  if (inserts.length > 0) {
    const { error } = await supabase.from("post_media").insert(inserts);
    if (error) throw error;
  }
}

export async function updatePost(
  postId: string,
  patch: { content?: string; visibility?: PostVisibility; pinned?: boolean },
): Promise<void> {
  const { error } = await supabase
    .from("posts")
    .update({ ...patch, edited_at: new Date().toISOString() })
    .eq("id", postId);
  if (error) throw error;
}

export async function deletePost(postId: string): Promise<void> {
  const { error } = await supabase.from("posts").update({ is_deleted: true }).eq("id", postId);
  if (error) throw error;
}

export async function togglePostLike(postId: string, userId: string, liked: boolean): Promise<void> {
  if (liked) {
    const { error } = await supabase
      .from("post_likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("post_likes").insert({ post_id: postId, user_id: userId });
    if (error && error.code !== "23505") throw error;
  }
}

export async function toggleSavePost(postId: string, userId: string, saved: boolean): Promise<void> {
  if (saved) {
    const { error } = await supabase
      .from("saved_posts")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("saved_posts").insert({ post_id: postId, user_id: userId });
    if (error && error.code !== "23505") throw error;
  }
}

export type FeedComment = {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  likes_count: number;
  created_at: string;
  author: PostAuthor | null;
  liked_by_me: boolean;
  replies: FeedComment[];
};

export async function listComments(postId: string, viewerId: string | null): Promise<FeedComment[]> {
  const { data, error } = await supabase
    .from("comments")
    .select(`
      *,
      author:profiles!comments_author_id_fkey (
        id, full_name, avatar_url, college, department, reputation, credits
      )
    `)
    .eq("post_id", postId)
    .eq("is_deleted", false)
    .order("created_at", { ascending: true });
  if (error) throw error;

  const rows = (data ?? []) as unknown as Array<CommentRow & { author: PostAuthor | null }>;

  let likedSet = new Set<string>();
  if (viewerId && rows.length > 0) {
    const { data: likes } = await supabase
      .from("comment_likes")
      .select("comment_id")
      .eq("user_id", viewerId)
      .in("comment_id", rows.map((r) => r.id));
    likedSet = new Set((likes ?? []).map((l) => l.comment_id));
  }

  const byId = new Map<string, FeedComment>();
  const roots: FeedComment[] = [];
  for (const r of rows) {
    byId.set(r.id, {
      id: r.id,
      post_id: r.post_id,
      author_id: r.author_id,
      parent_id: r.parent_id,
      body: r.body,
      likes_count: r.likes_count,
      created_at: r.created_at,
      author: r.author,
      liked_by_me: likedSet.has(r.id),
      replies: [],
    });
  }
  for (const c of byId.values()) {
    if (c.parent_id && byId.has(c.parent_id)) {
      byId.get(c.parent_id)!.replies.push(c);
    } else {
      roots.push(c);
    }
  }
  return roots;
}

export async function createComment(input: {
  postId: string;
  authorId: string;
  body: string;
  parentId?: string | null;
}): Promise<string> {
  const { data, error } = await supabase
    .from("comments")
    .insert({
      post_id: input.postId,
      author_id: input.authorId,
      body: input.body.trim(),
      parent_id: input.parentId ?? null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function deleteComment(commentId: string): Promise<void> {
  const { error } = await supabase.from("comments").update({ is_deleted: true }).eq("id", commentId);
  if (error) throw error;
}

export async function toggleCommentLike(commentId: string, userId: string, liked: boolean): Promise<void> {
  if (liked) {
    const { error } = await supabase
      .from("comment_likes")
      .delete()
      .eq("comment_id", commentId)
      .eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("comment_likes")
      .insert({ comment_id: commentId, user_id: userId });
    if (error && error.code !== "23505") throw error;
  }
}

// ============ FOLLOWS ============

export async function isFollowing(followerId: string, followingId: string): Promise<boolean> {
  if (followerId === followingId) return false;
  const { data } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", followerId)
    .eq("following_id", followingId)
    .maybeSingle();
  return Boolean(data);
}

export async function toggleFollow(
  followerId: string,
  followingId: string,
  following: boolean,
): Promise<void> {
  if (followerId === followingId) return;
  if (following) {
    const { error } = await supabase
      .from("follows")
      .delete()
      .eq("follower_id", followerId)
      .eq("following_id", followingId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("follows")
      .insert({ follower_id: followerId, following_id: followingId });
    if (error && error.code !== "23505") throw error;
  }
}

export async function countFollowers(userId: string): Promise<number> {
  const { count } = await supabase
    .from("follows")
    .select("*", { head: true, count: "exact" })
    .eq("following_id", userId);
  return count ?? 0;
}

export async function countFollowing(userId: string): Promise<number> {
  const { count } = await supabase
    .from("follows")
    .select("*", { head: true, count: "exact" })
    .eq("follower_id", userId);
  return count ?? 0;
}

export async function listSuggestedFollows(viewerId: string, limit = 5): Promise<PostAuthor[]> {
  const { data: existing } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", viewerId);
  const excludeIds = new Set([viewerId, ...(existing ?? []).map((f) => f.following_id)]);

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, college, department, reputation, credits")
    .order("reputation", { ascending: false })
    .limit(limit + excludeIds.size);
  if (error) throw error;
  return (data ?? [])
    .filter((p) => !excludeIds.has(p.id))
    .slice(0, limit) as PostAuthor[];
}

// ============ REPORTS ============

export async function reportPost(postId: string, reporterId: string, reason: string): Promise<void> {
  const { error } = await supabase
    .from("post_reports")
    .insert({ post_id: postId, reporter_id: reporterId, reason });
  if (error && error.code !== "23505") throw error;
}

export async function reportComment(commentId: string, reporterId: string, reason: string): Promise<void> {
  const { error } = await supabase
    .from("comment_reports")
    .insert({ comment_id: commentId, reporter_id: reporterId, reason });
  if (error && error.code !== "23505") throw error;
}

// ============ ACTIVITY (likes + comments + follows) ============

export type ActivityItem = {
  id: string;
  kind: "post" | "comment" | "like" | "follow";
  created_at: string;
  summary: string;
  link?: string;
};

export async function listUserActivity(userId: string, limit = 30): Promise<ActivityItem[]> {
  const [posts, comments, likes, follows] = await Promise.all([
    supabase
      .from("posts")
      .select("id, content, created_at")
      .eq("author_id", userId)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("comments")
      .select("id, post_id, body, created_at")
      .eq("author_id", userId)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("post_likes")
      .select("post_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("follows")
      .select("following_id, created_at, following:profiles!follows_following_id_fkey(full_name)")
      .eq("follower_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  const items: ActivityItem[] = [];
  for (const p of posts.data ?? []) {
    items.push({
      id: `post-${p.id}`,
      kind: "post",
      created_at: p.created_at,
      summary: "Shared: " + (p.content.slice(0, 80) || "a new post"),
      link: `/feed?post=${p.id}`,
    });
  }
  for (const c of comments.data ?? []) {
    items.push({
      id: `comment-${c.id}`,
      kind: "comment",
      created_at: c.created_at,
      summary: "Commented: " + c.body.slice(0, 80),
      link: `/feed?post=${c.post_id}`,
    });
  }
  for (const l of likes.data ?? []) {
    items.push({
      id: `like-${l.post_id}-${l.created_at}`,
      kind: "like",
      created_at: l.created_at,
      summary: "Liked a post",
      link: `/feed?post=${l.post_id}`,
    });
  }
  for (const f of follows.data ?? []) {
    const name = (f as unknown as { following: { full_name: string } | null }).following?.full_name;
    items.push({
      id: `follow-${f.following_id}-${f.created_at}`,
      kind: "follow",
      created_at: f.created_at,
      summary: "Started following " + (name || "a member"),
    });
  }
  items.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return items.slice(0, limit);
}

// ============ TIME HELPERS ============

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diff = Math.max(0, now - then);
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  const w = Math.floor(d / 7);
  if (w < 4) return `${w}w`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo}mo`;
  const y = Math.floor(d / 365);
  return `${y}y`;
}