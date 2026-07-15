import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { X, Upload, Loader2, Trash2, Image as ImageIcon, Paperclip } from "lucide-react";
import { z } from "zod";
import {
  PROJECT_CATEGORIES,
  PROJECT_DIFFICULTIES,
  PROJECT_DURATIONS,
  PROJECT_STATUSES,
  type ProjectDifficulty,
  type ProjectStatus,
  type ProjectInput,
  type Project,
  type Attachment,
  createProject,
  updateProject,
  deleteProject,
  addAttachment,
  deleteAttachment as deleteAttachmentApi,
  uploadProjectFile,
  signedUrl,
} from "@/lib/projects";
import { useAuth } from "@/lib/auth";


const schema = z.object({
  title: z.string().trim().min(4, "Title must be at least 4 characters").max(120),
  summary: z.string().trim().min(10, "Summary must be at least 10 characters").max(200),
  description: z.string().trim().min(20, "Add a longer description").max(8000),
  category: z.string().min(1),
  skills: z.array(z.string()).min(1, "Add at least one required skill"),
  tech_stack: z.array(z.string()),
  roles: z.array(z.string()),
  team_size: z.number().int().min(1).max(50),
  duration: z.string().min(1),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  credits: z.number().int().min(0).max(10000),
  status: z.enum(["Open", "In Progress", "Completed"]),
});

type Props = {
  mode: "create" | "edit";
  initial?: Partial<ProjectInput> & { id?: string; cover_image_url?: string | null };
  initialAttachments?: Attachment[];
};

const empty: ProjectInput = {
  title: "",
  summary: "",
  description: "",
  category: "Web",
  skills: [],
  tech_stack: [],
  roles: [],
  team_size: 3,
  duration: "2–4 weeks",
  difficulty: "Intermediate",
  credits: 50,
  status: "Open",
  cover_image_url: null,
};

