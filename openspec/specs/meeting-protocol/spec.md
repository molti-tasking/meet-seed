# meeting-protocol Specification

## Purpose

Records what a meeting was about and what was decided, so that it can be looked up later.

## Requirements

### Requirement: Writing the protocol
The system SHALL write a protocol on the owner's request with a summary, the people who spoke, decisions, open questions, action items with their status, and links to the branches and pull requests of the meeting.

#### Scenario: Looking up a decision
- **WHEN** a participant opens the protocol later
- **THEN** they find what was decided and who took part

#### Scenario: Nothing was said
- **WHEN** the owner asks for a protocol of a meeting without a transcript
- **THEN** none is written and the system says why

### Requirement: Only what was said
The system SHALL record as decisions only what the transcript shows was decided, in the language of the meeting.

#### Scenario: Idea without a decision
- **WHEN** an idea was mentioned and left open
- **THEN** it is not listed as a decision

### Requirement: Bringing it up to date
The system SHALL replace the protocol when it is written again.

#### Scenario: Writing it twice
- **WHEN** the owner writes the protocol again after more was said
- **THEN** there is one protocol, with the new content
