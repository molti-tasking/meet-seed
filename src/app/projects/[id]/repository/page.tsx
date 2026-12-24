import Link from "next/link";
import { ChooseRepository } from "@/components/ChooseRepository";
import { Notice, SignInFirst } from "@/components/SignInFirst";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { getUser, projectAccess } from "@/lib/access";
import { writableRepos, type WritableRepo } from "@/lib/githubUser";
import { log } from "@/lib/logger";

// Reached from GitHub's sign-in: the repositories GitHub lists for this person.
export default async function RepositoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await getUser())) return <SignInFirst next={`/projects/${id}`} />;
  const access = await projectAccess(id, "developer");
  if (access.denied) {
    return (
      <Notice title="Project not found">
        <p className="text-muted-foreground">
          It does not exist, or you are not a developer in it.
        </p>
      </Notice>
    );
  }
  const { project } = access;
  const connect = `/api/github/app/connect?projectId=${project.id}`;

  let repos: WritableRepo[] | null = null;
  let failed = false;
  try {
    repos = await writableRepos();
  } catch (err) {
    log.warn("projects/repository: GitHub list failed", { projectId: project.id, err });
    failed = true;
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 pb-20 pt-10">
        <h1 className="font-heading break-words text-2xl font-semibold tracking-tight">
          Repository for {project.name}
        </h1>
        {!repos ? (
          <>
            <p className="mt-3 text-muted-foreground">
              {failed
                ? "GitHub could not be asked for your repositories."
                : "Sign in to GitHub to see your repositories."}
            </p>
            <Button asChild className="mt-5">
              <a href={connect}>{failed ? "Try again" : "Continue to GitHub"}</a>
            </Button>
          </>
        ) : (
          <>
            <p className="mt-3 text-muted-foreground">
              {repos.length > 0
                ? "Developers in this project will be able to have specifications and code written there."
                : "Meet has no access to any repository you can write to yet."}
            </p>
            {repos.length > 0 && (
              <ChooseRepository projectId={project.id} repos={repos.map((r) => r.fullName)} />
            )}
            <p className="mt-6 text-sm">
              {repos.length > 0 ? "Missing one? " : ""}
              <a href={`${connect}&install`} className="font-medium text-primary hover:underline">
                Give Meet access on GitHub
              </a>
            </p>
          </>
        )}
        <p className="mt-8 text-sm">
          <Link href={`/projects/${project.id}`} className="text-muted-foreground hover:underline">
            Back to the project
          </Link>
        </p>
      </main>
    </div>
  );
}
