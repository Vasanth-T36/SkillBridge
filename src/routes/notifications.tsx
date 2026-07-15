import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, Inbox } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationRow,
} from "@/lib/applications";
import { formatRelative } from "@/lib/projects";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notifications")({
  head: () => ({ meta: [{ title: "Notifications · SkillBridge" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { user, loading } = useAuth();
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: () => (user ? listNotifications(user.id) : Promise.resolve<NotificationRow[]>([])),
    enabled: !!user,
  });

  const markAllM = useMutation({
    mutationFn: () => markAllNotificationsRead(user!.id),
    onSuccess: async () => {
      toast.success("All caught up");
      await qc.invalidateQueries({ queryKey: ["notifications"] });
      await qc.invalidateQueries({ queryKey: ["notifications-unread"] });
    },
  });

  const markOneM = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["notifications"] });
      await qc.invalidateQueries({ queryKey: ["notifications-unread"] });
    },
  });

  if (loading) {
    return <AppShell title="Notifications"><div className="p-10 text-center text-muted-foreground">Loading…</div></AppShell>;
  }
  if (!user) {
    return (
      <AppShell title="Notifications">
        <div className="mx-auto max-w-md p-10 text-center">
          <Bell className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <h2 className="mt-4 font-display text-xl font-bold">Sign in to see notifications</h2>
          <Link to="/auth" className="mt-4 inline-flex rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white">Sign in</Link>
        </div>
      </AppShell>
    );
  }

  const items = q.data ?? [];
  const unread = items.filter((n) => !n.read).length;

  return (
    <AppShell title="Notifications">
      <div className="mx-auto max-w-3xl p-4 sm:p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Notifications</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {unread > 0 ? `${unread} unread update${unread === 1 ? "" : "s"}` : "You're all caught up"}
            </p>
          </div>
          {unread > 0 ? (
            <button
              onClick={() => markAllM.mutate()}
              disabled={markAllM.isPending}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:bg-muted disabled:opacity-60"
            >
              <Check className="h-4 w-4" /> Mark all read
            </button>
          ) : null}
        </div>

        {q.isLoading ? (
          <div className="p-10 text-center text-muted-foreground">Loading…</div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center">
            <Inbox className="mx-auto h-8 w-8 text-muted-foreground/50" />
            <h3 className="mt-3 font-display text-lg font-bold">Nothing here yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              You'll get notified when someone applies to your projects or responds to your applications.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card shadow-soft">
            <ul className="divide-y divide-border">
              {items.map((n) => (
                <li
                  key={n.id}
                  className={cn("flex items-start gap-4 p-4 sm:p-5", !n.read && "bg-brand/5")}
                >
                  <div className={cn(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
                    kindTone(n.kind),
                  )}>
                    <Bell className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{n.title}</div>
                    <div className="mt-0.5 text-sm text-muted-foreground">{n.body}</div>
                    <div className="mt-1 flex items-center gap-3">
                      <span className="text-[10px] text-muted-foreground">{formatRelative(n.created_at)}</span>
                      {n.link ? (
                        <a
                          href={n.link}
                          className="text-[11px] font-semibold text-brand hover:underline"
                          onClick={() => { if (!n.read) markOneM.mutate(n.id); }}
                        >
                          Open
                        </a>
                      ) : null}
                      {!n.read ? (
                        <button
                          onClick={() => markOneM.mutate(n.id)}
                          className="text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                        >
                          Mark read
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand" />}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function kindTone(kind: string): string {
  if (kind === "application.accepted") return "bg-emerald/15 text-emerald-foreground";
  if (kind === "application.rejected") return "bg-destructive/10 text-destructive";
  if (kind === "application.withdrawn") return "bg-muted text-muted-foreground";
  if (kind === "application.new") return "bg-brand/15 text-brand";
  return "bg-brand/15 text-brand";
}
