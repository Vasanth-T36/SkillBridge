import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { SkillTag } from "@/components/SkillTag";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import { Feed } from "@/components/feed/Feed";
import {
  countFollowers,
  countFollowing,
  listUserActivity,
  timeAgo,
} from "@/lib/feed";
import {
  MapPin,
  Briefcase,
  Coins,
  Award,
  Github,
  Linkedin,
  Globe,
  Mail,
  Pencil,
  Calendar,
  Loader2,
} from "lucide-react";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profile · SkillBridge" }] }),
  component: Profile,
});

function Profile() {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  const name = profile?.full_name || user.email || "Your profile";
  const initials = initialsOf(name);
  const color = avatarColorFor(user.id);
  const skills = profile?.skills ?? [];
  const p = profile?.portfolio ?? {};

  const followersQ = useQuery({
    queryKey: ["followers", user.id],
    queryFn: () => countFollowers(user.id),
  });
  const followingQ = useQuery({
    queryKey: ["following", user.id],
    queryFn: () => countFollowing(user.id),
  });

  const [tab, setTab] = useState<"about" | "posts" | "activity">("about");

  return (
    <AppShell title="Profile">
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        {/* Cover */}
        <div className="relative h-40 overflow-hidden rounded-2xl bg-gradient-brand shadow-glow sm:h-56">
          <div className="absolute inset-0 grid-bg opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
        </div>

        {/* Identity */}
        <div className="relative -mt-16 grid grid-cols-[minmax(0,1fr)_auto] gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft sm:flex sm:flex-wrap sm:items-end sm:justify-between sm:p-6">
          <div className="col-span-2 flex min-w-0 items-end gap-4">
            <Avatar
              initials={initials}
              color={color}
              size="2xl"
              ring
              imageUrl={profile?.avatar_url}
              className="!ring-4 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-2xl font-extrabold sm:text-3xl">{name}</h1>
              <div className="mt-1 text-sm text-muted-foreground">
                {[profile?.degree, profile?.department, profile?.year].filter(Boolean).join(" · ") ||
                  "Complete your profile to get discovered"}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                {profile?.college && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {profile.college}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> Member
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/profile/edit"
              className="rounded-lg bg-gradient-brand px-3 py-2 text-sm font-semibold text-white shadow-soft hover:opacity-90"
            >
              <Pencil className="mr-1.5 inline h-4 w-4" /> Edit profile
            </Link>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 rounded-2xl border border-border bg-card px-5 py-3 text-sm shadow-soft">
          <div>
            <span className="font-display text-lg font-bold">{followersQ.data ?? 0}</span>{" "}
            <span className="text-xs text-muted-foreground">Followers</span>
          </div>
          <div>
            <span className="font-display text-lg font-bold">{followingQ.data ?? 0}</span>{" "}
            <span className="text-xs text-muted-foreground">Following</span>
          </div>
          <div>
            <span className="font-display text-lg font-bold">{profile?.credits ?? 0}</span>{" "}
            <span className="text-xs text-muted-foreground">Credits</span>
          </div>
          <div>
            <span className="font-display text-lg font-bold">{profile?.reputation ?? 50}</span>{" "}
            <span className="text-xs text-muted-foreground">Reputation</span>
          </div>
        </div>

        <div className="mt-4 flex gap-1 border-b border-border">
          {(
            [
              { key: "about", label: "About" },
              { key: "posts", label: "Posts" },
              { key: "activity", label: "Activity" },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`border-b-2 px-4 py-2 text-sm font-semibold transition ${
                tab === t.key
                  ? "border-brand text-brand"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "posts" && (
          <div className="mt-6">
            <Feed authorId={user.id} emptyLabel="You haven't posted yet" />
          </div>
        )}

        {tab === "activity" && (
          <div className="mt-6">
            <ActivityList userId={user.id} />
          </div>
        )}

        {tab === "about" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            <Section title="About">
              <p className="text-sm leading-relaxed text-foreground/85">
                {profile?.bio || (
                  <span className="text-muted-foreground">
                    Add a short bio so collaborators know what you're building.{" "}
                    <Link to="/profile/edit" className="font-semibold text-brand hover:underline">
                      Edit profile →
                    </Link>
                  </span>
                )}
              </p>
            </Section>

            <Section title="Skills">
              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <SkillTag key={s} variant="brand">
                      {s}
                    </SkillTag>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Add your skills to help teams find you.{" "}
                  <Link to="/profile/edit" className="font-semibold text-brand hover:underline">
                    Add skills →
                  </Link>
                </p>
              )}
            </Section>
          </div>

          {/* Aside */}
          <div className="space-y-6">
            <Section title="Reputation">
              <div className="text-center">
                <div className="font-display text-5xl font-extrabold text-gradient-brand">
                  {profile?.reputation ?? 50}
                </div>
                <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">out of 100</div>
              </div>
            </Section>

            <Section title="Credits">
              <div className="flex items-center gap-3 rounded-lg bg-amber/10 p-3">
                <Coins className="h-6 w-6 text-amber-foreground" />
                <div>
                  <div className="font-display text-xl font-bold text-amber-foreground">
                    {profile?.credits ?? 0}
                  </div>
                  <div className="text-[11px] text-muted-foreground">Earn credits by contributing</div>
                </div>
              </div>
            </Section>

            <Section title="Links">
              <ul className="space-y-2 text-sm">
                {p.github && <LinkRow icon={Github} label={p.github} />}
                {p.linkedin && <LinkRow icon={Linkedin} label={p.linkedin} />}
                {p.website && <LinkRow icon={Globe} label={p.website} />}
                {p.email && <LinkRow icon={Mail} label={p.email} />}
                {!p.github && !p.linkedin && !p.website && !p.email && (
                  <li className="text-xs text-muted-foreground">
                    No links yet.{" "}
                    <Link to="/profile/edit" className="font-semibold text-brand hover:underline">
                      Add some
                    </Link>
                  </li>
                )}
              </ul>
            </Section>

            <Section title="Stats">
              <div className="grid grid-cols-2 gap-3 text-center">
                <MiniStat icon={Briefcase} v={"0"} l="Projects" />
                <MiniStat icon={Award} v={String(skills.length)} l="Skills" />
              </div>
            </Section>
          </div>
        </div>
        )}
      </div>
    </AppShell>
  );
}

function ActivityList({ userId }: { userId: string }) {
  const q = useQuery({
    queryKey: ["activity", userId],
    queryFn: () => listUserActivity(userId, 40),
  });
  if (q.isLoading) {
    return <div className="rounded-2xl border border-border bg-card p-6 text-sm">Loading…</div>;
  }
  const items = q.data ?? [];
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
        No activity yet.
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm shadow-soft"
        >
          <span className="truncate">{item.summary}</span>
          <span className="ml-3 flex-shrink-0 text-xs text-muted-foreground">
            {timeAgo(item.created_at)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <h3 className="mb-4 font-display text-base font-bold">{title}</h3>
      {children}
    </section>
  );
}
function LinkRow({ icon: Icon, label }: { icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <li className="flex items-center gap-2 text-muted-foreground">
      <Icon className="h-4 w-4" />
      <span className="truncate">{label}</span>
    </li>
  );
}
function MiniStat({ icon: Icon, v, l }: { icon: React.ComponentType<{ className?: string }>; v: string; l: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <Icon className="mx-auto h-4 w-4 text-brand" />
      <div className="mt-1 font-display text-lg font-bold">{v}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{l}</div>
    </div>
  );
}
