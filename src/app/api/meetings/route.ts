import { NextResponse } from "next/server";
import { projectAccess, requireUser } from "@/lib/access";
import { db, schema } from "@/lib/db";
import { createProject } from "@/lib/projects";

// Turn a free-text title into a URL-safe room slug. The suffix is what keeps a
// room from being guessed, since the link is all a guest needs.
function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  return base ? `${base}-${suffix}` : suffix;
}

// Start a meeting in a project: { title, projectId }, or { title, projectName }
// to create the project in the same step.
export async function POST(req: Request) {
  const signedIn = await requireUser();
  if (signedIn.denied) return signedIn.denied;

  const body = await req.json().catch(() => ({}));
  const title = (body.title ?? "").toString().trim() || "Untitled meeting";
  const projectName = (body.projectName ?? "").toString().trim().slice(0, 100);

  let project: { id: string; githubRepoUrl: string | null };
  if (typeof body.projectId === "string" && body.projectId) {
    const access = await projectAccess(body.projectId, "developer");
    if (access.denied) return access.denied;
    project = access.project;
  } else if (projectName) {
    project = await createProject(signedIn.user, projectName);
  } else {
    return NextResponse.json({ error: "Choose or name a project" }, { status: 400 });
  }

  const [meeting] = await db
    .insert(schema.meetings)
    .values({
      title,
      roomName: slugify(title),
      projectId: project.id,
      githubRepoUrl: project.githubRepoUrl,
      ownerId: signedIn.user.id,
    })
    .returning({ id: schema.meetings.id, roomName: schema.meetings.roomName });

  return NextResponse.json({ meeting }, { status: 201 });
}
