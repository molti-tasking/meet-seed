"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { message, send } from "@/lib/request";

/** The project's GitHub repository and whether agents can reach it. */
export function ProjectRepository({
  projectId,
  repo,
  connected,
  canConnect,
  needsSettings,
  canManage,
}: {
  projectId: string;
  repo: string | null;
  connected: boolean;
  // Whether this server is set up for connecting GitHub.
  canConnect: boolean;
  // It should be, but settings are missing.
  needsSettings: boolean;
  canManage: boolean;
}) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const connect = `/api/github/app/connect?projectId=${projectId}`;

  async function save(value: string) {
    setError(null);
    try {
      await send("PUT", `/api/projects/${projectId}/repository`, { repo: value });
      setTyped("");
      router.refresh();
    } catch (e) {
      setError(message(e));
    }
  }

  return (
    <section>
      <h2 className="font-heading text-lg font-semibold">Repository</h2>
      {repo ? (
        <p className="mt-2 text-sm">
          <a
            href={`https://github.com/${repo}`}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all font-medium text-primary hover:underline"
          >
            {repo}
          </a>
          {!connected && (canConnect || needsSettings) && (
            <span className="mt-1 block text-muted-foreground">
              Not connected yet, so no specifications can be written.
            </span>
          )}
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          {canManage
            ? "None yet. Specifications and code from your meetings go there."
            : "None yet."}
        </p>
      )}
      {canManage && (
        <>
          {needsSettings && (
            // Say so: a missing button alone looks like a fault in the project.
            <p className="mt-3 rounded-lg border p-3 text-sm">
              GitHub cannot be connected yet, because this server is missing some settings of its
              GitHub App.{" "}
              <Link href="/help/github" className="font-medium text-primary hover:underline">
                See what to set
              </Link>
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {canConnect && (
              <Button asChild size="sm" variant={connected ? "outline" : "default"} className="gap-2">
                <a href={connect}>
                  <GitBranch className="size-3.5" />
                  {connected ? "Choose another" : "Connect GitHub"}
                </a>
              </Button>
            )}
            {repo && (
              <button
                type="button"
                onClick={() => save("")}
                className="text-muted-foreground hover:text-destructive"
              >
                Remove
              </button>
            )}
          </div>
          {!repo && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-muted-foreground">Only note its name</summary>
              <form
                className="mt-2 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void save(typed);
                }}
              >
                <Input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder="owner/repo"
                  aria-label="Repository"
                  required
                />
                <Button type="submit" variant="outline">
                  Save
                </Button>
              </form>
            </details>
          )}
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        </>
      )}
    </section>
  );
}
