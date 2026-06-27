import * as React from "react";
import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "life-os-state-v2";

type Profile = {
  name: string;
  tagline: string;
  context: string;
  savingsTarget: number;
  savedSoFar: number;
  goalDeadline: string;
  topGoal: string;
};

type Task = {
  id: string;
  title: string;
  bucket: "now" | "soon" | "later" | "drop";
  tag?: "FOCUS" | "CALM" | "WATCH";
  done: boolean;
};

type Decision = {
  id: string;
  category: string;
  status: "Active" | "Leaning" | "Locked" | "Open";
  question: string;
  context: string;
  financial?: string;
  stress?: string;
  quality?: string;
  leaning?: string;
  confidence?: number;
  updatedAt: number;
};

type Reminder = { id: string; text: string; done: boolean };

type Person = "A" | "B" | "Both";
type Routine = { id: string; label: string; cadence: string; assignee: Person };
type Completions = Record<string, Record<string, { a?: boolean; b?: boolean }>>;

type State = {
  profile: Profile;
  tasks: Task[];
  decisions: Decision[];
  reminders: Reminder[];
  routines: Routine[];
  people: { a: string; b: string };
  completions: Completions;
  weekMood: string;
  weekRhythm: { day: string; title: string; note: string; tag: "FOCUS" | "CALM" | "WATCH" }[];
  meals: { day: string; emoji: string; label: string }[];
};

const today = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 9);

const defaultState: State = {
  profile: {
    name: "Your",
    tagline: "A small corner of the internet that remembers what you said, what you owe, and where you want to go next.",
    context:
      "Currently unemployed. Focus: land a role and rebuild a steady runway. Cannot adopt a new lifestyle until income returns.",
    savingsTarget: 700000,
    savedSoFar: 0,
    goalDeadline: "2026-12-31",
    topGoal: "Get employed",
  },
  tasks: [
    { id: uid(), title: "Apply to 3 roles today", bucket: "now", tag: "FOCUS", done: false },
    { id: uid(), title: "Follow up on last week's recruiter chat", bucket: "now", tag: "FOCUS", done: false },
    { id: uid(), title: "Polish resume bullets for senior role", bucket: "soon", tag: "FOCUS", done: false },
    { id: uid(), title: "1 hr deep-work skill block", bucket: "now", tag: "CALM", done: false },
    { id: uid(), title: "Weekly money review (Sunday)", bucket: "soon", tag: "WATCH", done: false },
    { id: uid(), title: "Buy non-essential gadget", bucket: "drop", done: false },
  ],
  decisions: [
    {
      id: uid(),
      category: "Career",
      status: "Active",
      question: "Take the contract role or hold out for full-time?",
      context: "Contract pays now but breaks the ₹7L track. Full-time search is slower but compounds.",
      financial: "Contract = ~3 months runway. FT = larger base, slower start.",
      stress: "Contract reduces money anxiety this month.",
      quality: "FT aligns with the long-term direction.",
      leaning: "Take contract if no FT offer by month-end",
      confidence: 68,
      updatedAt: Date.now(),
    },
    {
      id: uid(),
      category: "Lifestyle",
      status: "Open",
      question: "Cut subscriptions now or after first paycheck?",
      context: "Each non-essential ₹ delays the ₹7L goal. Small cuts compound.",
      leaning: "Cut now — restore selectively later",
      confidence: 80,
      updatedAt: Date.now(),
    },
  ],
  reminders: [
    { id: uid(), text: "Update LinkedIn headline", done: false },
    { id: uid(), text: "Renew domain for portfolio", done: false },
    { id: uid(), text: "Call back the recruiter", done: false },
  ],
  routines: [
    { id: uid(), label: "Morning walk", cadence: "Daily · 20 min", assignee: "Both" },
    { id: uid(), label: "Phone-free dinner", cadence: "Daily", assignee: "Both" },
    { id: uid(), label: "Gym", cadence: "Mon · Wed · Fri", assignee: "A" },
    { id: uid(), label: "Groceries run", cadence: "Weekly", assignee: "B" },
    { id: uid(), label: "Sunday reset", cadence: "Weekly", assignee: "Both" },
  ],
  people: { a: "Partner A", b: "Partner B" },
  completions: {},
  weekMood: "A steady week. Protect the mornings — that's where the job search lives.",
  weekRhythm: [
    { day: "Mon", title: "3 applications + 1 follow-up", note: "Protect the morning block", tag: "FOCUS" },
    { day: "Tue", title: "Skill block — finish course module", note: "Low-stakes, build momentum", tag: "CALM" },
    { day: "Wed", title: "Recruiter calls", note: "Energy peak — schedule before 1 pm", tag: "FOCUS" },
    { day: "Thu", title: "Portfolio polish", note: "Quiet, deep work", tag: "CALM" },
    { day: "Fri", title: "Weekly money review", note: "Catch leaks before weekend", tag: "WATCH" },
  ],
  meals: [
    { day: "MON", emoji: "🍚", label: "Dal · rice" },
    { day: "TUE", emoji: "🥗", label: "Salad bowl" },
    { day: "WED", emoji: "🌾", label: "Khichdi" },
    { day: "THU", emoji: "🍜", label: "Out · ramen" },
    { day: "FRI", emoji: "🍕", label: "Pizza in" },
    { day: "SAT", emoji: "🍳", label: "Brunch" },
    { day: "SUN", emoji: "🍲", label: "One-pot" },
  ],
};

