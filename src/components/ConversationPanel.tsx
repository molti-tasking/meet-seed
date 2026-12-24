"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Sparkles } from "lucide-react";
import type { Speaking } from "@/hooks/useConversation";
import type { Meeting } from "@/lib/meeting";
import { byTopic, conversationStack, glance } from "@/lib/stack";

type View = "stack" | "transcript";
const VIEW_KEY = "meet.conversation-view";
// This many of the newest earlier topics show their line; older ones only a name.
const FULL_TOPICS = 3;

/** The conversation, at a glance (topics) or word for word (transcript). */
export function ConversationPanel({
  meeting,
  speaking,
  onSuggest,
}: {
  meeting: Meeting;
  speaking: Speaking[];
  // Suggest next steps from what was said; absent for those who may not.
  onSuggest?: () => void;
}) {
  const [view, setView] = useState<View>("stack");
  const [openTopic, setOpenTopic] = useState<string | null>(null);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (localStorage.getItem(VIEW_KEY) === "transcript") setView("transcript");
    } catch {
      /* no localStorage */
    }
  }, []);

  function choose(next: View) {
    setView(next);
    setOpenTopic(null);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* no localStorage */
    }
  }

  const topic = meeting.topics.find((t) => t.id === openTopic);

  return (
    <div className="flex h-full flex-col">
      <div className="mx-4 mt-3 flex shrink-0 items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Show the conversation as"
          className="flex rounded-full bg-muted p-0.5"
        >
          {(["stack", "transcript"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => choose(v)}
              className={`min-h-8 rounded-full px-3 text-xs transition-colors ${
                view === v
                  ? "bg-background font-semibold text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {v === "stack" ? "Topics" : "Transcript"}
            </button>
          ))}
        </div>
        {onSuggest && (
          <button
            type="button"
            onClick={onSuggest}
            className="inline-flex min-h-8 items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <Sparkles className="size-3.5" /> Suggest next steps
          </button>
        )}
      </div>

      {meeting.transcript.length === 0 && speaking.length === 0 ? (
        <p className="m-auto max-w-xs px-4 text-center text-sm text-muted-foreground">
          Start talking. What you say appears here, sorted by topic.
        </p>
      ) : topic && view === "stack" ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <button
            type="button"
            onClick={() => setOpenTopic(null)}
            className="mb-3 inline-flex items-center gap-1 text-sm text-primary hover:underline"
          >
            <ArrowLeft className="size-4" /> All topics
          </button>
          <h3 className="font-heading text-xl font-semibold">{topic.title}</h3>
          {topic.line && <p className="mt-1 text-sm text-muted-foreground">{topic.line}</p>}
          <div className="mt-4 space-y-2">
            {meeting.transcript
              .filter((l) => l.topicId === topic.id)
              .map((l) => (
                <Line key={l.id} speaker={l.speaker} text={l.text} />
              ))}
          </div>
        </div>
      ) : view === "stack" ? (
        <StackView meeting={meeting} speaking={speaking} onOpen={setOpenTopic} />
      ) : (
        <TranscriptView meeting={meeting} speaking={speaking} />
      )}
    </div>
  );
}

/**
 * From the bottom up: the words being said, the topic being talked about with
 * where it stands, and the earlier topics above it. Nothing moves except when
 * the topic changes. Adapted from the Stack view in Souffleur.
 */
function StackView({
  meeting,
  speaking,
  onOpen,
}: {
  meeting: Meeting;
  speaking: Speaking[];
  onOpen: (topicId: string) => void;
}) {
  const { current, slots } = conversationStack(meeting.transcript, meeting.topics);
  const older = slots.slice(0, Math.max(0, slots.length - FULL_TOPICS));
  const recent = slots.slice(older.length);

  const said = meeting.transcript;
  const talking = speaking.at(-1);
  const last = said.at(-1);
  const now = talking ?? (last && { name: last.speaker, text: last.text });
  // Only while it was on this topic, so the line left behind doesn't stand under
  // the topic come back to.
  const previous = talking ? last : said.at(-2);
  const before =
    previous && (previous.topicId === null || previous.topicId === current?.id) ? previous : null;

  // The newest topics sit nearest the current one: keep the shelf's end in view.
  const shelf = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (shelf.current) shelf.current.scrollTop = shelf.current.scrollHeight;
  }, [slots.length, current?.id]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
      <div ref={shelf} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="mt-auto flex flex-col gap-2">
          {older.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {older.map(({ topic, gap }) => (
                <button
                  key={topic.id}
                  type="button"
                  disabled={gap}
                  onClick={() => onOpen(topic.id)}
                  className={`max-w-full truncate rounded-full border px-3 py-1 text-sm ${
                    gap ? "border-dashed text-transparent" : "bg-card hover:bg-accent"
                  }`}
                >
                  {topic.title}
                </button>
              ))}
            </div>
          )}
          {recent.map(({ topic, gap }) => (
            <button
              key={topic.id}
              type="button"
              disabled={gap}
              onClick={() => onOpen(topic.id)}
              className={`rounded-2xl border px-4 py-2.5 text-left ${
                gap ? "border-dashed text-transparent" : "bg-card hover:bg-accent"
              }`}
            >
              <span className="block truncate text-sm font-semibold">{topic.title}</span>
              {topic.line && (
                <span className={`block text-sm ${gap ? "" : "text-muted-foreground"}`}>
                  {topic.line}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* A fixed height, so words coming in never push the topics around. */}
      <section className="flex h-56 shrink-0 flex-col gap-2 overflow-hidden rounded-3xl border border-foreground/25 bg-card p-4">
        {current && (
          <button type="button" onClick={() => onOpen(current.id)} className="shrink-0 text-left">
            <span className="block truncate font-heading text-xl font-semibold">
              {current.title}
            </span>
            {current.line && (
              <span className="line-clamp-2 text-sm text-muted-foreground">{current.line}</span>
            )}
          </button>
        )}
        {current && <span aria-hidden className="h-px shrink-0 bg-border" />}
        {before && (
          <p className="shrink-0 truncate text-sm text-muted-foreground">
            {before.speaker}: {before.text}
          </p>
        )}
        {now && (
          <p className="line-clamp-3 text-lg leading-snug">
            <span className="text-primary">{now.name}: </span>
            {glance(now.text)}
          </p>
        )}
      </section>
    </div>
  );
}

/** Every line, under the topic it belongs to. */
function TranscriptView({ meeting, speaking }: { meeting: Meeting; speaking: Speaking[] }) {
  // Follow new lines only while the reader is at the end, so scrolling up to
  // read isn't yanked back down.
  const box = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  useEffect(() => {
    if (box.current && atEnd.current) box.current.scrollTop = box.current.scrollHeight;
  }, [meeting.transcript.length, speaking]);

  return (
    <div
      ref={box}
      onScroll={(e) => {
        const el = e.currentTarget;
        atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
      className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4"
    >
      {byTopic(meeting.transcript, meeting.topics).map((part) => (
        <section key={part.lines[0].id} className="space-y-2">
          {part.topic && (
            <h3 className="pt-3 font-heading text-sm font-semibold">{part.topic.title}</h3>
          )}
          {part.lines.map((l) => (
            <Line key={l.id} speaker={l.speaker} text={l.text} />
          ))}
        </section>
      ))}
      {speaking.map((s) => (
        <div key={s.identity} className="opacity-60">
          <Line speaker={s.name} text={s.text} />
        </div>
      ))}
    </div>
  );
}

function Line({ speaker, text }: { speaker: string; text: string }) {
  return (
    <p className="text-sm">
      <span className="font-medium text-primary">{speaker}: </span>
      {text}
    </p>
  );
}
