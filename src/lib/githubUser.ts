import "server-only";
import { cookies } from "next/headers";
import { Octokit } from "@octokit/rest";
import { seal, sign, unseal, verify } from "@/lib/signed";

// Which repositories a person may connect. GitHub is asked as that person, so
// nobody can connect an installation or a repository that is not theirs to use.
// The person's token stays encrypted in their own browser for a few minutes and
// is never stored on the server.

const CLIENT_ID = process.env.GITHUB_APP_CLIENT_ID;
const CLIENT_SECRET = process.env.GITHUB_APP_CLIENT_SECRET;
const COOKIE = "meet_github";
const MINUTES = 10;

export function isGithubSignInConfigured(): boolean {
  return Boolean(CLIENT_ID && CLIENT_SECRET);
}

// Behind a reverse proxy the request's origin can be the internal host.
export function appBase(req: Request): string {
  return process.env.APP_URL || new URL(req.url).origin;
}

// Carried through GitHub and back: for which project, and who started it.
type State = { project: string; user: string };
export const signState = (s: State) => sign("github-state", s, 60 * 60);
export const readState = (raw: string | null) => verify<State>("github-state", raw);

const callback = (base: string) => new URL("/api/github/app/callback", base).toString();

export function getAuthorizeUrl(state: string, base: string): string {
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", CLIENT_ID ?? "");
  url.searchParams.set("redirect_uri", callback(base));
  url.searchParams.set("state", state);
  return url.toString();
}

/** Trade the code GitHub sent for the person's token and keep it with them. */
export async function rememberGithubUser(code: string, base: string): Promise<void> {
  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      code,
      redirect_uri: callback(base),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    error_description?: string;
  };
  if (!data.access_token) throw new Error(data.error_description ?? "GitHub refused the sign-in");
  (await cookies()).set(COOKIE, seal("github", { token: data.access_token }, MINUTES * 60), {
    httpOnly: true,
    sameSite: "lax",
    secure: base.startsWith("https"),
    path: "/",
    maxAge: MINUTES * 60,
  });
}

export async function forgetGithubUser(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export type WritableRepo = { fullName: string; installationId: string };

/**
 * The repositories the person can write to and has given the App access to; null
 * when they have not signed in to GitHub in the last minutes.
 */
export async function writableRepos(): Promise<WritableRepo[] | null> {
  const saved = unseal<{ token: string }>("github", (await cookies()).get(COOKIE)?.value);
  if (!saved) return null;
  const octokit = new Octokit({ auth: saved.token });
  const installations = await octokit.paginate(
    octokit.apps.listInstallationsForAuthenticatedUser,
    { per_page: 100 }
  );
  const lists = await Promise.all(
    installations.map(async ({ id }) => {
      const repos = await octokit.paginate(
        octokit.apps.listInstallationReposForAuthenticatedUser,
        { installation_id: id, per_page: 100 }
      );
      return repos
        .filter((r) => r.permissions?.push && !r.archived)
        .map((r) => ({ fullName: r.full_name, installationId: String(id) }));
    })
  );
  return lists.flat().sort((a, b) => a.fullName.localeCompare(b.fullName));
}
