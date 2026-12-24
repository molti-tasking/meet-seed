import "server-only";
import { Octokit } from "@octokit/rest";
import { parseRepoUrl } from "@/lib/github";
import { isGithubAppConfigured, mintInstallationToken } from "@/lib/githubApp";
import { log } from "@/lib/logger";
import { capabilityOf, parseSpec, type Feature } from "@/lib/openspec";

// What a product does today, read from its repository. GitHub is the source of
// truth; nothing is stored here.

export type Features =
  | { features: Feature[]; repo: string }
  | { missing: "repository" | "access" | "specs" | "github"; repo: string | null };

const MAX_SPECS = 100;
const FRESH_MS = 60_000;
const cache = new Map<string, { until: number; result: Promise<Features> }>();

type Project = { githubRepoUrl: string | null; githubInstallationId: string | null };

/** Kept for a minute, so a room full of people asks GitHub once. */
export function projectFeatures(project: Project): Promise<Features> {
  // Part of the key, so what a connection may see never reaches a project without it.
  const key = `${project.githubInstallationId ?? ""} ${project.githubRepoUrl ?? ""}`;
  const now = Date.now();
  for (const [k, v] of cache) if (v.until < now) cache.delete(k);
  const known = cache.get(key);
  if (known) return known.result;
  const result = read(project);
  cache.set(key, { until: now + FRESH_MS, result });
  // A failure may be over in a moment: ask again next time.
  void result.then((r) => "missing" in r && cache.delete(key));
  return result;
}

async function read({ githubRepoUrl, githubInstallationId }: Project): Promise<Features> {
  const target = githubRepoUrl ? parseRepoUrl(githubRepoUrl) : null;
  if (!target) return { missing: "repository", repo: null };
  const repo = `${target.owner}/${target.repo}`;
  try {
    // Without a connection only public repositories can be read. The server's own
    // token is for deployments without a GitHub App (see repositoryAccess).
    const auth = githubInstallationId
      ? await mintInstallationToken(githubInstallationId, target.repo)
      : isGithubAppConfigured()
        ? undefined
        : process.env.GITHUB_PAT || process.env.GITHUB_TOKEN;
    const octokit = new Octokit({ auth });
    const { data: tree } = await octokit.git.getTree({ ...target, tree_sha: "HEAD", recursive: "1" });
    const specs = tree.tree
      .flatMap((f) => {
        const id = f.type === "blob" && f.path ? capabilityOf(f.path) : null;
        return id && f.sha ? [{ id, path: f.path!, sha: f.sha }] : [];
      })
      .slice(0, MAX_SPECS);
    if (specs.length === 0) return { missing: "specs", repo };

    const features = await Promise.all(
      specs.map(async ({ id, path, sha }) => {
        if (auth) {
          const { data } = await octokit.git.getBlob({ ...target, file_sha: sha });
          return parseSpec(id, Buffer.from(data.content, "base64").toString("utf8"));
        }
        // GitHub allows few anonymous API calls an hour; this address has no such limit.
        const res = await fetch(
          `https://raw.githubusercontent.com/${repo}/${tree.sha}/${path
            .split("/")
            .map(encodeURIComponent)
            .join("/")}`
        );
        if (!res.ok) throw new Error(`raw.githubusercontent.com answered ${res.status}`);
        return parseSpec(id, await res.text());
      })
    );
    return { features: features.sort((a, b) => a.title.localeCompare(b.title)), repo };
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status === 409) return { missing: "specs", repo }; // an empty repository
    if (status === 404) return { missing: "access", repo };
    log.warn("features: could not read the repository", { repo, err });
    return { missing: "github", repo };
  }
}
