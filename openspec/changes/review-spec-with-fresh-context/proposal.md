# Proposal

## Why

The agent that writes a specification has heard the whole discussion, so it cannot tell which parts of the spec only make sense with that background. The Elephant-Goldfish Model addresses this: a session with full context writes the design, and fresh sessions that see only the written spec check whether it stands on its own. The implementation agent will be in exactly that position, so gaps should be found before it starts.

## What Changes

- After every spec run, a review runs automatically in a fresh session that sees only the spec branch — not the transcript, the action items or the spec agent's conversation.
- The review reports findings (what is unclear or missing, how serious, where in the spec) and a go / no-go for implementation.
- Findings that are questions become open questions of the meeting, which the owner can answer or share with participants.
- The owner can send findings back to the spec session to revise the spec, and run the review again.
- "Implement this spec" warns when the last review was a no-go; the owner can still proceed.

## Capabilities

### New Capabilities
- `spec-review`: an independent check of a written specification by a reviewer without the meeting's context, its findings, and how they gate implementation.

### Modified Capabilities

## Impact

- `agents.ts`: a third brief and run kind (`review`) next to `spec` and `implement`.
- `CodeChangeRequest`: stores the review outcome and findings, linked to the spec run.
- `AgentsPanel`: shows findings and the go / no-go on the spec thread.
- Uses `meeting-decisions` (see `share-decisions-with-participants`) for findings that are questions; works without it by showing them on the run only.
- One more Managed Agents session per spec, so more cost and a few more minutes before "Spec ready".
