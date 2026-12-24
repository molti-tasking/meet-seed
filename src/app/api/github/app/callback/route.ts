import { NextResponse } from "next/server";
import { projectAccess } from "@/lib/access";
import { appBase, getAuthorizeUrl, readState, rememberGithubUser } from "@/lib/githubUser";
import { log } from "@/lib/logger";

// GitHub sends people back here, both after signing in (with a code) and after
// installing the App (with an installation_id, which anyone could make up and is
// therefore ignored). Either way it ends at the choice of repository, which
// lists what GitHub says this person can write to.
export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const base = appBase(req);
  const to = (path: string) => NextResponse.redirect(new URL(path, base));

  const rawState = query.get("state");
  // Changing the App's access directly on GitHub leads here without a state.
  if (!rawState) return to("/");
  const state = readState(rawState);
  if (!state) {
    return NextResponse.json(
      { error: "This link has expired. Start again on the project page." },
      { status: 400 }
    );
  }
  const access = await projectAccess(state.project, "developer");
  if (access.denied) return access.denied;
  if (access.user.id !== state.user) {
    return NextResponse.json({ error: "Another person started this" }, { status: 403 });
  }

  const project = `/projects/${access.project.id}`;
  if (query.get("error")) return to(project); // declined on GitHub
  const code = query.get("code");
  if (!code) return NextResponse.redirect(getAuthorizeUrl(rawState, base));
  try {
    await rememberGithubUser(code, base);
  } catch (err) {
    log.warn("github/app/callback: sign-in failed", { projectId: access.project.id, err });
    return NextResponse.json(
      { error: "GitHub did not confirm the sign-in. Start again on the project page." },
      { status: 502 }
    );
  }
  return to(`${project}/repository`);
}
