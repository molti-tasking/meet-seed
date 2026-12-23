# Design

## Context

Spec and implementation already run as separate Managed Agents sessions whose hand-off is the branch (`buildSpecBrief`, `buildImplementSpecBrief`). In Elephant-Goldfish terms the spec session is the Elephant and the implementation session is already a Goldfish, but nothing checks the spec before it is implemented. See https://github.com/google/elephant-goldfish-model.

## Goals / Non-Goals

- Goal: the reviewer's blindness to the meeting is guaranteed by construction, not by instruction.
- Non-goal: adopting the EGM plugin or its commands; multiple reviewer personas in the first version.

## Decisions

- **A new session per review**, started from the spec run's status handler when it reaches `needs_review`. Its brief contains only the branch name and the review rubric. Alternative: ask the spec session to review itself — rejected, it has the context the review must not have.
- **Rubric** follows EGM's three checks: can the problem and expected behaviour be reconstructed from the spec alone; what failure modes are unhandled; can it be implemented without making architectural decisions. Output is a fixed block the app parses: findings with id, severity, description, spec reference, blocking yes/no, and a verdict.
- **Resolution** goes to the existing spec session through the reply route (it is still alive and holds the context), then a new review session runs. The loop is capped at three rounds per spec.
- **Storage**: review runs are `CodeChangeRequest` rows of kind `review` with `specRequestId`, findings as JSON.
- **Read-only**: the review session is told not to push; the brief gives it no reason to and the verdict is read from its final message.

## Risks / Trade-offs

- Cost and latency of an extra session per spec → run one reviewer first; make automatic review a per-meeting switch that defaults to on.
- A reviewer can produce noise → severity plus the owner's dismiss action; only blocking findings affect the verdict.
- The spec session may have ended by the time findings arrive → fall back to starting a fresh spec session with the findings and the branch.

## Open Questions

- Should the review also run when the spec branch is edited by hand on GitHub?
