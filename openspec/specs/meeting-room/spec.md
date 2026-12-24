# meeting-room Specification

## Purpose

Defines what the people in a meeting see and where, so that the room stays small enough to use while talking.

## Requirements

### Requirement: Three places in the room
The system SHALL show, beside the call, one panel with exactly three tabs: the conversation, the results of the meeting, and its setup. The same tabs SHALL be available on phones and computers.

#### Scenario: Joining on a phone
- **WHEN** a participant joins on a phone
- **THEN** they see the call with the three tabs below it, without scrolling sideways

### Requirement: Results in the order they are made
The system SHALL show action items, specification and protocol together, each with a line saying what it is.

#### Scenario: Specification not possible yet
- **WHEN** the owner opens the results of a meeting without a repository or without action items
- **THEN** the specification cannot be started and the system says what is missing

### Requirement: Guests read along
The system SHALL offer controls that change results or setup only to the owner and developers, and controls that start agents or write the protocol only to the owner. Guests SHALL be able to add notes and links.

#### Scenario: Guest opens the results
- **WHEN** a guest opens the results
- **THEN** they can read and copy them and see no other control

### Requirement: Whole meeting can be copied
The system SHALL let every participant copy the protocol, action items, topics, notes and transcript as one Markdown text.

#### Scenario: Handing the meeting to a coding agent
- **WHEN** a participant copies the whole meeting
- **THEN** the clipboard holds all of it, with the transcript divided by topic

### Requirement: Code only from a specification
The system SHALL start an implementation only from a specification written in the meeting.

#### Scenario: No specification yet
- **WHEN** a meeting has action items but no specification
- **THEN** the only agent run the owner can start is writing one
