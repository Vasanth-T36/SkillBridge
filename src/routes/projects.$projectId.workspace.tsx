import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, MessageSquare, LayoutGrid, Folder, Activity as ActivityIcon,
  LayoutDashboard, Megaphone, Loader2, Plus, Upload, Download, Trash2,
  Calendar, Pin, X, AlertCircle, Send, Users as UsersIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { SkillTag } from "@/components/SkillTag";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import { getProject, formatRelative, type ProjectWithOwner } from "@/lib/projects";
import { listProjectMembers } from "@/lib/applications";
import { supabase } from "@/integrations/supabase/client";
import {
  isTeamMember,
  listAnnouncements, createAnnouncement, deleteAnnouncement,
  listMessages, sendMessage, type MessageWithAuthor,
  listTasks, createTask, updateTask, deleteTask,
  listFiles, uploadFile, deleteFile, fileSignedUrl, humanBytes,
  listActivity,
  TASK_STATUSES, TASK_PRIORITIES, type TaskStatus, type TaskPriority, type TaskWithPeople,
} from "@/lib/workspace";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects/$projectId/workspace")({
  head: () => ({ meta: [{ title: "Workspace · SkillBridge" }] }),
  component: Workspace,
  errorComponent: ({ error }) => (
    <AppShell title="Workspace"><div className="p-10 text-center text-muted-foreground">{String(error)}</div></AppShell>
  ),
  notFoundComponent: () => (
    <AppShell title="Workspace"><div className="p-10 text-center text-muted-foreground">Workspace not found.</div></AppShell>
  ),
});

type TabKey = "overview" | "chat" | "tasks" | "files" | "activity";
const TABS: { key: TabKey; label: string; icon: typeof MessageSquare }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "chat", label: "Chat", icon: MessageSquare },
  { key: "tasks", label: "Tasks", icon: LayoutGrid },
  { key: "files", label: "Files", icon: Folder },
  { key: "activity", label: "Activity", icon: ActivityIcon },
];

function Workspace() {
  const { projectId } = Route.useParams();
  const { user } = useAuth();
  const [tab, setTab] = useState<TabKey>("overview");

  const projectQ = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => getProject(projectId),
  });

  const accessQ = useQuery({
    queryKey: ["workspace-access", projectId, user?.id],
    queryFn: () => (user ? isTeamMember(projectId, user.id) : Promise.resolve(false)),
    enabled: !!user,
  });

  const membersQ = useQuery({
    queryKey: ["project-members", projectId],
    queryFn: () => listProjectMembers(projectId),
  });

  if (projectQ.isLoading || accessQ.isLoading) {
    return (
      <AppShell title="Workspace">
        <div className="grid place-items-center p-20 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </AppShell>
    );
  }

  const project = projectQ.data;
  if (!project) {
    return <AppShell title="Workspace"><div className="p-10 text-center text-muted-foreground">Project not found.</div></AppShell>;
  }

  if (!accessQ.data) {
    return (
      <AppShell title="Workspace">
        <div className="mx-auto max-w-lg p-10 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-muted"><AlertCircle className="h-7 w-7 text-muted-foreground" /></div>
          <h2 className="mt-4 font-display text-xl font-bold">Restricted workspace</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Only the project owner and accepted team members can access this workspace.
          </p>
          <Link
            to="/projects/$projectId"
            params={{ projectId }}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-white shadow-soft"
          >
            <ArrowLeft className="h-4 w-4" /> Back to project
          </Link>
        </div>
      </AppShell>
    );
  }

  const isOwner = user?.id === project.owner_id;
  const teamProfiles = buildTeamProfiles(project, membersQ.data ?? []);

  return (
    <AppShell title={project.title}>
      <div className="mx-auto max-w-7xl p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <Link to="/projects/$projectId" params={{ projectId }} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to project
            </Link>
            <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{project.title}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <SkillTag variant={project.status === "Open" ? "emerald" : "brand"}>● {project.status}</SkillTag>
              <SkillTag>{project.category}</SkillTag>
              <span className="text-xs text-muted-foreground">{teamProfiles.length} member{teamProfiles.length === 1 ? "" : "s"}</span>
            </div>
          </div>
          <div className="flex -space-x-2">
            {teamProfiles.slice(0, 6).map((p) => (
              <Avatar key={p.id} initials={initialsOf(p.full_name)} color={avatarColorFor(p.id)} imageUrl={p.avatar_url} size="sm" />
            ))}
          </div>
        </div>

        <div className="sticky top-16 z-10 -mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-border bg-background/80 px-4 backdrop-blur sm:mx-0 sm:px-0">
          {project.workspace_frozen ? null : null}
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  "inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors",
                  active ? "border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" /> {t.label}
              </button>
            );
          })}
        </div>

        {project.workspace_frozen ? (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald/40 bg-emerald/10 p-4">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-emerald/25 text-emerald-foreground">🏆</div>
            <div className="flex-1 text-sm">
              <div className="font-semibold text-emerald-foreground">This workspace is frozen — project completed</div>
              <div className="text-muted-foreground">Chat, tasks, files, and announcements are now read-only. Head back to the project page to leave reviews for your teammates.</div>
            </div>
            <Link to="/projects/$projectId" params={{ projectId }} className="rounded-lg bg-gradient-brand px-3 py-1.5 text-xs font-semibold text-white">Leave reviews</Link>
          </div>
        ) : null}

        {tab === "overview" && (
          <OverviewTab
            project={project}
            teamProfiles={teamProfiles}
            isOwner={isOwner}
            userId={user!.id}
          />
        )}
        {tab === "chat" && <ChatTab projectId={projectId} userId={user!.id} team={teamProfiles} />}
        {tab === "tasks" && <TasksTab projectId={projectId} userId={user!.id} isOwner={isOwner} team={teamProfiles} />}
        {tab === "files" && <FilesTab projectId={projectId} userId={user!.id} isOwner={isOwner} />}
        {tab === "activity" && <ActivityTab projectId={projectId} />}
      </div>
    </AppShell>
  );
}

