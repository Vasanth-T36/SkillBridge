import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Upload, X, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { SkillTag } from "@/components/SkillTag";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/profile/edit")({
  head: () => ({ meta: [{ title: "Edit profile · SkillBridge" }] }),
  component: EditProfile,
});

const schema = z.object({
  full_name: z.string().trim().min(2, "Enter your name").max(80),
  bio: z.string().trim().max(500).default(""),
  college: z.string().trim().max(120).default(""),
  degree: z.string().trim().max(60).default(""),
  department: z.string().trim().max(80).default(""),
  year: z.string().trim().max(40).default(""),
  github: z.string().trim().max(200).default("").refine((v) => !v || /^https?:\/\//i.test(v) || /^[\w-]+$/.test(v), "Invalid URL"),
  linkedin: z.string().trim().max(200).default(""),
  website: z.string().trim().max(200).default(""),
  contactEmail: z.string().trim().max(255).default("").refine((v) => !v || z.string().email().safeParse(v).success, "Invalid email"),
});

function EditProfile() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    full_name: "",
    bio: "",
    college: "",
    degree: "",
    department: "",
    year: "",
    github: "",
    linkedin: "",
    website: "",
    contactEmail: "",
  });
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        bio: profile.bio ?? "",
        college: profile.college ?? "",
        degree: profile.degree ?? "",
        department: profile.department ?? "",
        year: profile.year ?? "",
        github: profile.portfolio?.github ?? "",
        linkedin: profile.portfolio?.linkedin ?? "",
        website: profile.portfolio?.website ?? "",
        contactEmail: profile.portfolio?.email ?? "",
      });
      setSkills(profile.skills ?? []);
      setAvatarUrl(profile.avatar_url ?? null);
    }
  }, [profile]);

  const addSkill = () => {
    const s = skillInput.trim();
    if (!s) return;
    if (skills.length >= 20) {
      toast.error("Max 20 skills");
      return;
    }
    if (!skills.some((x) => x.toLowerCase() === s.toLowerCase())) {
      setSkills([...skills, s]);
    }
    setSkillInput("");
  };

  const onAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5 MB");
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { cacheControl: "3600", upsert: true, contentType: file.type });
      if (upErr) throw upErr;
      // Bucket is private; create a long-lived signed URL for display.
      const { data, error } = await supabase.storage
        .from("avatars")
        .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      if (error) throw error;
      setAvatarUrl(data.signedUrl);
      toast.success("Photo uploaded");
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrors({});
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[String(issue.path[0])] = issue.message;
      setErrors(errs);
      toast.error("Please fix the errors below");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: parsed.data.full_name,
          bio: parsed.data.bio,
          college: parsed.data.college,
          degree: parsed.data.degree,
          department: parsed.data.department,
          year: parsed.data.year,
          skills,
          avatar_url: avatarUrl,
          portfolio: {
            github: parsed.data.github,
            linkedin: parsed.data.linkedin,
            website: parsed.data.website,
            email: parsed.data.contactEmail,
            custom: profile?.portfolio?.custom ?? [],
          },
        })
        .eq("id", user.id);
      if (error) throw error;
      await refreshProfile();
      toast.success("Profile saved");
      navigate({ to: "/profile" });
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  const initials = initialsOf(form.full_name || user.email);
  const color = avatarColorFor(user.id);

  return (
    <AppShell title="Edit profile">
      <form onSubmit={handleSave} className="mx-auto max-w-3xl p-4 sm:p-6">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <h2 className="font-display text-lg font-bold">Photo</h2>
          <div className="mt-4 flex items-center gap-4">
            <Avatar initials={initials} color={color} size="2xl" imageUrl={avatarUrl ?? undefined} />
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={onAvatarPick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-60"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {avatarUrl ? "Change photo" : "Upload photo"}
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl(null)}
                  className="ml-2 text-sm text-muted-foreground hover:text-foreground"
                >
                  Remove
                </button>
              )}
              <p className="mt-2 text-xs text-muted-foreground">PNG or JPG, up to 5 MB.</p>
            </div>
          </div>
        </div>

        <Section title="Identity">
          <Grid>
            <Input label="Full name" value={form.full_name} onChange={(v) => setForm({ ...form, full_name: v })} error={errors.full_name} />
            <Input label="College" value={form.college} onChange={(v) => setForm({ ...form, college: v })} placeholder="e.g. IIT Bombay" />
            <Input label="Degree" value={form.degree} onChange={(v) => setForm({ ...form, degree: v })} placeholder="B.Tech" />
            <Input label="Department" value={form.department} onChange={(v) => setForm({ ...form, department: v })} placeholder="Computer Science" />
            <Input label="Year" value={form.year} onChange={(v) => setForm({ ...form, year: v })} placeholder="3rd Year" />
          </Grid>
          <div className="mt-4">
            <label className="text-sm font-medium">Bio</label>
            <textarea
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              rows={4}
              maxLength={500}
              placeholder="Tell people what you're building and what you love to work on."
              className="mt-1 w-full rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-brand"
            />
            <div className="mt-1 text-xs text-muted-foreground">{form.bio.length}/500</div>
          </div>
        </Section>

        <Section title="Skills">
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <span key={s} className="inline-flex items-center gap-1 rounded-md bg-brand/10 px-2 py-1 text-xs font-medium text-brand">
                {s}
                <button
                  type="button"
                  onClick={() => setSkills(skills.filter((x) => x !== s))}
                  className="rounded-full p-0.5 hover:bg-brand/20"
                  aria-label={`Remove ${s}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            {skills.length === 0 && <p className="text-xs text-muted-foreground">No skills yet — add a few below.</p>}
          </div>
          <div className="mt-3 flex gap-2">
            <input
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSkill();
                }
              }}
              placeholder="Add a skill and press Enter"
              maxLength={40}
              className="h-10 flex-1 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-brand"
            />
            <button
              type="button"
              onClick={addSkill}
              className="inline-flex items-center gap-1 rounded-lg bg-gradient-brand px-3 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
        </Section>

        <Section title="Portfolio & links">
          <Grid>
            <Input label="GitHub" value={form.github} onChange={(v) => setForm({ ...form, github: v })} placeholder="github.com/your-handle" error={errors.github} />
            <Input label="LinkedIn" value={form.linkedin} onChange={(v) => setForm({ ...form, linkedin: v })} placeholder="linkedin.com/in/…" />
            <Input label="Website" value={form.website} onChange={(v) => setForm({ ...form, website: v })} placeholder="https://you.dev" />
            <Input label="Contact email" value={form.contactEmail} onChange={(v) => setForm({ ...form, contactEmail: v })} placeholder="you@college.edu" error={errors.contactEmail} />
          </Grid>
        </Section>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: "/profile" })}
            className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-5 py-2 text-sm font-semibold text-white shadow-soft hover:opacity-90 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save changes
          </button>
        </div>
      </form>
    </AppShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-soft">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
}) {
  return (
    <div>
      <label className="text-sm font-medium">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-brand"
      />
      {error && <p className="mt-1 text-xs text-rose">{error}</p>}
    </div>
  );
}
