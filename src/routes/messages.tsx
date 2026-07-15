import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { conversations, students, messages, currentUser } from "@/lib/sample-data";
import { Search, Send, Paperclip, Smile, Phone, Video, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/messages")({
  head: () => ({ meta: [{ title: "Messages · SkillBridge" }] }),
  component: Messages,
});

function Messages() {
  const [activeId, setActiveId] = useState("c1");
  const active = conversations.find((c) => c.id === activeId)!;
  const withUser = students.find((s) => s.id === active.withId)!;

  return (
    <AppShell title="Messages">
      <div className="mx-auto grid h-[calc(100vh-4rem)] max-w-7xl grid-cols-1 gap-0 border-y border-border bg-card md:grid-cols-[320px_1fr] lg:h-[calc(100vh-4rem)]">
        {/* List */}
        <aside className="hidden flex-col border-r border-border md:flex">
          <div className="border-b border-border p-4">
            <h2 className="font-display text-lg font-bold">Messages</h2>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input placeholder="Search chats…" className="h-9 w-full rounded-lg bg-muted/50 pl-9 pr-3 text-sm outline-none" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {conversations.map((c) => {
              const s = students.find((x) => x.id === c.withId)!;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  className={cn(
                    "flex w-full items-center gap-3 border-b border-border/60 p-4 text-left transition hover:bg-muted/40",
                    c.id === activeId && "bg-brand/5",
                  )}
                >
                  <Avatar initials={s.initials} color={s.color} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="truncate text-sm font-semibold">{s.name}</span>
                      <span className="text-[10px] text-muted-foreground">{c.time}</span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between">
                      <span className="truncate text-xs text-muted-foreground">{c.last}</span>
                      {c.unread > 0 && (
                        <span className="ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground">{c.unread}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Thread */}
        <section className="flex flex-col">
          <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border p-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar initials={withUser.initials} color={withUser.color} />
              <div className="min-w-0">
                <div className="truncate font-semibold">{withUser.name}</div>
                <div className="truncate text-xs text-emerald-foreground">● Active now</div>
              </div>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <button className="rounded-md p-2 hover:bg-muted"><Phone className="h-4 w-4" /></button>
              <button className="rounded-md p-2 hover:bg-muted"><Video className="h-4 w-4" /></button>
              <button className="rounded-md p-2 hover:bg-muted"><Info className="h-4 w-4" /></button>
            </div>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            <div className="text-center text-xs text-muted-foreground">Today</div>
            {messages.map((m) => {
              const me = m.fromId === currentUser.id;
              const s = students.find((x) => x.id === m.fromId)!;
              return (
                <div key={m.id} className={cn("flex gap-2", me ? "flex-row-reverse" : "")}>
                  {!me && <Avatar initials={s.initials} color={s.color} size="sm" />}
                  <div className={cn(
                    "max-w-[75%] rounded-2xl px-4 py-2 text-sm",
                    me ? "bg-gradient-brand text-white" : "bg-muted text-foreground",
                  )}>
                    {m.text}
                    <div className={cn("mt-1 text-[10px]", me ? "text-white/70" : "text-muted-foreground")}>{m.time}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-border p-3">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
              <button className="text-muted-foreground hover:text-foreground"><Paperclip className="h-4 w-4" /></button>
              <input placeholder="Write a message…" className="flex-1 bg-transparent text-sm outline-none" />
              <button className="text-muted-foreground hover:text-foreground"><Smile className="h-4 w-4" /></button>
              <button className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-brand text-white">
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
