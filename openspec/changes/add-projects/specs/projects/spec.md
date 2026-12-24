# Spec Delta

## Purpose

Gives every software product its own space, so that its repository, people and meetings belong together over time.

## ADDED Requirements

### Requirement: Signed-in people can have several projects
The system SHALL let any signed-in person create projects and SHALL list the projects they belong to, and no others.

#### Scenario: Creating a project
- **WHEN** a signed-in person creates a project with a name
- **THEN** the project exists, they are its owner, and it is in their list

#### Scenario: Someone else's project
- **WHEN** a person opens the address of a project they do not belong to
- **THEN** they are told it does not exist or is not shared with them, without learning its name

### Requirement: A project has at most one repository
The system SHALL let the owner and developers connect one GitHub repository to a project, and SHALL keep the project usable without one.

#### Scenario: Meeting in a connected project
- **WHEN** a meeting is started in a project with a repository
- **THEN** the meeting works on that repository without connecting it again

#### Scenario: Project without a repository
- **WHEN** a project has no repository
- **THEN** meetings, action items and protocols work, and what needs a repository says so

### Requirement: Meetings belong to a project
The system SHALL start every meeting in a project and SHALL list the project's meetings with date, participants and protocol for every member.

#### Scenario: Starting a meeting for a new idea
- **WHEN** a signed-in person starts a meeting and types the name of a project that does not exist yet
- **THEN** the project is created and the meeting starts in it, in one step

#### Scenario: Looking up an earlier meeting
- **WHEN** a member opens the project page
- **THEN** they find the earlier meetings and can read their protocols

### Requirement: Members are invited by email
The system SHALL let the owner and developers invite people by email as developer or client, and SHALL let the owner change roles and remove members.

#### Scenario: Invited person signs in
- **WHEN** a person signs in with an email address that was invited
- **THEN** they are a member of the project with the role from the invitation

#### Scenario: Last owner
- **WHEN** the only owner tries to leave the project or give up the role
- **THEN** the system refuses until there is another owner

### Requirement: Every member sees the whole project
The system SHALL show all members, clients included, the same meetings, results and protocols of the project.

#### Scenario: Client opens the project
- **WHEN** a client opens the project page
- **THEN** they see the same meetings and protocols as a developer
