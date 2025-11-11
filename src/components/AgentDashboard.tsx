"use client";

import { useMemo, useState } from "react";
import { interpretCommand, type AgentAction } from "@/lib/agent";

type ConversationRole = "user" | "agent";

interface ConversationItem {
  id: string;
  role: ConversationRole;
  content: string;
  timestamp: string;
}

interface QuickCommand {
  label: string;
  command: string;
  accent: string;
}

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2, 10);

const quickCommands: QuickCommand[] = [
  {
    label: "Commute to headquarters",
    command: "Navigate to Neon Labs HQ in San Francisco",
    accent: "from-sky-500/60 to-blue-500/80",
  },
  {
    label: "Start deep focus playlist",
    command: "Play an instrumental focus music playlist",
    accent: "from-purple-500/60 to-indigo-500/80",
  },
  {
    label: "Launch standup recap",
    command: "Play the latest product standup recap on YouTube",
    accent: "from-amber-500/60 to-orange-500/80",
  },
  {
    label: "Set evening vibe",
    command: "Listen to upbeat evening songs",
    accent: "from-emerald-500/60 to-teal-500/80",
  },
];

const AgentDashboard = () => {
  const [history, setHistory] = useState<ConversationItem[]>([
    {
      id: "opening",
      role: "agent",
      content:
        "Atlas is online. Drop any command — I can launch navigation, orchestrate media, and sequence your next actions instantly.",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [actions, setActions] = useState<AgentAction[]>([]);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [followUps, setFollowUps] = useState<string[]>([
    "Show me today's agenda",
    "Queue a calm morning mix",
    "Find the fastest route home",
  ]);

  const timestampLabel = (iso: string) =>
    new Date(iso).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });

  const conversation = useMemo(() => {
    return [...history].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );
  }, [history]);

  const handleSubmit = (command: string) => {
    const trimmed = command.trim();
    if (!trimmed.length) {
      return;
    }

    const userEntry: ConversationItem = {
      id: createId(),
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const interpretation = interpretCommand(trimmed);

    const agentEntry: ConversationItem = {
      id: createId(),
      role: "agent",
      content: interpretation.reply,
      timestamp: new Date().toISOString(),
    };

    setHistory((prev) => [...prev, userEntry, agentEntry]);

    setActions((prev) => {
      const merged = [...interpretation.actions, ...prev];
      const seen = new Set<string>();
      const deduped: AgentAction[] = [];
      merged.forEach((action) => {
        if (!seen.has(action.id)) {
          deduped.push(action);
          seen.add(action.id);
        }
      });
      return deduped.slice(0, 6);
    });

    setActiveAction(interpretation.actions[0]?.id ?? activeAction);
    setDraft("");
    setFollowUps(interpretation.followUps);
  };

  const handleQuickCommand = (command: string) => {
    setDraft(command);
    // submit immediately to feel snappy
    setTimeout(() => {
      handleSubmit(command);
    }, 30);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-black text-zinc-50">
      <header className="border-b border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Atlas Command Center
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400 sm:text-base">
              Voice your intention. Atlas routes navigation, spins up media, and keeps your workflow
              synchronized in one orchestrated view.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-2 text-sm text-zinc-300">
            <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Systems nominal
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-10">
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-6">
            <CommandComposer
              value={draft}
              onChange={setDraft}
              onSubmit={handleSubmit}
              followUps={followUps}
            />

            <ConversationPanel conversation={conversation} timestampLabel={timestampLabel} />
          </div>

          <div className="flex flex-col gap-6">
            <ActionDeck
              actions={actions}
              activeAction={activeAction}
              onSelect={setActiveAction}
            />
            <QuickLaunch onCommand={handleQuickCommand} />
          </div>
        </section>
      </main>
    </div>
  );
};

export default AgentDashboard;

interface CommandComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  followUps: string[];
}

const CommandComposer = ({ value, onChange, onSubmit, followUps }: CommandComposerProps) => {
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(value);
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-[0.2em] text-zinc-400">Command Arena</span>
          <span className="text-xs text-zinc-500">Atlas interprets intent in real time.</span>
        </div>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="e.g. Navigate to my coworking space and queue a lo-fi mix."
          className="min-h-[120px] rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-base text-zinc-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/30"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {followUps.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onSubmit(item)}
                className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-200 transition hover:border-emerald-300/60 hover:bg-emerald-300/20"
              >
                {item}
              </button>
            ))}
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 via-lime-400 to-sky-400 px-5 py-2 text-sm font-semibold text-emerald-950 shadow-lg shadow-emerald-500/30 transition hover:from-emerald-300 hover:via-lime-300 hover:to-sky-300"
          >
            Deploy
            <span aria-hidden="true">↗</span>
          </button>
        </div>
      </form>
    </div>
  );
};

interface ConversationPanelProps {
  conversation: ConversationItem[];
  timestampLabel: (iso: string) => string;
}

const ConversationPanel = ({ conversation, timestampLabel }: ConversationPanelProps) => (
  <div className="h-[420px] overflow-hidden rounded-3xl border border-white/10 bg-black/50">
    <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
      <div>
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500">Real-time log</p>
        <p className="text-sm text-zinc-400">Tasking, acknowledgements, and outputs.</p>
      </div>
      <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-zinc-300">
        {conversation.length} events
      </span>
    </div>
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-5 py-4">
      {conversation.map((item) => (
        <article
          key={item.id}
          className={`max-w-xl rounded-2xl border px-4 py-3 text-sm transition ${
            item.role === "agent"
              ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-50"
              : "border-white/10 bg-white/5 text-zinc-200"
          }`}
        >
          <header className="mb-1 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-zinc-400">
            <span>{item.role === "agent" ? "Atlas" : "Operator"}</span>
            <time className="text-[11px] font-mono text-zinc-500">
              {timestampLabel(item.timestamp)}
            </time>
          </header>
          <p className="leading-relaxed text-zinc-100">{item.content}</p>
        </article>
      ))}
      {!conversation.length && (
        <div className="flex h-full items-center justify-center text-sm text-zinc-500">
          Awaiting the first command.
        </div>
      )}
    </div>
  </div>
);

