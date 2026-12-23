# Proposal

## Why

While a specification takes shape, questions come up that the developer cannot answer alone: business rules, priorities, wording. Today they end up as "open questions" inside a spec file or the protocol, where the client never sees them during the call. The people who can answer are in the meeting.

## What Changes

- Open questions become first-class items of a meeting, each with a short text and optional answer choices.
- By default only the owner sees a question and can answer it.
- The owner can share a question with all participants; any participant can then answer it.
- The owner confirms the answer, which closes the question. The owner can also override or reopen it.
- Answered questions appear in the protocol as decisions, with who answered.
- Questions can be added by the owner by hand, and by the specification agent when it reports open points.

## Capabilities

### New Capabilities
- `meeting-decisions`: open questions of a meeting, who may see and answer them, and how an answer becomes a recorded decision.

### Modified Capabilities

## Impact

- New table for questions and answers; new API routes under `/api/meetings/[id]/decisions`.
- A panel visible to guests (shared questions only) and to the owner (all questions).
- `generateProtocol` and the protocol route: decisions come from this table in addition to the transcript.
- `buildSpecBrief` / the result parsing in `agents.ts`: the spec agent's open questions are stored instead of only written into `proposal.md`.
- Depends on being able to tell participants apart on the server; see design.