function load(): State {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    return { ...defaultState, ...JSON.parse(raw) };
  } catch {
    return defaultState;
  }
}

function save(s: State) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

const TABS = ["Home", "Dashboard", "Decisions", "Long-term", "Household"] as const;
type Tab = (typeof TABS)[number];

export function LifeOS() {
  const [state, setState] = useState<State>(defaultState);
  const [tab, setTab] = useState<Tab>("Home");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(load());
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (hydrated) save(state);
  }, [state, hydrated]);

  const dateLabel = useMemo(() => {
    const d = new Date();
    return d
      .toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "short" })
      .toUpperCase();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopBar tab={tab} setTab={setTab} name={state.profile.name} />
      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:px-6 sm:pb-24">
        {tab === "Home" && <HomeView state={state} setState={setState} dateLabel={dateLabel} />}
        {tab === "Dashboard" && <DashboardView state={state} setState={setState} />}
        {tab === "Decisions" && <DecisionsView state={state} setState={setState} />}
        {tab === "Long-term" && <LongTermView state={state} setState={setState} />}
        {tab === "Household" && <HouseholdView state={state} setState={setState} />}
      </main>
      <BottomNav tab={tab} setTab={setTab} />
    </div>
  );
}

const TAB_ICONS: Record<Tab, string> = {
  Home: "✦",
  Dashboard: "◳",
  Decisions: "⚖",
  "Long-term": "➶",
  Household: "⌂",
};

