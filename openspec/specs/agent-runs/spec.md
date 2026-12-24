# agent-runs Specification

## Purpose

Lets the owner hand work from a meeting to agents that write in the repository, while a person keeps the last word.

## Requirements

### Requirement: Writing a specification
The system SHALL let the owner have the open action items written up as an OpenSpec change on a new branch with a draft pull request, without changing any code. What the meeting left undecided SHALL be listed as open questions.

#### Scenario: Specification from a meeting
- **WHEN** the owner starts a specification
- **THEN** a draft pull request with the change is opened and linked in the meeting

### Requirement: Implementing a specification
The system SHALL let the owner have a finished specification implemented on its branch by an agent that sees the specification and the repository, but not the meeting.

#### Scenario: Implementation
- **WHEN** the owner starts the implementation
- **THEN** the code is added to the branch of the specification and its pull request is ready for review

### Requirement: Following and answering
The system SHALL show the owner what an agent is doing and SHALL let them answer its questions or send it a message while it works.

#### Scenario: Agent asks
- **WHEN** an agent needs a decision
- **THEN** its question is shown and it continues after the answer

### Requirement: A person merges
The system SHALL merge a pull request only when the owner asks for it. Agents MUST NOT merge.

#### Scenario: Merging
- **WHEN** the owner merges a reviewed implementation
- **THEN** the pull request is merged on GitHub
