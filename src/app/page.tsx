"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthControl } from "@/components/AuthControl";

type Meeting = {
  id: string;
  title: string;
  roomName: string;
  createdAt: string;
};

// The three things that happen, in the order they happen.
const STEPS = [
  {
    title: "Meet",
    body: "A video call with a live transcript. Invite your client with a link; they join from a laptop or phone without an account.",
  },
  {
    title: "Specify",
    body: "While you talk, turn what was agreed into a specification on a new branch of your repository. Only you can start this.",
  },
  {
    title: "Follow up",
    body: "The protocol lists who took part, what was decided and what is still open, with links to the branches.",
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
        <div className="grid gap-x-16 gap-y-10 md:grid-cols-[1fr_22rem]">
          <div>
            <h1 className="font-heading max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-[2.6rem]">
              Run the client meeting. Leave with the spec.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
              For software teams who meet their clients every week. Nobody takes
              notes: what you agree on becomes a specification in your repository
              before the call ends.
            </p>
          </div>

          {/* The one thing to do here. First on phones, right-hand column on desktop. */}
          <form
            onSubmit={create}
            className="row-start-2 self-start rounded-xl border bg-card p-5 md:row-span-2 md:row-start-1 md:col-start-2"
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

          <ol className="max-w-lg space-y-5">
            {STEPS.map((step, i) => (
              <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-x-3">
                <span className="flex size-8 items-center justify-center rounded-full border text-sm font-semibold tabular-nums">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-heading pt-1 text-base font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* What actually lands in the repository — the product's output, shown as it is. */}
        <section className="mt-14 grid gap-x-16 gap-y-4 border-t pt-10 md:grid-cols-[1fr_22rem]">
          <div>
            <h2 className="font-heading text-lg font-semibold">What ends up in your repository</h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
              One branch per topic, holding the proposal, the requirements with
              acceptance scenarios, and the task list. Your client reviews that.
              Code is written afterwards, from the spec alone.
            </p>
          </div>
          <pre className="overflow-x-auto rounded-xl border bg-card p-4 font-mono text-[13px] leading-6 text-card-foreground">
{`spec/weekly-with-acme
└─ openspec/changes/voucher-field
   ├─ proposal.md
   ├─ tasks.md
   └─ specs/checkout/spec.md`}
          </pre>
        </section>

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
      </main>
    </div>
  );
}
