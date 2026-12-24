# Spec Delta

## MODIFIED Requirements

### Requirement: Choosing a repository through GitHub
The system SHALL let the owner and developers of a project connect GitHub and choose one of the repositories they gave access to, for the whole project.

#### Scenario: Connecting
- **WHEN** a developer grants access to a repository at GitHub and returns
- **THEN** they can choose it for the project and every later meeting works on it

## REMOVED Requirements

### Requirement: Connection is offered again
**Reason**: It offered one person's repositories to everybody else.
**Migration**: The connection stays with its project; meetings of the project use it without connecting again.
