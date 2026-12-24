# Spec Delta

## MODIFIED Requirements

### Requirement: A meeting has one owner
The system SHALL let the owners and developers of a project run its meetings, by their account, whoever started them. Where other requirements speak of the owner of a meeting, they mean these people. The server SHALL refuse these actions to everyone else.

#### Scenario: Owner returns on another device
- **WHEN** a developer opens a meeting on another device and is signed in there
- **THEN** they can run it there too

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
