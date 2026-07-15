import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Announcement = Database["public"]["Tables"]["workspace_announcements"]["Row"];
export type WsMessage = Database["public"]["Tables"]["workspace_messages"]["Row"];
export type WsTask = Database["public"]["Tables"]["workspace_tasks"]["Row"];
export type WsFile = Database["public"]["Tables"]["workspace_files"]["Row"];
export type WsActivity = Database["public"]["Tables"]["workspace_activity"]["Row"];

export type TaskStatus = Database["public"]["Enums"]["task_status"];
export type TaskPriority = Database["public"]["Enums"]["task_priority"];

export const TASK_STATUSES: TaskStatus[] = ["Backlog", "To Do", "In Progress", "Done"];
export const TASK_PRIORITIES: TaskPriority[] = ["Low", "Medium", "High", "Urgent"];

const WS_BUCKET = "workspace-files";

type MiniProfile = { id: string; full_name: string; avatar_url: string | null; college: string | null };
const PROFILE_SELECT = "id, full_name, avatar_url, college";

export type MessageWithAuthor = WsMessage & { author: MiniProfile | null };
export type TaskWithPeople = WsTask & { assignee: MiniProfile | null; creator: MiniProfile | null };
export type FileWithUploader = WsFile & { uploader: MiniProfile | null };
export type ActivityWithActor = WsActivity & { actor: MiniProfile | null };
export type AnnouncementWithAuthor = Announcement & { author: MiniProfile | null };

// -------- Access --------

export async function isTeamMember(projectId: string, userId: string): Promise<boolean> {
  const { data: proj } = await supabase.from("projects").select("owner_id").eq("id", projectId).maybeSingle();
  if (!proj) return false;
  if (proj.owner_id === userId) return true;
  const { data: m } = await supabase
    .from("project_members")
    .select("id")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  return !!m;
}

// -------- Announcements --------

export async function listAnnouncements(projectId: string): Promise<AnnouncementWithAuthor[]> {
  const { data, error } = await supabase
    .from("workspace_announcements")
    .select(`*, author:profiles!workspace_announcements_author_id_fkey(${PROFILE_SELECT})`)
    .eq("project_id", projectId)
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as AnnouncementWithAuthor[];
}

export async function createAnnouncement(input: {
  projectId: string; authorId: string; title: string; body: string; pinned?: boolean;
}): Promise<Announcement> {
  const { data, error } = await supabase
    .from("workspace_announcements")
    .insert({
      project_id: input.projectId,
      author_id: input.authorId,
      title: input.title.trim(),
      body: input.body.trim(),
      pinned: !!input.pinned,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Announcement;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase.from("workspace_announcements").delete().eq("id", id);
  if (error) throw error;
}

// -------- Messages --------

export async function listMessages(projectId: string, limit = 100): Promise<MessageWithAuthor[]> {
  const { data, error } = await supabase
    .from("workspace_messages")
    .select(`*, author:profiles!workspace_messages_author_id_fkey(${PROFILE_SELECT})`)
    .eq("project_id", projectId)
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as unknown as MessageWithAuthor[];
}

export async function sendMessage(input: { projectId: string; authorId: string; body: string }): Promise<WsMessage> {
  const body = input.body.trim();
  if (!body) throw new Error("Message cannot be empty");
  if (body.length > 4000) throw new Error("Message too long");
  const { data, error } = await supabase
    .from("workspace_messages")
    .insert({ project_id: input.projectId, author_id: input.authorId, body })
    .select("*")
    .single();
  if (error) throw error;
  return data as WsMessage;
}

// -------- Tasks --------

export async function listTasks(projectId: string): Promise<TaskWithPeople[]> {
  const { data, error } = await supabase
    .from("workspace_tasks")
    .select(`*, assignee:profiles!workspace_tasks_assignee_id_fkey(${PROFILE_SELECT}), creator:profiles!workspace_tasks_created_by_fkey(${PROFILE_SELECT})`)
    .eq("project_id", projectId)
    .order("status")
    .order("position");
  if (error) throw error;
  return (data ?? []) as unknown as TaskWithPeople[];
}

export async function createTask(input: {
  projectId: string;
  createdBy: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
}): Promise<WsTask> {
  const title = input.title.trim();
  if (!title) throw new Error("Title required");
  const { data, error } = await supabase
    .from("workspace_tasks")
    .insert({
      project_id: input.projectId,
      created_by: input.createdBy,
      title,
      description: input.description?.trim() ?? "",
      status: input.status ?? "Backlog",
      priority: input.priority ?? "Medium",
      due_date: input.dueDate ?? null,
      assignee_id: input.assigneeId ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as WsTask;
}

export async function updateTask(id: string, patch: Partial<Pick<WsTask, "title" | "description" | "status" | "priority" | "due_date" | "assignee_id" | "position">>): Promise<void> {
  const { error } = await supabase.from("workspace_tasks").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from("workspace_tasks").delete().eq("id", id);
  if (error) throw error;
}

// -------- Files --------

export async function listFiles(projectId: string): Promise<FileWithUploader[]> {
  const { data, error } = await supabase
    .from("workspace_files")
    .select(`*, uploader:profiles!workspace_files_uploaded_by_fkey(${PROFILE_SELECT})`)
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as FileWithUploader[];
}

export async function uploadFile(input: { projectId: string; userId: string; file: File }): Promise<WsFile> {
  const { projectId, userId, file } = input;
  if (file.size > 25 * 1024 * 1024) throw new Error("File must be under 25MB");
  const safe = file.name.replace(/[^\w.\-]+/g, "_");
  const path = `${projectId}/${Date.now()}-${safe}`;
  const { error: upErr } = await supabase.storage.from(WS_BUCKET).upload(path, file, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });
  if (upErr) throw upErr;
  const { data, error } = await supabase
    .from("workspace_files")
    .insert({
      project_id: projectId,
      uploaded_by: userId,
      file_name: file.name,
      file_type: file.type || "application/octet-stream",
      file_size: file.size,
      storage_path: path,
    })
    .select("*")
    .single();
  if (error) {
    await supabase.storage.from(WS_BUCKET).remove([path]).catch(() => {});
    throw error;
  }
  return data as WsFile;
}

export async function deleteFile(f: WsFile): Promise<void> {
  await supabase.storage.from(WS_BUCKET).remove([f.storage_path]).catch(() => {});
  const { error } = await supabase.from("workspace_files").delete().eq("id", f.id);
  if (error) throw error;
}

export async function fileSignedUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(WS_BUCKET).createSignedUrl(path, 3600);
  if (error) return null;
  return data?.signedUrl ?? null;
}

// -------- Activity --------

export async function listActivity(projectId: string, limit = 50): Promise<ActivityWithActor[]> {
  const { data, error } = await supabase
    .from("workspace_activity")
    .select(`*, actor:profiles!workspace_activity_actor_id_fkey(${PROFILE_SELECT})`)
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as unknown as ActivityWithActor[];
}

export function humanBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
