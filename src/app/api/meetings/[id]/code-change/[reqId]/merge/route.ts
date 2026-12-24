import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { meetingAccess } from "@/lib/access";
import { mergePullRequest } from "@/lib/pullRequests";

// Merge the pull request a coding agent opened. Done server-side via the GitHub
// API (not the agent), so a human stays in control of the merge.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string; reqId: string }> }
) {
  const { id: meetingId, reqId } = await params;
  const access = await meetingAccess(meetingId, "developer");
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
  if (request.status !== "needs_review" || !request.prNumber) {
    return NextResponse.json(
      { error: "No open pull request to merge for this request" },
      { status: 400 }
    );
  }

  try {
    await mergePullRequest(request);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Merge failed" },
      { status: 502 }
    );
  }

  const [updated] = await db
    .update(schema.codeChangeRequests)
    .set({ status: "merged" })
    .where(eq(schema.codeChangeRequests.id, reqId))
    .returning();

  return NextResponse.json({ request: updated });
}
