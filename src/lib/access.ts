import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq, or } from "drizzle-orm";
import { auth } from "@/auth";
import { db, schema } from "@/lib/db";
import { allows, type MemberRole, type Role } from "@/lib/roles";
import { sign, verify } from "@/lib/signed";

// The one place that decides who may do what. Every route calls one of
// requireUser / projectAccess / meetingAccess and returns `denied` if it is set;
// access.test.ts fails for a route that does not.

export type User = { id: string; email: string; name: string | null };
type Project = typeof schema.projects.$inferSelect;
type Meeting = typeof schema.meetings.$inferSelect;
type Denied = { denied: NextResponse };

const deny = (error: string, status: number): Denied => ({
  denied: NextResponse.json({ error }, { status }),
});

export async function getUser(): Promise<User | null> {
  const user = (await auth())?.user;
  if (!user?.id || !user.email) return null;
  return { id: user.id, email: user.email.toLowerCase(), name: user.name ?? null };
}

export async function requireUser(): Promise<Denied | { denied?: undefined; user: User }> {
  const user = await getUser();
  return user ? { user } : deny("Sign in first", 401);
}

async function memberRole(projectId: string, userId: string): Promise<MemberRole | null> {
  const [m] = await db
    .select({ role: schema.projectMembers.role })
    .from(schema.projectMembers)
    .where(
      and(
        eq(schema.projectMembers.projectId, projectId),
        eq(schema.projectMembers.userId, userId)
      )
    )
    .limit(1);
  return m?.role ?? null;
}

/** The project and the caller's role in it. A stranger learns nothing about it. */
export async function projectAccess(
  id: string,
  need: MemberRole
): Promise<Denied | { denied?: undefined; project: Project; role: MemberRole; user: User }> {
  const user = await getUser();
  if (!user) return deny("Sign in first", 401);
  const role = await memberRole(id, user.id);
  if (!role) return deny("This project does not exist or is not shared with you", 404);
  if (!allows(role, need)) return deny(`Only ${plural(need)} of the project can do this`, 403);
  const [project] = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.id, id))
    .limit(1);
  if (!project) return deny("This project does not exist or is not shared with you", 404);
  return { project, role, user };
}

// --- Guest pass -----------------------------------------------------------

export type Pass = { meeting: string; identity: string; name: string };
const PASS_SECONDS = 12 * 60 * 60;
const passCookie = (meetingId: string) => `meet_pass_${meetingId}`;

/** Given to everyone who joins a call. Says under which name they speak. */
export async function givePass(pass: Pass): Promise<void> {
  (await cookies()).set(passCookie(pass.meeting), sign("pass", pass, PASS_SECONDS), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !!process.env.APP_URL?.startsWith("https"),
    path: "/",
    maxAge: PASS_SECONDS,
  });
}

async function readPass(meetingId: string): Promise<Pass | null> {
  const pass = verify<Pass>("pass", (await cookies()).get(passCookie(meetingId))?.value);
  return pass?.meeting === meetingId ? pass : null;
}

// --- Meetings -------------------------------------------------------------

/** What the caller is in this meeting, or null for a stranger. */
export async function meetingRole(meeting: Pick<Meeting, "id" | "projectId">) {
  const [user, pass] = await Promise.all([getUser(), readPass(meeting.id)]);
  const member = user && meeting.projectId ? await memberRole(meeting.projectId, user.id) : null;
  // Meetings without a project can be read by link and no longer changed.
  const role: Role | null = !meeting.projectId ? "reader" : (member ?? (pass ? "guest" : null));
  return { user, pass, role };
}

/** `idOrRoom` is the meeting's id or its room name. */
export async function meetingAccess(
  idOrRoom: string,
  need: Role
): Promise<
  Denied | { denied?: undefined; meeting: Meeting; role: Role; user: User | null; pass: Pass | null }
> {
  const [meeting] = await db
    .select()
    .from(schema.meetings)
    .where(or(eq(schema.meetings.id, idOrRoom), eq(schema.meetings.roomName, idOrRoom)))
    .limit(1);
  if (!meeting) return deny("Meeting not found", 404);
  const { user, pass, role } = await meetingRole(meeting);
  if (!role) return deny("Join the meeting or sign in first", 401);
  if (!allows(role, need)) {
    return deny(
      role === "reader"
        ? "This meeting belongs to no project and can only be read"
        : `Only ${plural(need)} of the project can do this`,
      403
    );
  }
  return { meeting, role, user, pass };
}

function plural(need: Role): string {
  return need === "owner" ? "owners" : need === "developer" ? "developers" : "members";
}
