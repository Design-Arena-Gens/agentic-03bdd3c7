"use client";

export type AgentAction =
  | {
      id: string;
      type: "maps";
      title: string;
      description: string;
      query: string;
      embedUrl: string;
      externalUrl: string;
      icon: string;
    }
  | {
      id: string;
      type: "youtube";
      title: string;
      description: string;
      embedUrl: string;
      externalUrl: string;
      icon: string;
    }
  | {
      id: string;
      type: "music";
      title: string;
      description: string;
      embedUrl: string;
      externalUrl: string;
      icon: string;
    }
  | {
      id: string;
      type: "note";
      title: string;
      description: string;
      bullets: string[];
      icon: string;
    }
  | {
      id: string;
      type: "todo";
      title: string;
      description: string;
      items: { id: string; label: string; done: boolean }[];
      icon: string;
    };

export interface AgentInterpretation {
  reply: string;
  actions: AgentAction[];
  followUps: string[];
}

const defaultFollowUps = [
  "Plan travel time for later today",
  "Queue up a relaxing playlist",
  "Share the navigation link",
  "Switch to productivity mode",
];

const sanitizer = (input: string) => input.replace(/\s+/g, " ").trim();

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2, 10);

const buildMapsAction = (rawCommand: string): AgentAction | null => {
  const command = sanitizer(rawCommand);
  const match =
    command.match(/(?:navigate|route|directions|drive|go|take me)\s*(?:me)?\s*(?:to|towards)?\s*(.*)/i) ??
    command.match(/to\s+(.*)/i);

  const location = match && match[1] ? sanitizer(match[1]) : command;
  if (!location || location.length < 2) {
    return null;
  }

  const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
    location,
  )}&output=embed`;
  const externalUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    location,
  )}`;

  return {
    id: createId(),
    type: "maps",
    title: `Navigation to ${location}`,
    description: "Interactive Google Maps pane with live directions and traffic.",
    query: location,
    embedUrl,
    externalUrl,
    icon: "🗺️",
  };
};

const buildYoutubeAction = (rawCommand: string): AgentAction => {
  const query = sanitizer(
    rawCommand
      .replace(/play|youtube|video|watch|get|start/gi, "")
      .replace(/\s+/g, " "),
  );

  const cleanedQuery = query.length ? query : rawCommand.trim();

  const embedUrl = `https://www.youtube.com/embed?autoplay=1&mute=0&listType=search&list=${encodeURIComponent(
    cleanedQuery,
  )}`;

  return {
    id: createId(),
    type: "youtube",
    title: `YouTube • ${cleanedQuery}`,
    description: "Auto-generated YouTube queue curated from your request.",
    embedUrl,
    externalUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(
      cleanedQuery,
    )}`,
    icon: "▶️",
  };
};

const buildMusicAction = (rawCommand: string): AgentAction => {
  const query = sanitizer(
    rawCommand
      .replace(/play|song|music|listen|to|queue|start|some/gi, "")
      .replace(/\s+/g, " "),
  );

  const cleanedQuery = query.length ? query : rawCommand.trim();

  const embedUrl = `https://www.youtube.com/embed?autoplay=1&mute=0&listType=search&list=${encodeURIComponent(
    `${cleanedQuery} music`,
  )}`;

  return {
    id: createId(),
    type: "music",
    title: `Music mix • ${cleanedQuery}`,
    description: "Continuous mix sourced from YouTube — perfect for background listening.",
    embedUrl,
    externalUrl: `https://music.youtube.com/search?q=${encodeURIComponent(
      cleanedQuery,
    )}`,
    icon: "🎧",
  };
};

const buildNoteAction = (title: string, bullets: string[]): AgentAction => ({
  id: createId(),
  type: "note",
  title,
  description: "High-level breakdown ready for quick scanning.",
  bullets,
  icon: "🧠",
});

const buildTodoAction = (title: string, labels: string[]): AgentAction => ({
  id: createId(),
  type: "todo",
  title,
  description: "Checklist so you can follow through without friction.",
  items: labels.map((label) => ({
    id: createId(),
    label,
    done: false,
  })),
  icon: "✅",
});

export const interpretCommand = (input: string): AgentInterpretation => {
  const command = sanitizer(input);
  const lower = command.toLowerCase();

  const actions: AgentAction[] = [];
  const followUps = new Set<string>(defaultFollowUps);

  const navigationRequested =
    /(navigate|directions|route|drive|take me|get me|head|commute)/.test(lower) ||
    /(?:maps|gmaps|google maps)/.test(lower);
  if (navigationRequested) {
    const mapsAction = buildMapsAction(command);
    if (mapsAction) {
      actions.push(mapsAction);
      followUps.add("Drop me the fastest route option");
      followUps.add("Share ETA with my team");
    }
  }

  const wantsYoutube =
    lower.includes("youtube") ||
    /(play|watch|stream).*(video|clip|trailer)/.test(lower);
  const wantsMusic =
    /(play|listen|queue|start).*(song|music|playlist|mix|tunes|track)/.test(
      lower,
    ) || lower.includes("spotify") || lower.includes("soundtrack");

  if (wantsYoutube) {
    actions.push(buildYoutubeAction(command));
    followUps.add("Add this video to my watch later list");
    followUps.add("Summarize the key moments");
  }

  if (wantsMusic && !wantsYoutube) {
    actions.push(buildMusicAction(command));
    followUps.add("Switch to a calmer playlist");
    followUps.add("Boost volume on smart speaker");
  }

  if (!actions.length) {
    actions.push(
      buildNoteAction("Command staged", [
        "Recognized an open-ended request — ready to orchestrate next steps.",
        "You can ask Atlas to open calendars, drop reminders, or prepare documents.",
        "Attach specific services in the follow-up or use quick-launch actions.",
      ]),
    );
  }

  if (!navigationRequested) {
    followUps.add("Navigate to my next meeting");
  }

  if (!wantsMusic && !wantsYoutube) {
    followUps.add("Play a deep focus playlist");
    followUps.add("Line up YouTube for later");
  }

  const summarizingActions = actions
    .map((action) => {
      switch (action.type) {
        case "maps":
          return `Ready with directions to ${action.query}.`;
        case "youtube":
          return "Queued a YouTube session with your request.";
        case "music":
          return "Curated a music mix so you can start listening immediately.";
        case "note":
          return "Documented a quick note with next steps.";
        case "todo":
          return "Checklist drafted for the operation.";
        default:
          return "";
      }
    })
    .filter(Boolean);

  const reply =
    summarizingActions.length > 0
      ? `All set. ${summarizingActions.join(" ")}`
      : "Standing by. Let me know what you want to run next.";

  const todoLabels: string[] = [];
  if (navigationRequested) {
    todoLabels.push("Confirm the departure time");
  }
  if (wantsYoutube || wantsMusic) {
    todoLabels.push("Set desired playback destination");
  }
  if (todoLabels.length) {
    actions.push(
      buildTodoAction("Execution checklist", [
        ...todoLabels,
        "Share update once everything is underway",
      ]),
    );
  }

  return {
    reply,
    actions,
    followUps: Array.from(followUps).slice(0, 5),
  };
};
