import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { SkillTag } from "@/components/SkillTag";
import { colleges, students, projects } from "@/lib/sample-data";
import { GraduationCap, Users, Briefcase, MapPin, Trophy, Calendar, Megaphone } from "lucide-react";

export const Route = createFileRoute("/college")({
  head: () => ({ meta: [{ title: "College · SkillBridge" }] }),
  component: College,
});

function College() {
  const active = colleges[3];
  return (
    <AppShell title="College community">
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          <div className={`h-40 bg-gradient-to-br ${active.color}`}>
            <div className="h-full grid-bg opacity-25" />
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 p-6 sm:flex sm:items-end sm:justify-between">
            <div className="col-span-2 flex min-w-0 items-end gap-4">
              <div className={`grid h-20 w-20 shrink-0 -translate-y-10 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-glow ring-4 ring-background ${active.color}`}>
                <GraduationCap className="h-9 w-9" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-2xl font-extrabold sm:text-3xl">{active.name}</h1>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {active.city}</span>
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {active.students.toLocaleString()} students</span>
                  <span className="flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" /> {active.projects} projects shipped</span>
                </div>
              </div>
            </div>
            <button className="rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white shadow-soft">Join community</button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="space-y-6">
            <Card title="Announcements" icon={Megaphone}>
              <ul className="space-y-3">
                {[
                  { t: "VIT Innovation Fest · Registration open", d: "Sept 12–14 · Hardware, AI & Design tracks · 500+ students" },
                  { t: "New: On-campus Google Cloud Study Jam", d: "Weekend workshops led by Google DevRel" },
                  { t: "Placement season resources posted", d: "Guides, mock interviews, and student mentors" },
                ].map((a) => (
                  <li key={a.t} className="rounded-lg border border-border bg-background p-3">
                    <div className="text-sm font-semibold">{a.t}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{a.d}</div>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Featured student projects" icon={Briefcase}>
              <div className="grid gap-3 sm:grid-cols-2">
                {projects.slice(0, 4).map((p) => (
                  <div key={p.id} className="rounded-lg border border-border bg-background p-4">
                    <div className="text-sm font-semibold">{p.title}</div>
                    <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">{p.summary}</div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {p.skills.slice(0, 3).map((s) => <SkillTag key={s}>{s}</SkillTag>)}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Upcoming events" icon={Calendar}>
              <ul className="space-y-3">
                {[
                  { d: "Sep 12", t: "VIT Hackathon Kickoff", loc: "Auditorium · 6 PM" },
                  { d: "Sep 18", t: "Design Systems Workshop", loc: "Online · 4 PM" },
                  { d: "Sep 25", t: "Alumni AMA: Life at OpenAI", loc: "Online · 8 PM" },
                ].map((e) => (
                  <li key={e.t} className="flex items-center gap-4 rounded-lg border border-border bg-background p-3">
                    <div className="grid h-12 w-14 shrink-0 place-items-center rounded-md bg-gradient-brand text-white">
                      <div className="text-center">
                        <div className="text-[9px] font-semibold uppercase">{e.d.split(" ")[0]}</div>
                        <div className="text-lg font-extrabold leading-none">{e.d.split(" ")[1]}</div>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{e.t}</div>
                      <div className="truncate text-xs text-muted-foreground">{e.loc}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <aside className="space-y-6">
            <Card title="Leaderboard" icon={Trophy}>
              <ul className="space-y-3">
                {students.slice(0, 5).map((s, i) => (
                  <li key={s.id} className="flex items-center gap-3">
                    <span className="w-5 text-xs font-bold text-muted-foreground">#{i + 1}</span>
                    <Avatar initials={s.initials} color={s.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{s.name}</div>
                      <div className="truncate text-[10px] text-muted-foreground">{s.department}</div>
                    </div>
                    <span className="text-xs font-semibold text-amber-foreground">{s.credits}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Explore other colleges" icon={GraduationCap}>
              <ul className="space-y-2">
                {colleges.filter((c) => c.name !== active.name).map((c) => (
                  <li key={c.name} className="flex items-center gap-3 rounded-lg border border-border bg-background p-2">
                    <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-md bg-gradient-to-br text-white ${c.color}`}>
                      <GraduationCap className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{c.name}</div>
                      <div className="truncate text-[10px] text-muted-foreground">{c.students.toLocaleString()} students</div>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

function Card({ title, icon: Icon, children }: { title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <Icon className="h-4 w-4 text-brand" />
        <h3 className="font-display text-base font-bold">{title}</h3>
      </div>
      {children}
    </section>
  );
}
