import { Octokit } from "@octokit/rest";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { parseRepoUrl } from "@/lib/github";
import { mintInstallationToken } from "@/lib/githubApp";
import { repositoryAccess } from "@/lib/repository";

type Run = typeof schema.codeChangeRequests.$inferSelect;

// GitHub access to the repository of a run, with the project's App installation
// or else the global token. Throws with a readable reason when there is none.
async function pullRequestOf(run: Run) {
  const parsed = parseRepoUrl(run.repoUrl);
  if (!parsed || !run.prNumber) throw new Error("This run has no pull request");
  const [meeting] = await db
    .select()
    .from(schema.meetings)
    .where(eq(schema.meetings.id, run.meetingId))
    .limit(1);
  if (!meeting) throw new Error("Meeting not found");
  const access = await repositoryAccess(meeting, run.repoUrl);
  if ("error" in access) throw new Error(access.error);
  const token = access.installationId
    ? await mintInstallationToken(access.installationId, parsed.repo)
    : process.env.GITHUB_PAT || process.env.GITHUB_TOKEN;
  if (!token) throw new Error("No access to GitHub is configured");
  return {
    octokit: new Octokit({ auth: token }),
    pull: { owner: parsed.owner, repo: parsed.repo, pull_number: run.prNumber },
  };
}

export async function mergePullRequest(run: Run): Promise<void> {
  const { octokit, pull } = await pullRequestOf(run);
  await octokit.pulls.merge({ ...pull, merge_method: "squash" });
}

const CHECK_EVERY_MS = 60_000;
const checkedAt = new Map<string, number>();

// Whether the pull request was merged or closed on GitHub itself. At most one
// look a minute per run; null when it was not looked at or could not be read.
export async function pullRequestState(run: Run): Promise<"open" | "merged" | "closed" | null> {
  if (Date.now() - (checkedAt.get(run.id) ?? 0) < CHECK_EVERY_MS) return null;
  checkedAt.set(run.id, Date.now());
  try {
    const { octokit, pull } = await pullRequestOf(run);
    const { data } = await octokit.pulls.get(pull);
    return data.merged ? "merged" : data.state === "closed" ? "closed" : "open";
  } catch {
    return null;
  }
}
