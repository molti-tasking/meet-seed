import { NextResponse } from "next/server";
import { projectAccess } from "@/lib/access";
import { changeMember } from "@/lib/projects";
import { isMemberRole } from "@/lib/roles";

type Params = { params: Promise<{ id: string; userId: string }> };

const lastOwner = () =>
  NextResponse.json(
    { error: "The project needs an owner. Make someone else owner first." },
    { status: 409 }
  );

export async function PATCH(req: Request, { params }: Params) {
  const { id, userId } = await params;
  const access = await projectAccess(id, "owner");
  if (access.denied) return access.denied;
  const { role } = await req.json().catch(() => ({}));
  if (!isMemberRole(role)) {
    return NextResponse.json({ error: "Unknown role" }, { status: 400 });
  }
  return (await changeMember(id, userId, role)) ? NextResponse.json({ ok: true }) : lastOwner();
}

// Remove a member. Everyone may leave; removing others is for owners.
export async function DELETE(_req: Request, { params }: Params) {
  const { id, userId } = await params;
  const access = await projectAccess(id, "client");
  if (access.denied) return access.denied;
  if (access.user.id !== userId && access.role !== "owner") {
    return NextResponse.json({ error: "Only owners can remove others" }, { status: 403 });
  }
  return (await changeMember(id, userId, null)) ? NextResponse.json({ ok: true }) : lastOwner();
}
