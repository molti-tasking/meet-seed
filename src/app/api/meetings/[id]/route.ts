import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { loadMeeting } from "@/lib/meeting";

// Everything the meeting room shows. `id` may be the meeting's id or room name.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const loaded = await loadMeeting((await params).id);
  if (!loaded) {
    return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
  }
  return NextResponse.json({ meeting: loaded.meeting });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const data: Partial<typeof schema.meetings.$inferInsert> = {};
  if (typeof body.status === "string") data.status = body.status;
  if (typeof body.language === "string") data.language = body.language;
  // Domain glossary: store the full array of terms as JSON.
  if (Array.isArray(body.glossary))
    data.glossary = JSON.stringify(
      body.glossary
        .filter((t: unknown): t is string => typeof t === "string")
        .map((t: string) => t.trim())
        .filter(Boolean)
    );
  if (typeof body.githubRepoUrl === "string")
    data.githubRepoUrl = body.githubRepoUrl.trim() || null;
  // Bind a (possibly inherited) GitHub App installation to this meeting so
  // indexing and coding agents can authenticate against the chosen repo.
  if (typeof body.githubInstallationId === "string")
    data.githubInstallationId = body.githubInstallationId.trim() || null;

  const [meeting] = await db
    .update(schema.meetings)
    .set(data)
    .where(eq(schema.meetings.id, id))
    .returning();

  return NextResponse.json({ meeting });
}
