import "server-only";
import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { User } from "@/lib/access";
import type { MemberRole } from "@/lib/roles";

const { projects, projectMembers, projectInvites, meetings, meetingProtocols, users } = schema;

/** The projects someone belongs to, most recently used first. */
export async function listProjects(user: User) {
  await adoptMeetings(user);
  const last = sql<Date | null>`max(${meetings.createdAt})`;
  const rows = await db
    .select({
      id: projects.id,
      name: projects.name,
      role: projectMembers.role,
      meetings: count(meetings.id),
      // Read as text: a raw max() skips Drizzle's date mapping.
      lastMeeting: sql<string | null>`to_char(max(${meetings.createdAt}), 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
    })
    .from(projectMembers)
    .innerJoin(projects, eq(projects.id, projectMembers.projectId))
    .leftJoin(meetings, eq(meetings.projectId, projects.id))
    .where(eq(projectMembers.userId, user.id))
    .groupBy(projects.id, projects.name, projects.createdAt, projectMembers.role)
    .orderBy(desc(sql`coalesce(${last}, ${projects.createdAt})`));
  return rows;
}

export type ProjectListItem = Awaited<ReturnType<typeof listProjects>>[number];

export async function createProject(user: User, name: string) {
  return db.transaction(async (tx) => {
    const [project] = await tx.insert(projects).values({ name }).returning();
    await tx
      .insert(projectMembers)
      .values({ projectId: project.id, userId: user.id, role: "owner" });
    return project;
  });
}

/** What the project page lists besides the project itself. */
export async function projectContents(projectId: string) {
  const [meetingRows, members, invites] = await Promise.all([
    db
      .select({
        id: meetings.id,
        title: meetings.title,
        roomName: meetings.roomName,
        createdAt: meetings.createdAt,
        participants: meetingProtocols.participants,
        protocol: meetingProtocols.markdown,
        speakers: sql<string[]>`array(select distinct s."speakerLabel" from "TranscriptSegment" s where s."meetingId" = ${meetings.id} order by 1)`,
      })
      .from(meetings)
      .leftJoin(meetingProtocols, eq(meetingProtocols.meetingId, meetings.id))
      .where(eq(meetings.projectId, projectId))
      .orderBy(desc(meetings.createdAt)),
    db
      .select({
        userId: users.id,
        email: users.email,
        name: users.name,
        role: projectMembers.role,
      })
      .from(projectMembers)
      .innerJoin(users, eq(users.id, projectMembers.userId))
      .where(eq(projectMembers.projectId, projectId))
      .orderBy(asc(projectMembers.createdAt)),
    db
      .select({ email: projectInvites.email, role: projectInvites.role })
      .from(projectInvites)
      .where(eq(projectInvites.projectId, projectId))
      .orderBy(asc(projectInvites.createdAt)),
  ]);
  return { meetings: meetingRows, members, invites };
}

export type ProjectContents = Awaited<ReturnType<typeof projectContents>>;

/** Turn the invitations for an address into memberships. Runs at sign-in. */
export async function acceptInvites(user: { id: string; email: string }): Promise<void> {
  await db.transaction(async (tx) => {
    const accepted = await tx
      .delete(projectInvites)
      .where(eq(projectInvites.email, user.email.toLowerCase()))
      .returning();
    if (accepted.length === 0) return;
    await tx
      .insert(projectMembers)
      .values(accepted.map((i) => ({ projectId: i.projectId, userId: user.id, role: i.role })))
      .onConflictDoNothing();
  });
}

/**
 * Change a member's role, or remove them with `role: null`. False when that
 * would leave the project without an owner.
 */
export async function changeMember(
  projectId: string,
  userId: string,
  role: MemberRole | null
): Promise<boolean> {
  return db.transaction(async (tx) => {
    // Locks the project's owners, so two owners cannot both step down at once.
    const owners = await tx
      .select({ userId: projectMembers.userId })
      .from(projectMembers)
      .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.role, "owner")))
      .for("update");
    if (role !== "owner" && owners.length === 1 && owners[0].userId === userId) return false;
    const member = and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId));
    if (role) await tx.update(projectMembers).set({ role }).where(member);
    else await tx.delete(projectMembers).where(member);
    return true;
  });
}

const EARLIER = "Earlier meetings";

// Old meetings nobody was signed in for belong to nobody. A deployment can name
// the address that receives them.
async function adoptMeetings(user: User): Promise<void> {
  if (!process.env.ADOPT_MEETINGS_EMAIL) return;
  if (process.env.ADOPT_MEETINGS_EMAIL.trim().toLowerCase() !== user.email) return;
  const [one] = await db
    .select({ id: meetings.id })
    .from(meetings)
    .where(isNull(meetings.projectId))
    .limit(1);
  if (!one) return;
  // The migration may have made one already, for their meetings without a repository.
  const project =
    (await db
      .select({ id: projects.id })
      .from(projects)
      .innerJoin(projectMembers, eq(projectMembers.projectId, projects.id))
      .where(
        and(
          eq(projects.name, EARLIER),
          eq(projectMembers.userId, user.id),
          eq(projectMembers.role, "owner")
        )
      )
      .limit(1)
      .then(([p]) => p)) ?? (await createProject(user, EARLIER));
  await db
    .update(meetings)
    .set({ projectId: project.id })
    .where(isNull(meetings.projectId));
}
