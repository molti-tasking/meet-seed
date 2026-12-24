# Spec Delta

## MODIFIED Requirements

### Requirement: Choosing a repository through GitHub
The system SHALL let the owner and developers of a project connect GitHub and choose one of the repositories they can write to, for the whole project.

#### Scenario: Connecting
- **WHEN** a developer grants access to a repository at GitHub and returns
- **THEN** they can choose it for the project and every later meeting works on it

### Requirement: Naming a repository
The system SHALL let the owner and developers note a repository by name or address without a connection. Agents SHALL NOT reach it until it is connected, unless the server is set up with one GitHub token for everyone.

#### Scenario: Public repository
- **WHEN** a developer enters the name of a repository
- **THEN** it is shown as the project's repository, and starting a specification asks to connect GitHub

## REMOVED Requirements

### Requirement: Connection is offered again
**Reason**: It offered one person's repositories to everybody else.
**Migration**: The connection stays with its project; meetings of the project use it without connecting again.
