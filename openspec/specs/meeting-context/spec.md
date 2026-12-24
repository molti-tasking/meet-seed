# meeting-context Specification

## Purpose

Collects what belongs to a meeting besides the spoken word, so that results can draw on it.

## Requirements

### Requirement: Notes and links
The system SHALL let every participant add notes and links, and show them to all.

#### Scenario: Guest adds a link
- **WHEN** a guest adds a web address
- **THEN** it is shown as a link to everyone

### Requirement: Keeping what is on the screen
The system SHALL let a participant who shares their screen keep the current picture on request, as a short description in the notes. It MUST NOT do so by itself, and the picture is not kept.

#### Scenario: Keeping an error message
- **WHEN** the person sharing captures a screen that shows an error
- **THEN** a note describes what was on the screen

### Requirement: Context is used for the action items
The system SHALL take notes, links and screen descriptions into account when it generates action items.

#### Scenario: Requirement only in a note
- **WHEN** a requirement was written as a note and not spoken
- **THEN** it can lead to an action item
