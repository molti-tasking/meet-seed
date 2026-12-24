import Link from "next/link";
import { CurrentFeatures } from "@/components/CurrentFeatures";
import { ProjectPeople } from "@/components/ProjectPeople";
import { ProjectRepository } from "@/components/ProjectRepository";
import { ProjectSettings } from "@/components/ProjectSettings";
import { Notice, SignInFirst } from "@/components/SignInFirst";
import { SiteHeader } from "@/components/SiteHeader";
import { StartMeeting } from "@/components/StartMeeting";
import { getUser, projectAccess } from "@/lib/access";
import { isGithubAppConfigured } from "@/lib/githubApp";
import { isGithubSignInConfigured } from "@/lib/githubUser";
import { parseStrings } from "@/lib/meeting";
import { projectContents } from "@/lib/projects";
import { allows } from "@/lib/roles";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await getUser())) return <SignInFirst next={`/projects/${id}`} />;
  const access = await projectAccess(id, "client");
  if (access.denied) {
    return (
      <Notice title="Project not found">
        <p className="text-muted-foreground">
          It does not exist or is not shared with the address you signed in with.
        </p>
      </Notice>
    );
  }
  const { project, role, user } = access;
  const { meetings, members, invites } = await projectContents(project.id);
  const canManage = allows(role, "developer");
  const canConnect = isGithubAppConfigured() && isGithubSignInConfigured();
  const usesServerToken =
    !isGithubAppConfigured() && Boolean(process.env.GITHUB_PAT && process.env.VAULT_ID);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-5 pb-20 pt-10">
        <h1 className="font-heading break-words text-3xl font-semibold tracking-tight">
          {project.name}
        </h1>
        <div className="mt-8 grid items-start gap-x-16 gap-y-12 md:grid-cols-[1fr_22rem]">
          <div className="min-w-0 space-y-12">
            <section>
              <h2 className="font-heading text-lg font-semibold">Meetings</h2>
              {meetings.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  {canManage ? "None yet. Start the first one." : "None yet."}
                </p>
              ) : (
                <ul className="mt-3 divide-y rounded-xl border">
                  {meetings.map((m) => {
                    const people = m.participants ? parseStrings(m.participants) : m.speakers;
                    return (
                      <li key={m.id} className="px-4 py-3 text-sm">
                        <div className="flex items-baseline justify-between gap-4">
                          <Link
                            href={`/meeting/${m.roomName}`}
                            className="min-w-0 break-words font-medium hover:underline"
                          >
                            {m.title}
                          </Link>
                          <time
                            dateTime={m.createdAt.toISOString()}
                            className="shrink-0 text-muted-foreground"
                          >
                            {m.createdAt.toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </time>
                        </div>
                        {people.length > 0 && (
                          <p className="mt-0.5 break-words text-muted-foreground">{people.join(", ")}</p>
                        )}
                        {m.protocol && (
                          <details className="mt-1.5">
                            <summary className="cursor-pointer text-primary">Protocol</summary>
                            <pre className="mt-2 whitespace-pre-wrap break-words font-sans leading-relaxed">
                              {m.protocol}
                            </pre>
                          </details>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
            <section>
              <h2 className="font-heading text-lg font-semibold">Features</h2>
              <p className="mb-3 mt-1 text-sm text-muted-foreground">What the product does today.</p>
              <CurrentFeatures key={project.githubRepoUrl} projectId={project.id} />
            </section>
          </div>

          <div className="min-w-0 space-y-10">
            {canManage && (
              <section className="rounded-xl border bg-card p-5">
                <h2 className="font-heading mb-4 text-lg font-semibold">Start a meeting</h2>
                <StartMeeting projects={[{ id: project.id, name: project.name }]} fixed />
              </section>
            )}
            <ProjectRepository
              projectId={project.id}
              repo={project.githubRepoUrl}
              connected={Boolean(project.githubInstallationId)}
              canConnect={canConnect}
              needsSettings={!canConnect && !usesServerToken}
              canManage={canManage}
            />
            <ProjectPeople
              projectId={project.id}
              members={members}
              invites={invites}
              me={user.id}
              role={role}
            />
            {canManage && (
              <ProjectSettings projectId={project.id} name={project.name} isOwner={role === "owner"} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
