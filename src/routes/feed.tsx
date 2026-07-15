import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import { Composer } from "@/components/feed/Composer";
import { Feed } from "@/components/feed/Feed";
import {
  listSuggestedFollows,
  toggleFollow,
  countFollowers,
  countFollowing,
} from "@/lib/feed";
import { useState } from "react";

export const Route = createFileRoute("/feed")({
  head: () => ({
    meta: [
      { title: "Feed · SkillBridge" },
      {
        name: "description",
        content:
          "Follow students, share wins, and discover projects across your college network.",
      },
    ],
  }),
  component: FeedPage,
});

function FeedPage() {
  const { user, profile } = useAuth();
  const [tab, setTab] = useState<"for-you" | "saved" | "mine">("for-you");

  const followersQ = useQuery({
    queryKey: ["followers", user?.id],
    queryFn: () => (user ? countFollowers(user.id) : Promise.resolve(0)),
    enabled: !!user,
  });
  const followingQ = useQuery({
    queryKey: ["following", user?.id],
    queryFn: () => (user ? countFollowing(user.id) : Promise.resolve(0)),
    enabled: !!user,
  });

  return (
    <AppShell title="Feed">
      <div className="mx-auto grid max-w-6xl gap-6 p-4 sm:p-6 lg:grid-cols-[220px_1fr_280px]">
        <aside className="hidden space-y-4 lg:block">
          {user && (
            <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
              <div className="flex items-center gap-3">
                <Avatar
                  initials={initialsOf(profile?.full_name ?? "You")}
                  color={avatarColorFor(user.id)}
                  imageUrl={profile?.avatar_url}
                />
                <div className="min-w-0">
                  <Link to="/profile" className="block truncate font-semibold hover:underline">
                    {profile?.full_name || "You"}
                  </Link>
                  <div className="truncate text-xs text-muted-foreground">
                    {profile?.department || "Add your department"}
                  </div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-center text-xs">
                <div className="rounded-lg bg-muted/50 p-2">
                  <div className="font-display text-lg font-bold">{followersQ.data ?? 0}</div>
                  <div className="text-[10px] text-muted-foreground">Followers</div>
                </div>
                <div className="rounded-lg bg-muted/50 p-2">
                  <div className="font-display text-lg font-bold">{followingQ.data ?? 0}</div>
                  <div className="text-[10px] text-muted-foreground">Following</div>
                </div>
              </div>
            </div>
          )}
          <div className="rounded-2xl border border-border bg-card p-2 shadow-soft">
            {[
              { key: "for-you" as const, label: "For you" },
              { key: "mine" as const, label: "Your posts" },
              { key: "saved" as const, label: "Saved" },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`mb-1 flex w-full items-center rounded-md px-3 py-1.5 text-left text-sm ${
                  tab === t.key
                    ? "bg-brand/10 font-semibold text-brand"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </aside>

        <div className="space-y-4">
          <Composer />
          <Feed
            authorId={tab === "mine" ? user?.id : undefined}
            savedByUserId={tab === "saved" ? user?.id : undefined}
            emptyLabel={
              tab === "saved"
                ? "Nothing saved yet"
                : tab === "mine"
                ? "You haven't posted yet"
                : "Your feed is empty — follow people or share something!"
            }
          />
        </div>

        <aside className="hidden space-y-4 lg:block">
          <SuggestedFollows />
        </aside>
      </div>
    </AppShell>
  );
}

function SuggestedFollows() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["suggested-follows", user?.id],
    queryFn: () => (user ? listSuggestedFollows(user.id, 6) : Promise.resolve([])),
    enabled: !!user,
  });

  const followMutation = useMutation({
    mutationFn: (targetId: string) => toggleFollow(user!.id, targetId, false),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["suggested-follows", user?.id] });
      qc.invalidateQueries({ queryKey: ["following", user?.id] });
    },
  });

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm font-bold">Who to follow</div>
        <Users className="h-4 w-4 text-muted-foreground" />
      </div>
      <ul className="space-y-3">
        {q.data?.map((s) => (
          <li key={s.id} className="flex items-center gap-3">
            <Avatar
              initials={initialsOf(s.full_name)}
              color={avatarColorFor(s.id)}
              size="sm"
              imageUrl={s.avatar_url}
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{s.full_name}</div>
              <div className="truncate text-[10px] text-muted-foreground">
                {s.department || s.college || `${s.reputation} rep`}
              </div>
            </div>
            <button
              onClick={() => followMutation.mutate(s.id)}
              disabled={followMutation.isPending}
              className="rounded-md border border-border px-2 py-1 text-[10px] font-semibold hover:bg-muted disabled:opacity-50"
            >
              Follow
            </button>
          </li>
        ))}
        {q.data?.length === 0 && (
          <li className="text-center text-xs text-muted-foreground">
            You're following everyone we could suggest.
          </li>
        )}
      </ul>
    </div>
  );
}
