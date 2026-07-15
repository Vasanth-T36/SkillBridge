import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, Coins, Users, Clock, Loader2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { SkillTag } from "@/components/SkillTag";
import {
  listProjects,
  signedUrl,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  PROJECT_DIFFICULTIES,
  formatRelative,
  type ProjectWithOwner,
  type ProjectStatus,
  type ProjectDifficulty,
} from "@/lib/projects";
import { initialsOf, avatarColorFor } from "@/lib/auth";

export const Route = createFileRoute("/projects/")({
  head: () => ({ meta: [{ title: "Project marketplace · SkillBridge" }] }),
  component: ProjectsIndex,
});

const PAGE_SIZE = 12;

function ProjectsIndex() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [status, setStatus] = useState<ProjectStatus | "All">("All");
  const [difficulty, setDifficulty] = useState<ProjectDifficulty | "All">("All");
  const [sort, setSort] = useState<"newest" | "credits" | "oldest">("newest");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const query = useInfiniteQuery({
    queryKey: ["projects", { search: debounced, category, status, difficulty, sort }],
    queryFn: ({ pageParam = 1 }) =>
      listProjects({
        search: debounced,
        category: category === "All" ? undefined : category,
        status,
        difficulty,
        sort,
        page: pageParam as number,
        pageSize: PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (last) => {
      const loaded = last.page * last.pageSize;
      return loaded < last.count ? last.page + 1 : undefined;
    },
  });

  const items = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  const total = query.data?.pages[0]?.count ?? 0;

  return (
    <AppShell title="Project marketplace">
      <div className="mx-auto max-w-7xl p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Discover projects</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {total} projects · Ship real work, earn credits.
            </p>
          </div>
          <Link to="/projects/new" className="rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white shadow-soft">
            + Post a project
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3 shadow-soft">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, summary, description…"
              className="h-10 w-full rounded-lg bg-muted/50 pl-9 pr-3 text-sm outline-none focus:bg-muted"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium"
          >
            <option value="newest">Sort: Newest</option>
            <option value="credits">Sort: Highest credits</option>
            <option value="oldest">Sort: Oldest</option>
          </select>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
          <aside className="space-y-5 lg:block">
            <FilterBlock title="Category">
              <SelectFilter value={category} onChange={setCategory} options={["All", ...PROJECT_CATEGORIES]} />
            </FilterBlock>
            <FilterBlock title="Status">
              <SelectFilter value={status} onChange={(v) => setStatus(v as ProjectStatus | "All")} options={["All", ...PROJECT_STATUSES]} />
            </FilterBlock>
            <FilterBlock title="Difficulty">
              <SelectFilter value={difficulty} onChange={(v) => setDifficulty(v as ProjectDifficulty | "All")} options={["All", ...PROJECT_DIFFICULTIES]} />
            </FilterBlock>
            <FilterBlock title="Active filters">
              <button
                onClick={() => { setCategory("All"); setStatus("All"); setDifficulty("All"); setSearch(""); }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Reset all
              </button>
            </FilterBlock>
          </aside>

          <div>
            {query.isLoading ? (
              <div className="grid gap-4 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-10 text-center">
                <p className="text-sm text-muted-foreground">No projects match these filters yet.</p>
                <Link to="/projects/new" className="mt-3 inline-block rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white shadow-soft">
                  Post the first one
                </Link>
              </div>
            ) : (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  {items.map((p) => <ProjectCard key={p.id} project={p} />)}
                </div>
                {query.hasNextPage ? (
                  <div className="mt-6 flex justify-center">
                    <button
                      onClick={() => query.fetchNextPage()}
                      disabled={query.isFetchingNextPage}
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-60"
                    >
                      {query.isFetchingNextPage ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      Load more
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function ProjectCard({ project: p }: { project: ProjectWithOwner }) {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!p.cover_image_url) return;
    if (p.cover_image_url.startsWith("http")) setCoverUrl(p.cover_image_url);
    else signedUrl(p.cover_image_url).then(setCoverUrl);
  }, [p.cover_image_url]);

  return (
    <Link
      to="/projects/$projectId"
      params={{ projectId: p.id }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition hover:-translate-y-0.5 hover:border-brand/60 hover:shadow-glow"
    >
      <div className="relative h-32 bg-gradient-brand">
        {coverUrl ? <img src={coverUrl} alt="" className="h-full w-full object-cover" /> : <div className="grid-bg absolute inset-0 opacity-25" />}
        <div className="absolute right-2 top-2 flex gap-1">
          <SkillTag variant={p.status === "Open" ? "emerald" : p.status === "Completed" ? "default" : "amber"}>● {p.status}</SkillTag>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <SkillTag variant="brand">{p.category}</SkillTag>
          <SkillTag>{p.difficulty}</SkillTag>
        </div>
        <h3 className="mt-3 font-display text-lg font-bold">{p.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.summary}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {p.skills.slice(0, 5).map((s) => <SkillTag key={s}>{s}</SkillTag>)}
          {p.skills.length > 5 ? <SkillTag>+{p.skills.length - 5}</SkillTag> : null}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-xs">
          <Stat icon={Coins} value={`${p.credits}`} tone="amber" />
          <Stat icon={Clock} value={p.duration || "—"} />
          <Stat icon={Users} value={`${p.team_size}`} />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <Avatar
              initials={initialsOf(p.owner?.full_name)}
              color={avatarColorFor(p.owner?.id ?? p.owner_id)}
              size="sm"
            />
            <div>
              <div className="font-semibold">{p.owner?.full_name || "Unknown"}</div>
              <div className="text-[10px] text-muted-foreground">{p.owner?.college || ""}</div>
            </div>
          </div>
          <span className="text-[10px] text-muted-foreground">{formatRelative(p.created_at)}</span>
        </div>
      </div>
    </Link>
  );
}

function FilterBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</div>
      {children}
    </div>
  );
}

function SelectFilter({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: readonly string[] }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-lg border border-border bg-background px-2 text-sm"
    >
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function Stat({ icon: Icon, value, tone }: { icon: React.ComponentType<{ className?: string }>; value: string; tone?: "amber" }) {
  return (
    <div className={`flex items-center justify-center gap-1 rounded-md py-1.5 ${tone === "amber" ? "bg-amber/10 text-amber-foreground" : "bg-muted/50 text-foreground/70"}`}>
      <Icon className="h-3.5 w-3.5" />
      <span className="text-[11px] font-semibold">{value}</span>
    </div>
  );
}
