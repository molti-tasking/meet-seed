import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { projectAccess } from "@/lib/access";
import { db, schema } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const access = await projectAccess((await params).id, "developer");
  if (access.denied) return access.denied;
  const body = await req.json().catch(() => ({}));
  const name = (body.name ?? "").toString().trim().slice(0, 100);
  if (!name) return NextResponse.json({ error: "A project needs a name" }, { status: 400 });
  await db.update(schema.projects).set({ name }).where(eq(schema.projects.id, access.project.id));
  return NextResponse.json({ ok: true });
}

// Deletes the project with all its meetings. Nothing happens on GitHub.
export async function DELETE(_req: Request, { params }: Params) {
  const access = await projectAccess((await params).id, "owner");
  if (access.denied) return access.denied;
  await db.delete(schema.projects).where(eq(schema.projects.id, access.project.id));
  return NextResponse.json({ ok: true });
}
