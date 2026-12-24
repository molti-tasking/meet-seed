import { NextResponse } from "next/server";
import { and, count, eq } from "drizzle-orm";
import { projectAccess } from "@/lib/access";
import { db, schema } from "@/lib/db";
import { sendInvitation } from "@/lib/email";
import { appBase } from "@/lib/githubUser";
import { log } from "@/lib/logger";

const { projectInvites, projectMembers, users } = schema;
type Params = { params: Promise<{ id: string }> };

// So that nobody can use the server to write to large numbers of people.
const MAX_OPEN_INVITES = 30;

// Invite someone as developer or client. A person with an account is a member at
// once; anyone else becomes one when they first sign in with this address.
export async function POST(req: Request, { params }: Params) {
  const access = await projectAccess((await params).id, "developer");
  if (access.denied) return access.denied;
  const { project, user } = access;
  const body = await req.json().catch(() => ({}));
  const email = (body.email ?? "").toString().trim().toLowerCase();
  const role = body.role === "developer" ? "developer" : body.role === "client" ? "client" : null;
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email) || !role) {
    return NextResponse.json({ error: "Enter an email address and a role" }, { status: 400 });
  }

  const [account] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  const [open] = await db
    .select({ n: count() })
    .from(projectInvites)
    .where(eq(projectInvites.projectId, project.id));
  if (open.n >= MAX_OPEN_INVITES) {
    return NextResponse.json({ error: "Too many open invitations" }, { status: 400 });
  }

  // A role that someone already has is not changed by an invitation.
  const added = account
    ? await db
        .insert(projectMembers)
        .values({ projectId: project.id, userId: account.id, role })
        .onConflictDoNothing()
        .returning()
    : await db
        .insert(projectInvites)
        .values({ projectId: project.id, email, role })
        .onConflictDoNothing()
        .returning();
  if (added.length === 0) {
    return NextResponse.json({ error: `${email} is already invited or a member` }, { status: 409 });
  }

  let sent = true;
  try {
    await sendInvitation(email, {
      project: project.name,
      from: user.name ?? user.email,
      role,
      url: new URL(`/projects/${project.id}`, appBase(req)).toString(),
    });
  } catch (err) {
    log.warn("invites: email not sent", { projectId: project.id, err });
    sent = false;
  }
  return NextResponse.json({ ok: true, sent }, { status: 201 });
}

export async function DELETE(req: Request, { params }: Params) {
  const access = await projectAccess((await params).id, "developer");
  if (access.denied) return access.denied;
  const body = await req.json().catch(() => ({}));
  await db
    .delete(projectInvites)
    .where(
      and(
        eq(projectInvites.projectId, access.project.id),
        eq(projectInvites.email, (body.email ?? "").toString().toLowerCase())
      )
    );
  return NextResponse.json({ ok: true });
}
