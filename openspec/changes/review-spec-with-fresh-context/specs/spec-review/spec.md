# Spec Delta

## Purpose

Checks that a specification written during a meeting can be understood and implemented by someone who was not in the meeting, before any code is written from it.

## ADDED Requirements

### Requirement: Every spec is reviewed without the meeting's context
The system SHALL review each specification after it is written, using a reviewer that has access only to the specification and the repository it belongs to. The reviewer MUST NOT receive the transcript, the action items or the conversation of the session that wrote the specification.

#### Scenario: Spec run finishes
- **WHEN** a spec run finishes with an open pull request
- **THEN** a review of that specification starts without the owner having to ask

#### Scenario: Review fails to run
- **WHEN** the review cannot be completed
- **THEN** the specification is shown as not reviewed and the owner can start the review again

### Requirement: The review reports findings and a verdict
The system SHALL present the result of a review as a list of findings and one verdict, go or no-go, for implementation. Each finding SHALL state what the problem is, how serious it is, and which part of the specification it concerns.

#### Scenario: Ambiguous requirement
- **WHEN** the reviewer cannot tell from the specification how a requirement is meant
- **THEN** the review contains a finding naming that requirement and the verdict is no-go

#### Scenario: Clean spec
- **WHEN** the reviewer finds nothing that blocks implementation
- **THEN** the verdict is go and any minor findings are still listed

### Requirement: Findings can be resolved and re-reviewed
The system SHALL let the owner send findings back for the specification to be revised, and SHALL review the revised specification again with a reviewer that has not seen the earlier review.

#### Scenario: Owner asks for a revision
- **WHEN** the owner sends findings back
- **THEN** the specification on the branch is updated and a new review runs on the updated version

#### Scenario: Owner dismisses a finding
- **WHEN** the owner marks a finding as not applicable
- **THEN** it is not sent back and is shown as dismissed

### Requirement: Implementation shows the review verdict
The system SHALL show the latest review verdict where the owner starts implementation, and SHALL require an explicit confirmation to implement a specification whose latest verdict is no-go or that has not been reviewed.

#### Scenario: Implementing after a no-go
- **WHEN** the owner starts implementation of a spec whose latest verdict is no-go
- **THEN** the system asks for confirmation before starting

#### Scenario: Implementing after a go
- **WHEN** the owner starts implementation of a spec whose latest verdict is go
- **THEN** implementation starts without an extra confirmation
