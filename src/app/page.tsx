"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthControl } from "@/components/AuthControl";

type Meeting = {
  id: string;
  title: string;
  roomName: string;
  createdAt: string;
};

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
    q: "Who controls the AI during the meeting?",
    a: (
      <>
        Only the person who started the meeting. Guests cannot start a
        specification, change the repository or merge anything.
      </>
    ),
  },
  {
    q: "How do I connect a repository?",
    a: (
      <>
        Enter <code className="font-mono text-[13px]">owner/repo</code> when you
        start the meeting, or connect it inside the meeting through the GitHub
        App.{" "}
        <Link href="/help/github" className="font-medium text-primary hover:underline">
          GitHub setup guide
        </Link>
      </>
    ),
  },
];

export default function Home() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [meetings, setMeetings] = useState<Meeting[] | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/meetings")
      .then((r) => r.json())
      .then((d) => setMeetings(d.meetings ?? []))
      .catch(() => setMeetings([]));
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => setSignedIn(Boolean(d?.user)))
      .catch(() => setSignedIn(false));
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          githubRepoUrl: repoUrl.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "The meeting could not be created. Try again.");
        return;
      }
      // Mark this browser as the meeting owner (used when nobody is signed in).
      try {
        localStorage.setItem(`owner:${data.meeting.id}`, "1");
      } catch {
        /* no localStorage */
      }
      router.push(`/meeting/${data.meeting.roomName}`);
    } catch {
      setError("The meeting could not be created. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3">
          <Link href="/" className="font-heading text-base font-semibold tracking-tight">
            Meet <span className="font-normal text-muted-foreground">by seedlabs</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/help/github" className="hidden text-muted-foreground hover:text-foreground sm:inline">
              GitHub setup
            </Link>
            <Link href="/dashboard" className="hidden text-muted-foreground hover:text-foreground sm:inline">
              Usage
            </Link>
            <AuthControl />
          </nav>
        </div>
      </header>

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
          <form
            onSubmit={create}
            className="self-start rounded-xl border bg-card p-5"
          >
            <h2 className="font-heading text-lg font-semibold">Start a meeting</h2>
            <label htmlFor="title" className="mt-4 block text-sm font-medium">
              Title
            </label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Weekly with Acme"
              required
              className="mt-1.5 bg-background"
            />
            <label htmlFor="repo" className="mt-4 block text-sm font-medium">
              Repository <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="repo"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="owner/repo"
              className="mt-1.5 bg-background"
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              You can also connect it later, inside the meeting.
            </p>
            <Button type="submit" disabled={busy} className="mt-5 w-full gap-2">
              {busy && <Loader2 className="size-4 animate-spin" />}
              {busy ? "Starting…" : "Start meeting"}
            </Button>
            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
            {signedIn === false && (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                <Link href="/login" className="font-medium text-primary hover:underline">
                  Sign in
                </Link>{" "}
                first to keep the meeting under your account. Without it, only
                this browser counts as the owner.
              </p>
            )}
          </form>
        </div>

        <section className="mt-14 border-t pt-10">
          <h2 className="font-heading text-lg font-semibold">Your meetings</h2>
          {meetings === null ? null : meetings.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              No meetings yet. Start one above and it will be listed here.
            </p>
          ) : (
            <ul className="mt-3 divide-y rounded-xl border">
              {meetings.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/meeting/${m.roomName}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 text-sm hover:bg-accent"
                  >
                    <span className="min-w-0 truncate font-medium">{m.title}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {new Date(m.createdAt).toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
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
