import { asc, desc, eq, or } from "drizzle-orm";
import { db, schema } from "@/lib/db";

// Everything the meeting room shows, in one shape. Used for the first render
// (the page) and for every re-read after it (GET /api/meetings/[id]), so the two
// cannot drift apart. `idOrRoom` is the meeting's id or its room name.
export async function loadMeeting(idOrRoom: string) {
  const [meeting] = await db
    .select()
    .from(schema.meetings)
    .where(or(eq(schema.meetings.id, idOrRoom), eq(schema.meetings.roomName, idOrRoom)))
    .limit(1);
  if (!meeting) return null;

  const { transcriptSegments, transcriptTopics, contextItems, actionItems, meetingProtocols } =
    schema;
  const [transcript, topics, context, items, [protocol]] = await Promise.all([
    db
      .select({
        id: transcriptSegments.id,
        speaker: transcriptSegments.speakerLabel,
        text: transcriptSegments.text,
        topicId: transcriptSegments.topicId,
      })
      .from(transcriptSegments)
      .where(eq(transcriptSegments.meetingId, meeting.id))
      .orderBy(asc(transcriptSegments.createdAt)),
    db
      .select({
        id: transcriptTopics.id,
        title: transcriptTopics.title,
        line: transcriptTopics.summary,
      })
      .from(transcriptTopics)
      .where(eq(transcriptTopics.meetingId, meeting.id))
      .orderBy(asc(transcriptTopics.orderIndex)),
    db
      .select({ id: contextItems.id, type: contextItems.type, content: contextItems.content })
      .from(contextItems)
      .where(eq(contextItems.meetingId, meeting.id))
      .orderBy(asc(contextItems.createdAt)),
    db
      .select({
        id: actionItems.id,
        title: actionItems.title,
        description: actionItems.description,
        fileRefs: actionItems.fileRefs,
        priority: actionItems.priority,
      })
      .from(actionItems)
      .where(eq(actionItems.meetingId, meeting.id))
      .orderBy(desc(actionItems.createdAt)),
    db
      .select({ markdown: meetingProtocols.markdown })
      .from(meetingProtocols)
      .where(eq(meetingProtocols.meetingId, meeting.id))
      .limit(1),
  ]);

  return {
    ownerId: meeting.ownerId,
    meeting: {
      id: meeting.id,
      title: meeting.title,
      roomName: meeting.roomName,
      githubRepoUrl: meeting.githubRepoUrl,
      githubInstallationId: meeting.githubInstallationId,
      language: meeting.language,
      glossary: parseStrings(meeting.glossary),
      transcript,
      topics,
      context,
      actionItems: items.map((i) => ({ ...i, fileRefs: parseStrings(i.fileRefs) })),
      protocol: protocol?.markdown ?? null,
    },
  };
}

export type Meeting = NonNullable<Awaited<ReturnType<typeof loadMeeting>>>["meeting"];
export type ActionItem = Meeting["actionItems"][number];

// String lists are stored as JSON text; a malformed one reads as empty.
export function parseStrings(raw: string): string[] {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
