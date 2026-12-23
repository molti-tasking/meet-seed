import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db, schema } from "@/lib/db";

// The signed-in user (or null) for server components and route handlers.
export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}

// Server-side gate for owner-only actions (starting agents, merging, writing
// the protocol). A meeting created by a signed-in user is controlled by that
// user alone; meetings without an owner (legacy / anonymous) stay open as
// before. Returns an error message when the caller may not proceed.
export async function ownerGuard(meeting: {
  ownerId: string | null;
}): Promise<string | null> {
  if (!meeting.ownerId) return null;
  const user = await getCurrentUser();
  if (user?.id === meeting.ownerId) return null;
  return "Only the meeting owner can do this";
}

// Same gate, looked up by meeting id (for routes that don't load the meeting).
export async function ownerGuardById(meetingId: string): Promise<string | null> {
  const [meeting] = await db
    .select({ ownerId: schema.meetings.ownerId })
    .from(schema.meetings)
    .where(eq(schema.meetings.id, meetingId))
    .limit(1);
  return meeting ? ownerGuard(meeting) : null;
}
