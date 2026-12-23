# Design

## Context

Each panel fetched the whole meeting, kept its own copy and polled on its own. Topics were a snapshot of the full transcript with no link back to the lines.

## Goals / Non-Goals

- Goal: fewer things on screen and one source of truth behind them.
- Non-goal: new capabilities. The four other proposals build on this one.

## Decisions

- **One meeting state**: `loadMeeting()` on the server, `useMeeting()` in the browser. Panels read from it and call `changed()` after a write.
- **Transcription lives in the room, not in a panel** (`useConversation`), so no tab has to stay mounted.
- **Incremental topics**: a pass gets the topics so far and only the new lines, so its cost does not grow with the meeting. Triggered by the owner's browser (five lines, or fewer after 20 seconds of quiet). Alternative: a server job — better, but there is no worker yet.
- **Souffleur's Stack, reduced**: current topic largest at the bottom, earlier ones above in fixed order, a gap for one come back to. Left out: moving bubbles, clusters, whose-words dots; they were designed for one person and an assistant, not for several people.
- **Tables of removed features stay** and are marked legacy.

## Risks / Trade-offs

- Topics stand still while the owner is out of the room → they catch up on return.
- Lines are ordered by when the server stored them instead of each browser's own clock, which started at joining and mixed up speakers.

## Migration Plan

Migration 0011 runs on start. Topics from the old button are replaced the first time the owner opens an old meeting. Rolling back leaves an unused column.
