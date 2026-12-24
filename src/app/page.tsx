import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { StartMeeting } from "@/components/StartMeeting";
import { Button } from "@/components/ui/button";
import { getUser } from "@/lib/access";
import { listProjects } from "@/lib/projects";
import { ROLE_LABEL, allows } from "@/lib/roles";

// Everything a first-time visitor might ask, kept out of the way of the form.
const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: "How does a meeting work?",
    a: (
      <>
        You start a video call and invite your client with a link. A live
        transcript runs alongside. During the call you turn what was agreed into
        a specification on a new branch of your repository. Afterwards the
        protocol lists who took part, what was decided and what is still open,
        with links to the branches.
      </>
    ),
  },
  {
    q: "What ends up in my repository?",
    a: (
      <>
        One branch per topic, holding the proposal, the requirements with
        acceptance scenarios, and the task list. Your client reviews that. Code
        is written afterwards, from the spec alone.
        <pre className="mt-3 overflow-x-auto rounded-lg border bg-card p-3 font-mono text-[13px] leading-6 text-card-foreground">
{`spec/weekly-with-acme
└─ openspec/changes/voucher-field
   ├─ proposal.md
   ├─ tasks.md
   └─ specs/checkout/spec.md`}
        </pre>
      </>
    ),
  },
  {
    q: "Does my client need an account?",
    a: (
      <>
        No. Anyone with the meeting link joins by entering a name, from a laptop
        or a phone. Guests see the video, the transcript, the action items and
        the protocol.
      </>
    ),
  },
  {
    q: "What is a project?",
    a: (
      <>
        The place for one product: its repository, its people and all its
        meetings with their protocols. Everyone you invite to a project sees all
        of it. Someone who only joins a meeting by link sees that meeting.
      </>
    ),
  },
  {
    q: "Who controls the AI during the meeting?",
    a: (
      <>
        The owners and developers of the project. Clients and guests cannot
        start a specification, change the repository or merge anything.
      </>
    ),
  },
  {
    q: "How do I connect a repository?",
    a: (
      <>
        On the project page. You sign in to GitHub and choose one of the
        repositories you can write to.{" "}
        <Link href="/help/github" className="font-medium text-primary hover:underline">
          GitHub setup guide
        </Link>
      </>
    ),
  },
];

export default async function Home() {
  const user = await getUser();
  const projects = user ? await listProjects(user) : [];

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-5xl px-5 pb-20 pt-10 sm:pt-16">
        <div className="grid items-start gap-x-16 gap-y-8 md:grid-cols-[1fr_22rem]">
          <div>
            <h1 className="font-heading max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-[2.6rem]">
              A new era of building software
            </h1>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted-foreground">
              Human-centered meetings with an AI-native integration into your
              coding infrastructure.
            </p>
          </div>

          {/* The one thing to do here. First on phones, right-hand column on desktop. */}
          <div className="self-start rounded-xl border bg-card p-5">
            <h2 className="font-heading mb-4 text-lg font-semibold">Start a meeting</h2>
            {user ? (
              <StartMeeting projects={projects.filter((p) => allows(p.role, "developer"))} />
            ) : (
              <>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Sign in with your email address to start one. Guests you invite
                  join by link and need no account.
                </p>
                <Button asChild className="mt-5 w-full">
                  <Link href="/login">Sign in</Link>
                </Button>
              </>
            )}
          </div>
        </div>

        {user && (
          <section className="mt-14 border-t pt-10">
            <h2 className="font-heading text-lg font-semibold">Your projects</h2>
            {projects.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                None yet. Your first meeting creates one.
              </p>
            ) : (
              <ul className="mt-3 divide-y rounded-xl border">
                {projects.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/projects/${p.id}`}
                      className="flex items-center justify-between gap-4 px-4 py-3 text-sm hover:bg-accent"
                    >
                      <span className="min-w-0 truncate font-medium">{p.name}</span>
                      <span className="shrink-0 text-muted-foreground">
                        {p.role === "client" && `${ROLE_LABEL.client}, `}
                        {p.meetings === 1 ? "1 meeting" : `${p.meetings} meetings`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        <section className="mt-14 border-t pt-10">
          <h2 className="font-heading text-lg font-semibold">Questions</h2>
          <div className="mt-3 divide-y rounded-xl border">
            {FAQ.map((item) => (
              <details key={item.q} className="group px-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="max-w-2xl pb-4 text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
