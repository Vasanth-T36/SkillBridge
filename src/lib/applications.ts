import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type ApplicationStatus = "Pending" | "Accepted" | "Rejected" | "Withdrawn";

export type ApplicationRow = Database["public"]["Tables"]["applications"]["Row"];
export type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];
export type ProjectMemberRow = Database["public"]["Tables"]["project_members"]["Row"];

export type ApplicantProfile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  college: string | null;
  department: string | null;
  skills: string[] | null;
  credits: number;
  reputation: number;
  portfolio: Database["public"]["Tables"]["profiles"]["Row"]["portfolio"];
};

export type ProjectSlim = {
  id: string;
  title: string;
  status: string;
  team_size: number;
  owner_id: string;
};

export type ApplicationWithApplicant = ApplicationRow & {
  applicant: ApplicantProfile | null;
  project: ProjectSlim | null;
};

const APPLICANT_SELECT = "id, full_name, avatar_url, college, department, skills, credits, reputation, portfolio";
const PROJECT_SELECT = "id, title, status, team_size, owner_id";

// ----- Queries -----

export async function getMyApplication(projectId: string, userId: string): Promise<ApplicationRow | null> {
  const { data, error } = await supabase
    .from("applications")
    .select("*")
    .eq("project_id", projectId)
    .eq("applicant_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

export async function listMyApplications(userId: string): Promise<ApplicationWithApplicant[]> {
  const { data, error } = await supabase
    .from("applications")
    .select(`*, project:projects!applications_project_id_fkey(${PROJECT_SELECT}), applicant:profiles!applications_applicant_id_fkey(${APPLICANT_SELECT})`)
    .eq("applicant_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as ApplicationWithApplicant[];
}

export async function listApplicationsForOwner(userId: string): Promise<ApplicationWithApplicant[]> {
  const { data, error } = await supabase
    .from("applications")
    .select(`*, project:projects!applications_project_id_fkey(${PROJECT_SELECT}), applicant:profiles!applications_applicant_id_fkey(${APPLICANT_SELECT})`)
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as ApplicationWithApplicant[];
}

export async function listApplicationsForProject(projectId: string): Promise<ApplicationWithApplicant[]> {
  const { data, error } = await supabase
    .from("applications")
    .select(`*, project:projects!applications_project_id_fkey(${PROJECT_SELECT}), applicant:profiles!applications_applicant_id_fkey(${APPLICANT_SELECT})`)
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as ApplicationWithApplicant[];
}

export async function countAccepted(projectId: string): Promise<number> {
  const { count, error } = await supabase
    .from("applications")
    .select("id", { count: "exact", head: true })
    .eq("project_id", projectId)
    .eq("status", "Accepted");
  if (error) throw error;
  return count ?? 0;
}

export async function listProjectMembers(projectId: string) {
  const { data, error } = await supabase
    .from("project_members")
    .select(`*, user:profiles!project_members_user_id_fkey(${APPLICANT_SELECT})`)
    .eq("project_id", projectId)
    .order("joined_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// ----- Mutations -----

export async function applyToProject(params: {
  projectId: string;
  applicantId: string;
  ownerId: string;
  proposal: string;
}): Promise<ApplicationRow> {
  const { data, error } = await supabase
    .from("applications")
    .insert({
      project_id: params.projectId,
      applicant_id: params.applicantId,
      owner_id: params.ownerId, // overwritten by trigger to project.owner_id
      proposal: params.proposal.trim(),
      status: "Pending" as ApplicationStatus,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as ApplicationRow;
}

export async function withdrawApplication(applicationId: string): Promise<void> {
  const { error } = await supabase
    .from("applications")
    .update({ status: "Withdrawn" as ApplicationStatus })
    .eq("id", applicationId);
  if (error) throw error;
}

export async function respondToApplication(
  applicationId: string,
  decision: "Accepted" | "Rejected",
): Promise<void> {
  const { error } = await supabase
    .from("applications")
    .update({ status: decision as ApplicationStatus })
    .eq("id", applicationId);
  if (error) throw error;
}

// ----- Notifications -----

export async function listNotifications(userId: string, limit = 50): Promise<NotificationRow[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function countUnreadNotifications(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("read", false);
  if (error) throw error;
  return count ?? 0;
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await supabase.from("notifications").update({ read: true }).eq("id", id);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", userId)
    .eq("read", false);
  if (error) throw error;
}

export function humanApplicationError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (/duplicate key|applications_unique_per_project/i.test(raw))
    return "You've already applied to this project.";
  if (/not accepting applications/i.test(raw)) return "This project isn't accepting applications.";
  if (/team is already full/i.test(raw)) return "This project's team is already full.";
  if (/cannot apply to your own/i.test(raw)) return "You can't apply to your own project.";
  if (/applications_not_self/i.test(raw)) return "You can't apply to your own project.";
  return raw.replace(/^new row.*/i, "Could not submit application.");
}
