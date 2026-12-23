import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { generateProtocol } from "@/lib/ai";
import { ownerGuard } from "@/lib/session";
import { log } from "@/lib/logger";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const [protocol] = await db
    .select()
    .from(schema.meetingProtocols)
    .where(eq(schema.meetingProtocols.meetingId, id))
    .limit(1);
  return NextResponse.json({ protocol: protocol ?? null });
}

// (Re)generate the minutes: decisions and open questions come from the
// transcript via Claude; participants, action items and the branches / pull
// requests are taken from what the meeting already recorded.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not configured" },
      { status: 503 }
    );
  }

  const [meeting] = await db
    .select()
    .from(schema.meetings)
    .where(eq(schema.meetings.id, id))
    .limit(1);
  if (!meeting) {
    return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
  }
  const denied = await ownerGuard(meeting);
  if (denied) return NextResponse.json({ error: denied }, { status: 403 });

  const [segments, items, runs] = await Promise.all([
    db
      .select()
      .from(schema.transcriptSegments)
      .where(eq(schema.transcriptSegments.meetingId, id))
      .orderBy(asc(schema.transcriptSegments.startTs)),
    db
      .select()
      .from(schema.actionItems)
      .where(eq(schema.actionItems.meetingId, id))
      .orderBy(desc(schema.actionItems.createdAt)),
    db
      .select()
      .from(schema.codeChangeRequests)
      .where(eq(schema.codeChangeRequests.meetingId, id))
      .orderBy(asc(schema.codeChangeRequests.createdAt)),
  ]);

  const finals = segments.filter((s) => s.isFinal && s.text.trim());
  if (finals.length === 0) {
    return NextResponse.json(
      { error: "There is no transcript yet to write a protocol from" },
      { status: 400 }
    );
  }

  // Everyone who spoke. (Silent attendees leave no transcript line, so they
  // are not captured here.)
  const participants = [...new Set(finals.map((s) => s.speakerLabel))];

  let content;
  try {
    content = await generateProtocol(id, {
      title: meeting.title,
      language: meeting.language,
      transcript: finals.map((s) => `${s.speakerLabel}: ${s.text}`).join("\n"),
    });
  } catch (err) {
    log.error("protocol: generation failed", { meetingId: id, err });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Protocol generation failed" },
      { status: 502 }
    );
  }

  const list = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`).join("\n") : "- —");
  const repo = meeting.githubRepoUrl?.replace(/\.git$/, "") ?? null;
  const repoWeb = repo && (repo.startsWith("http") ? repo : `https://github.com/${repo}`);
  const runLines = runs.map((r) => {
    const what = r.kind === "spec" ? "OpenSpec change" : "Implementation";
    const branch = r.branch
      ? repoWeb
        ? `[\`${r.branch}\`](${repoWeb}/tree/${r.branch})`
        : `\`${r.branch}\``
      : "(no branch)";
    const pr = r.prUrl ? ` · [pull request](${r.prUrl})` : "";
    return `${what}: ${branch}${pr} — ${r.status.replace("_", " ")}`;
  });

  const markdown = [
    `# ${meeting.title}`,
    "",
    `${meeting.createdAt.toISOString().slice(0, 10)} · Participants: ${participants.join(", ")}`,
    "",
    content.summary,
    "",
    "## Decisions",
    list(content.decisions),
    "",
    "## Open questions",
    list(content.openQuestions),
    "",
    "## Action items",
    list(items.map((a) => `${a.status === "done" ? "[done] " : ""}${a.title}`)),
    "",
    "## Branches and specifications",
    list(runLines),
  ].join("\n");

  const values = {
    meetingId: id,
    participants: JSON.stringify(participants),
    markdown,
    createdAt: new Date(),
  };
  const [protocol] = await db
    .insert(schema.meetingProtocols)
    .values(values)
    .onConflictDoUpdate({ target: schema.meetingProtocols.meetingId, set: values })
    .returning();

  return NextResponse.json({ protocol }, { status: 201 });
}
