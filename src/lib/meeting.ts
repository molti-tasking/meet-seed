import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { itemProgress } from "@/lib/progress";

// Everything the meeting room shows, in one shape. Used for the first render
// (the page) and for every re-read after it (GET /api/meetings/[id]), so the two
// cannot drift apart. Callers check access first (src/lib/access.ts).
export async function loadMeeting(meeting: typeof schema.meetings.$inferSelect) {
  const {
    transcriptSegments,
    transcriptTopics,
    contextItems,
    actionItems,
    codeChangeRequests: runsTable,
    meetingProtocols,
    projects,
  } = schema;
  const [transcript, topics, context, items, runs, [protocol], [project]] = await Promise.all([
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
        status: actionItems.status,
        specRequestId: actionItems.specRequestId,
      })
      .from(actionItems)
      .where(eq(actionItems.meetingId, meeting.id))
      .orderBy(desc(actionItems.createdAt)),
    db
      .select({
        id: runsTable.id,
        specRequestId: runsTable.specRequestId,
        status: runsTable.status,
        prUrl: runsTable.prUrl,
      })
      .from(runsTable)
      .where(eq(runsTable.meetingId, meeting.id))
      .orderBy(desc(runsTable.createdAt)),
    db
      .select({ markdown: meetingProtocols.markdown })
      .from(meetingProtocols)
      .where(eq(meetingProtocols.meetingId, meeting.id))
      .limit(1),
    db
      .select({
        id: projects.id,
        name: projects.name,
        githubRepoUrl: projects.githubRepoUrl,
      })
      .from(projects)
      .where(eq(projects.id, meeting.projectId ?? ""))
      .limit(1),
  ]);

  return {
    id: meeting.id,
    title: meeting.title,
    roomName: meeting.roomName,
    project: project ? { id: project.id, name: project.name } : null,
    // A meeting started before the project had a repository uses today's.
    githubRepoUrl: meeting.githubRepoUrl ?? project?.githubRepoUrl ?? null,
    language: meeting.language,
    glossary: parseStrings(meeting.glossary),
    transcript,
    topics,
    context,
    actionItems: items.map(({ status, specRequestId, ...item }) => ({
      ...item,
      fileRefs: parseStrings(item.fileRefs),
      ...itemProgress({ status, specRequestId }, runs),
    })),
    protocol: protocol?.markdown ?? null,
  };
}

export type Meeting = Awaited<ReturnType<typeof loadMeeting>>;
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
