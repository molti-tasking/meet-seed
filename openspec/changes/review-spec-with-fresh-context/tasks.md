# Tasks

## 1. Review run

- [ ] 1.1 Add `buildReviewBrief` with the rubric and the output block; add mode `review` to `startCodingSession`
- [ ] 1.2 Parse findings and verdict from the final message; store them on a `review` row linked by `specRequestId`
- [ ] 1.3 Start a review when a spec run reaches `needs_review`

## 2. Resolution loop

- [ ] 2.1 Send selected findings to the spec session through the reply route
- [ ] 2.2 Start a new review after the spec session pushes; cap at three rounds
- [ ] 2.3 Dismiss action for single findings

## 3. Interface

- [ ] 3.1 Show verdict and findings on the spec thread in `AgentsPanel`
- [ ] 3.2 Confirmation before implementing a no-go or unreviewed spec
- [ ] 3.3 Per-meeting switch for automatic review

## 4. Questions

- [ ] 4.1 Create meeting questions from findings that ask for a decision, once `meeting-decisions` exists

## 5. Verification

- [ ] 5.1 Run against a deliberately vague spec and confirm a no-go with a finding that names the vague requirement
- [ ] 5.2 Confirm from the session's first message that it contains no transcript or action item text
