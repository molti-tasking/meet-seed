import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { parseRepoUrl, sameRepo } from "@/lib/github";
import { isGithubAppConfigured } from "@/lib/githubApp";
import { isGithubSignInConfigured } from "@/lib/githubUser";

/**
 * How the server may reach a meeting's repository: through the connection of
 * its project, and only while the project still works on that repository. The
 * connection was confirmed for one repository, not for any name someone typed.
 * `repo` narrows it to the repository of an earlier agent run.
 */
export async function repositoryAccess(
  meeting: { projectId: string | null; githubRepoUrl: string | null },
  repo?: string
): Promise<{ repo: string; installationId: string | null } | { error: string }> {
  const [project] = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.id, meeting.projectId ?? ""))
    .limit(1);
  const current = project?.githubRepoUrl;
  if (!current || !parseRepoUrl(current)) return { error: "The project has no repository" };
  const wanted = repo ?? meeting.githubRepoUrl ?? current;
  if (!sameRepo(wanted, current)) {
    return { error: `This meeting worked on ${wanted}, but the project now works on ${current}` };
  }
  // Without a GitHub App the server's own token is used, which suits a
  // deployment for one team. With one, that token would reach repositories the
  // person asking has no right to.
  if (isGithubAppConfigured() && !project.githubInstallationId) {
    return {
      error: isGithubSignInConfigured()
        ? "Connect the repository to GitHub on the project page first"
        : "GitHub cannot be connected yet: set GITHUB_APP_CLIENT_ID and GITHUB_APP_CLIENT_SECRET on the server",
    };
  }
  return { repo: current, installationId: project.githubInstallationId };
}
