"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  CircleDot,
  FileText,
  GitMerge,
  Loader2,
  MessageCircleQuestion,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useResourceSync } from "@/hooks/useMeetingSync";

type Status = "running" | "needs_input" | "needs_review" | "merged" | "failed";
type ThreadEntry = { id: string; kind: string; text: string };
type Req = {
  id: string;
  kind: "spec" | "implement";
  specRequestId: string | null;
  status: Status;
  branch: string | null;
  prUrl: string | null;
  prNumber: number | null;
  question: string | null;
  error: string | null;
};

const statusMeta: Record<Status, { label: string; cls: string }> = {
  running: { label: "Working", cls: "bg-primary/15 text-primary" },
  needs_input: { label: "Needs your input", cls: "bg-amber-500/15 text-amber-500" },
  needs_review: { label: "PR ready", cls: "bg-amber-500/15 text-amber-500" },
  merged: { label: "Merged", cls: "bg-secondary/20 text-secondary" },
  failed: { label: "Failed", cls: "bg-destructive/15 text-destructive" },
};

export function AgentsPanel({
  meetingId,
  canStart,
}: {
  meetingId: string;
  // Starting runs and merging is the owner's call (enforced on the server too).
  canStart: boolean;
}) {
  const [reqs, setReqs] = useState<Req[]>([]);
  const [threads, setThreads] = useState<Record<string, ThreadEntry[]>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);

  const upsert = useCallback((r: Req) => {
    setReqs((prev) => {
      const i = prev.findIndex((x) => x.id === r.id);
      if (i === -1) return [r, ...prev];
      const next = [...prev];
      next[i] = r;
      return next;
    });
  }, []);

  // Re-list the meeting's runs and merge them in, so runs started by other
  // participants are discovered (not just the ones already in local state).
  const refetchList = useCallback(() => {
    fetch(`/api/meetings/${meetingId}/code-change`)
      .then((r) => r.json())
      .then((d) => {
        for (const r of (d.requests ?? []) as Req[]) upsert(r);
      })
      .catch(() => {});
  }, [meetingId, upsert]);
  const notifyChange = useResourceSync("code-change", refetchList);

  useEffect(() => {
    refetchList();
  }, [refetchList]);

  // Poll the thread of every non-terminal run.
  const reqsRef = useRef(reqs);
  useEffect(() => {
    reqsRef.current = reqs;
  });
  useEffect(() => {
    const poll = () => {
      for (const r of reqsRef.current) {
        if (r.status === "merged" || r.status === "failed") continue;
        fetch(`/api/meetings/${meetingId}/code-change/${r.id}`)
          .then((res) => res.json())
          .then((d) => {
            if (d.request) upsert(d.request);
            if (d.entries) setThreads((t) => ({ ...t, [r.id]: d.entries }));
          })
          .catch(() => {});
      }
    };
    poll();
    const interval = setInterval(poll, 4000);
    return () => clearInterval(interval);
  }, [meetingId, upsert]);

  async function send(reqId: string) {
    const message = (drafts[reqId] ?? "").trim();
    if (!message) return;
    setBusy(reqId);
    try {
      const res = await fetch(`/api/meetings/${meetingId}/code-change/${reqId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const d = await res.json();
      if (res.ok) {
        upsert(d.request);
        notifyChange();
        setDrafts((s) => ({ ...s, [reqId]: "" }));
      }
    } finally {
      setBusy(null);
    }
  }

  async function merge(reqId: string) {
    setBusy(reqId);
    try {
      const res = await fetch(
        `/api/meetings/${meetingId}/code-change/${reqId}/merge`,
        { method: "POST" }
      );
      const d = await res.json();
      if (res.ok) {
        upsert(d.request);
        notifyChange();
      }
    } finally {
      setBusy(null);
    }
  }

  // "spec" writes an OpenSpec change; passing a spec run implements that change
  // in a separate session that only sees the spec branch.
  async function start(body: { mode: "spec" | "implement" } | { specRequestId: string }) {
    setStarting("specRequestId" in body ? body.specRequestId : body.mode);
    setStartError(null);
    try {
      const res = await fetch(`/api/meetings/${meetingId}/code-change`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Failed to start");
      upsert(d.request);
      notifyChange();
    } catch (e) {
      setStartError(e instanceof Error ? e.message : "Failed to start");
    } finally {
      setStarting(null);
    }
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Agents
        </h2>
        {canStart && (
          <div className="flex gap-1.5">
            <Button
              size="sm"
              onClick={() => start({ mode: "spec" })}
              disabled={starting !== null}
              className="gap-1.5"
            >
              {starting === "spec" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FileText className="size-3.5" />
              )}
              Write spec
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => start({ mode: "implement" })}
              disabled={starting !== null}
              className="gap-1.5"
            >
              {starting === "implement" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Bot className="size-3.5" />
              )}
              Implement directly
            </Button>
          </div>
        )}
      </div>
      <p className="mb-3 text-[11px] text-muted-foreground">
        <strong>Write spec</strong> turns the action items into an OpenSpec change on a
        new branch of the connected repo — no code. Once its pull request is open, a
        separate agent can implement exactly that spec. Each run is a thread here.
      </p>
      {startError && <p className="mb-3 text-xs text-destructive">{startError}</p>}
      {reqs.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No agent runs yet. Connect a repo and generate action items, then write a spec.
        </p>
      ) : (
        <div className="space-y-4">
          {reqs.map((r) => {
            const meta = statusMeta[r.status];
            const entries = threads[r.id] ?? [];
            const interactive =
              canStart && (r.status === "running" || r.status === "needs_input");
            const implemented = reqs.some((x) => x.specRequestId === r.id);
            return (
              <div key={r.id} className="rounded-lg border bg-card p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {r.kind === "spec" ? "Spec" : r.specRequestId ? "Implements spec" : "Code"}
                    </span>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${meta.cls}`}>
                      {r.status === "needs_review" && r.kind === "spec" ? "Spec ready" : meta.label}
                    </span>
                  </span>
                  {r.branch && (
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {r.branch}
                    </span>
                  )}
                </div>

                {/* Live thread */}
                <ul className="mb-2 max-h-48 space-y-1.5 overflow-y-auto">
                  {entries.map((e) => (
                    <li key={e.id} className="flex gap-1.5 text-xs">
                      {e.kind === "message" ? (
                        <span className="text-card-foreground">{e.text}</span>
                      ) : (
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <CircleDot className="size-3" /> {e.text}
                        </span>
                      )}
                    </li>
                  ))}
                  {entries.length === 0 && r.status === "running" && (
                    <li className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2 className="size-3 animate-spin" /> Starting…
                    </li>
                  )}
                </ul>

                {r.status === "needs_input" && r.question && (
                  <div className="mb-2 flex gap-1.5 rounded-md bg-amber-500/10 p-2 text-xs text-amber-600 dark:text-amber-400">
                    <MessageCircleQuestion className="mt-0.5 size-3.5 shrink-0" />
                    <span>{r.question}</span>
                  </div>
                )}

                {r.prUrl && (
                  <a
                    href={r.prUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mb-2 block break-all text-xs text-primary hover:underline"
                  >
                    {r.prUrl}
                  </a>
                )}
                {r.error && <p className="mb-2 text-xs text-destructive">{r.error}</p>}

                {/* Reply / steer */}
                {interactive && (
                  <div className="space-y-1.5">
                    <Textarea
                      value={drafts[r.id] ?? ""}
                      onChange={(e) => setDrafts((s) => ({ ...s, [r.id]: e.target.value }))}
                      rows={2}
                      placeholder={
                        r.status === "needs_input"
                          ? "Answer the agent…"
                          : "Send extra context / steer the agent…"
                      }
                      className="text-xs"
                    />
                    <Button
                      size="sm"
                      onClick={() => send(r.id)}
                      disabled={busy === r.id}
                      className="gap-1.5"
                    >
                      {busy === r.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Send className="size-3.5" />
                      )}
                      Send
                    </Button>
                  </div>
                )}

                {canStart && r.status === "needs_review" && r.kind === "spec" && !implemented && (
                  <Button
                    size="sm"
                    onClick={() => start({ specRequestId: r.id })}
                    disabled={starting !== null}
                    className="gap-1.5"
                  >
                    {starting === r.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Bot className="size-3.5" />
                    )}
                    Implement this spec
                  </Button>
                )}

                {canStart && r.status === "needs_review" && r.kind !== "spec" && (
                  <Button
                    size="sm"
                    onClick={() => merge(r.id)}
                    disabled={busy === r.id}
                    className="gap-1.5"
                  >
                    {busy === r.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <GitMerge className="size-3.5" />
                    )}
                    Merge
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
