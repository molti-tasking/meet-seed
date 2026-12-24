"use client";

import { useState } from "react";
import type { MeetingState } from "@/hooks/useMeeting";
import { message, send } from "@/lib/request";

export type NextSteps = ReturnType<typeof useNextSteps>;

/**
 * Drawing the next steps (action items) from what was said. Lives in the room,
 * not in a tab, so that it carries on while someone looks at another tab.
 */
export function useNextSteps({ meeting, changed }: MeetingState) {
  const [busy, setBusy] = useState(false);
  const [nothingNew, setNothingNew] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function suggest() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNothingNew(false);
    try {
      const { actionItems } = await send<{ actionItems: unknown[] }>(
        "POST",
        `/api/meetings/${meeting.id}/action-items`
      );
      setNothingNew(actionItems.length === 0);
      changed();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  // There is nothing to draw them from before someone spoke or left a note.
  const ready = meeting.transcript.length > 0 || meeting.context.length > 0;
  return { busy, nothingNew, error, ready, suggest };
}
