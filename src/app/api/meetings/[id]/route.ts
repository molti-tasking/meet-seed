import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { meetingAccess } from "@/lib/access";
import { db, schema } from "@/lib/db";
import { loadMeeting } from "@/lib/meeting";

// Everything the meeting room shows. `id` may be the meeting's id or room name.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await meetingAccess((await params).id, "reader");
  if (access.denied) return access.denied;
  return NextResponse.json({ meeting: await loadMeeting(access.meeting) });
}

// Change the spoken language or the names to spell correctly.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await meetingAccess((await params).id, "developer");
  if (access.denied) return access.denied;

  const body = await req.json().catch(() => ({}));
  const data: Partial<typeof schema.meetings.$inferInsert> = {};
  if (typeof body.language === "string") data.language = body.language;
  // Domain glossary: store the full array of terms as JSON.
  if (Array.isArray(body.glossary))
    data.glossary = JSON.stringify(
      body.glossary
        .filter((t: unknown): t is string => typeof t === "string")
        .map((t: string) => t.trim())
        .filter(Boolean)
    );
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
  }

  await db.update(schema.meetings).set(data).where(eq(schema.meetings.id, access.meeting.id));
  return NextResponse.json({ ok: true });
}
