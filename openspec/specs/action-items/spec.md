# action-items Specification

## Purpose

Draws the next steps of a software project from a meeting, ready to be handed on.

## Requirements

### Requirement: Generated from the meeting
The system SHALL generate action items from transcript and context on request, each with a title, a description, a priority and the files it concerns where they are known.

#### Scenario: Generating
- **WHEN** a developer generates action items after a discussion
- **THEN** the list holds concrete next steps with a priority

### Requirement: Items can be corrected
The system SHALL let the owner and developers change title, description and priority of an item, and delete it.

#### Scenario: Correcting a misheard name
- **WHEN** a developer corrects the title of an item
- **THEN** everyone sees the corrected title
