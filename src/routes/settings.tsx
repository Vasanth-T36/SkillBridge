import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import { User, Bell, Lock, CreditCard, Palette, Globe, Shield, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings · SkillBridge" }] }),
  component: Settings,
});

const groups = [
  { icon: User, label: "Account", desc: "Profile, email, password" },
  { icon: Bell, label: "Notifications", desc: "Email, push, weekly digest" },
  { icon: Palette, label: "Appearance", desc: "Theme, language, density" },
  { icon: Lock, label: "Privacy", desc: "Who can message, who can view" },
  { icon: Shield, label: "Security", desc: "2FA, sessions, devices" },
  { icon: CreditCard, label: "Billing", desc: "Plans, invoices, credits" },
  { icon: Globe, label: "Connections", desc: "GitHub, LinkedIn, Google" },
];

function Settings() {
  const { user, profile } = useAuth();
  const name = profile?.full_name || user?.email || "You";
  const initials = initialsOf(name);
  const color = user ? avatarColorFor(user.id) : "from-blue-500 to-indigo-600";
  return (
    <AppShell title="Settings">
      <div className="mx-auto max-w-4xl p-4 sm:p-6">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage your account, notifications, and preferences.</p>

        <section className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-soft">
          <div className="flex items-center gap-4">
            <Avatar initials={initials} color={color} size="xl" imageUrl={profile?.avatar_url} />
            <div className="min-w-0 flex-1">
              <div className="font-display text-lg font-bold">{name}</div>
              <div className="truncate text-sm text-muted-foreground">{user?.email}{profile?.college ? ` · ${profile.college}` : ""}</div>
            </div>
            <Link to="/profile/edit" className="rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold hover:bg-muted">Edit</Link>
          </div>
        </section>

        <section className="mt-6 divide-y divide-border rounded-2xl border border-border bg-card shadow-soft">
          {groups.map(({ icon: Icon, label, desc }) => (
            <button key={label} className="flex w-full items-center gap-4 p-5 text-left transition hover:bg-muted/40">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{label}</div>
                <div className="text-xs text-muted-foreground">{desc}</div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </section>

        <section className="mt-6 rounded-2xl border border-rose/30 bg-rose/5 p-6">
          <h3 className="font-display text-base font-bold text-rose">Danger zone</h3>
          <p className="mt-1 text-xs text-muted-foreground">Deactivate your account or permanently delete your data.</p>
          <div className="mt-4 flex gap-2">
            <button className="rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold">Deactivate</button>
            <button className="rounded-lg border border-rose/40 bg-background px-3 py-2 text-sm font-semibold text-rose">Delete account</button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
