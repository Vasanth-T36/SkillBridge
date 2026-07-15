import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  Coins, Users, Clock, CheckCircle2, ArrowLeft, Pencil, Share2, Bookmark, Paperclip,
  Loader2, X, Check, XCircle, Inbox, LayoutDashboard, Trophy, Star,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { SkillTag } from "@/components/SkillTag";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import { getProject, listAttachments, signedUrl, formatRelative, type Attachment } from "@/lib/projects";
import {
  applyToProject, countAccepted, getMyApplication, humanApplicationError,
  listProjectMembers, respondToApplication, withdrawApplication,
} from "@/lib/applications";
import {
  completeProject, submitReview, listReviewsIGaveOnProject, humanCreditError,
} from "@/lib/credits";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects/$projectId")({
  head: ({ params }) => ({
    meta: [{ title: `Project · SkillBridge` }],
    links: [{ rel: "canonical", href: `/projects/${params.projectId}` }],
  }),
  component: ProjectDetail,
  errorComponent: ({ error }) => (
    <AppShell title="Error"><div className="p-10 text-center text-muted-foreground">{String(error)}</div></AppShell>
  ),
  notFoundComponent: () => (
    <AppShell title="Not found"><div className="p-10 text-center text-muted-foreground">Project not found.</div></AppShell>
  ),
});

