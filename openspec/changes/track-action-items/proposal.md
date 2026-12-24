# Proposal

## Why

Action items are handed to agents over time, but the list never says which are finished. After a few days the owner cannot tell what is still to do.

## What Changes

- Every action item shows how far it is: to do, being specified, specified, being built, waiting for review, done, with a link to its pull request.
- The status follows the agent runs by itself, including pull requests merged or closed on GitHub.
- Items finished in another way can be ticked off, and reopened.
- A specification only covers items that are still to do.
- Generating again adds only what is new instead of repeating the list.

## Capabilities

### New Capabilities
- `action-item-progress`: the status of action items, where it comes from and how it can be changed.

### Modified Capabilities

## Impact

- New column `ActionItem.specRequestId` (migration 0012).
- Action items panel, specification start, protocol and the copied meeting.
