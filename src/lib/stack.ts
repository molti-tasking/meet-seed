import type { Meeting } from "@/lib/meeting";

type Line = Meeting["transcript"][number];
type Topic = Meeting["topics"][number];

/**
 * The conversation as a stack of topics, after the Stack view in Souffleur:
 * the topic being talked about, and every earlier one in the order they first
 * came up. A topic keeps its place for the rest of the meeting: while it is the
 * current one again its place is a `gap`, so nothing else moves.
 */
export type Slot = { topic: Topic; gap: boolean };

export function conversationStack(
  lines: Line[],
  topics: Topic[]
): { current: Topic | null; slots: Slot[] } {
  const byId = new Map(topics.map((t) => [t.id, t]));
  // The topics in the order they were talked about, one entry per stretch.
  const stretches: string[] = [];
  for (const line of lines) {
    if (line.topicId && byId.has(line.topicId) && stretches.at(-1) !== line.topicId) {
      stretches.push(line.topicId);
    }
  }
  const currentId = stretches.at(-1) ?? null;
  const visits = stretches.filter((id) => id === currentId).length;
  const said = new Set(stretches);
  const slots = topics
    .filter((t) => said.has(t.id) && (t.id !== currentId || visits > 1))
    .map((topic) => ({ topic, gap: topic.id === currentId }));
  return { current: currentId ? (byId.get(currentId) ?? null) : null, slots };
}

/** The transcript cut where the topic changes; unsorted lines continue the last. */
export function byTopic(lines: Line[], topics: Topic[]): { topic: Topic | null; lines: Line[] }[] {
  const byId = new Map(topics.map((t) => [t.id, t]));
  const parts: { topic: Topic | null; lines: Line[] }[] = [];
  for (const line of lines) {
    const topic = line.topicId ? (byId.get(line.topicId) ?? null) : null;
    const last = parts.at(-1);
    if (last && (topic === null || last.topic?.id === topic.id)) last.lines.push(line);
    else parts.push({ topic, lines: [line] });
  }
  return parts;
}

/**
 * The part of what is being said that fits a glance: the last sentence, and of
 * a long one its current page of `max` words. A page is replaced as a whole by
 * the next, so no word moves while it is read.
 */
export function glance(text: string, max = 16): string {
  const sentences = text.match(/[^.!?…]+[.!?…]*/g) ?? [text];
  const words = (sentences.at(-1) ?? "").trim().split(/\s+/);
  const start = Math.floor((words.length - 1) / max) * max;
  return `${start > 0 ? "… " : ""}${words.slice(start).join(" ")}`;
}
