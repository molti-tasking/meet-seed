# Design

## Context

Roles are assigned over the LiveKit data channel and the server only knows the signed-in owner (`ownerGuard`). Guests have no account; they hold a LiveKit token minted by `POST /api/token` for a display name. Shared state is stored in Postgres and re-read on a `useResourceSync` signal.

## Goals / Non-Goals

- Goal: a guest cannot read unshared questions or close anything, even with hand-written requests.
- Non-goal: anonymous voting, weighted votes, questions that span several meetings.

## Decisions

- **Two tables**: `MeetingQuestion` (text, choices, shared flag, status, final answer, decided by) and `MeetingAnswer` (question, participant identity, participant name, answer). One answer per participant per question.
- **Server-side visibility**: the list route returns all questions to the owner and only shared ones to everyone else. This needs the server to know who is asking: owner by session; guests by a signed participant token issued alongside the LiveKit token and sent with each request. Alternative: trust a `participant` field in the body — rejected, it lets one guest answer as another.
- **Agent questions**: the spec brief already tells the agent to list undecided points. Extend the result contract with a machine-readable block of questions and store them when the run finishes. Alternative: parse `proposal.md` from the branch — rejected as brittle.
- **Protocol**: closed questions are added by the route as facts, the same way participants and branch links are, not asked of the model.

## Risks / Trade-offs

- The signed guest token is a new piece of identity → keep it minimal (meeting id, identity, name, expiry) and reuse it for the member roles planned separately.
- Guests' names are self-chosen → the protocol records the name as entered; the owner's confirmation is what makes it a decision.

## Open Questions

- Should a shared question notify participants who are on another tab of the meeting room?
