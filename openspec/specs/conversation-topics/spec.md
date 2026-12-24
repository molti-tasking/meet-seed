# conversation-topics Specification

## Purpose

Lets people see at a glance what a running conversation is about and where each topic stands, without reading the transcript.

## Requirements

### Requirement: Topics keep themselves up to date
The system SHALL sort new transcript lines into topics while the meeting owner is in the room, without anyone asking for it.

#### Scenario: Talking on
- **WHEN** several new lines have been said
- **THEN** they are sorted into an earlier topic or a new one within a few seconds

#### Scenario: Owner is not in the room
- **WHEN** lines are said while the owner is away
- **THEN** they are kept in the transcript and sorted once the owner is back

### Requirement: Topics stay shorter than the transcript
The system SHALL show each topic as a name and at most one line saying where it stands.

#### Scenario: A topic is discussed again
- **WHEN** more is said on an existing topic
- **THEN** its line is replaced, not extended

### Requirement: Topics hold still
The system SHALL keep the earlier topics in the order they first came up. While an earlier topic is being discussed again, its place SHALL stay reserved.

#### Scenario: Returning to a topic
- **WHEN** the conversation returns to an earlier topic
- **THEN** it becomes the current topic and the other topics do not move

### Requirement: Every line belongs to its topic
The system SHALL let participants open a topic to read the lines said on it, and SHALL show the transcript divided by topic.

#### Scenario: Opening a topic
- **WHEN** a participant opens a topic
- **THEN** they see the lines said on it, and only those
