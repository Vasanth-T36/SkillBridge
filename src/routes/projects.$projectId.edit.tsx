import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ProjectForm } from "@/components/ProjectForm";
import { useAuth } from "@/lib/auth";
import { getProject, listAttachments } from "@/lib/projects";

export const Route = createFileRoute("/projects/$projectId/edit")({
  head: () => ({ meta: [{ title: "Edit project · SkillBridge" }] }),
  component: EditProject,
  errorComponent: ({ error }) => (
    <AppShell title="Error"><div className="p-10 text-center text-muted-foreground">{String(error)}</div></AppShell>
  ),
  notFoundComponent: () => (
    <AppShell title="Not found"><div className="p-10 text-center text-muted-foreground">Not found.</div></AppShell>
  ),
});

function EditProject() {
  const { projectId } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const projectQ = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => getProject(projectId),
  });
  const attachmentsQ = useQuery({
    queryKey: ["project-attachments", projectId],
    queryFn: () => listAttachments(projectId),
  });

  useEffect(() => {
    if (loading || projectQ.isLoading) return;
    if (!projectQ.data) return;
    if (user && projectQ.data.owner_id !== user.id) {
      navigate({ to: "/projects/$projectId", params: { projectId }, replace: true });
    }
  }, [loading, projectQ.isLoading, projectQ.data, user, navigate, projectId]);

  if (projectQ.isLoading) {
    return <AppShell title="Edit project"><div className="p-10 text-center text-muted-foreground">Loading…</div></AppShell>;
  }
  if (!projectQ.data) {
    return <AppShell title="Not found"><div className="p-10 text-center text-muted-foreground">Project not found.</div></AppShell>;
  }
  if (user && projectQ.data.owner_id !== user.id) {
    return <AppShell title="Forbidden"><div className="p-10 text-center text-muted-foreground">You can only edit your own projects.</div></AppShell>;
  }

  const p = projectQ.data;
  return (
    <AppShell title="Edit project">
      <div className="mx-auto max-w-4xl p-4 sm:p-6">
        <Link to="/projects/$projectId" params={{ projectId }} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to project
        </Link>
        <ProjectForm
          mode="edit"
          initial={{
            id: p.id,
            title: p.title,
            summary: p.summary,
            description: p.description,
            category: p.category,
            skills: p.skills,
            tech_stack: p.tech_stack,
            roles: p.roles,
            team_size: p.team_size,
            duration: p.duration,
            difficulty: p.difficulty,
            credits: p.credits,
            status: p.status,
            cover_image_url: p.cover_image_url,
          }}
          initialAttachments={attachmentsQ.data ?? []}
        />
      </div>
    </AppShell>
  );
}
