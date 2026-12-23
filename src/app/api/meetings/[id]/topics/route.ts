import { NextResponse } from "next/server";
import { createId } from "@paralleldrive/cuid2";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { sortIntoTopics } from "@/lib/ai";
import { parseStrings } from "@/lib/meeting";
import { ownerGuard } from "@/lib/session";
import { applyTopicPass } from "@/lib/topics";
import { log } from "@/lib/logger";

// The most lines sorted in one pass; a longer backlog takes several.
const BATCH = 120;

// Sort the lines said since the last pass into topics. The owner's browser calls
// this every few lines while people talk, so the topics keep themselves up to
// date without anyone pressing a button.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { meetings, transcriptSegments: segments, transcriptTopics } = schema;

  const [meeting] = await db.select().from(meetings).where(eq(meetings.id, id)).limit(1);
  if (!meeting) {
    return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
  }
  const denied = await ownerGuard(meeting);
  if (denied) return NextResponse.json({ error: denied }, { status: 403 });

  const all = await db
    .select()
    .from(segments)
    .where(eq(segments.meetingId, id))
    .orderBy(asc(segments.createdAt));
  const lines = all.filter((s) => s.topicId === null).slice(0, BATCH);
  if (lines.length === 0) return NextResponse.json({ sorted: 0 });

  const sorted = all.filter((s) => s.topicId !== null);
  // Topics with no line pointing at them come from the old "Organize" button,
  // which wrote a snapshot. Start over from the lines instead of mixing the two.
  if (sorted.length === 0) {
    await db.delete(transcriptTopics).where(eq(transcriptTopics.meetingId, id));
  }
  const topics = await db
    .select()
    .from(transcriptTopics)
    .where(eq(transcriptTopics.meetingId, id))
    .orderBy(asc(transcriptTopics.orderIndex));
  const current = sorted.at(-1)?.topicId ?? null;

  let result: ReturnType<typeof applyTopicPass>;
  try {
    const pass = await sortIntoTopics(id, {
      title: meeting.title,
      topics: topics.map((t) => ({ title: t.title, line: t.summary })),
      current: topics.find((t) => t.id === current)?.title ?? null,
      lines: lines.map((l) => ({ speaker: l.speakerLabel, text: l.text })),
      glossary: parseStrings(meeting.glossary),
    });
    result = applyTopicPass(lines.length, topics, current, pass, createId);
  } catch (err) {
    log.error("topics: pass failed", { meetingId: id, err });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not sort the topics" },
      { status: 502 }
    );
  }

  await db.transaction(async (tx) => {
    if (result.created.length > 0) {
      const from = (topics.at(-1)?.orderIndex ?? -1) + 1;
      await tx.insert(transcriptTopics).values(
        result.created.map((t, i) => ({ ...t, meetingId: id, orderIndex: from + i }))
      );
    }
    for (const g of result.gists) {
      await tx
        .update(transcriptTopics)
        .set({ summary: g.line })
        .where(eq(transcriptTopics.id, g.id));
    }
    for (const topicId of new Set(result.assigned)) {
      const ids = lines.filter((_, i) => result.assigned[i] === topicId).map((l) => l.id);
      await tx
        .update(segments)
        // Only lines still unsorted, so an overlapping pass cannot move them.
        .set({ topicId })
        .where(and(inArray(segments.id, ids), isNull(segments.topicId)));
    }
  });
  return NextResponse.json({ sorted: lines.length });
}
