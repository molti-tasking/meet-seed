import Anthropic from "@anthropic-ai/sdk";
import { recordUsage } from "@/lib/usage";
import { LIVE_MODEL, MODEL } from "@/lib/models";

// Single shared client; reads ANTHROPIC_API_KEY from the environment.
const anthropic = new Anthropic();

type UsageKind = Parameters<typeof recordUsage>[1];

// One model call: records its usage against the meeting and returns the text.
async function ask(
  meetingId: string,
  kind: UsageKind,
  params: Omit<Anthropic.MessageCreateParamsNonStreaming, "messages"> & {
    content: Anthropic.MessageParam["content"];
  }
): Promise<string> {
  const { content, ...rest } = params;
  const response = await anthropic.messages.create({
    ...rest,
    messages: [{ role: "user", content }],
  });
  await recordUsage(meetingId, kind, params.model, {
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    cacheReadTokens: response.usage.cache_read_input_tokens ?? 0,
    cacheCreationTokens: response.usage.cache_creation_input_tokens ?? 0,
  });
  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

const strings = { type: "array", items: { type: "string" } } as const;

// A closed JSON object schema in which every property is required.
function object(properties: Record<string, unknown>) {
  return {
    type: "object",
    additionalProperties: false,
    properties,
    required: Object.keys(properties),
  };
}

const jsonOutput = (schema: Record<string, unknown>) => ({
  format: { type: "json_schema" as const, schema },
});

// --- Topics, while people talk ---------------------------------------------

export type TopicPass = {
  // Consecutive new lines, in order: every line up to and including `upTo`
  // (1-based) that no earlier run covers belongs to `topic`.
  runs: { upTo: number; topic: string }[];
  // The current one-line gist of each topic the new lines touched.
  gists: { topic: string; line: string }[];
};

const TOPIC_PASS_SCHEMA = object({
  runs: {
    type: "array",
    items: object({ upTo: { type: "integer" }, topic: { type: "string" } }),
  },
  gists: {
    type: "array",
    items: object({ topic: { type: "string" }, line: { type: "string" } }),
  },
});

// Sort new transcript lines into topics. Incremental: the model sees the topics
// so far (name and gist) and only the new lines, so the cost of a pass does not
// grow with the length of the meeting.
export async function sortIntoTopics(
  meetingId: string,
  args: {
    title: string;
    topics: { title: string; line: string }[];
    // The topic the previous line was in: the new lines most likely continue it.
    current: string | null;
    lines: { speaker: string; text: string }[];
    glossary: string[];
  }
): Promise<TopicPass> {
  const text = await ask(meetingId, "transcript_topics", {
    model: LIVE_MODEL,
    max_tokens: 2000,
    output_config: jsonOutput(TOPIC_PASS_SCHEMA),
    content: [
      `You keep the list of topics of a running software meeting titled "${args.title}". People glance at it while talking, so it must stay short and calm.`,
      "Sort the new lines into topics.",
      "",
      "- runs: walk through the new lines in order. Each run is a stretch of consecutive lines on one topic; upTo is the number of its last line. Together the runs cover every line.",
      "- Prefer the current topic, then an earlier one that is being picked up again. Reuse its name EXACTLY. Open a new topic only when the subject clearly changes; a stray remark, small talk or filler stays in the topic around it.",
      "- A topic name is 1 to 4 words, concrete, in the language being spoken.",
      "- gists: for every topic the new lines touched, one line of at most 12 words saying where it stands now: what was decided, else what is wanted or open. It replaces the earlier line. Only what was actually said; empty string if there is nothing to say yet.",
      "- The lines are machine-transcribed. Read through mis-hearings and spell domain terms as listed.",
      "",
      `DOMAIN TERMS: ${args.glossary.join(", ") || "(none)"}`,
      "",
      "TOPICS SO FAR:",
      args.topics.map((t) => `- ${t.title}: ${t.line || "(no line yet)"}`).join("\n") ||
        "(none)",
      `CURRENT TOPIC: ${args.current ?? "(none)"}`,
      "",
      "NEW LINES:",
      args.lines.map((l, i) => `${i + 1}. ${l.speaker}: ${l.text}`).join("\n"),
    ].join("\n"),
  });
  const parsed = JSON.parse(text) as Partial<TopicPass>;
  return { runs: parsed.runs ?? [], gists: parsed.gists ?? [] };
}

// --- Results ----------------------------------------------------------------

export type GeneratedActionItem = {
  title: string;
  description: string;
  fileRefs: string[];
  priority: "low" | "medium" | "high";
};

const ACTION_ITEMS_SCHEMA = object({
  actionItems: {
    type: "array",
    items: object({
      title: { type: "string" },
      description: { type: "string" },
      fileRefs: strings,
      priority: { type: "string", enum: ["low", "medium", "high"] },
    }),
  },
});

export async function generateActionItems(
  meetingId: string,
  bundle: {
    title: string;
    transcript: { speakerLabel: string; text: string }[];
    context: { type: string; content: string }[];
    // Already on the list, whether done or not: only what is new comes back.
    existing: { title: string; description: string }[];
  }
): Promise<GeneratedActionItem[]> {
  const text = await ask(meetingId, "action_items", {
    model: MODEL,
    max_tokens: 8000,
    thinking: { type: "adaptive" },
    output_config: jsonOutput(ACTION_ITEMS_SCHEMA),
    content: [
      `You are assisting a software consulting meeting titled "${bundle.title}".`,
      "Below is the meeting transcript and any attached context (notes, reference links, and GitHub repo summary).",
      "Produce concrete, technical action items for the next steps. Be specific:",
      "reference relevant files from the GitHub context in fileRefs when applicable,",
      "and set priority based on urgency and impact.",
      ...(bundle.existing.length
        ? [
            "The items below are already on the list. Return only items that are not covered by them, and an empty list if nothing new was said.",
            "",
            "=== ALREADY LISTED ===",
            ...bundle.existing.map((e) => `- ${e.title}: ${e.description}`),
          ]
        : []),
      "",
      "=== TRANSCRIPT ===",
      bundle.transcript.map((s) => `${s.speakerLabel}: ${s.text}`).join("\n") ||
        "(no transcript captured)",
      "",
      "=== CONTEXT ===",
      bundle.context
        .map((c) => `--- ${c.type.toUpperCase()} ---\n${c.content}`)
        .join("\n\n") || "(no additional context)",
    ].join("\n"),
  });
  const parsed = JSON.parse(text) as { actionItems?: GeneratedActionItem[] };
  return parsed.actionItems ?? [];
}

export type ProtocolContent = {
  summary: string;
  decisions: string[];
  openQuestions: string[];
};

const PROTOCOL_SCHEMA = object({
  summary: { type: "string" },
  decisions: strings,
  openQuestions: strings,
});

// Distil the transcript into the decision record of the meeting. Deliberately
// narrow: participants, action items and branch links are facts we already
// hold and are added by the caller, not asked of the model.
export async function generateProtocol(
  meetingId: string,
  args: { title: string; transcript: string; language: string }
): Promise<ProtocolContent> {
  const text = await ask(meetingId, "protocol", {
    model: MODEL,
    max_tokens: 4000,
    thinking: { type: "adaptive" },
    output_config: jsonOutput(PROTOCOL_SCHEMA),
    content: [
      `Write the minutes of the software project meeting "${args.title}" from its transcript.`,
      "- summary: two or three sentences on what the meeting was about.",
      "- decisions: each thing that was actually DECIDED, one per entry, naming who decided or agreed when the transcript shows it. Only real decisions — not ideas that were merely floated.",
      "- openQuestions: points that were raised and left unresolved, or that need an answer from someone.",
      "Use only what the transcript says; if nothing was decided, return an empty list. The transcript is machine-transcribed, so read through obvious mis-hearings.",
      args.language === "multi"
        ? "Write in the language the meeting was mostly held in."
        : `Write in the meeting's language (${args.language}).`,
      "",
      "=== TRANSCRIPT ===",
      args.transcript,
    ].join("\n"),
  });
  const parsed = JSON.parse(text) as Partial<ProtocolContent>;
  return {
    summary: parsed.summary?.trim() ?? "",
    decisions: parsed.decisions ?? [],
    openQuestions: parsed.openQuestions ?? [],
  };
}

// --- Context ----------------------------------------------------------------

// Describe a screen-share frame for meeting context. Concise on purpose —
// these get stored as context items the AI later reasons over.
export async function describeScreen(
  meetingId: string,
  base64: string,
  mediaType: string
): Promise<string> {
  const text = await ask(meetingId, "vision", {
    model: MODEL,
    max_tokens: 400,
    content: [
      {
        type: "image",
        source: {
          type: "base64",
          media_type: mediaType as "image/jpeg" | "image/png" | "image/webp",
          data: base64,
        },
      },
      {
        type: "text",
        text: "This is a screen shared during a software meeting. In 1-3 sentences, describe what is on screen for meeting context — the app or site, key content, any visible code, errors, data, or UI being discussed. Respond with only the description.",
      },
    ],
  });
  return text.trim();
}