export function ProjectForm({ mode, initial, initialAttachments = [] }: Props) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<ProjectInput>({ ...empty, ...initial });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [techInput, setTechInput] = useState("");
  const [roleInput, setRoleInput] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>(initialAttachments);
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  useMemo(() => {
    // resolve signed URLs for existing image attachments
    attachments.filter((a) => a.kind === "image").forEach(async (a) => {
      if (attachmentUrls[a.id]) return;
      const url = await signedUrl(a.storage_path);
      if (url) setAttachmentUrls((s) => ({ ...s, [a.id]: url }));
    });
    if (form.cover_image_url && !form.cover_image_url.startsWith("http")) {
      signedUrl(form.cover_image_url).then((u) => setCoverPreview(u));
    } else if (form.cover_image_url) {
      setCoverPreview(form.cover_image_url);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachments.length]);

  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const addTag = (key: "skills" | "tech_stack" | "roles", value: string) => {
    const v = value.trim();
    if (!v) return;
    if (form[key].includes(v)) return;
    set(key, [...form[key], v]);
  };
  const removeTag = (key: "skills" | "tech_stack" | "roles", value: string) =>
    set(key, form[key].filter((s) => s !== value));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please fix the form");
      return;
    }
    setSaving(true);
    try {
      let project: Project;
      if (mode === "create") {
        project = await createProject(user.id, form);
        if (coverFile) {
          const { path } = await uploadProjectFile(user.id, project.id, coverFile);
          await updateProject(project.id, { cover_image_url: path });
        }
        toast.success("Project published");
        navigate({ to: "/projects/$projectId", params: { projectId: project.id } });
      } else if (initial?.id) {
        let coverPath = form.cover_image_url ?? null;
        if (coverFile) {
          const { path } = await uploadProjectFile(user.id, initial.id, coverFile);
          coverPath = path;
        }
        project = await updateProject(initial.id, { ...form, cover_image_url: coverPath });
        toast.success("Project updated");
        navigate({ to: "/projects/$projectId", params: { projectId: project.id } });
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!initial?.id) return;
    if (!confirm("Delete this project? This cannot be undone.")) return;
    setDeleting(true);
    try {
      await deleteProject(initial.id);
      toast.success("Project deleted");
      navigate({ to: "/projects" });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
      setDeleting(false);
    }
  }

  async function onAttachmentUpload(file: File, kind: "image" | "file") {
    if (!user || !initial?.id) {
      toast.error("Save the project first to add attachments");
      return;
    }
    try {
      const att = await addAttachment(user.id, initial.id, file, kind);
      setAttachments((s) => [...s, att]);
      if (kind === "image") {
        const url = await signedUrl(att.storage_path);
        if (url) setAttachmentUrls((s) => ({ ...s, [att.id]: url }));
      }
      toast.success("Uploaded");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    }
  }

  async function onAttachmentDelete(att: Attachment) {
    try {
      await deleteAttachmentApi(att);
      setAttachments((s) => s.filter((a) => a.id !== att.id));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6 rounded-2xl border border-border bg-card p-6 shadow-soft">
      {/* Cover image */}
      <div>
        <label className="text-sm font-semibold">Cover image</label>
        <div className="mt-2 flex items-center gap-4">
          <div className="relative h-28 w-44 overflow-hidden rounded-lg border border-border bg-muted/40">
            {coverFile ? (
              <img src={URL.createObjectURL(coverFile)} alt="" className="h-full w-full object-cover" />
            ) : coverPreview ? (
              <img src={coverPreview} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                <ImageIcon className="mr-1 h-4 w-4" /> No cover
              </div>
            )}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-muted">
            <Upload className="h-4 w-4" /> Choose image
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setCoverFile(f);
              }}
            />
          </label>
        </div>
      </div>

      <div>
        <label className="text-sm font-semibold">Project title</label>
        <input
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          maxLength={120}
          className="mt-1.5 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-brand"
          placeholder="AI-powered study buddy"
        />
      </div>

      <div>
        <label className="text-sm font-semibold">Short summary</label>
        <input
          value={form.summary}
          onChange={(e) => set("summary", e.target.value)}
          maxLength={200}
          className="mt-1.5 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-brand"
          placeholder="One-line pitch for the marketplace card"
        />
        <p className="mt-1 text-xs text-muted-foreground">{form.summary.length}/200</p>
      </div>

      <div>
        <label className="text-sm font-semibold">Detailed description</label>
        <textarea
          rows={7}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-brand"
          placeholder="Scope, deliverables, working style, milestones…"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Category">
          <select
            value={form.category}
            onChange={(e) => set("category", e.target.value)}
            className="mt-1.5 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"
          >
            {PROJECT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Duration">
          <select
            value={form.duration}
            onChange={(e) => set("duration", e.target.value)}
            className="mt-1.5 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"
          >
            {PROJECT_DURATIONS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Team size">
          <input
            type="number"
            min={1}
            max={50}
            value={form.team_size}
            onChange={(e) => set("team_size", parseInt(e.target.value) || 1)}
            className="mt-1.5 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Difficulty">
          <select
            value={form.difficulty}
            onChange={(e) => set("difficulty", e.target.value as ProjectDifficulty)}
            className="mt-1.5 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"
          >
            {PROJECT_DIFFICULTIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select
            value={form.status}
            onChange={(e) => set("status", e.target.value as ProjectStatus)}
            className="mt-1.5 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"
          >
            {PROJECT_STATUSES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Credits offered">
          <input
            type="number"
            min={0}
            max={10000}
            value={form.credits}
            onChange={(e) => set("credits", parseInt(e.target.value) || 0)}
            className="mt-1.5 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </Field>
      </div>

      <TagField
        label="Required skills"
        value={form.skills}
        onAdd={(v) => addTag("skills", v)}
        onRemove={(v) => removeTag("skills", v)}
        input={skillInput}
        setInput={setSkillInput}
        placeholder="React, Python, Figma…"
      />
      <TagField
        label="Tech stack"
        value={form.tech_stack}
        onAdd={(v) => addTag("tech_stack", v)}
        onRemove={(v) => removeTag("tech_stack", v)}
        input={techInput}
        setInput={setTechInput}
        placeholder="Next.js, PostgreSQL, LangChain…"
      />
      <TagField
        label="Open roles"
        value={form.roles}
        onAdd={(v) => addTag("roles", v)}
        onRemove={(v) => removeTag("roles", v)}
        input={roleInput}
        setInput={setRoleInput}
        placeholder="Mobile Developer, ML Engineer…"
      />

      {mode === "edit" && initial?.id ? (
        <div>
          <label className="text-sm font-semibold">Attachments</label>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {attachments.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-lg border border-border bg-background p-3">
                {a.kind === "image" && attachmentUrls[a.id] ? (
                  <img src={attachmentUrls[a.id]} alt="" className="h-12 w-12 rounded object-cover" />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded bg-muted">
                    <Paperclip className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{a.file_name}</div>
                  <div className="text-[10px] text-muted-foreground">{(a.file_size / 1024).toFixed(1)} KB</div>
                </div>
                <button type="button" onClick={() => onAttachmentDelete(a)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted">
              <ImageIcon className="h-4 w-4" /> Add image
              <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                const f = e.target.files?.[0]; if (f) void onAttachmentUpload(f, "image"); e.target.value = "";
              }} />
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted">
              <Paperclip className="h-4 w-4" /> Add file
              <input type="file" className="hidden" onChange={(e) => {
                const f = e.target.files?.[0]; if (f) void onAttachmentUpload(f, "file"); e.target.value = "";
              }} />
            </label>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        {mode === "edit" ? (
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-500/15 disabled:opacity-60"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete
          </button>
        ) : <span />}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: "/projects" })}
            className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white shadow-soft disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {mode === "create" ? "Publish project" : "Save changes"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-sm font-semibold">{label}</label>
      {children}
    </div>
  );
}

function TagField({
  label,
  value,
  onAdd,
  onRemove,
  input,
  setInput,
  placeholder,
}: {
  label: string;
  value: string[];
  onAdd: (v: string) => void;
  onRemove: (v: string) => void;
  input: string;
  setInput: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-sm font-semibold">{label}</label>
      <div className="mt-2 flex flex-wrap gap-2 rounded-lg border border-border bg-background p-2">
        {value.map((s) => (
          <span key={s} className="inline-flex items-center gap-1 rounded-md bg-brand/15 px-2 py-1 text-xs font-semibold text-brand ring-1 ring-brand/30">
            {s}
            <button type="button" onClick={() => onRemove(s)} className="rounded hover:bg-brand/20">
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              onAdd(input);
              setInput("");
            } else if (e.key === "Backspace" && !input && value.length) {
              onRemove(value[value.length - 1]);
            }
          }}
          onBlur={() => {
            if (input.trim()) { onAdd(input); setInput(""); }
          }}
          placeholder={placeholder}
          className="min-w-[120px] flex-1 bg-transparent px-2 py-1 text-sm outline-none"
        />
      </div>
    </div>
  );
}
