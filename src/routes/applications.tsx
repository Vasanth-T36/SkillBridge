import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X, Inbox, Send, Loader2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { SkillTag } from "@/components/SkillTag";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import {
  humanApplicationError,
  listApplicationsForOwner,
  listMyApplications,
  respondToApplication,
  withdrawApplication,
  type ApplicationWithApplicant,
} from "@/lib/applications";
import { formatRelative } from "@/lib/projects";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/applications")({
  head: () => ({ meta: [{ title: "Applications · SkillBridge" }] }),
  component: ApplicationsPage,
});

type Tab = "received" | "mine";
type StatusFilter = "All" | "Pending" | "Accepted" | "Rejected" | "Withdrawn";

function ApplicationsPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<Tab>("received");
  const [filter, setFilter] = useState<StatusFilter>("All");

  if (loading) {
    return <AppShell title="Applications"><div className="p-10 text-center text-muted-foreground">Loading…</div></AppShell>;
  }
  if (!user) {
    return (
      <AppShell title="Applications">
        <div className="mx-auto max-w-md p-10 text-center">
          <Inbox className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <h2 className="mt-4 font-display text-xl font-bold">Sign in to see your applications</h2>
          <Link to="/auth" className="mt-4 inline-flex rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white">Sign in</Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Applications">
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Applications</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Review applicants to your projects and track applications you've sent.
            </p>
          </div>
        </div>

        <div className="mb-4 flex gap-1 rounded-xl border border-border bg-card p-1 shadow-soft w-full sm:w-fit">
          <TabBtn active={tab === "received"} onClick={() => setTab("received")} icon={Inbox} label="Received" />
          <TabBtn active={tab === "mine"} onClick={() => setTab("mine")} icon={Send} label="My applications" />
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {(["All", "Pending", "Accepted", "Rejected", "Withdrawn"] as StatusFilter[]).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                filter === s ? "bg-brand text-brand-foreground" : "border border-border bg-background hover:bg-muted",
              )}
            >
              {s}
            </button>
          ))}
        </div>

        {tab === "received" ? (
          <ReceivedList userId={user.id} filter={filter} />
        ) : (
          <MineList userId={user.id} filter={filter} />
        )}
      </div>
    </AppShell>
  );
}

