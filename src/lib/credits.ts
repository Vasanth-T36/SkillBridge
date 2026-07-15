import { supabase } from "@/integrations/supabase/client";

export type CreditTx = {
  id: string;
  user_id: string;
  amount: number;
  kind: string;
  reason: string;
  project_id: string | null;
  created_at: string;
};

export type Achievement = {
  id: string;
  user_id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  unlocked_at: string;
};

export type Review = {
  id: string;
  project_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  feedback: string;
  tags: string[];
  created_at: string;
  reviewer?: { id: string; full_name: string; avatar_url: string | null } | null;
  project?: { id: string; title: string } | null;
};

export type CompletedProject = {
  id: string;
  title: string;
  summary: string;
  category: string;
  credits: number;
  completed_at: string;
  cover_image_url: string | null;
  owner_id: string;
};

export type TeamMemberBasic = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  college: string | null;
};

export async function listCreditTx(userId: string, limit = 50): Promise<CreditTx[]> {
  const { data, error } = await supabase
    .from("credit_transactions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as CreditTx[];
}

export async function listAchievements(userId: string): Promise<Achievement[]> {
  const { data, error } = await supabase
    .from("achievements")
    .select("*")
    .eq("user_id", userId)
    .order("unlocked_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Achievement[];
}

export async function listReviewsReceived(userId: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select("*, reviewer:reviewer_id(id, full_name, avatar_url), project:project_id(id, title)")
    .eq("reviewee_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Review[];
}

export async function listCompletedProjectsForUser(userId: string): Promise<CompletedProject[]> {
  // Projects where user is owner or accepted member and status = Completed
  const { data: owned, error: e1 } = await supabase
    .from("projects")
    .select("id, title, summary, category, credits, completed_at, cover_image_url, owner_id")
    .eq("owner_id", userId)
    .eq("status", "Completed")
    .order("completed_at", { ascending: false });
  if (e1) throw e1;

  const { data: memberships, error: e2 } = await supabase
    .from("project_members")
    .select("project:project_id(id, title, summary, category, credits, completed_at, cover_image_url, owner_id, status)")
    .eq("user_id", userId);
  if (e2) throw e2;

  const memberCompleted = (memberships ?? [])
    .map((m) => (m as unknown as { project: CompletedProject & { status: string } | null }).project)
    .filter((p): p is CompletedProject & { status: string } => !!p && p.status === "Completed");

  const map = new Map<string, CompletedProject>();
  for (const p of [...(owned ?? []), ...memberCompleted] as CompletedProject[]) {
    map.set(p.id, p);
  }
  return [...map.values()].sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""));
}

export async function listReviewsIGaveOnProject(
  projectId: string,
  reviewerId: string,
): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("project_id", projectId)
    .eq("reviewer_id", reviewerId);
  if (error) throw error;
  return (data ?? []) as Review[];
}

export async function completeProject(projectId: string) {
  const { data, error } = await supabase.rpc("complete_project", { _project_id: projectId });
  if (error) throw error;
  return data;
}

export async function submitReview(params: {
  projectId: string;
  revieweeId: string;
  rating: number;
  feedback: string;
  tags: string[];
}) {
  const { data, error } = await supabase.rpc("submit_review", {
    _project_id: params.projectId,
    _reviewee_id: params.revieweeId,
    _rating: params.rating,
    _feedback: params.feedback,
    _tags: params.tags,
  });
  if (error) throw error;
  return data;
}

export function reviewSummary(reviews: Review[]) {
  if (reviews.length === 0) return { avg: 0, count: 0, dist: [0, 0, 0, 0, 0] as number[] };
  const dist = [0, 0, 0, 0, 0];
  let sum = 0;
  for (const r of reviews) {
    dist[r.rating - 1] += 1;
    sum += r.rating;
  }
  return { avg: sum / reviews.length, count: reviews.length, dist };
}

export function humanCreditError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes("Only the project owner")) return "Only the project owner can mark it complete.";
  if (msg.includes("already completed")) return "This project is already marked complete.";
  if (msg.includes("Reviews open only")) return "Reviews open only after the project is completed.";
  if (msg.includes("cannot review yourself")) return "You cannot review yourself.";
  if (msg.includes("workspace is frozen")) return "This workspace is frozen — the project has been completed.";
  if (msg.includes("duplicate key")) return "You already submitted a review for that teammate.";
  return msg;
}