function ProjectDetail() {
  const { projectId } = Route.useParams();
  const { user } = useAuth();

  const projectQ = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const p = await getProject(projectId);
      if (!p) throw notFound();
      return p;
    },
  });

  const attachmentsQ = useQuery({
    queryKey: ["project-attachments", projectId],
    queryFn: () => listAttachments(projectId),
  });

  const myAppQ = useQuery({
    queryKey: ["my-application", projectId, user?.id],
    queryFn: () => (user ? getMyApplication(projectId, user.id) : Promise.resolve(null)),
    enabled: !!user,
  });

  const acceptedQ = useQuery({
    queryKey: ["accepted-count", projectId],
    queryFn: () => countAccepted(projectId),
  });

  const membersQ = useQuery({
    queryKey: ["project-members", projectId],
    queryFn: () => listProjectMembers(projectId),
  });

  const [applyOpen, setApplyOpen] = useState(false);
  const [reviewFor, setReviewFor] = useState<{ id: string; name: string } | null>(null);
  const qc = useQueryClient();

  const isCompleted = projectQ.data?.status === "Completed";
  const myReviewsQ = useQuery({
    queryKey: ["my-reviews-on-project", projectId, user?.id],
    queryFn: () => (user ? listReviewsIGaveOnProject(projectId, user.id) : Promise.resolve([])),
    enabled: !!user && !!isCompleted,
  });

  const completeM = useMutation({
    mutationFn: () => completeProject(projectId),
    onSuccess: async () => {
      toast.success("Project marked complete — credits awarded 🎉");
      await qc.invalidateQueries({ queryKey: ["project", projectId] });
      await qc.invalidateQueries({ queryKey: ["project-members", projectId] });
    },
    onError: (e) => toast.error(humanCreditError(e)),
  });

  if (projectQ.isLoading) {
    return <AppShell title="Project"><div className="p-10 text-center text-muted-foreground">Loading…</div></AppShell>;
  }
  if (projectQ.isError || !projectQ.data) {
    return <AppShell title="Project"><div className="p-10 text-center text-muted-foreground">Project not found.</div></AppShell>;
  }

  const p = projectQ.data;
  const isOwner = user?.id === p.owner_id;
  const attachments = attachmentsQ.data ?? [];
  const images = attachments.filter((a) => a.kind === "image");
  const myApp = myAppQ.data;
  const acceptedCount = acceptedQ.data ?? 0;
  const spotsLeft = Math.max(p.team_size - acceptedCount, 0);
  const teamFull = spotsLeft === 0;
  const canApply = !!user && !isOwner && p.status === "Open" && !teamFull && (!myApp || myApp.status === "Withdrawn" || myApp.status === "Rejected");

  return (
    <AppShell title="Project">
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <Link to="/projects" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to marketplace
        </Link>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
              <HeroImage path={p.cover_image_url} />
              <div className="p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <SkillTag variant="brand">{p.category}</SkillTag>
                  <SkillTag variant={p.status === "Open" ? "emerald" : "default"}>● {p.status}</SkillTag>
                  <SkillTag>{p.difficulty}</SkillTag>
                  <SkillTag>{acceptedCount}/{p.team_size} filled</SkillTag>
                  <span className="text-xs text-muted-foreground">Posted {formatRelative(p.created_at)}</span>
                </div>
                <h1 className="mt-3 font-display text-3xl font-extrabold">{p.title}</h1>
                <p className="mt-2 text-muted-foreground">{p.summary}</p>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {isOwner ? (
                    <>
                      <Link
                        to="/projects/$projectId/workspace"
                        params={{ projectId: p.id }}
                        className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-white shadow-soft"
                      >
                        <LayoutDashboard className="h-4 w-4" /> Open workspace
                      </Link>
                      <Link
                        to="/projects/$projectId/edit"
                        params={{ projectId: p.id }}
                        className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-semibold hover:bg-muted"
                      >
                        <Pencil className="h-4 w-4" /> Edit
                      </Link>
                      <Link
                        to="/applications"
                        className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-semibold hover:bg-muted"
                      >
                        <Inbox className="h-4 w-4" /> Applicants
                      </Link>
                      {p.status !== "Completed" ? (
                        <button
                          onClick={() => {
                            if (confirm("Mark this project as complete? This will freeze the workspace, award credits to the team, and open reviews. This can't be undone.")) {
                              completeM.mutate();
                            }
                          }}
                          disabled={completeM.isPending}
                          className="inline-flex items-center gap-2 rounded-lg bg-emerald px-3 py-2.5 text-sm font-semibold text-white shadow-soft disabled:opacity-60"
                        >
                          {completeM.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
                          Mark complete
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-2 rounded-lg bg-emerald/15 px-3 py-2.5 text-sm font-semibold text-emerald-foreground">
                          <CheckCircle2 className="h-4 w-4" /> Completed
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      {myApp?.status === "Accepted" && (
                        <Link
                          to="/projects/$projectId/workspace"
                          params={{ projectId: p.id }}
                          className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-white shadow-soft"
                        >
                          <LayoutDashboard className="h-4 w-4" /> Open workspace
                        </Link>
                      )}
                      <ApplyControl
                        canApply={canApply}
                        teamFull={teamFull}
                        isSignedIn={!!user}
                        myApp={myApp ?? null}
                        onApplyClick={() => setApplyOpen(true)}
                        projectStatus={p.status}
                      />
                    </>
                  )}
                  <button
                    onClick={() => { void navigator.clipboard?.writeText(window.location.href); toast.success("Link copied"); }}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 hover:bg-muted"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  <button className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 hover:bg-muted">
                    <Bookmark className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <Section title="About this project">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">{p.description || "No description provided."}</p>
            </Section>

            {p.status === "Completed" ? (
              <CompletionPanel
                projectId={p.id}
                ownerId={p.owner_id}
                ownerName={p.owner?.full_name ?? "Owner"}
                completedAt={p.completed_at ?? null}
                members={(membersQ.data ?? []) as unknown as Array<{ id: string; user_id: string; user: { id: string; full_name: string; college: string | null } | null }>}
                currentUserId={user?.id ?? null}
                reviewedIds={new Set((myReviewsQ.data ?? []).map((r) => r.reviewee_id))}
                onOpenReview={(id, name) => setReviewFor({ id, name })}
              />
            ) : null}

            {p.tech_stack.length ? (
              <Section title="Tech stack">
                <div className="flex flex-wrap gap-1.5">
                  {p.tech_stack.map((t) => <SkillTag key={t}>{t}</SkillTag>)}
                </div>
              </Section>
            ) : null}

            {p.roles.length ? (
              <Section title={`Open roles · ${p.roles.length}`}>
                <div className="grid gap-3 sm:grid-cols-2">
                  {p.roles.map((r) => (
                    <div key={r} className="rounded-xl border border-border bg-background p-4">
                      <div className="flex items-center justify-between">
                        <div className="font-semibold">{r}</div>
                        <SkillTag variant="emerald">1 spot</SkillTag>
                      </div>
                    </div>
                  ))}
                </div>
              </Section>
            ) : null}

            {images.length ? (
              <Section title="Gallery">
                <div className="grid gap-3 sm:grid-cols-2">
                  {images.map((a) => <AttachmentImage key={a.id} att={a} />)}
                </div>
              </Section>
            ) : null}

            {attachments.some((a) => a.kind === "file") ? (
              <Section title="Files">
                <ul className="divide-y divide-border">
                  {attachments.filter((a) => a.kind === "file").map((a) => (
                    <AttachmentFile key={a.id} att={a} />
                  ))}
                </ul>
              </Section>
            ) : null}
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="grid grid-cols-2 gap-3">
                <StatBox icon={Coins} label="Credits" value={`${p.credits}`} tone="amber" />
                <StatBox icon={Clock} label="Duration" value={p.duration || "—"} />
                <StatBox icon={Users} label="Team size" value={`${p.team_size}`} />
                <StatBox icon={CheckCircle2} label="Status" value={p.status} tone="emerald" />
              </div>
            </div>

            <Section title="Project owner">
              <div className="flex items-center gap-3">
                <Avatar
                  initials={initialsOf(p.owner?.full_name)}
                  color={avatarColorFor(p.owner?.id ?? p.owner_id)}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="truncate font-semibold">{p.owner?.full_name || "Unknown"}</div>
                  <div className="truncate text-xs text-muted-foreground">{p.owner?.college || ""}</div>
                </div>
              </div>
            </Section>

            <Section title={`Team · ${acceptedCount}/${p.team_size}`}>
              {(membersQ.data ?? []).length === 0 ? (
                <div className="text-xs text-muted-foreground">No accepted members yet. {spotsLeft > 0 ? `${spotsLeft} spot${spotsLeft === 1 ? "" : "s"} open.` : "Team full."}</div>
              ) : (
                <ul className="space-y-2">
                  {(membersQ.data ?? []).map((m) => {
                    const u = (m as unknown as { user: { id: string; full_name: string; college: string | null } | null }).user;
                    return (
                      <li key={m.id} className="flex items-center gap-3">
                        <Avatar initials={initialsOf(u?.full_name)} color={avatarColorFor(u?.id ?? m.user_id)} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{u?.full_name || "Member"}</div>
                          <div className="truncate text-[11px] text-muted-foreground">{u?.college || m.role}</div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Section>

            <Section title="Required skills">
              <div className="flex flex-wrap gap-1.5">
                {p.skills.length
                  ? p.skills.map((s) => <SkillTag key={s} variant="brand">{s}</SkillTag>)
                  : <span className="text-xs text-muted-foreground">None listed</span>}
              </div>
            </Section>
          </div>
        </div>
      </div>

      {applyOpen && user ? (
        <ApplyDialog
          projectId={p.id}
          projectTitle={p.title}
          ownerId={p.owner_id}
          userId={user.id}
          onClose={() => setApplyOpen(false)}
        />
      ) : null}

      {reviewFor && user ? (
        <ReviewDialog
          projectId={p.id}
          revieweeId={reviewFor.id}
          revieweeName={reviewFor.name}
          onClose={() => setReviewFor(null)}
          onSubmitted={async () => {
            await qc.invalidateQueries({ queryKey: ["my-reviews-on-project", projectId, user.id] });
          }}
        />
      ) : null}
    </AppShell>
  );
}

type CompletionMember = { id: string; user_id: string; user: { id: string; full_name: string; college: string | null } | null };

function CompletionPanel({
  projectId, ownerId, ownerName, completedAt, members, currentUserId, reviewedIds, onOpenReview,
}: {
  projectId: string;
  ownerId: string;
  ownerName: string;
  completedAt: string | null;
  members: CompletionMember[];
  currentUserId: string | null;
  reviewedIds: Set<string>;
  onOpenReview: (id: string, name: string) => void;
}) {
  const isTeammate = currentUserId != null && (currentUserId === ownerId || members.some((m) => m.user_id === currentUserId));
  // Everyone on the team can review everyone else on the team (including the owner).
  const teammates: { id: string; name: string }[] = [
    { id: ownerId, name: ownerName },
    ...members.map((m) => ({ id: m.user_id, name: m.user?.full_name || "Member" })),
  ].filter((t) => t.id !== currentUserId);

  return (
    <section className="rounded-2xl border border-emerald/40 bg-gradient-to-br from-emerald/10 to-transparent p-6 shadow-soft">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-emerald/25 text-emerald-foreground">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <h3 className="font-display text-lg font-bold text-emerald-foreground">Project completed{completedAt ? ` · ${formatRelative(completedAt)}` : ""}</h3>
          <p className="text-sm text-muted-foreground">Credits have been awarded. The workspace is now read-only. Please review your teammates.</p>
        </div>
      </div>

      {!isTeammate ? (
        <p className="mt-4 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">Only the project team can leave reviews.</p>
      ) : teammates.length === 0 ? null : (
        <ul className="mt-5 space-y-2">
          {teammates.map((t) => {
            const done = reviewedIds.has(t.id);
            return (
              <li key={t.id} className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
                <Avatar initials={initialsOf(t.name)} color={avatarColorFor(t.id)} size="sm" />
                <div className="flex-1 truncate text-sm font-semibold">{t.name}</div>
                {done ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald/10 px-3 py-1.5 text-xs font-semibold text-emerald-foreground">
                    <Check className="h-3.5 w-3.5" /> Review submitted
                  </span>
                ) : (
                  <button
                    onClick={() => onOpenReview(t.id, t.name)}
                    className="inline-flex items-center gap-1 rounded-lg bg-gradient-brand px-3 py-1.5 text-xs font-semibold text-white shadow-soft"
                  >
                    <Star className="h-3.5 w-3.5" /> Leave review
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const REVIEW_TAGS = ["Reliable", "Great communicator", "Fast learner", "Strong technical skills", "Creative", "Team player", "Delivered on time"];

function ReviewDialog({
  projectId, revieweeId, revieweeName, onClose, onSubmitted,
}: {
  projectId: string;
  revieweeId: string;
  revieweeName: string;
  onClose: () => void;
  onSubmitted: () => Promise<void> | void;
}) {
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const mut = useMutation({
    mutationFn: () => submitReview({ projectId, revieweeId, rating, feedback, tags }),
    onSuccess: async () => {
      toast.success("Review submitted");
      await onSubmitted();
      onClose();
    },
    onError: (e) => toast.error(humanCreditError(e)),
  });
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-glow" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Review teammate</div>
            <h3 className="mt-1 font-display text-xl font-bold">{revieweeName}</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-4 flex items-center gap-2">
          {[1,2,3,4,5].map((n) => (
            <button key={n} onClick={() => setRating(n)} className="p-1">
              <Star className={cn("h-7 w-7 transition", n <= rating ? "fill-amber text-amber" : "text-muted-foreground")} />
            </button>
          ))}
          <span className="ml-2 text-sm text-muted-foreground">{rating}/5</span>
        </div>
        <label className="mt-4 block text-xs font-semibold">Highlights</label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {REVIEW_TAGS.map((t) => {
            const active = tags.includes(t);
            return (
              <button
                key={t}
                onClick={() => setTags((cur) => active ? cur.filter((x) => x !== t) : [...cur, t])}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition",
                  active ? "border-brand bg-brand/10 text-brand" : "border-border bg-background text-muted-foreground hover:border-brand/60",
                )}
              >{t}</button>
            );
          })}
        </div>
        <label className="mt-4 block text-xs font-semibold">Feedback (optional)</label>
        <textarea
          value={feedback}
          onChange={(e) => setFeedback(e.target.value.slice(0, 800))}
          rows={4}
          placeholder="What did they do well? What could improve?"
          className="mt-1 w-full resize-none rounded-lg border border-border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-brand/50"
        />
        <div className="mt-1 text-right text-[10px] text-muted-foreground">{feedback.length}/800</div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold hover:bg-muted">Cancel</button>
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white shadow-soft disabled:opacity-60"
          >
            {mut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Submit review
          </button>
        </div>
      </div>
    </div>
  );
}

function ApplyControl({
  canApply, teamFull, isSignedIn, myApp, onApplyClick, projectStatus,
}: {
  canApply: boolean;
  teamFull: boolean;
  isSignedIn: boolean;
  myApp: { id: string; status: string } | null;
  onApplyClick: () => void;
  projectStatus: string;
}) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const withdrawM = useMutation({
    mutationFn: (id: string) => withdrawApplication(id),
    onSuccess: async () => {
      toast.success("Application withdrawn");
      await qc.invalidateQueries({ queryKey: ["my-application"] });
      await qc.invalidateQueries({ queryKey: ["my-applications"] });
    },
    onError: (e) => toast.error(humanApplicationError(e)),
  });

  if (!isSignedIn) {
    return (
      <button
        onClick={() => navigate({ to: "/auth" })}
        className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-white shadow-soft"
      >
        Sign in to apply
      </button>
    );
  }

  if (myApp && myApp.status === "Pending") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-lg border border-amber/40 bg-amber/10 px-4 py-2.5 text-sm font-semibold text-amber-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Application pending
        </span>
        <button
          onClick={() => withdrawM.mutate(myApp.id)}
          disabled={withdrawM.isPending}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-semibold hover:bg-muted disabled:opacity-60"
        >
          Withdraw
        </button>
      </div>
    );
  }
  if (myApp && myApp.status === "Accepted") {
    return (
      <span className="inline-flex items-center gap-2 rounded-lg bg-emerald/10 px-4 py-2.5 text-sm font-semibold text-emerald-foreground">
        <Check className="h-4 w-4" /> You're on this team
      </span>
    );
  }
  if (myApp && myApp.status === "Rejected") {
    return (
      <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-4 py-2.5 text-sm font-semibold text-muted-foreground">
        <XCircle className="h-4 w-4" /> Not selected
      </span>
    );
  }

  if (teamFull) {
    return (
      <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-4 py-2.5 text-sm font-semibold text-muted-foreground">
        Team full
      </span>
    );
  }
  if (projectStatus !== "Open") {
    return (
      <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-4 py-2.5 text-sm font-semibold text-muted-foreground">
        Applications closed
      </span>
    );
  }

  return (
    <button
      onClick={onApplyClick}
      disabled={!canApply}
      className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-white shadow-soft disabled:opacity-60"
    >
      Apply to join
    </button>
  );
}

function ApplyDialog({
  projectId, projectTitle, ownerId, userId, onClose,
}: {
  projectId: string;
  projectTitle: string;
  ownerId: string;
  userId: string;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [proposal, setProposal] = useState("");
  const mut = useMutation({
    mutationFn: () => applyToProject({ projectId, applicantId: userId, ownerId, proposal }),
    onSuccess: async () => {
      toast.success("Application submitted");
      await qc.invalidateQueries({ queryKey: ["my-application", projectId] });
      await qc.invalidateQueries({ queryKey: ["my-applications"] });
      onClose();
    },
    onError: (e) => toast.error(humanApplicationError(e)),
  });

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-glow"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Apply to</div>
            <h3 className="mt-1 font-display text-xl font-bold">{projectTitle}</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-muted"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Your profile, skills, and portfolio links are shared automatically. Add a short note to stand out.
        </p>
        <label className="mt-4 block text-xs font-semibold">Proposal (optional)</label>
        <textarea
          value={proposal}
          onChange={(e) => setProposal(e.target.value.slice(0, 1000))}
          rows={5}
          placeholder="Why you're a great fit, what you'd contribute, and your availability…"
          className="mt-1 w-full resize-none rounded-lg border border-border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-brand/50"
        />
        <div className="mt-1 text-right text-[10px] text-muted-foreground">{proposal.length}/1000</div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold hover:bg-muted">
            Cancel
          </button>
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white shadow-soft disabled:opacity-60"
          >
            {mut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Submit application
          </button>
        </div>
      </div>
    </div>
  );
}

function HeroImage({ path }: { path: string | null }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!path) return;
    if (path.startsWith("http")) setUrl(path);
    else signedUrl(path).then(setUrl);
  }, [path]);
  return (
    <div className="relative h-48 bg-gradient-brand">
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <div className="grid-bg absolute inset-0 opacity-25" />}
    </div>
  );
}

function AttachmentImage({ att }: { att: Attachment }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { signedUrl(att.storage_path).then(setUrl); }, [att.storage_path]);
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-muted/30">
      {url ? <img src={url} alt={att.file_name} className="h-48 w-full object-cover" /> : <div className="h-48 animate-pulse" />}
    </div>
  );
}

function AttachmentFile({ att }: { att: Attachment }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { signedUrl(att.storage_path).then(setUrl); }, [att.storage_path]);
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="flex h-10 w-10 items-center justify-center rounded bg-muted">
        <Paperclip className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{att.file_name}</div>
        <div className="text-[10px] text-muted-foreground">{(att.file_size / 1024).toFixed(1)} KB</div>
      </div>
      {url ? <a href={url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-brand hover:underline">Download</a> : null}
    </li>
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
function StatBox({ icon: Icon, label, value, tone }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; tone?: "amber" | "emerald" }) {
  const c = tone === "amber" ? "text-amber-foreground bg-amber/10" : tone === "emerald" ? "text-emerald-foreground bg-emerald/10" : "text-foreground bg-muted/60";
  return (
    <div className={`rounded-xl p-3 ${c}`}>
      <Icon className="h-4 w-4" />
      <div className="mt-1 font-display text-lg font-bold">{value}</div>
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
    </div>
  );
}

// keep for tree-shaking-tolerant helpers
void respondToApplication;
