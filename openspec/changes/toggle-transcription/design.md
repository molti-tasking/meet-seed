# Design

## Context

Each browser transcribes its own microphone: `useDeepgramTranscription` opens a Deepgram socket with a short-lived token from `POST /api/deepgram/token` and posts final lines to `POST /api/meetings/[id]/transcript`. The hook already takes `enabled`, which `TranscriptPanel` passes as `true`. Shared state is re-read from the server when a `useResourceSync` signal arrives.

## Goals / Non-Goals

- Goal: the pause holds even against a modified client.
- Non-goal: pausing audio or video, per-participant pauses, deleting lines after the fact.

## Decisions

- **State on the meeting row** (`transcriptionPaused`, default false), changed through `PATCH /api/meetings/[id]` behind `ownerGuard`. Alternative: a data-channel message only — rejected, a late joiner would miss it and a guest could forge it.
- **Clients follow the row**: `TranscriptPanel` reads the flag (initial props + `useResourceSync("transcription")`) and passes it as `enabled`, which already closes the Deepgram socket.
- **Server enforcement in two places**: the transcript POST returns 409 while paused, and the token route refuses to mint a token for a paused meeting (it needs the meeting id as input, which it does not take today).
- **Pause markers** are stored as transcript rows of a distinct kind with empty text, so ordering and the protocol stay simple.

## Risks / Trade-offs

- A few seconds of speech can slip through between the owner's click and each client closing its socket → the server-side 409 drops those lines.
- Deepgram tokens live up to an hour, so a paused client still holds a valid token → acceptable, since storage is refused and the honest client disconnects; revisit when transcription moves server-side.

## Open Questions

- Should the owner be able to start a meeting with transcription already paused?