// ---------------- Team helpers ----------------

type TeamProfile = { id: string; full_name: string; avatar_url: string | null; college: string | null; role: string };

function buildTeamProfiles(project: ProjectWithOwner, members: Awaited<ReturnType<typeof listProjectMembers>>): TeamProfile[] {
  const list: TeamProfile[] = [];
  if (project.owner) {
    list.push({
      id: project.owner.id,
      full_name: project.owner.full_name,
      avatar_url: project.owner.avatar_url,
      college: project.owner.college,
      role: "Owner",
    });
  }
  for (const m of members) {
    const u = (m as unknown as { user: { id: string; full_name: string; avatar_url: string | null; college: string | null } | null; role: string; user_id: string }).user;
    if (u && !list.some((x) => x.id === u.id)) {
      list.push({ id: u.id, full_name: u.full_name, avatar_url: u.avatar_url, college: u.college, role: m.role || "Member" });
    }
  }
  return list;
}

// ---------------- Overview ----------------

function OverviewTab({ project, teamProfiles, isOwner, userId }: {
  project: ProjectWithOwner; teamProfiles: TeamProfile[]; isOwner: boolean; userId: string;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const annQ = useQuery({
    queryKey: ["ws-announcements", project.id],
    queryFn: () => listAnnouncements(project.id),
  });

  const delM = useMutation({
    mutationFn: (id: string) => deleteAnnouncement(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ws-announcements", project.id] }),
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <h2 className="font-display text-lg font-bold">About</h2>
          <p className="mt-2 text-sm text-muted-foreground">{project.summary}</p>
          {project.description ? (
            <p className="mt-3 whitespace-pre-wrap text-sm text-foreground/85">{project.description}</p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-border bg-card shadow-soft">
          <header className="flex items-center justify-between border-b border-border p-5">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-brand" />
              <h2 className="font-display text-lg font-bold">Announcements</h2>
            </div>
            {isOwner && (
              <button
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-brand px-3 py-1.5 text-xs font-semibold text-white shadow-soft"
              >
                <Plus className="h-3.5 w-3.5" /> New
              </button>
            )}
          </header>
          <div className="divide-y divide-border">
            {annQ.isLoading ? (
              <div className="p-6 text-center text-sm text-muted-foreground"><Loader2 className="mx-auto h-4 w-4 animate-spin" /></div>
            ) : (annQ.data ?? []).length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No announcements yet. {isOwner ? "Post the first update to keep your team aligned." : "The owner hasn't posted anything yet."}
              </div>
            ) : (
              annQ.data!.map((a) => (
                <article key={a.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {a.pinned && <Pin className="h-3.5 w-3.5 text-amber-foreground" />}
                        <h3 className="font-semibold">{a.title}</h3>
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {a.author?.full_name || "Someone"} · {formatRelative(a.created_at)}
                      </div>
                    </div>
                    {isOwner && (
                      <button onClick={() => delM.mutate(a.id)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {a.body && <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/85">{a.body}</p>}
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <div className="flex items-center gap-2">
            <UsersIcon className="h-4 w-4 text-brand" />
            <h2 className="font-display text-lg font-bold">Team roster</h2>
          </div>
          <ul className="mt-3 space-y-3">
            {teamProfiles.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <Avatar initials={initialsOf(p.full_name)} color={avatarColorFor(p.id)} imageUrl={p.avatar_url} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{p.full_name}</div>
                  <div className="truncate text-[11px] text-muted-foreground">{p.college || "—"}</div>
                </div>
                <SkillTag variant={p.role === "Owner" ? "brand" : "default"}>{p.role}</SkillTag>
              </li>
            ))}
          </ul>
        </section>
      </aside>

      {open && (
        <AnnouncementDialog
          projectId={project.id}
          userId={userId}
          onClose={() => setOpen(false)}
          onCreated={() => qc.invalidateQueries({ queryKey: ["ws-announcements", project.id] })}
        />
      )}
    </div>
  );
}

function AnnouncementDialog({ projectId, userId, onClose, onCreated }: {
  projectId: string; userId: string; onClose: () => void; onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const mut = useMutation({
    mutationFn: () => createAnnouncement({ projectId, authorId: userId, title, body, pinned }),
    onSuccess: () => { toast.success("Announcement posted"); onCreated(); onClose(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to post"),
  });
  return (
    <Modal onClose={onClose} title="New announcement">
      <label className="mt-2 block text-xs font-semibold">Title</label>
      <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 120))} className="mt-1 w-full rounded-lg border border-border bg-background p-2.5 text-sm outline-none focus:ring-2 focus:ring-brand/50" />
      <label className="mt-3 block text-xs font-semibold">Message</label>
      <textarea value={body} onChange={(e) => setBody(e.target.value.slice(0, 2000))} rows={5} className="mt-1 w-full resize-none rounded-lg border border-border bg-background p-2.5 text-sm outline-none focus:ring-2 focus:ring-brand/50" />
      <label className="mt-3 inline-flex items-center gap-2 text-xs font-medium">
        <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> Pin to top
      </label>
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onClose} className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold hover:bg-muted">Cancel</button>
        <button
          onClick={() => mut.mutate()}
          disabled={mut.isPending || !title.trim()}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white shadow-soft disabled:opacity-60"
        >
          {mut.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Post
        </button>
      </div>
    </Modal>
  );
}

// ---------------- Chat ----------------

function ChatTab({ projectId, userId, team }: { projectId: string; userId: string; team: TeamProfile[] }) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState("");
  const scrollerRef = useRef<HTMLDivElement>(null);

  const msgsQ = useQuery({
    queryKey: ["ws-messages", projectId],
    queryFn: () => listMessages(projectId),
  });

  useEffect(() => {
    const channel = supabase
      .channel(`ws-msg-${projectId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "workspace_messages", filter: `project_id=eq.${projectId}` },
        () => { qc.invalidateQueries({ queryKey: ["ws-messages", projectId] }); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [projectId, qc]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgsQ.data]);

  const sendM = useMutation({
    mutationFn: () => sendMessage({ projectId, authorId: userId, body: draft }),
    onSuccess: () => {
      setDraft("");
      qc.invalidateQueries({ queryKey: ["ws-messages", projectId] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to send"),
  });

  const teamMap = useMemo(() => new Map(team.map((t) => [t.id, t])), [team]);

  return (
    <div className="flex h-[calc(100vh-16rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      <div ref={scrollerRef} className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
        {msgsQ.isLoading ? (
          <div className="grid h-full place-items-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
        ) : (msgsQ.data ?? []).length === 0 ? (
          <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">
            <div>
              <MessageSquare className="mx-auto h-8 w-8 opacity-40" />
              <p className="mt-2">No messages yet. Say hi to your team.</p>
            </div>
          </div>
        ) : (
          groupByDay(msgsQ.data!).map((group) => (
            <div key={group.day} className="space-y-3">
              <div className="text-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{group.day}</div>
              {group.items.map((m) => <MessageRow key={m.id} m={m} me={m.author_id === userId} team={teamMap} />)}
            </div>
          ))
        )}
      </div>
      <div className="border-t border-border p-3">
        <div className="flex items-end gap-2 rounded-xl border border-border bg-background px-3 py-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (draft.trim() && !sendM.isPending) sendM.mutate(); }
            }}
            placeholder="Message your team… (Enter to send, Shift+Enter for newline)"
            rows={1}
            className="max-h-32 flex-1 resize-none bg-transparent text-sm outline-none"
          />
          <button
            onClick={() => sendM.mutate()}
            disabled={!draft.trim() || sendM.isPending}
            className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-brand text-white disabled:opacity-50"
          >
            {sendM.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

function MessageRow({ m, me, team }: { m: MessageWithAuthor; me: boolean; team: Map<string, TeamProfile> }) {
  const author = m.author ?? team.get(m.author_id) ?? null;
  const name = author?.full_name || "Member";
  return (
    <div className={cn("flex gap-2", me && "flex-row-reverse")}>
      <Avatar initials={initialsOf(name)} color={avatarColorFor(m.author_id)} imageUrl={author?.avatar_url ?? null} size="sm" />
      <div className={cn("max-w-[75%] rounded-2xl px-3.5 py-2 text-sm", me ? "bg-gradient-brand text-white" : "bg-muted text-foreground")}>
        {!me && <div className="mb-0.5 text-[11px] font-semibold opacity-80">{name}</div>}
        <div className="whitespace-pre-wrap break-words">{m.body}</div>
        <div className={cn("mt-1 text-[10px]", me ? "text-white/70" : "text-muted-foreground")}>
          {new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
        </div>
      </div>
    </div>
  );
}

function groupByDay(msgs: MessageWithAuthor[]) {
  const map = new Map<string, MessageWithAuthor[]>();
  for (const m of msgs) {
    const d = new Date(m.created_at);
    const key = d.toDateString() === new Date().toDateString()
      ? "Today"
      : d.toLocaleDateString([], { month: "short", day: "numeric" });
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(m);
  }
  return Array.from(map.entries()).map(([day, items]) => ({ day, items }));
}

// ---------------- Tasks (Kanban) ----------------

function TasksTab({ projectId, userId, isOwner, team }: {
  projectId: string; userId: string; isOwner: boolean; team: TeamProfile[];
}) {
  const qc = useQueryClient();
  const tasksQ = useQuery({
    queryKey: ["ws-tasks", projectId],
    queryFn: () => listTasks(projectId),
  });

  useEffect(() => {
    const channel = supabase
      .channel(`ws-tasks-${projectId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "workspace_tasks", filter: `project_id=eq.${projectId}` },
        () => qc.invalidateQueries({ queryKey: ["ws-tasks", projectId] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [projectId, qc]);

  const [openNew, setOpenNew] = useState<TaskStatus | null>(null);
  const [editTask, setEditTask] = useState<TaskWithPeople | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  const moveM = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => updateTask(id, { status }),
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ["ws-tasks", projectId] });
      const prev = qc.getQueryData<TaskWithPeople[]>(["ws-tasks", projectId]);
      qc.setQueryData<TaskWithPeople[]>(["ws-tasks", projectId], (old) =>
        (old ?? []).map((t) => (t.id === id ? { ...t, status } : t)),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["ws-tasks", projectId], ctx.prev);
      toast.error("Failed to move task");
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["ws-tasks", projectId] }),
  });

  const tasks = tasksQ.data ?? [];
  const byStatus = (s: TaskStatus) => tasks.filter((t) => t.status === s);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl font-bold">Task board</h2>
          <p className="text-xs text-muted-foreground">Drag cards between columns to update status.</p>
        </div>
        <button
          onClick={() => setOpenNew("Backlog")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-brand px-3 py-2 text-sm font-semibold text-white shadow-soft"
        >
          <Plus className="h-4 w-4" /> New task
        </button>
      </div>

      {tasksQ.isLoading ? (
        <div className="grid place-items-center p-10 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {TASK_STATUSES.map((status) => (
            <div
              key={status}
              onDragOver={(e) => { e.preventDefault(); }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || dragId;
                if (id) {
                  const t = tasks.find((x) => x.id === id);
                  if (t && t.status !== status) moveM.mutate({ id, status });
                }
                setDragId(null);
              }}
              className="flex min-h-[200px] flex-col rounded-2xl border border-border bg-card/50 p-3"
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={cn("h-2 w-2 rounded-full", statusDot(status))} />
                  <h3 className="text-sm font-semibold">{status}</h3>
                  <span className="text-xs text-muted-foreground">{byStatus(status).length}</span>
                </div>
                <button onClick={() => setOpenNew(status)} className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex-1 space-y-2">
                {byStatus(status).map((t) => (
                  <TaskCard
                    key={t.id}
                    t={t}
                    onDragStart={() => setDragId(t.id)}
                    onClick={() => setEditTask(t)}
                  />
                ))}
                {byStatus(status).length === 0 && (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    Drop tasks here
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {openNew && (
        <TaskDialog
          mode="create"
          initialStatus={openNew}
          projectId={projectId}
          userId={userId}
          team={team}
          onClose={() => setOpenNew(null)}
        />
      )}
      {editTask && (
        <TaskDialog
          mode="edit"
          task={editTask}
          projectId={projectId}
          userId={userId}
          team={team}
          canDelete={isOwner || editTask.created_by === userId}
          onClose={() => setEditTask(null)}
        />
      )}
    </div>
  );
}

function statusDot(s: TaskStatus) {
  switch (s) {
    case "Backlog": return "bg-muted-foreground/40";
    case "To Do": return "bg-brand";
    case "In Progress": return "bg-amber-foreground";
    case "Done": return "bg-emerald-foreground";
  }
}

function priorityStyle(p: TaskPriority) {
  switch (p) {
    case "Low": return "bg-muted text-muted-foreground";
    case "Medium": return "bg-brand/10 text-brand-foreground";
    case "High": return "bg-amber/20 text-amber-foreground";
    case "Urgent": return "bg-rose-500/15 text-rose-500";
  }
}

function TaskCard({ t, onDragStart, onClick }: { t: TaskWithPeople; onDragStart: () => void; onClick: () => void }) {
  const assignee = t.assignee;
  const overdue = t.due_date && t.status !== "Done" && new Date(t.due_date) < new Date(new Date().toDateString());
  return (
    <button
      draggable
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; onDragStart(); }}
      onClick={onClick}
      className="group w-full cursor-grab rounded-xl border border-border bg-background p-3 text-left shadow-sm transition hover:border-brand/50 hover:shadow-soft active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-semibold leading-snug">{t.title}</h4>
        <span className={cn("shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold", priorityStyle(t.priority))}>{t.priority}</span>
      </div>
      {t.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{t.description}</p>}
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          {t.due_date && (
            <span className={cn("inline-flex items-center gap-1", overdue && "text-rose-500")}>
              <Calendar className="h-3 w-3" />
              {new Date(t.due_date).toLocaleDateString([], { month: "short", day: "numeric" })}
            </span>
          )}
        </div>
        {assignee ? (
          <Avatar initials={initialsOf(assignee.full_name)} color={avatarColorFor(assignee.id)} imageUrl={assignee.avatar_url} size="sm" />
        ) : (
          <span className="text-[10px] text-muted-foreground">Unassigned</span>
        )}
      </div>
    </button>
  );
}

function TaskDialog(props: {
  mode: "create" | "edit";
  task?: TaskWithPeople;
  initialStatus?: TaskStatus;
  projectId: string;
  userId: string;
  team: TeamProfile[];
  canDelete?: boolean;
  onClose: () => void;
}) {
  const { mode, task, initialStatus, projectId, userId, team, canDelete, onClose } = props;
  const qc = useQueryClient();
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? initialStatus ?? "Backlog");
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "Medium");
  const [dueDate, setDueDate] = useState<string>(task?.due_date ?? "");
  const [assigneeId, setAssigneeId] = useState<string>(task?.assignee_id ?? "");

  const invalidate = () => qc.invalidateQueries({ queryKey: ["ws-tasks", projectId] });

  const createM = useMutation({
    mutationFn: () => createTask({
      projectId, createdBy: userId, title, description, status, priority,
      dueDate: dueDate || null, assigneeId: assigneeId || null,
    }),
    onSuccess: () => { toast.success("Task created"); invalidate(); onClose(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const updateM = useMutation({
    mutationFn: () => updateTask(task!.id, {
      title, description, status, priority, due_date: dueDate || null, assignee_id: assigneeId || null,
    }),
    onSuccess: () => { toast.success("Task updated"); invalidate(); onClose(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const deleteM = useMutation({
    mutationFn: () => deleteTask(task!.id),
    onSuccess: () => { toast.success("Task deleted"); invalidate(); onClose(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const saving = createM.isPending || updateM.isPending;

  return (
    <Modal onClose={onClose} title={mode === "create" ? "New task" : "Edit task"}>
      <label className="mt-2 block text-xs font-semibold">Title</label>
      <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 200))} className="mt-1 w-full rounded-lg border border-border bg-background p-2.5 text-sm outline-none focus:ring-2 focus:ring-brand/50" />
      <label className="mt-3 block text-xs font-semibold">Description</label>
      <textarea value={description} onChange={(e) => setDescription(e.target.value.slice(0, 2000))} rows={4} className="mt-1 w-full resize-none rounded-lg border border-border bg-background p-2.5 text-sm outline-none focus:ring-2 focus:ring-brand/50" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} className="mt-1 w-full rounded-lg border border-border bg-background p-2.5 text-sm">
            {TASK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold">Priority</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className="mt-1 w-full rounded-lg border border-border bg-background p-2.5 text-sm">
            {TASK_PRIORITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold">Due date</label>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background p-2.5 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold">Assignee</label>
          <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background p-2.5 text-sm">
            <option value="">Unassigned</option>
            {team.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between gap-2">
        <div>
          {mode === "edit" && canDelete && (
            <button
              onClick={() => { if (confirm("Delete this task?")) deleteM.mutate(); }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-rose-500 hover:bg-rose-500/10"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold hover:bg-muted">Cancel</button>
          <button
            onClick={() => (mode === "create" ? createM.mutate() : updateM.mutate())}
            disabled={saving || !title.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white shadow-soft disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "create" ? "Create" : "Save"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ---------------- Files ----------------

function FilesTab({ projectId, userId, isOwner }: { projectId: string; userId: string; isOwner: boolean }) {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const filesQ = useQuery({
    queryKey: ["ws-files", projectId],
    queryFn: () => listFiles(projectId),
  });

  const uploadM = useMutation({
    mutationFn: (file: File) => uploadFile({ projectId, userId, file }),
    onSuccess: () => { toast.success("File uploaded"); qc.invalidateQueries({ queryKey: ["ws-files", projectId] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Upload failed"),
  });

  const deleteM = useMutation({
    mutationFn: (f: NonNullable<typeof filesQ.data>[number]) => deleteFile(f),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ws-files", projectId] }),
  });

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    for (const f of Array.from(files)) {
      await uploadM.mutateAsync(f).catch(() => {});
    }
  };

  const openFile = async (path: string) => {
    const url = await fileSignedUrl(path);
    if (url) window.open(url, "_blank");
    else toast.error("Could not generate download link");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl font-bold">Shared files</h2>
          <p className="text-xs text-muted-foreground">Only your team can view or download these.</p>
        </div>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); onFiles(e.dataTransfer.files); }}
        className={cn(
          "rounded-2xl border-2 border-dashed p-8 text-center transition",
          dragOver ? "border-brand bg-brand/5" : "border-border bg-card/50",
        )}
      >
        <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
        <p className="mt-2 text-sm font-medium">Drop files to upload</p>
        <p className="text-xs text-muted-foreground">or</p>
        <button
          onClick={() => inputRef.current?.click()}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-gradient-brand px-3 py-1.5 text-xs font-semibold text-white shadow-soft"
        >
          <Plus className="h-3.5 w-3.5" /> Choose files
        </button>
        <input ref={inputRef} type="file" multiple hidden onChange={(e) => onFiles(e.target.files)} />
        {uploadM.isPending && (
          <div className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading…
          </div>
        )}
      </div>

      {filesQ.isLoading ? (
        <div className="grid place-items-center p-10 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
      ) : (filesQ.data ?? []).length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No files yet. Upload designs, docs, or references your team needs.
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card shadow-soft">
          {filesQ.data!.map((f) => (
            <li key={f.id} className="flex items-center gap-3 p-4">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-muted text-muted-foreground">
                <Folder className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <button onClick={() => openFile(f.storage_path)} className="block truncate text-sm font-semibold hover:text-brand">
                  {f.file_name}
                </button>
                <div className="truncate text-[11px] text-muted-foreground">
                  {humanBytes(f.file_size)} · {f.uploader?.full_name || "Someone"} · {formatRelative(f.created_at)}
                </div>
              </div>
              <button onClick={() => openFile(f.storage_path)} className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                <Download className="h-4 w-4" />
              </button>
              {(isOwner || f.uploaded_by === userId) && (
                <button onClick={() => { if (confirm("Delete this file?")) deleteM.mutate(f); }} className="rounded-md p-2 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-500">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------- Activity ----------------

function ActivityTab({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const actQ = useQuery({
    queryKey: ["ws-activity", projectId],
    queryFn: () => listActivity(projectId),
  });

  useEffect(() => {
    const channel = supabase
      .channel(`ws-act-${projectId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "workspace_activity", filter: `project_id=eq.${projectId}` },
        () => qc.invalidateQueries({ queryKey: ["ws-activity", projectId] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [projectId, qc]);

  return (
    <div className="rounded-2xl border border-border bg-card shadow-soft">
      <header className="border-b border-border p-5">
        <h2 className="font-display text-lg font-bold">Activity</h2>
        <p className="text-xs text-muted-foreground">Everything happening in this workspace.</p>
      </header>
      {actQ.isLoading ? (
        <div className="grid place-items-center p-10 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
      ) : (actQ.data ?? []).length === 0 ? (
        <div className="p-10 text-center text-sm text-muted-foreground">No activity yet.</div>
      ) : (
        <ol className="divide-y divide-border">
          {actQ.data!.map((a) => (
            <li key={a.id} className="flex items-start gap-3 p-4">
              <Avatar initials={initialsOf(a.actor?.full_name)} color={avatarColorFor(a.actor_id ?? a.id)} imageUrl={a.actor?.avatar_url ?? null} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-sm">
                  <span className="font-semibold">{a.actor?.full_name || "Someone"}</span>{" "}
                  <span className="text-muted-foreground">{a.summary}</span>
                </div>
                <div className="text-[11px] text-muted-foreground">{formatRelative(a.created_at)}</div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

// ---------------- Shared ----------------

function Modal({ children, title, onClose }: { children: React.ReactNode; title: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-glow" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h3 className="font-display text-xl font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
