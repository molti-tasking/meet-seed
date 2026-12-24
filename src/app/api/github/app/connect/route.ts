import { NextResponse } from "next/server";
import { projectAccess } from "@/lib/access";
import { getInstallUrl, isGithubAppConfigured } from "@/lib/githubApp";
import { appBase, getAuthorizeUrl, isGithubSignInConfigured, signState } from "@/lib/githubUser";

// Send someone to GitHub to choose a repository for their project: first to say
// who they are, or with `install` to give the App access to more repositories.
export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const access = await projectAccess(query.get("projectId") ?? "", "developer");
  if (access.denied) return access.denied;
  if (!isGithubAppConfigured() || !isGithubSignInConfigured()) {
    return NextResponse.json(
      { error: "Connecting GitHub is not set up on this server" },
      { status: 503 }
    );
  }
  const state = signState({ project: access.project.id, user: access.user.id });
  return NextResponse.redirect(
    query.has("install") ? getInstallUrl(state) : getAuthorizeUrl(state, appBase(req))
  );
}
