import type { TopicPass } from "@/lib/ai";

const key = (title: string) => title.trim().toLowerCase();

// Turn a model pass over `count` new lines into: which topic each line belongs
// to, which topics are new, and the changed gists. Tolerant of an imperfect
// answer — runs out of order, past the end, or stopping early — because every
// line must end up in a topic or it would be sent again on the next pass.
export function applyTopicPass(
  count: number,
  known: { id: string; title: string }[],
  current: string | null, // topic id of the line before these
  pass: TopicPass,
  newId: () => string
): {
  assigned: string[]; // topic id per line
  created: { id: string; title: string }[];
  gists: { id: string; line: string }[];
} {
  const byKey = new Map(known.map((t) => [key(t.title), t.id]));
  const created: { id: string; title: string }[] = [];
  const idFor = (title: string): string => {
    const existing = byKey.get(key(title));
    if (existing) return existing;
    const topic = { id: newId(), title: title.trim().slice(0, 80) };
    byKey.set(key(title), topic.id);
    created.push(topic);
    return topic.id;
  };

  const runs = pass.runs
    .filter((r) => r.topic.trim())
    .sort((a, b) => a.upTo - b.upTo);
  const assigned: string[] = [];
  for (const run of runs) {
    if (assigned.length >= Math.min(run.upTo, count)) continue;
    const id = idFor(run.topic);
    while (assigned.length < Math.min(run.upTo, count)) assigned.push(id);
  }
  // Lines no run covered stay with the topic before them.
  while (assigned.length < count) {
    assigned.push(assigned.at(-1) ?? current ?? idFor("Start"));
  }

  const gists = pass.gists.flatMap((g) => {
    const id = byKey.get(key(g.topic));
    return id && g.line.trim() ? [{ id, line: g.line.trim().slice(0, 160) }] : [];
  });
  return { assigned, created, gists };
}
