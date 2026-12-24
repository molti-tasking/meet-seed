import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { meetingAccess } from "@/lib/access";
import { archiveVault, getSessionThread } from "@/lib/agents";
import { recordUsage } from "@/lib/usage";
import { AGENT_MODEL } from "@/lib/models";
import { pullRequestState } from "@/lib/pullRequests";

// Poll a code-change request: fetch the agent's thread + lifecycle and persist
// it (PR URL, pending question, or error). Returns the request + live thread.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; reqId: string }> }
) {
  const { id: meetingId, reqId } = await params;
  const access = await meetingAccess(meetingId, "reader");
  if (access.denied) return access.denied;
  const { id } = access.meeting;

  const [request] = await db
    .select()
    .from(schema.codeChangeRequests)
    .where(
      and(
        eq(schema.codeChangeRequests.id, reqId),
        eq(schema.codeChangeRequests.meetingId, id)
      )
    )
    .limit(1);

  if (!request) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  // Terminal states need no further polling.
  if (request.status === "merged" || request.status === "failed") {
    return NextResponse.json({ request, entries: [] });
  }

  // The pull request may have been merged or closed on GitHub instead of here. A
  // merged specification is not finished work, so it only ends an implementation.
  if (request.status === "needs_review" && request.prNumber) {
    const pr = await pullRequestState(request);
    const ended =
      pr === "closed"
        ? { status: "failed", error: "The pull request was closed without merging" }
        : pr === "merged" && request.kind === "implement"
          ? { status: "merged" }
          : null;
    if (ended) {
      const [updated] = await db
        .update(schema.codeChangeRequests)
        .set(ended)
        .where(eq(schema.codeChangeRequests.id, reqId))
        .returning();
      return NextResponse.json({ request: updated, entries: [] });
    }
  }

  let thread;
  try {
    thread = await getSessionThread(request.sessionId);
  } catch (err) {
    return NextResponse.json(
      {
        request,
        entries: [],
        warning: err instanceof Error ? err.message : "Could not poll session",
      },
      { status: 200 }
    );
  }

  const wasActive = request.status === "running" || request.status === "needs_input";
  const nowTerminalish = thread.status === "needs_review" || thread.status === "failed";

  const [updated] = await db
    .update(schema.codeChangeRequests)
    .set({
      status: thread.status,
      prUrl: thread.prUrl ?? null,
      prNumber: thread.prNumber ?? null,
      error: thread.error ?? null,
      question: thread.question ?? null,
    })
    // Several browsers poll; only the first to see a change writes it.
    .where(
      and(
        eq(schema.codeChangeRequests.id, reqId),
        eq(schema.codeChangeRequests.status, request.status)
      )
    )
    .returning();

  // On the transition into a terminal-ish state, record the agent's token usage
  // (once) and archive the per-run vault.
  if (updated && wasActive && nowTerminalish) {
    await recordUsage(id, "coding_agent", AGENT_MODEL, thread.usage);
    if (request.vaultId) await archiveVault(request.vaultId);
  }

  return NextResponse.json({ request: updated ?? request, entries: thread.entries });
}
