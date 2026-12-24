import { NextResponse } from "next/server";
import { meetingAccess } from "@/lib/access";
import { db, schema } from "@/lib/db";

// Persist a finalized transcript segment. Called by each participant's browser
// after Deepgram returns a final result for their own mic. Who spoke comes from
// the pass they got when joining, not from the request.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await meetingAccess((await params).id, "guest");
  if (access.denied) return access.denied;
  const { meeting, pass, user } = access;

  const body = await req.json().catch(() => ({}));
  const text = (body.text ?? "").toString().trim();
  if (!text) {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }

  const [segment] = await db
    .insert(schema.transcriptSegments)
    .values({
      meetingId: meeting.id,
      text,
      speakerIdentity: pass?.identity ?? user!.id,
      speakerLabel: pass?.name ?? user!.name ?? user!.email,
      startTs: Number(body.startTs) || 0,
      isFinal: body.isFinal !== false,
    })
    .returning();

  return NextResponse.json({ segment }, { status: 201 });
}
