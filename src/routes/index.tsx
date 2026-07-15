import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Sparkles,
  Users,
  Briefcase,
  Coins,
  Award,
  MessageSquare,
  ShieldCheck,
  Github,
  Twitter,
  Linkedin,
  ArrowRight,
  Check,
  Star,
  GraduationCap,
  Rocket,
  Zap,
  Trophy,
  Search,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { SkillTag } from "@/components/SkillTag";
import { students, projects } from "@/lib/sample-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SkillBridge — Where students Connect, Collaborate, Build & Grow" },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <Nav />
      <Hero />
      <LogoStrip />
      <Problem />
      <Features />
      <HowItWorks />
      <CreditSystem />
      <Testimonials />
      <Pricing />
      <FAQ />
      <CTA />
      <Footer />
    </div>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-brand shadow-glow">
            <Sparkles className="h-5 w-5 text-white" strokeWidth={2.4} />
          </div>
          <span className="font-display text-lg font-bold tracking-tight">SkillBridge</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
          <a href="#features" className="hover:text-foreground">Features</a>
          <a href="#how" className="hover:text-foreground">How it works</a>
          <a href="#credits" className="hover:text-foreground">Credits</a>
          <a href="#pricing" className="hover:text-foreground">Pricing</a>
          <a href="#faq" className="hover:text-foreground">FAQ</a>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/auth" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-muted sm:inline-flex">
            Sign in
          </Link>
          <Link
            to="/auth"
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:opacity-90"
          >
            Get started <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-60" />
      <div className="absolute left-1/2 top-0 -z-10 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-brand/15 blur-3xl" />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald/20 text-emerald-foreground">
              <Zap className="h-2.5 w-2.5" />
            </span>
            Built for students. Powered by real work.
          </div>
          <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl">
            <span className="text-gradient-brand">Connect. Collaborate.</span>
            <br />
            Build. Grow.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            SkillBridge is the student-first collaboration platform. Showcase your skills, discover real
            projects, team up across colleges, and earn credits for every contribution you make.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/auth"
              search={{ demo: "true" }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-5 py-3 text-sm font-semibold text-white shadow-glow transition hover:opacity-95"
            >
              Enter the demo <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#how"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground shadow-soft hover:bg-muted"
            >
              See how it works
            </a>
          </div>
          <div className="mt-6 flex items-center justify-center gap-3 text-xs text-muted-foreground">
            <div className="flex -space-x-2">
              {students.slice(0, 5).map((s) => (
                <Avatar key={s.id} initials={s.initials} color={s.color} size="sm" ring />
              ))}
            </div>
            <span>Trusted by <b className="text-foreground">18,400+ students</b> across <b className="text-foreground">240 colleges</b></span>
          </div>
        </div>

        <HeroPreview />
      </div>
    </section>
  );
}