interface ActionDeckProps {
  actions: AgentAction[];
  activeAction: string | null;
  onSelect: (id: string) => void;
}

const ActionDeck = ({ actions, activeAction, onSelect }: ActionDeckProps) => {
  if (!actions.length) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-sm text-zinc-400">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Mission modules</p>
        <p className="mt-3 leading-relaxed text-zinc-400">
          Action panes appear here — dispatch a command to load navigation, media, and execution
          stacks.
        </p>
      </div>
    );
  }

  const active = actions.find((action) => action.id === activeAction) ?? actions[0];
  const badgeColor = (type: AgentAction["type"]) => {
    switch (type) {
      case "maps":
        return "bg-sky-500/20 text-sky-200";
      case "youtube":
        return "bg-rose-500/20 text-rose-200";
      case "music":
        return "bg-violet-500/20 text-violet-200";
      case "note":
        return "bg-emerald-500/20 text-emerald-200";
      case "todo":
        return "bg-amber-500/20 text-amber-100";
      default:
        return "bg-white/10 text-zinc-200";
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-black/40 backdrop-blur">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Mission modules</p>
          <p className="text-sm text-zinc-400">
            Tap modules to swap between navigation, media, and planning panes.
          </p>
        </div>
        <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-300">
          {actions.length} loaded
        </span>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {actions.map((action) => (
          <button
            key={action.id}
            onClick={() => onSelect(action.id)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition ${
              active?.id === action.id
                ? "border-emerald-400/60 bg-emerald-400/15 text-emerald-50"
                : "border-white/10 bg-black/20 text-zinc-300 hover:border-white/20"
            }`}
          >
            <span aria-hidden="true">{action.icon}</span>
            {action.title}
          </button>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/60">
        <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
          <p className={`text-xs font-medium uppercase tracking-[0.2em] ${badgeColor(active.type)}`}>
            {active.title}
          </p>
          <span className="text-[11px] text-zinc-500">{active.description}</span>
        </div>
        <ActionSurface action={active} />
      </div>
    </div>
  );
};

interface ActionSurfaceProps {
  action: AgentAction;
}

const ActionSurface = ({ action }: ActionSurfaceProps) => {
  switch (action.type) {
    case "maps":
      return (
        <div className="flex flex-col gap-3 p-4">
          <iframe
            title={`Map for ${action.query}`}
            src={action.embedUrl}
            className="h-72 w-full rounded-xl border border-white/10"
            allowFullScreen
            loading="lazy"
          />
          <a
            href={action.externalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-full items-center justify-center rounded-lg border border-sky-400/40 bg-sky-400/15 px-4 py-2 text-sm font-medium text-sky-100 transition hover:border-sky-300/60 hover:bg-sky-400/25"
          >
            Open full Google Maps
          </a>
        </div>
      );

    case "youtube":
    case "music":
      return (
        <div className="flex flex-col gap-3 p-4">
          <iframe
            title={action.title}
            src={action.embedUrl}
            className="h-72 w-full rounded-xl border border-white/10"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
          <a
            href={action.externalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-full items-center justify-center rounded-lg border border-rose-400/40 bg-rose-400/15 px-4 py-2 text-sm font-medium text-rose-100 transition hover:border-rose-300/60 hover:bg-rose-400/25"
          >
            Open full playlist
          </a>
        </div>
      );

    case "note":
      return (
        <div className="space-y-4 p-5">
          <h3 className="text-lg font-semibold text-emerald-100">{action.title}</h3>
          <ul className="space-y-3">
            {action.bullets.map((bullet) => (
              <li
                key={bullet}
                className="flex items-start gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-50"
              >
                <span className="mt-1 h-2 w-2 rounded-full bg-emerald-300" aria-hidden="true" />
                <span className="leading-relaxed">{bullet}</span>
              </li>
            ))}
          </ul>
        </div>
      );

    case "todo":
      return (
        <div className="space-y-3 p-5">
          <h3 className="text-lg font-semibold text-amber-100">{action.title}</h3>
          <ul className="space-y-2">
            {action.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-2 text-sm text-amber-50"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-amber-200/60 text-[10px]"
                >
                  □
                </span>
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      );

    default:
      return null;
  }
};

interface QuickLaunchProps {
  onCommand: (command: string) => void;
}

const QuickLaunch = ({ onCommand }: QuickLaunchProps) => (
  <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
    <div className="mb-4 flex items-center justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Quick launch</p>
        <p className="text-sm text-zinc-400">Tap to dispatch a preset scenario instantly.</p>
      </div>
      <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-300">
        {quickCommands.length} presets
      </span>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {quickCommands.map((quick) => (
        <button
          key={quick.command}
          onClick={() => onCommand(quick.command)}
          className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-black/30 p-4 text-left transition hover:border-white/20`}
        >
          <div
            className={`absolute inset-0 bg-gradient-to-br ${quick.accent} opacity-40 transition group-hover:opacity-60`}
          />
          <div className="relative flex flex-col gap-2">
            <span className="text-xs uppercase tracking-[0.2em] text-zinc-200/70">Preset</span>
            <p className="text-sm font-medium text-zinc-50">{quick.label}</p>
            <p className="text-xs text-zinc-400">{quick.command}</p>
          </div>
        </button>
      ))}
    </div>
  </div>
);
