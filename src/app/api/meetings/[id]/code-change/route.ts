import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import {
  isCodingAgentConfigured,
  startCodingSession,
  type ActionItemBrief,
} from "@/lib/agents";
import { parseStrings } from "@/lib/meeting";
import { log } from "@/lib/logger";
import { ownerGuard } from "@/lib/session";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const requests = await db
    .select()
    .from(schema.codeChangeRequests)
    .where(eq(schema.codeChangeRequests.meetingId, id))
    .orderBy(desc(schema.codeChangeRequests.createdAt));
  return NextResponse.json({ requests });
}

// Start an agent run against the connected repo. Two kinds, each its own Managed
// Agents session so their contexts stay separate:
//   {}                  write the action items up as an OpenSpec change on a new
//                       branch (no code)
//   { specRequestId }   implement the OpenSpec change of that spec run, on its
//                       branch; the session only sees the branch
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const specRequestId =
    typeof body.specRequestId === "string" ? body.specRequestId : null;

  if (!isCodingAgentConfigured()) {
    return NextResponse.json(
      { error: "Coding agent is not configured (run npm run setup:agent and set AGENT_ID / ENVIRONMENT_ID / VAULT_ID / GITHUB_PAT)" },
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
  if (!meeting.githubRepoUrl) {
    return NextResponse.json(
      { error: "This meeting has no connected GitHub repository" },
      { status: 400 }
    );
  }

  const suffix = Math.random().toString(36).slice(2, 7);
  let branch = `spec/${meeting.roomName}-${suffix}`;

  // Implementing a spec: reuse the spec run's branch + PR; nothing else is needed.
  let specRequest: typeof schema.codeChangeRequests.$inferSelect | undefined;
  if (specRequestId) {
    [specRequest] = await db
      .select()
      .from(schema.codeChangeRequests)
      .where(
        and(
          eq(schema.codeChangeRequests.id, specRequestId),
          eq(schema.codeChangeRequests.meetingId, id)
        )
      )
      .limit(1);
    if (!specRequest || specRequest.kind !== "spec" || !specRequest.branch) {
      return NextResponse.json({ error: "Spec run not found" }, { status: 404 });
    }
    if (specRequest.status !== "needs_review") {
      return NextResponse.json(
        { error: "The spec is not ready yet (its pull request must be open)" },
        { status: 400 }
      );
    }
    branch = specRequest.branch;
  }

  let actionItems: ActionItemBrief[] = [];
  if (!specRequest) {
    const items = await db
      .select()
      .from(schema.actionItems)
      .where(eq(schema.actionItems.meetingId, id))
      .orderBy(desc(schema.actionItems.createdAt));
    if (items.length === 0) {
      return NextResponse.json(
        { error: "Generate action items before starting an agent" },
        { status: 400 }
      );
    }
    actionItems = items.map((a) => ({
      title: a.title,
      description: a.description,
      fileRefs: parseStrings(a.fileRefs),
      priority: a.priority,
    }));
  }

  const kind = specRequest ? "implement" : "spec";
  log.info("code-change: starting agent", {
    meetingId: id,
    kind,
    repo: meeting.githubRepoUrl,
    items: actionItems.length,
  });

  let started: { sessionId: string; vaultId?: string };
  try {
    started = await startCodingSession({
      meetingTitle: meeting.title,
      repoUrl: meeting.githubRepoUrl,
      branch,
      installationId: meeting.githubInstallationId,
      actionItems,
      kind,
      prUrl: specRequest?.prUrl,
    });
  } catch (err) {
    log.error("code-change: failed to start coding agent", { meetingId: id, err });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to start coding agent" },
      { status: 502 }
    );
  }

  const [request] = await db
    .insert(schema.codeChangeRequests)
    .values({
      meetingId: id,
      sessionId: started.sessionId,
      vaultId: started.vaultId ?? null,
      repoUrl: meeting.githubRepoUrl,
      branch,
      kind,
      specRequestId: specRequest?.id ?? null,
      status: "running",
    })
    .returning();

  return NextResponse.json({ request }, { status: 201 });
}
