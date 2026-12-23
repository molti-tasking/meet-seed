"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useResourceSync } from "@/hooks/useMeetingSync";

type Protocol = { markdown: string; createdAt: string };
type Spec = { id: string; kind: string; branch: string | null; prUrl: string | null };

// The meeting minutes: who took part, what was decided, and links to the
// branches that came out of it. Everyone can read it; the owner generates it.
export function ProtocolPanel({
  meetingId,
  canGenerate,
}: {
  meetingId: string;
  canGenerate: boolean;
}) {
  const [protocol, setProtocol] = useState<Protocol | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [specs, setSpecs] = useState<Spec[]>([]);

  const refetch = useCallback(() => {
    fetch(`/api/meetings/${meetingId}/protocol`)
      .then((r) => r.json())
      .then((d) => setProtocol(d.protocol ?? null))
      .catch(() => {});
    // Specifications written in this meeting whose pull request is open.
    fetch(`/api/meetings/${meetingId}/code-change`)
      .then((r) => r.json())
      .then((d) =>
        setSpecs(
          ((d.requests ?? []) as Spec[]).filter((r) => r.kind === "spec" && r.prUrl)
        )
      )
      .catch(() => {});
  }, [meetingId]);
  const notifyChange = useResourceSync("protocol", refetch);

  useEffect(() => {
    refetch();
  }, [refetch]);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/meetings/${meetingId}/protocol`, { method: "POST" });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Could not write the protocol");
      setProtocol(d.protocol);
      notifyChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not write the protocol");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!protocol) return;
    try {
      await navigator.clipboard.writeText(protocol.markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Protocol
        </h2>
        <div className="flex gap-1.5">
          {protocol && (
            <Button size="sm" variant="outline" onClick={copy} className="gap-1.5">
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              Copy Markdown
            </Button>
          )}
          {canGenerate && (
            <Button size="sm" onClick={generate} disabled={busy} className="gap-1.5">
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FileText className="size-3.5" />
              )}
              {protocol ? "Update" : "Write protocol"}
            </Button>
          )}
        </div>
      </div>
      {error && <p className="mb-3 text-xs text-destructive">{error}</p>}
      {specs.length > 0 && (
        <div className="mb-3 rounded-lg border bg-card p-3">
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Specifications from this meeting
          </h3>
          <ul className="space-y-1">
            {specs.map((sp) => (
              <li key={sp.id}>
                <a
                  href={sp.prUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-xs text-primary hover:underline"
                >
                  {sp.branch ?? sp.prUrl}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {protocol ? (
        <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-card-foreground">
          {protocol.markdown}
        </pre>
      ) : (
        <p className="text-sm text-muted-foreground">
          No protocol yet.
          {canGenerate
            ? " Write it once decisions have been made — it lists participants, decisions, open questions and the branches from this meeting."
            : " The meeting owner can write it."}
        </p>
      )}
    </div>
  );
}
