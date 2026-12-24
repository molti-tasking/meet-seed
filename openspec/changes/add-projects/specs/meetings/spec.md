# Spec Delta

## MODIFIED Requirements

### Requirement: A meeting has one owner
The system SHALL let the person who started a meeting and the developers and owners of its project run it, by their account. The server SHALL refuse these actions to everyone else.

#### Scenario: Owner returns on another device
- **WHEN** the owner of a meeting opens it elsewhere and is signed in there
- **THEN** they are the owner there too

#### Scenario: Colleague takes over
- **WHEN** another developer of the project opens the meeting
- **THEN** they can write the protocol and start agents like the person who started it

#### Scenario: Someone else tries an owner's action
- **WHEN** a participant without that role asks the server to start an agent
- **THEN** the server refuses

### Requirement: Finding earlier meetings
The system SHALL list earlier meetings in their project, for its members only.

#### Scenario: Another person's meeting
- **WHEN** a signed-in person opens the start page
- **THEN** only meetings of their own projects can be found

## REMOVED Requirements

### Requirement: Anyone can start a meeting
**Reason**: Starting a meeting spends money and gives access to a repository.
**Migration**: Sign in first; a new project can be created in the same step. Guests still join by link.
