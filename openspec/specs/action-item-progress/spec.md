# action-item-progress Specification

## Purpose

Lets everyone in a meeting see which action items are finished, which are under way and which are still to do.

## Requirements

### Requirement: Every action item shows its status
The system SHALL show for each action item whether it is to do, being specified, specified, being built, waiting for review, or done, and SHALL link the pull request once there is one.

#### Scenario: Opening an older meeting
- **WHEN** a participant opens the results of an earlier meeting
- **THEN** they see how many items are done, and the finished ones are listed apart from the rest

### Requirement: Status follows the agent runs
The system SHALL derive the status from the agent runs that cover the item, and SHALL notice within a few minutes, while the owner is in the room, that a pull request was merged or closed on GitHub.

#### Scenario: Implementation is merged
- **WHEN** the pull request that implements an item is merged, in the meeting or on GitHub
- **THEN** the item is done

#### Scenario: Pull request is closed without merging
- **WHEN** the pull request of an item is closed without merging
- **THEN** the item is no longer shown as being built or done

### Requirement: Items can be ticked off by hand
The system SHALL let the owner and developers mark an item as done and reopen a done one.

#### Scenario: Finished outside the meeting tool
- **WHEN** the owner ticks an item that no agent worked on
- **THEN** it is done for everyone

#### Scenario: Reopening
- **WHEN** the owner reopens an item whose implementation was merged
- **THEN** it is to do again and the next specification covers it

### Requirement: A specification covers only what is to do
The system SHALL leave items that are done or already being worked on out of a new specification.

#### Scenario: Second specification
- **WHEN** new items were added after a specification was written and the owner writes another
- **THEN** it covers only the new items

### Requirement: Generating again adds only new items
The system SHALL give the existing items to the generation and add only items they do not cover.

#### Scenario: Nothing new was said
- **WHEN** the owner generates again without anything new having been said
- **THEN** the list stays as it is and the owner is told so
