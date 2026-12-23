# Spec Delta

## Purpose

Lets a meeting start a software project from nothing by creating its repository during the call and letting agent runs fill it.

## ADDED Requirements

### Requirement: Owner can create a repository from the meeting
The system SHALL let the meeting owner create a new, private-by-default GitHub repository in an organisation the meeting is connected to, by giving it a name, and SHALL make it the meeting's repository once it exists.

#### Scenario: Repository is created
- **WHEN** the owner submits a name that is free in the connected organisation
- **THEN** the repository is created, becomes the meeting's repository, and all participants see it as connected

#### Scenario: Name is taken
- **WHEN** the owner submits a name that already exists in the organisation
- **THEN** nothing is created and the owner is told the name is taken

#### Scenario: Guest tries to create one
- **WHEN** a participant who is not the owner tries to create a repository
- **THEN** the system refuses

### Requirement: Creation is only offered where it can work
The system SHALL offer repository creation only when the connected GitHub installation belongs to an organisation and has permission to create repositories, and SHALL otherwise explain what is missing.

#### Scenario: Personal account
- **WHEN** the meeting is connected to an installation on a personal account
- **THEN** creation is not offered and the owner is told it works for organisations only

#### Scenario: Permission missing
- **WHEN** the installation lacks permission to create repositories
- **THEN** creation is not offered and the owner is told which permission to approve

### Requirement: Agent runs work on an empty repository
The system SHALL allow spec and implementation runs on a repository that has no commits. The first run SHALL create the default branch with an initial commit before putting its own work on a separate branch.

#### Scenario: First spec in a new repository
- **WHEN** the owner starts a spec run on a repository with no commits
- **THEN** the repository ends up with a default branch and a spec branch with an open pull request against it

### Requirement: Combined first run for a new repository
The system SHALL let the owner start, for a repository created in the meeting, a single run that writes the first specification and implements it, producing one pull request that contains both.

#### Scenario: Idea to first code
- **WHEN** the owner starts the combined run on a newly created repository
- **THEN** one pull request is opened that contains the specification and a first implementation of it
