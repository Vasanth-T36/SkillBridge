import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { SkillTag } from "@/components/SkillTag";
import { currentUser, projects, feedPosts, students, notifications } from "@/lib/sample-data";
import {
  TrendingUp,
  Coins,
  Award,
  Users,
  ArrowUpRight,
  Briefcase,
  Star,
  Flame,
  Target,
  Calendar,
} from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · SkillBridge" }] }),
  component: Dashboard,
});

function Dashboard() {
  return (
    <AppShell title="Dashboard">
      <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        {/* Greeting */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-brand p-6 text-white shadow-glow sm:p-8">
          <div className="absolute inset-0 grid-bg opacity-20" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm text-white/80">Welcome back,</div>
              <h2 className="font-display text-2xl font-extrabold sm:text-3xl">{currentUser.name.split(" ")[0]} 👋</h2>
              <p className="mt-1 max-w-xl text-sm text-white/80">
                You have <b>4 new applications</b>, <b>3 unread messages</b>, and <b>+25 credits</b> from a review today.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/projects/new"
                className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-brand shadow-soft hover:bg-white/90"
              >
                + New project
              </Link>
              <Link to="/projects" className="rounded-lg border border-white/40 px-3 py-2 text-sm font-semibold text-white hover:bg-white/10">
                Browse
              </Link>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={Coins} label="Credits" value={currentUser.credits.toString()} delta="+53 this week" tone="amber" />
          <Stat icon={Award} label="Reputation" value={`${currentUser.reputation}/100`} delta="+2 this week" tone="brand" />
          <Stat icon={Briefcase} label="Projects" value={currentUser.projectsCompleted.toString()} delta="2 active" tone="emerald" />
          <Stat icon={Users} label="Followers" value={currentUser.followers.toString()} delta="+18 this week" />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left column */}
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardHeader title="Recommended projects" href="/projects" linkText="See all" />
              <div className="grid gap-3 sm:grid-cols-2">
                {projects.slice(0, 4).map((p) => (
                  <Link
                    key={p.id}
                    to="/projects/$projectId"
                    params={{ projectId: p.id }}
                    className="group rounded-xl border border-border bg-background p-4 transition hover:border-brand/60 hover:shadow-soft"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{p.title}</div>
                        <div className="text-xs text-muted-foreground">{p.category} · {p.duration}</div>
                      </div>
                      <SkillTag variant={p.status === "Open" ? "emerald" : "default"}>{p.status}</SkillTag>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{p.summary}</p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {p.skills.slice(0, 3).map((s) => (
                        <SkillTag key={s}>{s}</SkillTag>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="font-semibold text-amber-foreground">{p.credits} credits</span>
                      <span className="flex items-center gap-1 text-brand opacity-0 transition group-hover:opacity-100">
                        View <ArrowUpRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="Latest from your network" href="/feed" linkText="Open feed" />
              <div className="space-y-4">
                {feedPosts.slice(0, 2).map((post) => {
                  const author = students.find((s) => s.id === post.authorId)!;
                  return (
                    <div key={post.id} className="flex gap-3">
                      <Avatar initials={author.initials} color={author.color} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-semibold">{author.name}</span>
                          <span className="text-xs text-muted-foreground">· {post.time}</span>
                          {post.tag && <SkillTag variant="brand">{post.tag}</SkillTag>}
                        </div>
                        <p className="mt-1 text-sm text-foreground/85">{post.content}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            <Card>
              <CardHeader title="Weekly streak" />
              <div className="flex items-center gap-3">
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-amber/15 text-amber-foreground">
                  <Flame className="h-7 w-7" />
                </div>
                <div>
                  <div className="font-display text-2xl font-extrabold">14 days</div>
                  <div className="text-xs text-muted-foreground">Keep going — +2 credits every login</div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-7 gap-1.5">
                {Array.from({ length: 14 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-8 rounded-md ${i >= 12 ? "bg-gradient-brand" : "bg-brand/25"}`}
                  />
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="Skill match" />
              <div className="space-y-3">
                {[
                  { s: "React", v: 92 },
                  { s: "TypeScript", v: 88 },
                  { s: "Next.js", v: 80 },
                  { s: "Prisma", v: 72 },
                  { s: "AWS", v: 64 },
                ].map((row) => (
                  <div key={row.s}>
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{row.s}</span>
                      <span className="text-muted-foreground">{row.v}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-gradient-brand" style={{ width: `${row.v}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="Latest activity" href="/notifications" linkText="All" />
              <ul className="space-y-3">
                {notifications.slice(0, 4).map((n) => (
                  <li key={n.id} className="flex gap-3 text-sm">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted">
                      {n.type === "credit" ? <Coins className="h-4 w-4 text-amber-foreground" /> :
                       n.type === "accept" ? <Target className="h-4 w-4 text-emerald-foreground" /> :
                       n.type === "like" ? <Star className="h-4 w-4 text-brand" /> :
                       <Calendar className="h-4 w-4 text-muted-foreground" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{n.title}</div>
                      <div className="truncate text-xs text-muted-foreground">{n.detail}</div>
                    </div>
                    <span className="text-[10px] text-muted-foreground">{n.time}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  delta,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  delta: string;
  tone?: "amber" | "brand" | "emerald";
}) {
  const bg = tone === "amber" ? "bg-amber/15 text-amber-foreground" :
             tone === "emerald" ? "bg-emerald/15 text-emerald-foreground" :
             tone === "brand" ? "bg-brand/15 text-brand" :
             "bg-muted text-foreground";
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div className={`grid h-10 w-10 place-items-center rounded-xl ${bg}`}>
          <Icon className="h-5 w-5" />
        </div>
        <TrendingUp className="h-4 w-4 text-emerald-foreground" />
      </div>
      <div className="mt-4 font-display text-3xl font-extrabold">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
      <div className="mt-2 text-[11px] font-medium text-emerald-foreground">{delta}</div>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">{children}</section>;
}

function CardHeader({ title, href, linkText }: { title: string; href?: string; linkText?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h3 className="font-display text-base font-bold">{title}</h3>
      {href && linkText && (
        <Link to={href} className="text-xs font-semibold text-brand hover:underline">
          {linkText}
        </Link>
      )}
    </div>
  );
}
