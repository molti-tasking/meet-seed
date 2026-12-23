"use client";

import { useCallback, useRef, useState } from "react";
import type { Meeting } from "@/lib/meeting";
import { useResourceSync } from "@/hooks/useMeetingSync";

/**
 * The meeting as every panel sees it: one copy, re-read from the server when
 * anyone changes something. Panels read from `meeting` and call `changed()`
 * after they wrote to the API; that refreshes this browser and tells the others.
 */
export function useMeeting(initial: Meeting) {
  const [meeting, setMeeting] = useState(initial);
  const id = initial.id;

  // At most one read at a time; a change during a read triggers one more.
  const reading = useRef(false);
  const again = useRef(false);
  const refresh = useCallback(async () => {
    if (reading.current) {
      again.current = true;
      return;
    }
    reading.current = true;
    try {
      do {
        again.current = false;
        const res = await fetch(`/api/meetings/${id}`);
        if (!res.ok) continue;
        const { meeting: next } = (await res.json()) as { meeting?: Meeting };
        if (next) setMeeting(next);
      } while (again.current);
    } catch {
      /* offline for a moment — the next signal or poll catches up */
    } finally {
      reading.current = false;
    }
  }, [id]);

  const notify = useResourceSync("meeting", refresh);
  const changed = useCallback(() => {
    notify();
    void refresh();
  }, [notify, refresh]);

  // Change fields of the meeting itself (repository, language, domain terms).
  const update = useCallback(
    async (fields: {
      githubRepoUrl?: string;
      githubInstallationId?: string;
      language?: string;
      glossary?: string[];
    }) => {
      const res = await fetch(`/api/meetings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      if (!res.ok) throw new Error("Could not save the change");
      changed();
    },
    [id, changed]
  );

  // Show a line the moment it is heard; the next read replaces it with the
  // stored one.
  const addLine = useCallback((speaker: string, text: string) => {
    setMeeting((m) => ({
      ...m,
      transcript: [
        ...m.transcript,
        { id: `heard-${m.transcript.length}-${speaker}`, speaker, text, topicId: null },
      ],
    }));
  }, []);

  return { meeting, changed, update, addLine };
}

export type MeetingState = ReturnType<typeof useMeeting>;
