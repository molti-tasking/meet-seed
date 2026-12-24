# meetings Specification

## Purpose

Lets a software team hold a video meeting with their client in the browser, started in a moment and joined by link.

## Requirements

### Requirement: Anyone can start a meeting
The system SHALL let a visitor start a meeting with a title and, optionally, a repository, whether or not they are signed in.

#### Scenario: Starting a meeting
- **WHEN** a visitor enters a title and starts the meeting
- **THEN** the meeting exists and they are taken to its room

### Requirement: Joining by link
The system SHALL let anyone who has the link join the meeting by entering a name, without an account.

#### Scenario: Client joins from a phone
- **WHEN** a client opens the link on a phone and enters a name
- **THEN** they are in the video call under that name

#### Scenario: No name given
- **WHEN** someone joins without entering a name
- **THEN** they take part as "Guest"

### Requirement: A meeting has one owner
The system SHALL treat the person who started the meeting as its owner: by their account if they were signed in, otherwise by the browser they started it in. In a meeting owned by an account, the server SHALL refuse the owner's actions to everyone else.

#### Scenario: Owner returns on another device
- **WHEN** the owner of a meeting started while signed in opens it elsewhere and is signed in there
- **THEN** they are the owner there too

#### Scenario: Someone else tries an owner's action
- **WHEN** a participant asks the server to start an agent in a meeting owned by another account
- **THEN** the server refuses

### Requirement: Video, sound and screen
The system SHALL provide video, sound and screen sharing for all participants.

#### Scenario: Sharing a screen
- **WHEN** a participant shares their screen
- **THEN** every participant sees it

### Requirement: Inviting
The system SHALL let the owner pass on the meeting's link through the device's share function, or copy it where there is none.

#### Scenario: Inviting from a phone
- **WHEN** the owner chooses to invite on a phone
- **THEN** the share function of the phone opens with the link

### Requirement: Finding earlier meetings
The system SHALL list earlier meetings on the start page: a signed-in person's own, and those started by nobody signed in.

#### Scenario: Another person's meeting
- **WHEN** a signed-in person opens the start page
- **THEN** meetings owned by other accounts are not listed
