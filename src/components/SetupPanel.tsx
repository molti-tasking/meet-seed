"use client";

import { useState } from "react";
import type { Participant } from "livekit-client";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RepositoryPicker } from "@/components/RepositoryPicker";
import { SectionHeader } from "@/components/SectionHeader";
import type { MeetingState } from "@/hooks/useMeeting";
import type { AssignableRole } from "@/hooks/useMeetingRoles";

const LANGUAGES = [
  { value: "multi", label: "Automatic (German, English, …)" },
  { value: "en", label: "English" },
  { value: "de", label: "German" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "nl", label: "Dutch" },
];

/** What the meeting works with. Set once, then out of the way. */
export function SetupPanel({
  state,
  canManage,
  people,
}: {
  state: MeetingState;
  // Guests can add notes and links but not change the rest.
  canManage: boolean;
  // Only for the owner.
  people: {
    participants: Participant[];
    localIdentity: string;
    roleMap: Record<string, AssignableRole>;
    setRole: (identity: string, role: AssignableRole) => void;
  } | null;
}) {
  const { meeting, update } = state;
  const [error, setError] = useState<string | null>(null);
  const save = (fields: Parameters<typeof update>[0]) => {
    setError(null);
    update(fields).catch((e) => setError(e instanceof Error ? e.message : "Could not save"));
  };

  return (
    <div className="h-full space-y-8 overflow-y-auto p-4">
      {error && <p className="text-xs text-destructive">{error}</p>}
      {canManage && (
        <section>
          <SectionHeader title="Repository" hint="Where specifications and code go.">
            <a
              href="/help/github"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-primary hover:underline"
            >
              Help
            </a>
          </SectionHeader>
          <RepositoryPicker state={state} />
        </section>
      )}

      <Notes state={state} />

      {canManage && (
        <section>
          <SectionHeader
            title="Transcription"
            hint="The language spoken, and names it should spell correctly."
          />
          <select
            aria-label="Language spoken"
            value={meeting.language}
            onChange={(e) => save({ language: e.target.value })}
            className="mb-3 h-9 w-full rounded-md border border-input bg-input px-2 text-sm"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
          <DomainTerms terms={meeting.glossary} onChange={(glossary) => save({ glossary })} />
        </section>
      )}

      {people && (
        <section>
          <SectionHeader
            title="People"
            hint="Developers can edit action items and this setup. Guests read along."
          />
          <ul className="divide-y rounded-lg border">
            {people.participants.map((p) => (
              <li key={p.identity} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 truncate">{p.name || p.identity}</span>
                {p.identity === people.localIdentity ? (
                  <span className="text-muted-foreground">You, owner</span>
                ) : (
                  <select
                    aria-label={`Role of ${p.name || p.identity}`}
                    value={people.roleMap[p.identity] ?? "business"}
                    onChange={(e) =>
                      people.setRole(p.identity, e.target.value as AssignableRole)
                    }
                    className="h-8 rounded-md border border-input bg-input px-2 text-sm"
                  >
                    <option value="business">Guest</option>
                    <option value="technical">Developer</option>
                  </select>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// One field for both: a web address is stored as a link, anything else as a note.
function Notes({ state: { meeting, changed } }: { state: MeetingState }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    setBusy(true);
    setError(null);
    try {
      const type = /^https?:\/\/\S+$/.test(content) ? "link" : "note";
      const res = await fetch(`/api/meetings/${meeting.id}/context`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, content }),
      });
      if (!res.ok) throw new Error();
      setText("");
      changed();
    } catch {
      setError("The note could not be added. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <SectionHeader
        title="Notes and links"
        hint="Used for the action items, together with what is said."
      />
      <form onSubmit={add} className="flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="A note or https://…"
          aria-label="Note or link"
        />
        <Button type="submit" variant="outline" disabled={busy}>
          Add
        </Button>
      </form>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      {meeting.context.length > 0 && (
        <ul className="mt-3 divide-y rounded-lg border">
          {meeting.context.map((c) => (
            <li key={c.id} className="break-words px-3 py-2 text-sm">
              {c.type === "link" ? (
                <a
                  href={/^https?:\/\//.test(c.content) ? c.content : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {c.content}
                </a>
              ) : (
                <span className="line-clamp-3">{c.content}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DomainTerms({
  terms,
  onChange,
}: {
  terms: string[];
  onChange: (terms: string[]) => void;
}) {
  const [term, setTerm] = useState("");
  return (
    <>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const t = term.trim();
          if (t && !terms.includes(t)) onChange([...terms, t]);
          setTerm("");
        }}
      >
        <Input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="A product or technical name"
          aria-label="Name to spell correctly"
        />
        <Button type="submit" variant="outline">
          Add
        </Button>
      </form>
      {terms.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {terms.map((t) => (
            <li key={t} className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs">
              {t}
              <button
                type="button"
                onClick={() => onChange(terms.filter((x) => x !== t))}
                aria-label={`Remove ${t}`}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
