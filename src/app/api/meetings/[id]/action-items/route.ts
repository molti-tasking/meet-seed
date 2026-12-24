import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { meetingAccess } from "@/lib/access";
import { generateActionItems } from "@/lib/ai";

// Assemble the meeting's transcript + context, ask Claude for structured action
// items, and persist them.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await meetingAccess((await params).id, "developer");
  if (access.denied) return access.denied;
  const { meeting } = access;
  const { id } = meeting;

  const [transcript, context, existing] = await Promise.all([
    db
      .select()
      .from(schema.transcriptSegments)
      .where(eq(schema.transcriptSegments.meetingId, id))
      .orderBy(asc(schema.transcriptSegments.createdAt)),
    db
      .select()
      .from(schema.contextItems)
      .where(eq(schema.contextItems.meetingId, id))
      .orderBy(asc(schema.contextItems.createdAt)),
    db
      .select({ title: schema.actionItems.title, description: schema.actionItems.description })
      .from(schema.actionItems)
      .where(eq(schema.actionItems.meetingId, id)),
  ]);

  if (transcript.length === 0 && context.length === 0) {
    return NextResponse.json(
      { error: "Nothing was said or noted yet to draw next steps from" },
      { status: 400 }
    );
  }

  let generated;
  try {
    generated = await generateActionItems(id, {
      title: meeting.title,
      transcript: transcript.map((t) => ({
        speakerLabel: t.speakerLabel,
        text: t.text,
      })),
      context: context.map((c) => ({ type: c.type, content: c.content })),
      existing,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate action items",
      },
      { status: 502 }
    );
  }

  if (generated.length === 0) {
    return NextResponse.json({ actionItems: [] }, { status: 201 });
  }

  const created = await db
    .insert(schema.actionItems)
    .values(
      generated.map((item) => ({
        meetingId: id,
        title: item.title,
        description: item.description,
        fileRefs: JSON.stringify(item.fileRefs ?? []),
        priority: item.priority ?? "medium",
      }))
    )
    .returning();

  return NextResponse.json({ actionItems: created }, { status: 201 });
}
