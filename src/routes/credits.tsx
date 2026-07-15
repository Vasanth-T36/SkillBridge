import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import {
  listCreditTx,
  listAchievements,
  listReviewsReceived,
  listCompletedProjectsForUser,
  reviewSummary,
} from "@/lib/credits";
import { formatRelative } from "@/lib/projects";
import {
  Coins, Award, ArrowDownLeft, ArrowUpRight, Star, Trophy, Rocket, Users, Shield,
  Gem, Medal, CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ComponentType } from "react";

export const Route = createFileRoute("/credits")({
  head: () => ({ meta: [{ title: "Credits & reputation · SkillBridge" }] }),
  component: CreditsPage,
});

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  trophy: Trophy, rocket: Rocket, users: Users, shield: Shield,
  coins: Coins, gem: Gem, star: Star, medal: Medal,
};

function CreditsPage() {
  const { user, profile, loading } = useAuth();

  const txQ = useQuery({
    queryKey: ["credit-tx", user?.id],
    queryFn: () => listCreditTx(user!.id),
    enabled: !!user,
  });
  const achQ = useQuery({
    queryKey: ["achievements", user?.id],
    queryFn: () => listAchievements(user!.id),
    enabled: !!user,
  });
  const reviewsQ = useQuery({
    queryKey: ["reviews-received", user?.id],
    queryFn: () => listReviewsReceived(user!.id),
    enabled: !!user,
  });
  const completedQ = useQuery({
    queryKey: ["completed-projects", user?.id],
    queryFn: () => listCompletedProjectsForUser(user!.id),
    enabled: !!user,
  });

  if (loading) {
    return <AppShell title="Credits & reputation"><div className="p-10 text-center text-muted-foreground">Loading…</div></AppShell>;
  }
  if (!user || !profile) {
    return (
      <AppShell title="Credits & reputation">
        <div className="p-10 text-center">
          <p className="text-muted-foreground">Sign in to see your credits, reputation, and reviews.</p>
          <Link to="/auth" className="mt-4 inline-flex rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white">Sign in</Link>
        </div>
      </AppShell>
    );
  }

  const tx = txQ.data ?? [];
  const achievements = achQ.data ?? [];
  const reviews = reviewsQ.data ?? [];
  const completed = completedQ.data ?? [];
  const summary = reviewSummary(reviews);

  const weekEarned = tx
    .filter((t) => t.amount > 0 && Date.now() - new Date(t.created_at).getTime() < 7 * 864e5)
    .reduce((s, t) => s + t.amount, 0);

  return (
    <AppShell title="Credits & reputation">
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-amber/40 bg-gradient-to-br from-amber/15 to-transparent p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-amber/25 text-amber-foreground">
                <Coins className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs uppercase text-muted-foreground">Credits</div>
                <div className="font-display text-3xl font-extrabold text-amber-foreground">{profile.credits}</div>
              </div>
            </div>
            <div className="mt-4 text-xs text-emerald-foreground">+{weekEarned} this week</div>
          </div>

          <div className="rounded-2xl border border-brand/30 bg-gradient-to-br from-brand/10 to-transparent p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand/20 text-brand">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs uppercase text-muted-foreground">Reputation</div>
                <div className="font-display text-3xl font-extrabold text-gradient-brand">{profile.reputation}/100</div>
              </div>
            </div>
            <div className="mt-4 text-xs text-muted-foreground">
              {summary.count === 0 ? "No reviews yet — starts at 50" : `${summary.count} review${summary.count === 1 ? "" : "s"} · avg ${summary.avg.toFixed(1)}★`}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald/40 bg-gradient-to-br from-emerald/10 to-transparent p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-emerald/20 text-emerald-foreground">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs uppercase text-muted-foreground">Completed projects</div>
                <div className="font-display text-3xl font-extrabold text-emerald-foreground">{completed.length}</div>
              </div>
            </div>
            <div className="mt-4 text-xs text-muted-foreground">Added to your portfolio</div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-border bg-card p-6 shadow-soft">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-base font-bold">Credit history</h3>
                <span className="text-xs text-muted-foreground">Last {tx.length} entries</span>
              </div>
              {tx.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No credit activity yet. Complete a project or submit a review to start earning.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {tx.map((t) => (
                    <li key={t.id} className="flex items-center gap-4 py-3">
                      <div className={cn("grid h-9 w-9 place-items-center rounded-lg", t.amount >= 0 ? "bg-emerald/15 text-emerald-foreground" : "bg-rose/15 text-rose")}>
                        {t.amount >= 0 ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{t.reason || t.kind}</div>
                        <div className="text-[10px] text-muted-foreground">{formatRelative(t.created_at)}</div>
                      </div>
                      <div className={cn("font-display text-lg font-extrabold", t.amount >= 0 ? "text-emerald-foreground" : "text-rose")}>
                        {t.amount > 0 ? "+" : ""}{t.amount}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-card p-6 shadow-soft">
              <h3 className="mb-4 font-display text-base font-bold">Reviews received</h3>
              {reviews.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No reviews yet. Complete a project with a team to receive reviews.</p>
              ) : (
                <>
                  <div className="mb-4 flex items-center gap-4 rounded-xl bg-muted/40 p-4">
                    <div className="text-4xl font-extrabold text-amber-foreground">{summary.avg.toFixed(1)}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-1">
                        {[1,2,3,4,5].map((n) => (
                          <Star key={n} className={cn("h-4 w-4", n <= Math.round(summary.avg) ? "fill-amber text-amber" : "text-muted-foreground")} />
                        ))}
                        <span className="ml-2 text-xs text-muted-foreground">{summary.count} review{summary.count === 1 ? "" : "s"}</span>
                      </div>
                      <div className="mt-2 space-y-1">
                        {[5,4,3,2,1].map((n) => {
                          const count = summary.dist[n-1];
                          const pct = summary.count ? (count / summary.count) * 100 : 0;
                          return (
                            <div key={n} className="flex items-center gap-2 text-[10px]">
                              <span className="w-4 text-muted-foreground">{n}★</span>
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                <div className="h-full bg-amber" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="w-6 text-right text-muted-foreground">{count}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <ul className="space-y-3">
                    {reviews.map((r) => (
                      <li key={r.id} className="rounded-xl border border-border p-4">
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-semibold">{r.reviewer?.full_name ?? "Teammate"}</div>
                          <div className="flex items-center gap-0.5">
                            {[1,2,3,4,5].map((n) => (
                              <Star key={n} className={cn("h-3.5 w-3.5", n <= r.rating ? "fill-amber text-amber" : "text-muted-foreground")} />
                            ))}
                          </div>
                        </div>
                        {r.project ? (
                          <div className="text-[10px] text-muted-foreground">on {r.project.title} · {formatRelative(r.created_at)}</div>
                        ) : null}
                        {r.feedback ? <p className="mt-2 text-sm text-foreground/85">{r.feedback}</p> : null}
                        {r.tags?.length ? (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {r.tags.map((t) => (
                              <span key={t} className="rounded-md bg-brand/10 px-2 py-0.5 text-[10px] font-medium text-brand">{t}</span>
                            ))}
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-card p-6 shadow-soft">
              <h3 className="mb-4 font-display text-base font-bold">Completed projects · {completed.length}</h3>
              {completed.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No completed projects yet. Ship something with a team to unlock your first badge!</p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {completed.map((p) => (
                    <li key={p.id}>
                      <Link
                        to="/projects/$projectId"
                        params={{ projectId: p.id }}
                        className="block rounded-xl border border-border bg-background p-4 transition hover:border-brand/50"
                      >
                        <div className="flex items-center gap-2 text-[10px] uppercase text-muted-foreground">
                          <CheckCircle2 className="h-3 w-3 text-emerald-foreground" />
                          {p.category} · Completed {formatRelative(p.completed_at)}
                        </div>
                        <div className="mt-1 font-semibold">{p.title}</div>
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{p.summary}</p>
                        <div className="mt-2 inline-flex items-center gap-1 text-xs text-amber-foreground">
                          <Coins className="h-3 w-3" /> {p.credits} credit reward
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <h3 className="mb-4 font-display text-base font-bold">Achievements · {achievements.length}</h3>
              {achievements.length === 0 ? (
                <p className="text-xs text-muted-foreground">Complete projects, earn credits, and get reviewed to unlock badges.</p>
              ) : (
                <ul className="space-y-3">
                  {achievements.map((a) => {
                    const Icon = ICONS[a.icon] ?? Trophy;
                    return (
                      <li key={a.id} className="flex items-start gap-3 rounded-lg bg-brand/5 p-3">
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-brand text-white">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold">{a.title}</div>
                          <div className="text-[10px] text-muted-foreground">{a.description}</div>
                          <div className="mt-0.5 text-[10px] text-muted-foreground">Unlocked {formatRelative(a.unlocked_at)}</div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
