# repository-connection Specification

## Purpose

Connects a meeting to the GitHub repository its specifications and code go to.

## Requirements

### Requirement: Choosing a repository through GitHub
The system SHALL let the owner and developers connect GitHub and choose one of the repositories they gave access to.

#### Scenario: Connecting
- **WHEN** a developer grants access to a repository at GitHub and returns
- **THEN** they can choose it for the meeting

### Requirement: Connection is offered again
The system SHALL offer a connection made in an earlier meeting in later meetings, until another is made.

#### Scenario: Next meeting
- **WHEN** a developer opens the setup of a new meeting
- **THEN** they can choose a repository without connecting GitHub again

### Requirement: Naming a repository
The system SHALL accept a repository by name or address without a connection.

#### Scenario: Public repository
- **WHEN** a developer enters the name of a repository
- **THEN** it is the meeting's repository

### Requirement: Access is short-lived
The system SHALL give an agent access only to the meeting's repository and only for a limited time when GitHub is connected this way.

#### Scenario: Agent run
- **WHEN** an agent is started in a connected meeting
- **THEN** it can reach that repository and no other
