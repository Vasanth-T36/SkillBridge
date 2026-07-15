import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  User,
  Briefcase,
  Newspaper,
  MessageSquare,
  Bell,
  Coins,
  GraduationCap,
  Settings,
  Search,
  Plus,
  Sparkles,
  LogOut,
  Loader2,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import { countUnreadNotifications } from "@/lib/applications";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/feed", label: "Feed", icon: Newspaper },
  { to: "/projects", label: "Projects", icon: Briefcase },
  { to: "/messages", label: "Messages", icon: MessageSquare },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/credits", label: "Credits", icon: Coins },
  { to: "/college", label: "College", icon: GraduationCap },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children, title }: { children: ReactNode; title?: string }) {
  const loc = useLocation();
  const navigate = useNavigate();
  const { user, profile, loading, signOut } = useAuth();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  const name = profile?.full_name || user.email || "You";
  const initials = initialsOf(name);
  const color = avatarColorFor(user.id);
  const college = profile?.college || "Add your college";
  const credits = profile?.credits ?? 0;

  const unreadQ = useQuery({
    queryKey: ["notifications-unread", user.id],
    queryFn: () => countUnreadNotifications(user.id),
    refetchInterval: 30_000,
  });
  const unread = unreadQ.data ?? 0;

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-sidebar lg:flex lg:flex-col">
        <div className="flex h-16 items-center gap-2 px-6">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-brand shadow-glow">
            <Sparkles className="h-5 w-5 text-white" strokeWidth={2.4} />
          </div>
          <span className="font-display text-lg font-bold tracking-tight">SkillBridge</span>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {nav.map((item) => {
            const active = loc.pathname === item.to || (item.to !== "/dashboard" && loc.pathname.startsWith(item.to));
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-4">
          <div className="flex items-center gap-3">
            <Avatar initials={initials} color={color} size="md" imageUrl={profile?.avatar_url} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{name}</div>
              <div className="truncate text-xs text-muted-foreground">{college}</div>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-lg bg-amber/10 px-3 py-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-foreground">
              <Coins className="h-3.5 w-3.5" />
              {credits} credits
            </div>
          </div>
        </div>
      </aside>

      {/* Topbar */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
          <Link to="/dashboard" className="flex items-center gap-2 lg:hidden">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-brand">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="font-display font-bold">SkillBridge</span>
          </Link>
          <div className="hidden flex-1 items-center gap-2 md:flex">
            {title && <h1 className="font-display text-lg font-semibold">{title}</h1>}
          </div>
          <div className="relative ml-auto hidden max-w-md flex-1 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Search students, projects, skills…"
              className="h-10 w-full rounded-lg border border-border bg-muted/50 pl-9 pr-3 text-sm outline-none transition focus:border-brand focus:bg-background"
            />
          </div>
          <Link
            to="/projects/new"
            className="hidden items-center gap-1.5 rounded-lg bg-gradient-brand px-3 py-2 text-sm font-semibold text-white shadow-soft transition hover:opacity-90 sm:inline-flex"
          >
            <Plus className="h-4 w-4" />
            New project
          </Link>
          <Link to="/notifications" className="relative rounded-lg p-2 hover:bg-muted">
            <Bell className="h-5 w-5" />
            {unread > 0 ? (
              <span className="absolute right-1 top-1 grid min-w-[16px] place-items-center rounded-full bg-brand px-1 text-[10px] font-bold leading-[16px] text-brand-foreground">
                {unread > 9 ? "9+" : unread}
              </span>
            ) : null}
          </Link>
          <Link to="/profile" className="lg:hidden">
            <Avatar initials={initials} color={color} size="sm" imageUrl={profile?.avatar_url} />
          </Link>
        </header>

        {/* Mobile bottom nav */}
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-background/95 backdrop-blur lg:hidden">
          {nav.slice(0, 5).map((item) => {
            const active = loc.pathname === item.to || (item.to !== "/dashboard" && loc.pathname.startsWith(item.to));
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium",
                  active ? "text-brand" : "text-muted-foreground",
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <main className="pb-24 lg:pb-0">{children}</main>
      </div>
    </div>
  );
}
