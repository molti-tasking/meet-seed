import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { projectAccess } from "@/lib/access";
import { db, schema } from "@/lib/db";
import { repoSlug, sameRepo } from "@/lib/github";
import { forgetGithubUser, writableRepos } from "@/lib/githubUser";

// Set the project's repository:
//   { repo, connect: true }  one the person can write to, confirmed by GitHub now
//   { repo }                 any name, for reference; agents cannot reach it
//   { repo: "" }             none
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await projectAccess((await params).id, "developer");
  if (access.denied) return access.denied;
  const body = await req.json().catch(() => ({}));
  const raw = (body.repo ?? "").toString().trim();
  const repo = raw ? repoSlug(raw) : null;
  if (raw && !repo) {
    return NextResponse.json({ error: "Write it as owner/repo" }, { status: 400 });
  }

  let installationId: string | null = null;
  if (repo && body.connect === true) {
    let repos;
    try {
      repos = await writableRepos();
    } catch {
      return NextResponse.json({ error: "GitHub could not be asked. Try again." }, { status: 502 });
    }
    if (!repos) {
      return NextResponse.json({ error: "Sign in to GitHub again" }, { status: 401 });
    }
    const match = repos.find((r) => sameRepo(r.fullName, repo));
    if (!match) {
      return NextResponse.json(
        { error: "GitHub does not list this repository for you" },
        { status: 403 }
      );
    }
    installationId = match.installationId;
    await forgetGithubUser();
  }

  await db
    .update(schema.projects)
    .set({ githubRepoUrl: repo, githubInstallationId: installationId })
    .where(eq(schema.projects.id, access.project.id));
  return NextResponse.json({ ok: true });
}
