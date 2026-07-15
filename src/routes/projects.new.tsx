import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowLeft, Coins, Info } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ProjectForm } from "@/components/ProjectForm";

export const Route = createFileRoute("/projects/new")({
  head: () => ({ meta: [{ title: "Post a project · SkillBridge" }] }),
  component: NewProject,
  errorComponent: ({ error }) => (
    <AppShell title="Error"><div className="p-10 text-center text-muted-foreground">{String(error)}</div></AppShell>
  ),
  notFoundComponent: () => (
    <AppShell title="Not found"><div className="p-10 text-center text-muted-foreground">Not found.</div></AppShell>
  ),
});

// noop redirect import kept to silence dead import if needed later
void redirect;

function NewProject() {
  return (
    <AppShell title="Post a new project">
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <Link to="/projects" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
          <ProjectForm mode="create" />
          <aside className="space-y-4">
            <div className="rounded-2xl border border-amber/40 bg-amber/10 p-5 shadow-soft">
              <div className="flex items-center gap-2 text-amber-foreground">
                <Coins className="h-5 w-5" />
                <div className="font-semibold">Credits offered</div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Set how many credits collaborators will earn on completion. You can update this later.</p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold">
                <Info className="h-4 w-4 text-brand" /> Tips for great posts
              </div>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>· Be specific about scope and duration.</li>
                <li>· List real deliverables per milestone.</li>
                <li>· Mention your working style (sync/async, tools).</li>
                <li>· After publishing, add images and attachments from the edit page.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