function HeroPreview() {
  const p = projects[0];
  return (
    <div className="relative mx-auto mt-16 max-w-5xl">
      <div className="absolute -inset-6 -z-10 rounded-3xl bg-gradient-to-tr from-brand/20 via-indigo/10 to-transparent blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-glow">
        <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose/60" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald/70" />
          <span className="ml-2 text-xs text-muted-foreground">skillbridge.app/projects</span>
        </div>
        <div className="grid gap-0 md:grid-cols-[220px_1fr]">
          <div className="hidden border-r border-border bg-sidebar p-4 md:block">
            <div className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Filters</div>
            {["All projects", "Open now", "AI / ML", "Web", "Mobile", "Design", "Security"].map((f, i) => (
              <div
                key={f}
                className={`mb-1 rounded-md px-2.5 py-1.5 text-xs ${i === 1 ? "bg-brand/10 font-semibold text-brand" : "text-muted-foreground"}`}
              >
                {f}
              </div>
            ))}
          </div>
          <div className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-muted-foreground">Featured project</div>
                <div className="mt-0.5 font-display text-xl font-bold">{p.title}</div>
              </div>
              <SkillTag variant="emerald">● Open</SkillTag>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{p.summary}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {p.skills.map((s) => (
                <SkillTag key={s}>{s}</SkillTag>
              ))}
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <MiniStat label="Credits" value={`${p.credits}`} tone="amber" />
              <MiniStat label="Duration" value={p.duration} />
              <MiniStat label="Applicants" value={`${p.applicants}`} />
            </div>
            <div className="mt-5 flex items-center justify-between">
              <div className="flex -space-x-2">
                {students.slice(1, 5).map((s) => (
                  <Avatar key={s.id} initials={s.initials} color={s.color} size="sm" ring />
                ))}
              </div>
              <button className="rounded-lg bg-gradient-brand px-3.5 py-2 text-xs font-semibold text-white shadow-soft">
                Apply to join
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: "amber" }) {
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2">
      <div className={`text-sm font-bold ${tone === "amber" ? "text-amber-foreground" : "text-foreground"}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}

function LogoStrip() {
  const names = ["IIT Bombay", "NIT Trichy", "BITS Pilani", "VIT Vellore", "IIIT Hyderabad", "IIT Madras", "DTU"];
  return (
    <section className="border-y border-border bg-muted/30 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Students shipping from
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {names.map((n) => (
            <div key={n} className="flex items-center gap-2 text-sm font-semibold text-muted-foreground/80">
              <GraduationCap className="h-4 w-4" />
              {n}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Problem() {
  const items = [
    { t: "Skills, no team", d: "You know what to build — but building alone is slow, lonely, and rarely ships." },
    { t: "No real experience", d: "Class projects don't count. Recruiters want proof you can collaborate under pressure." },
    { t: "Stuck in one campus", d: "The best teammate for your idea might be two states away — and you'll never meet." },
  ];
  return (
    <section className="py-20">
      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <div className="text-xs font-semibold uppercase tracking-wider text-brand">The problem</div>
        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Networking is easy. <span className="text-muted-foreground">Building together isn't.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          Most platforms optimize for connections. Students need somewhere to actually work, ship, and earn credit
          for what they build — before they enter the professional world.
        </p>
        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {items.map((i) => (
            <div key={i.t} className="rounded-2xl border border-border bg-card p-6 text-left shadow-soft">
              <div className="font-display text-lg font-bold">{i.t}</div>
              <p className="mt-2 text-sm text-muted-foreground">{i.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  const items = [
    { icon: Users, t: "Student profiles", d: "Portfolios, skills, certifications, GitHub, achievements — all in one place." },
    { icon: Briefcase, t: "Project marketplace", d: "Discover open projects, apply with proposals, and get matched by skill fit." },
    { icon: MessageSquare, t: "Workspaces & chat", d: "Task boards, files, announcements, direct messages, and group chats." },
    { icon: Coins, t: "Credit economy", d: "Earn credits for shipping. Spend them to post, boost, and feature your work." },
    { icon: Award, t: "Reputation & badges", d: "Ratings, reviews, response time, and endorsements build a signal recruiters trust." },
    { icon: ShieldCheck, t: "College-verified", d: "Verified college emails, moderated posts, and a clean, focused community." },
  ];
  return (
    <section id="features" className="border-t border-border bg-muted/30 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-brand">Features</div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need to build a portfolio that ships
          </h2>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((i) => {
            const Icon = i.icon;
            return (
              <div
                key={i.t}
                className="group rounded-2xl border border-border bg-card p-6 shadow-soft transition hover:-translate-y-0.5 hover:shadow-glow"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-brand text-white shadow-soft">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="mt-4 font-display text-lg font-bold">{i.t}</div>
                <p className="mt-1 text-sm text-muted-foreground">{i.d}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: GraduationCap, t: "Create your profile", d: "Verify your college email, add skills, upload your portfolio and certifications." },
    { icon: Search, t: "Discover projects", d: "Browse the marketplace, filter by skill and duration, apply with a real proposal." },
    { icon: Rocket, t: "Collaborate & ship", d: "Get into a workspace with task boards, files, chat, and milestone tracking." },
    { icon: Trophy, t: "Earn & grow", d: "Complete projects, get rated, earn credits, and build a reputation across colleges." },
  ];
  return (
    <section id="how" className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-brand">How it works</div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            From skill to shipped project in four steps
          </h2>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={s.t} className="relative rounded-2xl border border-border bg-card p-6 shadow-soft">
                <div className="absolute -top-3 left-6 rounded-md bg-gradient-brand px-2 py-0.5 text-[10px] font-bold text-white shadow-soft">
                  STEP {i + 1}
                </div>
                <Icon className="h-6 w-6 text-brand" />
                <div className="mt-3 font-display text-lg font-bold">{s.t}</div>
                <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CreditSystem() {
  const earn = [
    ["Complete profile", "+20"],
    ["Daily login", "+2"],
    ["Upload portfolio", "+15"],
    ["Complete a project", "+100"],
    ["Receive a 5-star review", "+25"],
    ["Win a hackathon", "+150"],
    ["Refer a friend", "+30"],
  ];
  const spend = [
    ["Post a project", "-50"],
    ["Feature a project", "-20"],
    ["Boost your profile", "-15"],
    ["Premium search", "-10"],
  ];
  return (
    <section id="credits" className="border-t border-border bg-muted/30 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-foreground">Credit economy</div>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              A self-sustaining loop. <span className="text-gradient-brand">No cash required.</span>
            </h2>
            <p className="mt-4 text-muted-foreground">
              Credits reward the behaviors that make a community valuable — helping, shipping, showing up. Spend
              them to amplify your work when it matters.
            </p>
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-amber/30 bg-amber/10 p-4">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-amber/20 text-amber-foreground">
                <Coins className="h-6 w-6" />
              </div>
              <div>
                <div className="font-display text-lg font-bold text-amber-foreground">980 credits</div>
                <div className="text-xs text-muted-foreground">Ananya's balance · +25 today</div>
              </div>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-emerald-foreground">Earn</div>
              <ul className="space-y-2 text-sm">
                {earn.map(([l, v]) => (
                  <li key={l} className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0 last:pb-0">
                    <span className="text-foreground/80">{l}</span>
                    <span className="font-semibold text-emerald-foreground">{v}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-rose">Spend</div>
              <ul className="space-y-2 text-sm">
                {spend.map(([l, v]) => (
                  <li key={l} className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0 last:pb-0">
                    <span className="text-foreground/80">{l}</span>
                    <span className="font-semibold text-rose">{v}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  const quotes = [
    {
      s: students[1],
      q: "I found my hackathon co-founders on SkillBridge in a weekend. We won SIH the next month.",
    },
    {
      s: students[6],
      q: "The credit system finally makes 'helping out' feel worth it. My mentoring compounds now.",
    },
    {
      s: students[3],
      q: "Recruiters started reaching out after my reputation crossed 90. It's a résumé that updates itself.",
    },
  ];
  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-brand">Loved by students</div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Real teams. Real projects. Real growth.
          </h2>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {quotes.map(({ s, q }) => (
            <div key={s.id} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
              <div className="flex gap-0.5 text-amber">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-foreground/90">"{q}"</p>
              <div className="mt-6 flex items-center gap-3">
                <Avatar initials={s.initials} color={s.color} />
                <div>
                  <div className="text-sm font-semibold">{s.name}</div>
                  <div className="text-xs text-muted-foreground">{s.department} · {s.college}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const tiers = [
    {
      name: "Student",
      price: "Free",
      note: "Forever",
      features: ["Verified profile", "Apply to any project", "Earn credits", "Direct messaging", "College community access"],
      cta: "Get started",
      highlight: false,
    },
    {
      name: "Builder",
      price: "₹149",
      note: "per month",
      features: ["Everything in Student", "Boosted profile", "Feature 2 projects / month", "Priority in search", "Advanced analytics"],
      cta: "Start 14-day trial",
      highlight: true,
    },
    {
      name: "Campus",
      price: "Custom",
      note: "For colleges & clubs",
      features: ["Verified college page", "Bulk onboarding", "Leaderboards & events", "Dedicated success manager", "SSO & admin controls"],
      cta: "Talk to us",
      highlight: false,
    },
  ];
  return (
    <section id="pricing" className="border-t border-border bg-muted/30 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-brand">Pricing</div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Free for students. Always.
          </h2>
          <p className="mt-3 text-muted-foreground">Upgrade only when you want extra reach.</p>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {tiers.map((t) => (
            <div
              key={t.name}
              className={`relative rounded-2xl border p-6 shadow-soft ${
                t.highlight
                  ? "border-brand bg-card ring-2 ring-brand/30"
                  : "border-border bg-card"
              }`}
            >
              {t.highlight && (
                <span className="absolute -top-3 right-6 rounded-md bg-gradient-brand px-2 py-0.5 text-[10px] font-bold text-white">
                  MOST POPULAR
                </span>
              )}
              <div className="text-sm font-semibold text-muted-foreground">{t.name}</div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="font-display text-4xl font-extrabold">{t.price}</span>
                <span className="text-sm text-muted-foreground">{t.note}</span>
              </div>
              <ul className="mt-5 space-y-2 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-foreground" />
                    <span className="text-foreground/85">{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/auth"
                search={{ demo: "true" }}
                className={`mt-6 block text-center w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                  t.highlight
                    ? "bg-gradient-brand text-white shadow-soft hover:opacity-90"
                    : "border border-border bg-background hover:bg-muted"
                }`}
              >
                {t.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQ() {
  const items = [
    { q: "Who can join SkillBridge?", a: "Any student with a verified college email address. We currently support 240+ colleges across India, and we're expanding." },
    { q: "Do I need to pay to use the platform?", a: "No. The core experience — profiles, projects, messaging, credits — is free for students, forever." },
    { q: "How do credits actually work?", a: "You earn credits by shipping work, helping others, and staying active. You spend them to post, boost, or feature projects. There's no way to buy credits with cash." },
    { q: "Can I use SkillBridge to hire freelancers?", a: "Not yet. SkillBridge is deliberately built for peer-to-peer student collaboration, not client work." },
    { q: "Is my work private inside a project workspace?", a: "Yes. Each workspace is private to its accepted members, with file sharing, task boards, and chat scoped to the team." },
  ];
  return (
    <section id="faq" className="py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-brand">FAQ</div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Questions, answered
          </h2>
        </div>
        <div className="mt-10 divide-y divide-border rounded-2xl border border-border bg-card shadow-soft">
          {items.map((i) => (
            <details key={i.q} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6">
                <span className="font-semibold">{i.q}</span>
                <span className="grid h-6 w-6 place-items-center rounded-full border border-border text-muted-foreground transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-muted-foreground">{i.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="px-4 pb-24 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-brand p-10 shadow-glow sm:p-16">
        <div className="absolute inset-0 opacity-30 grid-bg" />
        <div className="relative text-center">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Your best project starts with the right team.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-white/80">
            Join thousands of students building portfolios that get noticed. Free, forever.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/auth"
              search={{ demo: "true" }}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand shadow-soft transition hover:bg-white/90"
            >
              Enter the demo <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#features" className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">
              Explore features
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-brand">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <span className="font-display text-lg font-bold">SkillBridge</span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Connect. Collaborate. Build. Grow. The student-first collaboration platform.
            </p>
            <div className="mt-4 flex gap-2">
              {[Github, Twitter, Linkedin].map((I, i) => (
                <a key={i} href="#" className="grid h-9 w-9 place-items-center rounded-lg border border-border hover:bg-muted">
                  <I className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          {[
            { t: "Product", l: ["Features", "Marketplace", "Credits", "Colleges", "Pricing"] },
            { t: "Community", l: ["Students", "Colleges", "Hackathons", "Mentors", "Events"] },
            { t: "Company", l: ["About", "Careers", "Press", "Contact", "Privacy"] },
          ].map((c) => (
            <div key={c.t}>
              <div className="text-sm font-semibold">{c.t}</div>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {c.l.map((li) => (
                  <li key={li}><a href="#" className="hover:text-foreground">{li}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground">
          <div>© 2026 SkillBridge. Made with care for students.</div>
          <div>Connect. Collaborate. Build. Grow.</div>
        </div>
      </div>
    </footer>
  );
}