function BottomNav({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/60 bg-background/95 backdrop-blur sm:hidden">
      <div
        className="mx-auto grid max-w-5xl grid-cols-5"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {TABS.map((t) => {
          const active = t === tab;
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={
                "flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition " +
                (active ? "text-primary" : "text-muted-foreground")
              }
            >
              <span className={"text-lg leading-none " + (active ? "scale-110" : "")}>
                {TAB_ICONS[t]}
              </span>
              <span className="leading-none">{t === "Long-term" ? "Goals" : t}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/* ---------------- shared UI ---------------- */

function TopBar({ tab, setTab, name }: { tab: Tab; setTab: (t: Tab) => void; name: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-border/60 bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <span className="text-xs">✦</span>
          </span>
          <span className="truncate text-xs uppercase tracking-[0.18em] text-muted-foreground">
            {name}{name.endsWith("s") ? "'" : "'s"} OS
          </span>
        </div>
        <nav className="ml-auto hidden items-center gap-1 sm:flex">
          {TABS.map((t) => {
            const active = t === tab;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={
                  "whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition " +
                  (active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground")
                }
              >
                {t}
              </button>
            );
          })}
        </nav>
        <span className="ml-auto text-xs font-medium text-foreground sm:hidden">{tab === "Long-term" ? "Goals" : tab}</span>
      </div>
    </header>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={
        "rounded-3xl border border-border/70 bg-card/70 p-5 shadow-[0_1px_0_rgba(255,255,255,0.03)_inset] " +
        className
      }
    >
      {children}
    </div>
  );
}

function Tag({
  children,
  tone = "muted",
}: {
  children: React.ReactNode;
  tone?: "muted" | "primary" | "calm" | "focus" | "watch";
}) {
  const tones: Record<string, string> = {
    muted: "bg-muted text-muted-foreground",
    primary: "bg-primary text-primary-foreground",
    calm: "bg-teal-500/15 text-teal-300 border border-teal-500/30",
    focus: "bg-amber-400/15 text-amber-300 border border-amber-400/30",
    watch: "bg-rose-400/10 text-rose-300 border border-rose-400/30",
  };
  return (
    <span
      className={
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider " +
        tones[tone]
      }
    >
      {children}
    </span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground/80 italic serif">
      {children}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-border bg-input/60 px-3 py-2 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20";

/* ---------------- HOME ---------------- */

function HomeView({
  state,
  setState,
  dateLabel,
}: {
  state: State;
  setState: React.Dispatch<React.SetStateAction<State>>;
  dateLabel: string;
}) {
  const now = state.tasks.filter((t) => t.bucket === "now");
  const doneToday = now.filter((t) => t.done).length;
  const pct = Math.min(100, Math.round((state.profile.savedSoFar / state.profile.savingsTarget) * 100));

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card className="!p-8 sm:!p-10">
        <div className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground">{dateLabel}</div>
        <h1 className="serif mt-3 text-4xl leading-[1.05] sm:text-6xl">
          {state.profile.name}
          {state.profile.name.endsWith("s") ? "'" : "'s"} <span className="hl">Happy Home</span>
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {state.profile.tagline}
        </p>
      </Card>

      {/* Today focus + savings */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <SectionLabel>this week together</SectionLabel>
          <h2 className="serif text-2xl">
            A <span className="hl">softer</span> rhythm
          </h2>
          <ul className="mt-4 space-y-3">
            {state.weekRhythm.map((r) => (
              <li key={r.day} className="flex items-start gap-3 text-sm">
                <span className="w-9 shrink-0 text-xs uppercase tracking-wider text-muted-foreground">
                  {r.day}
                </span>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{r.title}</span>
                    <Tag tone={r.tag.toLowerCase() as "calm" | "focus" | "watch"}>{r.tag}</Tag>
                  </div>
                  <div className="text-xs text-muted-foreground">{r.note}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionLabel>top of mind</SectionLabel>
          <h2 className="serif text-2xl">
            Right <span className="hl">now</span>
          </h2>
          <div className="mt-3 text-xs text-muted-foreground">
            {doneToday}/{now.length} done today
          </div>
          <ul className="mt-3 space-y-2">
            {now.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/30 px-3 py-2">
                <input
                  type="checkbox"
                  checked={t.done}
                  onChange={() =>
                    setState((s) => ({
                      ...s,
                      tasks: s.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
                    }))
                  }
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                <span className={"flex-1 text-sm " + (t.done ? "line-through text-muted-foreground" : "")}>
                  {t.title}
                </span>
                {t.tag && <Tag tone={t.tag.toLowerCase() as "calm" | "focus" | "watch"}>{t.tag}</Tag>}
              </li>
            ))}
            {now.length === 0 && (
              <li className="text-sm text-muted-foreground">Nothing on the now list. Add one in Dashboard.</li>
            )}
          </ul>

          <div className="mt-6 rounded-2xl border border-border/60 bg-muted/30 p-4">
            <div className="flex items-baseline justify-between">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">₹7L fund</div>
              <div className="serif text-lg">
                ₹{state.profile.savedSoFar.toLocaleString("en-IN")}{" "}
                <span className="text-xs text-muted-foreground">
                  / ₹{state.profile.savingsTarget.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-background">
              <div className="h-full bg-primary transition-all" style={{ width: pct + "%" }} />
            </div>
            <div className="mt-1 text-[11px] text-muted-foreground">{pct}% · deadline {state.profile.goalDeadline}</div>
          </div>
        </Card>
      </div>

      {/* Reminders + Meals */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <SectionLabel>reminders</SectionLabel>
          <ul className="mt-2 space-y-2">
            {state.reminders.map((r) => (
              <li key={r.id} className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={r.done}
                  onChange={() =>
                    setState((s) => ({
                      ...s,
                      reminders: s.reminders.map((x) => (x.id === r.id ? { ...x, done: !x.done } : x)),
                    }))
                  }
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                <span className={r.done ? "line-through text-muted-foreground" : ""}>{r.text}</span>
              </li>
            ))}
          </ul>
          <AddInline
            placeholder="Add a reminder…"
            onAdd={(text) =>
              setState((s) => ({ ...s, reminders: [...s.reminders, { id: uid(), text, done: false }] }))
            }
          />
        </Card>

        <Card>
          <SectionLabel>this week · meals</SectionLabel>
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
            {state.meals.map((m) => (
              <div
                key={m.day}
                className="rounded-2xl border border-border/60 bg-muted/30 p-3 text-center"
              >
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{m.day}</div>
                <div className="mt-1 text-2xl">{m.emoji}</div>
                <div className="mt-1 text-[11px] text-muted-foreground">{m.label}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function AddInline({ placeholder, onAdd }: { placeholder: string; onAdd: (text: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const t = v.trim();
        if (!t) return;
        onAdd(t);
        setV("");
      }}
      className="mt-3 flex gap-2"
    >
      <input className={inputCls} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
      <button className="rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90">
        Add
      </button>
    </form>
  );
}

/* ---------------- DASHBOARD ---------------- */

function DashboardView({
  state,
  setState,
}: {
  state: State;
  setState: React.Dispatch<React.SetStateAction<State>>;
}) {
  const buckets: Task["bucket"][] = ["now", "soon", "later", "drop"];
  const labels: Record<Task["bucket"], string> = {
    now: "Right now",
    soon: "Soon",
    later: "Later",
    drop: "Drop",
  };

  const move = (id: string, b: Task["bucket"]) =>
    setState((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, bucket: b } : t)) }));

  const remove = (id: string) =>
    setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));

  return (
    <div className="space-y-6">
      <Card className="!p-8">
        <SectionLabel>the focus room</SectionLabel>
        <h1 className="serif text-3xl sm:text-5xl">
          What deserves <span className="hl">your day</span>.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Four buckets. Drag thoughts left until only "now" is left. Everything in Drop is permission to not do it.
        </p>
      </Card>

      <AddInline
        placeholder="Add a task to 'now'…"
        onAdd={(text) =>
          setState((s) => ({
            ...s,
            tasks: [{ id: uid(), title: text, bucket: "now", done: false }, ...s.tasks],
          }))
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {buckets.map((b) => (
          <Card key={b}>
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="serif text-lg">{labels[b]}</h3>
              <span className="text-xs text-muted-foreground">
                {state.tasks.filter((t) => t.bucket === b).length}
              </span>
            </div>
            <ul className="space-y-2">
              {state.tasks
                .filter((t) => t.bucket === b)
                .map((t) => (
                  <li
                    key={t.id}
                    className="group rounded-xl border border-border/60 bg-muted/30 p-3 text-sm"
                  >
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() =>
                          setState((s) => ({
                            ...s,
                            tasks: s.tasks.map((x) =>
                              x.id === t.id ? { ...x, done: !x.done } : x,
                            ),
                          }))
                        }
                        className="mt-1 h-4 w-4 accent-[var(--color-primary)]"
                      />
                      <span className={"flex-1 " + (t.done ? "line-through text-muted-foreground" : "")}>
                        {t.title}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1 opacity-70 transition group-hover:opacity-100">
                      {buckets
                        .filter((x) => x !== b)
                        .map((x) => (
                          <button
                            key={x}
                            onClick={() => move(t.id, x)}
                            className="rounded-md border border-border bg-background/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
                          >
                            → {x}
                          </button>
                        ))}
                      <button
                        onClick={() => remove(t.id)}
                        className="rounded-md px-2 py-0.5 text-[10px] uppercase tracking-wider text-rose-300/80 hover:text-rose-300"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ---------------- DECISIONS ---------------- */

function DecisionsView({
  state,
  setState,
}: {
  state: State;
  setState: React.Dispatch<React.SetStateAction<State>>;
}) {
  const [q, setQ] = useState("");
  const [ctx, setCtx] = useState("");

  return (
    <div className="space-y-6">
      <Card className="!p-8">
        <SectionLabel>the decision room</SectionLabel>
        <h1 className="serif text-3xl leading-tight sm:text-5xl">
          <span className="underline-squiggle">Think it through,</span> together.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Open decisions are weighed against your current stress, your money runway, and the life you want by{" "}
          {state.profile.goalDeadline.slice(0, 4)}.
        </p>
      </Card>

      <div className="space-y-4">
        {state.decisions.map((d) => (
          <Card key={d.id}>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={
                  "rounded-full px-2.5 py-0.5 uppercase tracking-wider " +
                  (d.status === "Active"
                    ? "bg-primary/20 text-primary"
                    : d.status === "Leaning"
                    ? "bg-amber-400/15 text-amber-300"
                    : d.status === "Locked"
                    ? "bg-teal-500/15 text-teal-300"
                    : "bg-muted text-muted-foreground")
                }
              >
                {d.status}
              </span>
              <span className="text-muted-foreground">· {d.category}</span>
              <span className="ml-auto text-muted-foreground">
                updated {Math.max(1, Math.round((Date.now() - d.updatedAt) / 36e5))}h ago
              </span>
            </div>
            <h2 className="serif mt-3 text-2xl sm:text-3xl">{d.question}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{d.context}</p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {d.financial && <Impact label="Financial impact" body={d.financial} />}
              {d.stress && <Impact label="Stress impact" body={d.stress} />}
              {d.quality && <Impact label="Quality of life" body={d.quality} />}
            </div>

            {d.leaning && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm">
                <span className="text-primary">★ Leaning:</span>
                <span className="font-medium">{d.leaning}</span>
                {typeof d.confidence === "number" && (
                  <span className="ml-auto text-xs text-muted-foreground">{d.confidence}% confident</span>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() =>
                  setState((s) => ({
                    ...s,
                    decisions: s.decisions.map((x) =>
                      x.id === d.id ? { ...x, status: "Locked", updatedAt: Date.now() } : x,
                    ),
                  }))
                }
                className="rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground"
              >
                Lock recommendation
              </button>
              <button
                onClick={() =>
                  setState((s) => ({
                    ...s,
                    decisions: s.decisions.map((x) =>
                      x.id === d.id ? { ...x, status: "Active", updatedAt: Date.now() } : x,
                    ),
                  }))
                }
                className="rounded-full border border-border px-4 py-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                Re-open
              </button>
              <button
                onClick={() =>
                  setState((s) => ({ ...s, decisions: s.decisions.filter((x) => x.id !== d.id) }))
                }
                className="ml-auto rounded-full px-3 py-1.5 text-xs text-rose-300/80 hover:text-rose-300"
              >
                Remove
              </button>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <SectionLabel>add a decision</SectionLabel>
        <input className={inputCls} placeholder="The question on your mind…" value={q} onChange={(e) => setQ(e.target.value)} />
        <textarea
          className={inputCls + " mt-2 min-h-[80px]"}
          placeholder="Context — money, stress, trade-offs"
          value={ctx}
          onChange={(e) => setCtx(e.target.value)}
        />
        <button
          onClick={() => {
            if (!q.trim()) return;
            setState((s) => ({
              ...s,
              decisions: [
                {
                  id: uid(),
                  category: "Open",
                  status: "Open",
                  question: q.trim(),
                  context: ctx.trim(),
                  updatedAt: Date.now(),
                },
                ...s.decisions,
              ],
            }));
            setQ("");
            setCtx("");
          }}
          className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Open decision
        </button>
      </Card>
    </div>
  );
}

function Impact({ label, body }: { label: string; body: string }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-muted/30 p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm">{body}</div>
    </div>
  );
}

/* ---------------- LONG-TERM ---------------- */

function LongTermView({
  state,
  setState,
}: {
  state: State;
  setState: React.Dispatch<React.SetStateAction<State>>;
}) {
  const p = state.profile;
  const yearsLeft = Math.max(
    1,
    Math.ceil((new Date(p.goalDeadline).getTime() - Date.now()) / (365 * 864e5)),
  );
  const monthlyNeeded = Math.max(
    0,
    Math.round((p.savingsTarget - p.savedSoFar) / Math.max(1, yearsLeft * 12)),
  );

  return (
    <div className="space-y-6">
      <Card className="!p-8">
        <SectionLabel>the long view</SectionLabel>
        <h1 className="serif text-3xl sm:text-5xl">
          The life you're <span className="hl">building toward</span>.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          One goal at a time. Right now: <span className="text-foreground">{p.topGoal}</span> · target ₹
          {p.savingsTarget.toLocaleString("en-IN")} by {p.goalDeadline}.
        </p>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <SectionLabel>five-year ripple</SectionLabel>
          <ul className="space-y-3 text-sm">
            <li>
              <div className="font-medium">Land role</div>
              <div className="text-muted-foreground">Restores monthly cashflow + identity anchor.</div>
            </li>
            <li>
              <div className="font-medium">First ₹2L saved</div>
              <div className="text-muted-foreground">Three-month buffer — anxiety drops sharply.</div>
            </li>
            <li>
              <div className="font-medium">Hit ₹7L</div>
              <div className="text-muted-foreground">Open optionality — bigger moves become possible.</div>
            </li>
          </ul>
        </Card>

        <Card>
          <SectionLabel>money pacing</SectionLabel>
          <div className="serif text-4xl">
            ₹{monthlyNeeded.toLocaleString("en-IN")}
            <span className="ml-1 text-sm text-muted-foreground">/ month</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Required average to hit ₹{p.savingsTarget.toLocaleString("en-IN")} by {p.goalDeadline}.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <NumField
              label="Saved so far (₹)"
              value={p.savedSoFar}
              onChange={(v) => setState((s) => ({ ...s, profile: { ...s.profile, savedSoFar: v } }))}
            />
            <NumField
              label="Target (₹)"
              value={p.savingsTarget}
              onChange={(v) => setState((s) => ({ ...s, profile: { ...s.profile, savingsTarget: v } }))}
            />
          </div>
          <div className="mt-2">
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Deadline</label>
            <input
              type="date"
              value={p.goalDeadline}
              onChange={(e) => setState((s) => ({ ...s, profile: { ...s.profile, goalDeadline: e.target.value } }))}
              className={inputCls + " mt-1"}
            />
          </div>
        </Card>
      </div>

      <Card>
        <SectionLabel>your context</SectionLabel>
        <textarea
          className={inputCls + " min-h-[100px]"}
          value={p.context}
          onChange={(e) => setState((s) => ({ ...s, profile: { ...s.profile, context: e.target.value } }))}
        />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Name</label>
            <input
              className={inputCls + " mt-1"}
              value={p.name}
              onChange={(e) => setState((s) => ({ ...s, profile: { ...s.profile, name: e.target.value } }))}
            />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Top goal</label>
            <input
              className={inputCls + " mt-1"}
              value={p.topGoal}
              onChange={(e) => setState((s) => ({ ...s, profile: { ...s.profile, topGoal: e.target.value } }))}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</label>
      <input
        type="number"
        className={inputCls + " mt-1"}
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
      />
    </div>
  );
}

/* ---------------- HOUSEHOLD ---------------- */

const DAY_KEYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getWeekDates(): { key: string; date: string; label: string }[] {
  const now = new Date();
  const day = (now.getDay() + 6) % 7; // Mon=0
  const monday = new Date(now);
  monday.setDate(now.getDate() - day);
  return DAY_KEYS.map((k, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return { key: k, date: d.toISOString().slice(0, 10), label: `${k} ${d.getDate()}` };
  });
}

function HouseholdView({
  state,
  setState,
}: {
  state: State;
  setState: React.Dispatch<React.SetStateAction<State>>;
}) {
  const todayDate = today();
  const week = getWeekDates();
  const [editPeople, setEditPeople] = React.useState(false);

  const toggle = (routineId: string, person: "a" | "b", date: string = todayDate) => {
    setState((s) => {
      const day = { ...(s.completions[date] || {}) };
      const cur = { ...(day[routineId] || {}) };
      cur[person] = !cur[person];
      day[routineId] = cur;
      return { ...s, completions: { ...s.completions, [date]: day } };
    });
  };

  const personRoutines = (who: "A" | "B") =>
    state.routines.filter((r) => r.assignee === who || r.assignee === "Both");

  const completedToday = (who: "a" | "b") => {
    const list = personRoutines(who === "a" ? "A" : "B");
    const day = state.completions[todayDate] || {};
    const done = list.filter((r) => day[r.id]?.[who]).length;
    return { done, total: list.length };
  };

  const weeklyCount = (who: "a" | "b") => {
    let done = 0;
    let total = 0;
    const list = personRoutines(who === "a" ? "A" : "B");
    week.forEach((w) => {
      total += list.length;
      const day = state.completions[w.date] || {};
      list.forEach((r) => {
        if (day[r.id]?.[who]) done += 1;
      });
    });
    return { done, total };
  };

  const streak = (who: "a" | "b") => {
    let s = 0;
    for (let i = 0; i < 60; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const list = personRoutines(who === "a" ? "A" : "B");
      if (list.length === 0) break;
      const day = state.completions[key] || {};
      const allDone = list.every((r) => day[r.id]?.[who]);
      if (allDone) s += 1;
      else if (i > 0) break;
      else break;
    }
    return s;
  };

  const tA = completedToday("a");
  const tB = completedToday("b");
  const wA = weeklyCount("a");
  const wB = weeklyCount("b");
  const stA = streak("a");
  const stB = streak("b");

  const sharedDone =
    state.routines.filter(
      (r) =>
        r.assignee === "Both" &&
        state.completions[todayDate]?.[r.id]?.a &&
        state.completions[todayDate]?.[r.id]?.b,
    ).length;
  const sharedTotal = state.routines.filter((r) => r.assignee === "Both").length;

  return (
    <div className="space-y-6">
      <Card className="!p-8">
        <SectionLabel>the household</SectionLabel>
        <h1 className="serif text-3xl sm:text-5xl">
          Routines that <span className="hl">hold you up</span>.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Two people, one rhythm. Check things off as you go — the metrics below keep score so you don't have to.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => setEditPeople((v) => !v)}
            className="rounded-full border border-border/60 px-3 py-1 hover:bg-muted/40"
          >
            {editPeople ? "done" : "rename people"}
          </button>
          {editPeople && (
            <>
              <input
                className={inputCls + " !mt-0 max-w-[160px]"}
                value={state.people.a}
                onChange={(e) => setState((s) => ({ ...s, people: { ...s.people, a: e.target.value } }))}
              />
              <input
                className={inputCls + " !mt-0 max-w-[160px]"}
                value={state.people.b}
                onChange={(e) => setState((s) => ({ ...s, people: { ...s.people, b: e.target.value } }))}
              />
            </>
          )}
        </div>
      </Card>

      {/* ROUTINES — split by person */}
      <div className="grid gap-5 md:grid-cols-2">
        {(["a", "b"] as const).map((who) => {
          const label = who === "a" ? state.people.a : state.people.b;
          const list = personRoutines(who === "a" ? "A" : "B");
          const t = who === "a" ? tA : tB;
          const day = state.completions[todayDate] || {};
          const pct = t.total ? Math.round((t.done / t.total) * 100) : 0;
          return (
            <Card key={who}>
              <div className="flex items-center justify-between">
                <SectionLabel>{label}'s routines</SectionLabel>
                <span className="text-xs text-muted-foreground">
                  {t.done}/{t.total} today
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted/40">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <ul className="mt-3 space-y-2">
                {list.length === 0 && (
                  <li className="text-xs text-muted-foreground">No routines yet. Add one below.</li>
                )}
                {list.map((r) => {
                  const done = !!day[r.id]?.[who];
                  return (
                    <li
                      key={r.id}
                      className={
                        "group flex items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-all " +
                        (done
                          ? "border-primary/40 bg-primary/10"
                          : "border-border/60 bg-muted/30 hover:bg-muted/50")
                      }
                    >
                      <button
                        onClick={() => toggle(r.id, who)}
                        aria-label="toggle"
                        className={
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-all " +
                          (done
                            ? "border-primary bg-primary text-primary-foreground scale-105"
                            : "border-border/60 bg-background hover:border-primary")
                        }
                      >
                        {done && (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </button>
                      <span className={"flex-1 " + (done ? "line-through text-muted-foreground" : "")}>
                        {r.label}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        {r.cadence}
                      </span>
                      {r.assignee === "Both" && (
                        <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] uppercase tracking-wider text-accent-foreground">
                          shared
                        </span>
                      )}
                      <button
                        onClick={() =>
                          setState((s) => ({ ...s, routines: s.routines.filter((x) => x.id !== r.id) }))
                        }
                        className="text-xs opacity-0 transition-opacity group-hover:opacity-100 text-rose-300/70 hover:text-rose-300"
                      >
                        ✕
                      </button>
                    </li>
                  );
                })}
              </ul>
              <AddRoutineForm
                assignee={who === "a" ? "A" : "B"}
                onAdd={(label, cadence, assignee) =>
                  setState((s) => ({
                    ...s,
                    routines: [
                      ...s.routines,
                      { id: uid(), label, cadence: cadence || "Daily", assignee },
                    ],
                  }))
                }
              />
            </Card>
          );
        })}
      </div>

      {/* METRICS */}
      <Card>
        <div className="flex items-center justify-between">
          <SectionLabel>household metrics</SectionLabel>
          <span className="text-xs text-muted-foreground">today · {todayDate}</span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <MetricRing label={`${state.people.a} today`} value={tA.done} total={tA.total} />
          <MetricRing label={`${state.people.b} today`} value={tB.done} total={tB.total} />
          <MetricRing label="Shared (both done)" value={sharedDone} total={sharedTotal} accent />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <StatBar
            label={`${state.people.a} · this week`}
            done={wA.done}
            total={wA.total}
            extra={`🔥 ${stA} day streak`}
          />
          <StatBar
            label={`${state.people.b} · this week`}
            done={wB.done}
            total={wB.total}
            extra={`🔥 ${stB} day streak`}
          />
        </div>

        {/* Weekly grid */}
        <div className="mt-6">
          <div className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
            week at a glance
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-xs">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="text-left font-normal py-1">&nbsp;</th>
                  {week.map((w) => (
                    <th key={w.key} className="font-normal py-1 px-1 text-center">
                      {w.key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(["a", "b"] as const).map((who) => {
                  const list = personRoutines(who === "a" ? "A" : "B");
                  const name = who === "a" ? state.people.a : state.people.b;
                  return (
                    <tr key={who}>
                      <td className="py-1 pr-2 text-foreground">{name}</td>
                      {week.map((w) => {
                        const day = state.completions[w.date] || {};
                        const done = list.filter((r) => day[r.id]?.[who]).length;
                        const ratio = list.length ? done / list.length : 0;
                        const isToday = w.date === todayDate;
                        return (
                          <td key={w.key} className="px-1 py-1">
                            <div
                              title={`${done}/${list.length}`}
                              className={
                                "mx-auto h-7 w-7 rounded-md border transition-all flex items-center justify-center text-[10px] " +
                                (isToday ? "border-primary/60 " : "border-border/40 ")
                              }
                              style={{
                                background: `color-mix(in oklab, var(--primary) ${Math.round(
                                  ratio * 70,
                                )}%, transparent)`,
                              }}
                            >
                              {done > 0 ? done : ""}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <SectionLabel>week mood</SectionLabel>
          <textarea
            className={inputCls + " min-h-[120px]"}
            value={state.weekMood}
            onChange={(e) => setState((s) => ({ ...s, weekMood: e.target.value }))}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            One line a week. What is this week really about?
          </p>
        </Card>

        <Card>
          <SectionLabel>if overwhelmed</SectionLabel>
          <ol className="mt-2 space-y-2 text-sm text-muted-foreground">
            <li><span className="text-foreground">1.</span> Close the laptop for 10 minutes. Walk.</li>
            <li><span className="text-foreground">2.</span> Move non-essentials to "Later" or "Drop".</li>
            <li><span className="text-foreground">3.</span> Do the most boring routine for 25 minutes.</li>
            <li><span className="text-foreground">4.</span> Tomorrow exists. Nothing is slipping.</li>
          </ol>
        </Card>
      </div>
    </div>
  );
}

function AddRoutineForm({
  assignee,
  onAdd,
}: {
  assignee: Person;
  onAdd: (label: string, cadence: string, assignee: Person) => void;
}) {
  const [label, setLabel] = React.useState("");
  const [cadence, setCadence] = React.useState("Daily");
  const [who, setWho] = React.useState<Person>(assignee);
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <input
        className={inputCls + " !mt-0 flex-1 min-w-[140px]"}
        placeholder="Add a routine…"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
      />
      <input
        className={inputCls + " !mt-0 w-[110px]"}
        placeholder="Daily"
        value={cadence}
        onChange={(e) => setCadence(e.target.value)}
      />
      <select
        className={inputCls + " !mt-0 w-[100px]"}
        value={who}
        onChange={(e) => setWho(e.target.value as Person)}
      >
        <option value="A">A only</option>
        <option value="B">B only</option>
        <option value="Both">Both</option>
      </select>
      <button
        onClick={() => {
          if (!label.trim()) return;
          onAdd(label.trim(), cadence.trim(), who);
          setLabel("");
        }}
        className="rounded-lg border border-primary/60 bg-primary/20 px-3 text-xs hover:bg-primary/30"
      >
        Add
      </button>
    </div>
  );
}

function MetricRing({
  label,
  value,
  total,
  accent = false,
}: {
  label: string;
  value: number;
  total: number;
  accent?: boolean;
}) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  const r = 28;
  const c = 2 * Math.PI * r;
  const off = c - (c * pct) / 100;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/20 p-3">
      <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90">
        <circle cx="36" cy="36" r={r} stroke="currentColor" strokeWidth="6" fill="none" className="text-muted/40" />
        <circle
          cx="36"
          cy="36"
          r={r}
          stroke="currentColor"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
          className={accent ? "text-accent transition-all" : "text-primary transition-all"}
          style={{ transition: "stroke-dashoffset 0.5s ease" }}
        />
      </svg>
      <div>
        <div className="text-2xl font-semibold">{pct}%</div>
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="text-xs text-muted-foreground">{value} of {total}</div>
      </div>
    </div>
  );
}

function StatBar({
  label,
  done,
  total,
  extra,
}: {
  label: string;
  done: number;
  total: number;
  extra?: string;
}) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="uppercase tracking-wider text-muted-foreground">{label}</span>
        {extra && <span className="text-foreground">{extra}</span>}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-semibold">{done}</span>
        <span className="text-xs text-muted-foreground">/ {total} this week</span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted/40">
        <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
