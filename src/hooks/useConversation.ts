"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDataChannel, useLocalParticipant } from "@livekit/components-react";
import { useDeepgramTranscription } from "@/hooks/useDeepgramTranscription";
import type { MeetingState } from "@/hooks/useMeeting";

const TOPIC = "transcript";
const encoder = new TextEncoder();
const decoder = new TextDecoder();

type Wire = { kind: "interim" | "final"; identity: string; name: string; text: string };
export type Speaking = { identity: string; name: string; text: string };

// Sort new lines into topics once this many have come in…
const SORT_LINES = 5;
// …or, with fewer, once nobody has finished a sentence for this long.
const SORT_QUIET_MS = 20_000;
const SORT_RETRY_MS = 60_000;

/**
 * What is being said. Transcribes this browser's microphone, shares the words
 * with everyone, stores finished lines, and keeps the topics up to date if this
 * browser was picked for it (`sortsTopics`). Lives in the meeting room, not in a panel, so it keeps
 * running whatever is on screen.
 */
export function useConversation(
  { meeting, changed, addLine }: MeetingState,
  // Someone reading an old meeting does not take part in it.
  { takesPart, sortsTopics }: { takesPart: boolean; sortsTopics: boolean }
): Speaking[] {
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  // Words not finished yet, most recent speaker last.
  const [speaking, setSpeaking] = useState<Speaking[]>([]);

  // Meeting-relative clock; set on mount (Date.now() is impure for render).
  const startRef = useRef(0);
  const lastLineRef = useRef(0);
  useEffect(() => {
    startRef.current = Date.now();
    lastLineRef.current = Date.now();
  }, []);

  const hear = useCallback(
    (m: Wire) => {
      const text = m.text.trim();
      setSpeaking((prev) => {
        const others = prev.filter((s) => s.identity !== m.identity);
        return m.kind === "interim" && text
          ? [...others, { identity: m.identity, name: m.name, text }]
          : others;
      });
      if (m.kind === "final" && text) {
        lastLineRef.current = Date.now();
        addLine(m.name, text);
      }
    },
    [addLine]
  );

  const { send } = useDataChannel(TOPIC, (msg) => {
    try {
      hear(JSON.parse(decoder.decode(msg.payload)) as Wire);
    } catch {
      /* ignore malformed frames */
    }
  });

  useDeepgramTranscription({
    enabled: takesPart,
    meetingId: meeting.id,
    language: meeting.language,
    micEnabled: isMicrophoneEnabled,
    keyterms: meeting.glossary,
    onTranscript: (text, isFinal) => {
      const identity = localParticipant.identity;
      const name = localParticipant.name || identity;
      const m: Wire = { kind: isFinal ? "final" : "interim", identity, name, text };
      hear(m);
      // Rejects while the data transport isn't connected yet; the stored line
      // still reaches everyone.
      Promise.resolve()
        .then(() => send(encoder.encode(JSON.stringify(m)), { topic: TOPIC, reliable: true }))
        .catch(() => {});
      if (!isFinal) return;
      fetch(`/api/meetings/${meeting.id}/transcript`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          startTs: (Date.now() - startRef.current) / 1000,
          isFinal: true,
        }),
      })
        .then(() => changed())
        .catch(() => {});
    },
  });

  const unsorted = meeting.transcript.filter((l) => l.topicId === null).length;
  const unsortedRef = useRef(unsorted);
  useEffect(() => {
    unsortedRef.current = unsorted;
  }, [unsorted]);
  useEffect(() => {
    if (!sortsTopics) return;
    let busy = false;
    let notBefore = 0;
    const timer = setInterval(async () => {
      const waiting = unsortedRef.current;
      const quiet = Date.now() - lastLineRef.current > SORT_QUIET_MS;
      if (busy || Date.now() < notBefore || waiting === 0) return;
      if (waiting < SORT_LINES && !quiet) return;
      busy = true;
      try {
        const res = await fetch(`/api/meetings/${meeting.id}/topics`, { method: "POST" });
        if (!res.ok) throw new Error(String(res.status));
        changed();
      } catch {
        notBefore = Date.now() + SORT_RETRY_MS;
      } finally {
        busy = false;
      }
    }, 5_000);
    return () => clearInterval(timer);
  }, [sortsTopics, meeting.id, changed]);

  return speaking;
}
