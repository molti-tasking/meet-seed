import { NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { isCodingAgentConfigured, startCodingSession } from "@/lib/agents";
import { loadMeeting } from "@/lib/meeting";
import { log } from "@/lib/logger";
import { meetingAccess } from "@/lib/access";
import { repositoryAccess } from "@/lib/repository";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await meetingAccess((await params).id, "reader");
  if (access.denied) return access.denied;
  const { id } = access.meeting;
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
  const access = await meetingAccess((await params).id, "developer");
  if (access.denied) return access.denied;
  const { meeting } = access;
  const { id } = meeting;
  const body = await req.json().catch(() => ({}));
  const specRequestId =
    typeof body.specRequestId === "string" ? body.specRequestId : null;

  if (!isCodingAgentConfigured()) {
    return NextResponse.json(
      { error: "Coding agent is not configured (run npm run setup:agent and set AGENT_ID / ENVIRONMENT_ID / VAULT_ID / GITHUB_PAT)" },
      { status: 503 }
    );
  }

  // Checked now, not when the meeting started: the project may have changed.
  const repository = await repositoryAccess(meeting);
  if ("error" in repository) {
    return NextResponse.json({ error: repository.error }, { status: 400 });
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

  // A spec covers what is still to do; items already in a run or done stay out.
  const items = specRequest
    ? []
    : ((await loadMeeting(meeting)).actionItems).filter((a) => a.state === "open");
  if (!specRequest && items.length === 0) {
    return NextResponse.json(
      { error: "There is no action item left to do" },
      { status: 400 }
    );
  }

  const kind = specRequest ? "implement" : "spec";
  log.info("code-change: starting agent", {
    meetingId: id,
    kind,
    repo: repository.repo,
    items: items.length,
  });

  let started: { sessionId: string; vaultId?: string };
  try {
    started = await startCodingSession({
      meetingTitle: meeting.title,
      repoUrl: repository.repo,
      branch,
      installationId: repository.installationId,
      actionItems: items,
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
      repoUrl: repository.repo,
      branch,
      kind,
      specRequestId: specRequest?.id ?? null,
      status: "running",
    })
    .returning();

  if (items.length > 0) {
    await db
      .update(schema.actionItems)
      .set({ specRequestId: request.id })
      .where(inArray(schema.actionItems.id, items.map((i) => i.id)));
  }

  return NextResponse.json({ request }, { status: 201 });
}
