"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MeetingState } from "@/hooks/useMeeting";

type Repo = { fullName: string; htmlUrl: string };

/** Which GitHub repository the meeting works on, and how it is reached. */
export function RepositoryPicker({ state }: { state: MeetingState }) {
  const { meeting, update } = state;
  const [repos, setRepos] = useState<Repo[]>([]);
  const [loaded, setLoaded] = useState(false);
  // The installation in effect: this meeting's own, or one carried over from an
  // earlier meeting (`inherited`). It is bound when a repository is chosen.
  const [installationId, setInstallationId] = useState(meeting.githubInstallationId);
  const [inherited, setInherited] = useState(false);
  const [manual, setManual] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch(`/api/meetings/${meeting.id}/github/repos`)
      .then((r) => r.json())
      .then((d) => {
        setError(d.error ?? null);
        setRepos(d.repos ?? []);
        setInstallationId(d.installationId ?? null);
        setInherited(Boolean(d.inherited));
      })
      .catch(() => setError("Could not reach the server"))
      .finally(() => setLoaded(true));
  }, [meeting.id]);

  useEffect(() => {
    load();
    // The GitHub window reports back when the App was installed.
    function onMessage(e: MessageEvent) {
      if (e.origin === window.location.origin && e.data?.type === "github-app-connected") load();
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [load]);

  function connect() {
    const popup = window.open(
      `/api/github/app/connect?meetingId=${meeting.id}`,
      "github-connect",
      "popup,width=1024,height=720"
    );
    // GitHub doesn't always send the user back (an already-installed App just
    // shows its settings page). So also re-check once the window is closed.
    if (!popup) return;
    const timer = window.setInterval(() => {
      if (!popup.closed) return;
      window.clearInterval(timer);
      load();
    }, 1000);
  }

  async function save(fields: Parameters<typeof update>[0], reload = false) {
    setError(null);
    try {
      await update(fields);
      if (reload) load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the repository");
    }
  }
  const choose = (repo: string) =>
    save({
      githubRepoUrl: repo,
      ...(installationId ? { githubInstallationId: installationId } : {}),
    });

  const repo = meeting.githubRepoUrl ?? "";
  const slug = repo.replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "");
  const known = repos.some((r) => r.fullName === slug);

  return (
    <div>
      {!loaded ? (
        <p className="text-sm text-muted-foreground">Checking GitHub…</p>
      ) : installationId ? (
        <>
          {repos.length > 0 && (
            <select
              aria-label="Repository for this meeting"
              value={known ? slug : ""}
              onChange={(e) => choose(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-input px-2 text-sm"
            >
              <option value="">Choose a repository…</option>
              {repos.map((r) => (
                <option key={r.fullName} value={r.fullName}>
                  {r.fullName}
                </option>
              ))}
            </select>
          )}
          {repos.length === 0 && !error && (
            <p className="text-sm text-muted-foreground">
              The GitHub App has no access to any repository yet.
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <button type="button" onClick={connect} className="text-primary hover:underline">
              Change access on GitHub
            </button>
            {!inherited && (
              <button
                type="button"
                onClick={() => save({ githubInstallationId: "", githubRepoUrl: "" }, true)}
                className="text-muted-foreground hover:text-destructive"
              >
                Disconnect
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <Button size="sm" onClick={connect} className="gap-2">
            <GitBranch className="size-3.5" /> Connect GitHub
          </Button>
          <details className="mt-3">
            <summary className="cursor-pointer text-xs text-muted-foreground">
              Use a public repository without connecting
            </summary>
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (manual.trim()) choose(manual.trim());
              }}
            >
              <Input
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                placeholder="owner/repo"
                aria-label="Repository"
                className="h-8"
              />
              <Button size="sm" variant="outline" type="submit">
                Use
              </Button>
            </form>
          </details>
        </>
      )}
      {error && (
        <p className="mt-2 text-xs text-destructive">
          {error}{" "}
          <button type="button" onClick={load} className="underline">
            Retry
          </button>
        </p>
      )}
      {slug && (
        <a
          href={repo.startsWith("http") ? repo : `https://github.com/${repo}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 break-all text-xs text-primary hover:underline"
        >
          <ExternalLink className="size-3 shrink-0" /> {slug}
        </a>
      )}
    </div>
  );
}