function TabBtn({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition sm:flex-none",
        active ? "bg-brand text-brand-foreground shadow-soft" : "text-muted-foreground hover:bg-muted",
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function useFiltered(items: ApplicationWithApplicant[] | undefined, filter: StatusFilter) {
  if (!items) return [];
  if (filter === "All") return items;
  return items.filter((a) => a.status === filter);
}

function ReceivedList({ userId, filter }: { userId: string; filter: StatusFilter }) {
  const q = useQuery({
    queryKey: ["received-applications", userId],
    queryFn: () => listApplicationsForOwner(userId),
  });
  const items = useFiltered(q.data, filter);

  if (q.isLoading) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;
  if (items.length === 0) {
    return (
      <EmptyCard
        icon={Inbox}
        title="No applications yet"
        body="Applicants to your projects will show up here."
      />
    );
  }

  // Group by project
  const groups = new Map<string, { title: string; items: ApplicationWithApplicant[] }>();
  for (const a of items) {
    const key = a.project?.id ?? a.project_id;
    const title = a.project?.title ?? "Project";
    const g = groups.get(key) ?? { title, items: [] };
    g.items.push(a);
    groups.set(key, g);
  }

  return (
    <div className="space-y-6">
      {[...groups.entries()].map(([pid, g]) => (
        <section key={pid}>
          <div className="mb-2 flex items-center justify-between">
            <Link to="/projects/$projectId" params={{ projectId: pid }} className="group inline-flex items-center gap-2 font-display text-lg font-bold hover:text-brand">
              {g.title}
              <ExternalLink className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100" />
            </Link>
            <span className="text-xs text-muted-foreground">{g.items.length} applicant{g.items.length === 1 ? "" : "s"}</span>
          </div>
          <div className="space-y-3">
            {g.items.map((a) => <OwnerRow key={a.id} app={a} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

function MineList({ userId, filter }: { userId: string; filter: StatusFilter }) {
  const q = useQuery({
    queryKey: ["my-applications", userId],
    queryFn: () => listMyApplications(userId),
  });
  const items = useFiltered(q.data, filter);
  if (q.isLoading) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;
  if (items.length === 0) {
    return (
      <EmptyCard
        icon={Send}
        title="No applications yet"
        body="Browse the marketplace and apply to projects that match your skills."
        cta={<Link to="/projects" className="mt-3 inline-flex rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white">Browse projects</Link>}
      />
    );
  }
  return (
    <div className="space-y-3">
      {items.map((a) => <MineRow key={a.id} app={a} />)}
    </div>
  );
}

function OwnerRow({ app }: { app: ApplicationWithApplicant }) {
  const qc = useQueryClient();
  const a = app.applicant;
  const respondM = useMutation({
    mutationFn: (decision: "Accepted" | "Rejected") => respondToApplication(app.id, decision),
    onSuccess: async (_d, decision) => {
      toast.success(decision === "Accepted" ? "Applicant accepted" : "Applicant rejected");
      await qc.invalidateQueries({ queryKey: ["received-applications"] });
      await qc.invalidateQueries({ queryKey: ["accepted-count", app.project_id] });
      await qc.invalidateQueries({ queryKey: ["project-members", app.project_id] });
      await qc.invalidateQueries({ queryKey: ["project", app.project_id] });
    },
    onError: (e) => toast.error(humanApplicationError(e)),
  });

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-start gap-4">
        <Avatar initials={initialsOf(a?.full_name)} color={avatarColorFor(a?.id ?? app.applicant_id)} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="truncate font-semibold">{a?.full_name || "Applicant"}</div>
            <StatusPill status={app.status} />
            <span className="text-xs text-muted-foreground">· {formatRelative(app.created_at)}</span>
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {a?.college || "—"} {a?.department ? `· ${a.department}` : ""} · {a?.credits ?? 0} credits · reputation {a?.reputation ?? 50}
          </div>
          {a?.skills?.length ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {a.skills.slice(0, 8).map((s) => <SkillTag key={s}>{s}</SkillTag>)}
            </div>
          ) : null}
          {app.proposal ? (
            <div className="mt-3 rounded-lg border border-border bg-background p-3 text-sm text-foreground/85">
              {app.proposal}
            </div>
          ) : (
            <div className="mt-3 text-xs italic text-muted-foreground">No proposal note provided.</div>
          )}
          <PortfolioLinks portfolio={a?.portfolio} />
        </div>
        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto">
          {app.status === "Pending" ? (
            <>
              <button
                onClick={() => respondM.mutate("Accepted")}
                disabled={respondM.isPending}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm font-semibold text-emerald-foreground shadow-soft hover:opacity-90 disabled:opacity-60"
              >
                {respondM.isPending && respondM.variables === "Accepted" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Accept
              </button>
              <button
                onClick={() => respondM.mutate("Rejected")}
                disabled={respondM.isPending}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-60"
              >
                <X className="h-4 w-4" /> Reject
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function MineRow({ app }: { app: ApplicationWithApplicant }) {
  const qc = useQueryClient();
  const withdrawM = useMutation({
    mutationFn: () => withdrawApplication(app.id),
    onSuccess: async () => {
      toast.success("Application withdrawn");
      await qc.invalidateQueries({ queryKey: ["my-applications"] });
      await qc.invalidateQueries({ queryKey: ["my-application", app.project_id] });
    },
    onError: (e) => toast.error(humanApplicationError(e)),
  });
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/projects/$projectId" params={{ projectId: app.project_id }} className="truncate font-semibold hover:text-brand">
              {app.project?.title ?? "Project"}
            </Link>
            <StatusPill status={app.status} />
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            Applied {formatRelative(app.created_at)} · project status: {app.project?.status ?? "—"}
          </div>
          {app.proposal ? (
            <p className="mt-3 line-clamp-3 text-sm text-foreground/85">{app.proposal}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 gap-2">
          {app.status === "Pending" ? (
            <button
              onClick={() => withdrawM.mutate()}
              disabled={withdrawM.isPending}
              className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-60"
            >
              Withdraw
            </button>
          ) : null}
          <Link to="/projects/$projectId" params={{ projectId: app.project_id }} className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">
            View project
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const tone =
    status === "Accepted" ? "bg-emerald/15 text-emerald-foreground"
    : status === "Rejected" ? "bg-destructive/10 text-destructive"
    : status === "Withdrawn" ? "bg-muted text-muted-foreground"
    : "bg-amber/15 text-amber-foreground";
  return <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider", tone)}>{status}</span>;
}

function PortfolioLinks({ portfolio }: { portfolio: unknown }) {
  if (!portfolio || typeof portfolio !== "object") return null;
  const p = portfolio as Record<string, unknown>;
  const entries: [string, string][] = [];
  for (const k of ["github", "linkedin", "website", "email"]) {
    const v = p[k];
    if (typeof v === "string" && v) entries.push([k, v]);
  }
  if (Array.isArray(p.custom)) {
    for (const c of p.custom as unknown[]) {
      const cc = c as { label?: unknown; url?: unknown };
      if (typeof cc?.url === "string" && cc.url) entries.push([String(cc.label ?? "Link"), cc.url]);
    }
  }
  if (entries.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {entries.map(([label, url]) => (
        <a
          key={label + url}
          href={label === "email" ? `mailto:${url}` : url}
          target={label === "email" ? undefined : "_blank"}
          rel="noreferrer"
          className="rounded-md border border-border bg-background px-2 py-1 text-[11px] font-semibold hover:bg-muted"
        >
          {label}
        </a>
      ))}
    </div>
  );
}

function EmptyCard({
  icon: Icon, title, body, cta,
}: { icon: React.ComponentType<{ className?: string }>; title: string; body: string; cta?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center">
      <Icon className="mx-auto h-8 w-8 text-muted-foreground/50" />
      <h3 className="mt-3 font-display text-lg font-bold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
      {cta}
    </div>
  );
}
