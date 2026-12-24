# Spec Delta

## Purpose

Lets everyone in a project look up what the product does today, without opening the repository.

## ADDED Requirements

### Requirement: Current features from the repository
The system SHALL show every member of a project the capabilities described by the main specs in its repository, each with its purpose and requirements. It MUST NOT keep a copy that can become outdated.

#### Scenario: Looking something up in a meeting
- **WHEN** a member opens the features during a call
- **THEN** they see what the product does today and can open a feature to read its requirements

#### Scenario: Spec changed
- **WHEN** a changed main spec was merged and a member opens the features a minute later
- **THEN** they see the new text

### Requirement: Only what the project may read
The system SHALL read a private repository only through the project's GitHub connection, and SHALL NOT show the features to guests.

#### Scenario: Private repository without a connection
- **WHEN** a project only names a private repository
- **THEN** nothing of it is shown and the system says that it has to be connected

### Requirement: Saying why there is nothing
The system SHALL say whether the repository is missing, cannot be read or has no specs, or whether GitHub could not be reached.

#### Scenario: Project without OpenSpec
- **WHEN** the repository has no main specs
- **THEN** the system says so and everything else in the project keeps working
