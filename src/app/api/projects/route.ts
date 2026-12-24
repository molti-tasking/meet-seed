import { NextResponse } from "next/server";
import { requireUser } from "@/lib/access";
import { createProject } from "@/lib/projects";

export async function POST(req: Request) {
  const signedIn = await requireUser();
  if (signedIn.denied) return signedIn.denied;
  const body = await req.json().catch(() => ({}));
  const name = (body.name ?? "").toString().trim().slice(0, 100);
  if (!name) return NextResponse.json({ error: "A project needs a name" }, { status: 400 });
  const project = await createProject(signedIn.user, name);
  return NextResponse.json({ project: { id: project.id } }, { status: 201 });
}
