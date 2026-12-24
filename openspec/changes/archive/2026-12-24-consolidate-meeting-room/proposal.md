# Proposal

## Why

In the first real meeting the owner could not tell what Protocol, Agents, People and Feedback were for, and the topics view held more text than the transcript. The room had seven tabs and nine panels, several of them showing the same meeting in different states. It is reduced before anything new is added.

## What Changes

- One panel with three tabs: Conversation, Results, Setup. The same layout on a phone and on a computer.
- Topics and transcript become two views of one conversation. Topics are sorted continuously while people talk; the "Organize" button is gone. The topics view follows the Stack view of Souffleur (`molti-tasking/voice-workspaces`).
- Action items, specification and protocol stand together in the order they are made. The whole meeting can be copied as Markdown.
- **BREAKING** Removed: the Feedback tab, "Implement directly" (code is only written from a specification), automatic screen capture, suggested domain terms, and the cost line in the room (the usage page keeps it).
- Stored feedback entries stay in the database but are no longer shown.

## Capabilities

### New Capabilities
- `meeting-room`: what participants see during a meeting and where it is.
- `conversation-topics`: how the running conversation is sorted into topics and shown.

### Modified Capabilities

## Impact

- New column `TranscriptSegment.topicId` (migration 0011).
- Removed routes: `feature-requests`, `glossary/suggest`, `usage` (per meeting), `transcript/topics`, `github/inspect`. New route: `topics`.
- One meeting loader for the page and the API, one shared meeting state in the browser instead of one per panel.
- A small model runs every few lines during a meeting (`ANTHROPIC_LIVE_MODEL`).
