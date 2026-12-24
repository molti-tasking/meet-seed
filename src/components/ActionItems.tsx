"use client";

import { useState } from "react";
import { Check, Loader2, Pencil, Sparkles, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SectionHeader } from "@/components/SectionHeader";
import type { NextSteps } from "@/hooks/useNextSteps";
import type { ActionItem, Meeting } from "@/lib/meeting";
import { STATE_LABEL, type ItemState } from "@/lib/progress";

const priorityColor: Record<string, string> = {
  high: "bg-destructive/15 text-destructive",
  medium: "bg-amber-500/15 text-amber-500",
  low: "bg-secondary/20 text-secondary",
};

const stateColor: Record<ItemState, string> = {
  open: "text-foreground",
  specifying: "text-primary",
  specified: "text-primary",
  implementing: "text-primary",
  review: "text-amber-500",
  done: "text-secondary",
};

type Draft = { title: string; description: string; priority: string };

export function ActionItems({
  meeting,
  changed,
  canEdit,
  nextSteps,
}: {
  meeting: Meeting;
  changed: () => void;
  // Guests read the list; generating, editing and deleting is for the team.
  canEdit: boolean;
  nextSteps: NextSteps;
}) {
  const meetingId = meeting.id;
  const items = meeting.actionItems;
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({ title: "", description: "", priority: "medium" });
  const [pending, setPending] = useState<string | null>(null);

  async function setDone(itemId: string, done: boolean) {
    setPending(itemId);
    setError(null);
    try {
      const res = await fetch(`/api/meetings/${meetingId}/action-items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: done ? "done" : "open" }),
      });
      if (!res.ok) throw new Error();
      changed();
    } catch {
      setError("The status could not be saved. Try again.");
    } finally {
      setPending(null);
    }
  }

  function startEdit(item: ActionItem) {
    setEditingId(item.id);
    setDraft({ title: item.title, description: item.description, priority: item.priority });
  }

  async function saveEdit(itemId: string) {
    setPending(itemId);
    setError(null);
    try {
      const res = await fetch(`/api/meetings/${meetingId}/action-items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save");
      setEditingId(null);
      changed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setPending(null);
    }
  }

  async function remove(itemId: string) {
    setPending(itemId);
    setError(null);
    try {
      const res = await fetch(`/api/meetings/${meetingId}/action-items/${itemId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      changed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete");
    } finally {
      setPending(null);
    }
  }

  const card = (item: ActionItem) => {
    if (editingId === item.id) {
      return (
        <div key={item.id} className="space-y-2 rounded-lg border bg-card p-3">
          <Input
            value={draft.title}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
            placeholder="Title"
            className="h-8 text-sm"
          />
          <Textarea
            value={draft.description}
            onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
            rows={3}
            placeholder="Description"
            className="text-xs"
          />
          <div className="flex items-center gap-2">
            <select
              value={draft.priority}
              onChange={(e) => setDraft((d) => ({ ...d, priority: e.target.value }))}
              className="h-8 rounded-md border border-input bg-input/30 px-2 text-xs"
            >
              <option value="high">high</option>
              <option value="medium">medium</option>
              <option value="low">low</option>
            </select>
            <Button
              size="sm"
              onClick={() => saveEdit(item.id)}
              disabled={pending === item.id}
              className="h-8 gap-1"
            >
              {pending === item.id ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              Save
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setEditingId(null)}
              className="h-8 gap-1"
            >
              <X className="size-3.5" /> Cancel
            </Button>
          </div>
        </div>
      );
    }

    const refs = item.fileRefs;
    return (
      <div key={item.id} className="group rounded-lg border bg-card p-3">
        <div className="mb-1 flex items-center gap-2">
          <input
            type="checkbox"
            checked={item.state === "done"}
            disabled={!canEdit || pending === item.id}
            onChange={(e) => setDone(item.id, e.target.checked)}
            aria-label={`${item.title}: done`}
            className="size-4 shrink-0 accent-primary"
          />
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase ${
              priorityColor[item.priority] ?? priorityColor.medium
            }`}
          >
            {item.priority}
          </span>
          <h3 className="flex-1 text-sm font-medium text-foreground">{item.title}</h3>
          {canEdit && (
            <>
              <button
                onClick={() => startEdit(item)}
                className="text-muted-foreground transition-opacity md:opacity-0 hover:text-foreground group-hover:opacity-100"
                title="Edit"
              >
                <Pencil className="size-3.5" />
              </button>
              <button
                onClick={() => remove(item.id)}
                disabled={pending === item.id}
                className="text-muted-foreground transition-opacity md:opacity-0 hover:text-destructive group-hover:opacity-100"
                title="Delete"
              >
                {pending === item.id ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
              </button>
            </>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{item.description}</p>
        <p className={`mt-2 text-xs font-medium ${stateColor[item.state]}`}>
          {STATE_LABEL[item.state]}
          {item.prUrl && (
            <>
              {" "}
              <a
                href={item.prUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-normal text-primary hover:underline"
              >
                Pull request
              </a>
            </>
          )}
        </p>
        {refs.length > 0 && (
          <ul className="mt-2 space-y-0.5">
            {refs.map((r) => (
              <li key={r} className="font-mono text-[11px] text-primary">
                {r}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  const done = items.filter((i) => i.state === "done");
  const left = items.filter((i) => i.state !== "done");

  return (
    <section>
      <SectionHeader
        title="Action items"
        hint={
          items.length > 0
            ? `${done.length} of ${items.length} done`
            : "The next steps, drawn from what was said."
        }
      >
        {canEdit && (
          <Button size="sm" onClick={nextSteps.suggest} disabled={nextSteps.busy || !nextSteps.ready} className="gap-1.5">
            {nextSteps.busy ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Sparkles className="size-3.5" />
            )}
            {nextSteps.busy ? "Reading the meeting…" : "Suggest next steps"}
          </Button>
        )}
      </SectionHeader>
      {nextSteps.error && <p className="mb-2 text-xs text-destructive">{nextSteps.error}</p>}
      {error && <p className="mb-2 text-xs text-destructive">{error}</p>}
      {items.length === 0 && !nextSteps.busy && !nextSteps.nothingNew && (
        <p className="text-sm text-muted-foreground">
          {!canEdit
            ? "None yet."
            : nextSteps.ready
              ? "None yet. They are suggested from the conversation and the notes."
              : "None yet. First say something or add a note."}
        </p>
      )}
      <div className="space-y-3">
        {nextSteps.nothingNew && (
          <p className="mb-2 text-xs text-muted-foreground">
            {items.length > 0
              ? "Nothing new was said that is not on the list already."
              : "Nothing was said yet that calls for a next step."}
          </p>
        )}
        {left.map(card)}
      </div>
      {done.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm text-muted-foreground">
            Done ({done.length})
          </summary>
          <div className="mt-3 space-y-3">{done.map(card)}</div>
        </details>
      )}
    </section>
  );
}
