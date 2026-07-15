import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type ProjectStatus = "Open" | "In Progress" | "Completed";
export type ProjectDifficulty = "Beginner" | "Intermediate" | "Advanced";

export const PROJECT_STATUSES: ProjectStatus[] = ["Open", "In Progress", "Completed"];
export const PROJECT_DIFFICULTIES: ProjectDifficulty[] = ["Beginner", "Intermediate", "Advanced"];

export const PROJECT_CATEGORIES = [
  "AI / ML",
  "Web",
  "Mobile",
  "Design",
  "Backend",
  "Data",
  "Security",
  "DevOps",
  "Hardware / IoT",
  "Research",
  "Other",
] as const;

export const PROJECT_DURATIONS = [
  "< 2 weeks",
  "2–4 weeks",
  "1–2 months",
  "2–3 months",
  "3+ months",
] as const;

export type Project = {
  id: string;
  owner_id: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  skills: string[];
  tech_stack: string[];
  roles: string[];
  team_size: number;
  duration: string;
  difficulty: ProjectDifficulty;
  credits: number;
  status: ProjectStatus;
  cover_image_url: string | null;
  created_at: string;
  updated_at: string;
  completed_at?: string | null;
  workspace_frozen?: boolean;
};

export type ProjectWithOwner = Project & {
  owner: {
    id: string;
    full_name: string;
    avatar_url: string | null;
    college: string | null;
    reputation: number;
  } | null;
};

export type Attachment = Database["public"]["Tables"]["project_attachments"]["Row"];

export type ProjectInput = {
  title: string;
  summary: string;
  description: string;
  category: string;
  skills: string[];
  tech_stack: string[];
  roles: string[];
  team_size: number;
  duration: string;
  difficulty: ProjectDifficulty;
  credits: number;
  status: ProjectStatus;
  cover_image_url?: string | null;
};

export type ListParams = {
  search?: string;
  category?: string;
  status?: ProjectStatus | "All";
  difficulty?: ProjectDifficulty | "All";
  skill?: string;
  sort?: "newest" | "credits" | "oldest";
  page?: number;
  pageSize?: number;
};

const OWNER_SELECT = "id, full_name, avatar_url, college, reputation";
const OWNER_FK = "projects_owner_profile_fkey";

// -------- Queries --------
export async function listProjects(params: ListParams) {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 12;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let q = supabase
    .from("projects")
    .select(`*, owner:profiles!${OWNER_FK}(${OWNER_SELECT})`, { count: "exact" });

  if (params.search && params.search.trim()) {
    const s = params.search.trim().replace(/[%,]/g, " ");
    q = q.or(`title.ilike.%${s}%,summary.ilike.%${s}%,description.ilike.%${s}%`);
  }
  if (params.category && params.category !== "All") q = q.eq("category", params.category);
  if (params.status && params.status !== "All") q = q.eq("status", params.status);
  if (params.difficulty && params.difficulty !== "All") q = q.eq("difficulty", params.difficulty);
  if (params.skill) q = q.contains("skills", [params.skill]);

  switch (params.sort) {
    case "credits":
      q = q.order("credits", { ascending: false });
      break;
    case "oldest":
      q = q.order("created_at", { ascending: true });
      break;
    default:
      q = q.order("created_at", { ascending: false });
  }

  const { data, error, count } = await q.range(from, to);
  if (error) throw error;
  return { items: (data ?? []) as unknown as ProjectWithOwner[], count: count ?? 0, page, pageSize };
}

export async function getProject(id: string): Promise<ProjectWithOwner | null> {
  const { data, error } = await supabase
    .from("projects")
    .select(`*, owner:profiles!${OWNER_FK}(${OWNER_SELECT})`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as unknown as ProjectWithOwner) ?? null;
}

export async function listAttachments(projectId: string): Promise<Attachment[]> {
  const { data, error } = await supabase
    .from("project_attachments")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// -------- Mutations --------
export async function createProject(userId: string, input: ProjectInput): Promise<Project> {
  const { data, error } = await supabase
    .from("projects")
    .insert({ owner_id: userId, ...input })
    .select("*")
    .single();
  if (error) throw error;
  return data as unknown as Project;
}

export async function updateProject(id: string, patch: Partial<ProjectInput>): Promise<Project> {
  const { data, error } = await supabase
    .from("projects")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as unknown as Project;
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw error;
}

// -------- Storage (project-media bucket) --------
const BUCKET = "project-media";

export async function uploadProjectFile(
  userId: string,
  projectId: string,
  file: File,
): Promise<{ path: string }> {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${userId}/${projectId}/${Date.now()}-${safe}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw error;
  return { path };
}

export async function signedUrl(path: string, expiresIn = 60 * 60 * 24 * 7): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresIn);
  if (error) return null;
  return data?.signedUrl ?? null;
}

export async function addAttachment(
  userId: string,
  projectId: string,
  file: File,
  kind: "image" | "file",
): Promise<Attachment> {
  const { path } = await uploadProjectFile(userId, projectId, file);
  const { data, error } = await supabase
    .from("project_attachments")
    .insert({
      project_id: projectId,
      owner_id: userId,
      storage_path: path,
      file_name: file.name,
      file_type: file.type || "application/octet-stream",
      file_size: file.size,
      kind,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Attachment;
}

export async function deleteAttachment(att: Attachment): Promise<void> {
  await supabase.storage.from(BUCKET).remove([att.storage_path]);
  const { error } = await supabase.from("project_attachments").delete().eq("id", att.id);
  if (error) throw error;
}

export function formatRelative(iso: string): string {
  const d = new Date(iso).getTime();
  const diff = Date.now() - d;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const day = Math.floor(h / 24);
  if (day < 30) return `${day}d ago`;
  const mo = Math.floor(day / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}
