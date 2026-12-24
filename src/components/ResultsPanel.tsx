"use client";

import { useState } from "react";
import { Check, Copy, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionItems } from "@/components/ActionItems";
import { SectionHeader } from "@/components/SectionHeader";
import { SpecRuns } from "@/components/SpecRuns";
import type { NextSteps } from "@/hooks/useNextSteps";
import type { MeetingState } from "@/hooks/useMeeting";
import { meetingMarkdown } from "@/lib/export";

/**
 * What comes out of the meeting, in the order it is made: action items, the
 * specification written from them, and the protocol. Everyone reads it.
 */
export function ResultsPanel({
  state,
  canManage,
  nextSteps,
}: {
  state: MeetingState;
  // Owners and developers of the project (checked on the server too).
  canManage: boolean;
  nextSteps: NextSteps;
}) {
  const { meeting, changed } = state;
  const [copied, setCopied] = useState(false);

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(meetingMarkdown(meeting));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="h-full space-y-8 overflow-y-auto p-4">
      <ActionItems meeting={meeting} changed={changed} canEdit={canManage} nextSteps={nextSteps} />
      <SpecRuns
        meetingId={meeting.id}
        canStart={canManage}
        blocker={
          !meeting.githubRepoUrl
            ? "Choose a repository for the project first."
            : meeting.actionItems.length === 0
              ? "Suggest next steps first."
              : !meeting.actionItems.some((a) => a.state === "open")
                ? "Every action item is done or already being worked on."
                : null
        }
        changed={changed}
      />
      <Protocol meetingId={meeting.id} markdown={meeting.protocol} changed={changed} canWrite={canManage} />
      <div className="border-t pt-4">
        <Button size="sm" variant="outline" onClick={copyAll} className="gap-1.5">
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy whole meeting"}
        </Button>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Protocol, action items, topics, notes and transcript as Markdown.
        </p>
      </div>
    </div>
  );
}

function Protocol({
  meetingId,
  markdown,
  changed,
  canWrite,
}: {
  meetingId: string;
  markdown: string | null;
  changed: () => void;
  canWrite: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function write() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/meetings/${meetingId}/protocol`, { method: "POST" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? "Could not write the protocol");
      changed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not write the protocol");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <SectionHeader
        title="Protocol"
        hint="Who took part, what was decided, what is still open."
      >
        {canWrite && (
          <Button size="sm" variant="outline" onClick={write} disabled={busy} className="gap-1.5">
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <FileText className="size-3.5" />}
            {markdown ? "Update" : "Write"}
          </Button>
        )}
      </SectionHeader>
      {error && <p className="mb-2 text-xs text-destructive">{error}</p>}
      {markdown && (
        <pre className="whitespace-pre-wrap break-words rounded-lg border bg-card p-3 font-sans text-xs leading-relaxed">
          {markdown}
        </pre>
      )}
    </section>
  );
}
