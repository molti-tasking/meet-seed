# Spec Delta

## Purpose

Makes sure that only the right people can read a project, change it, use its GitHub connection and spend money on it, whatever the interface shows.

## ADDED Requirements

### Requirement: Roles decide what a member may do
The system SHALL enforce on the server that clients may read, add notes and join meetings; that developers may in addition start meetings, edit results, write protocols and specifications, start agents, merge and connect the repository; and that only owners may change roles, remove members and delete the project.

#### Scenario: Client calls an endpoint directly
- **WHEN** a client sends a request that would start an agent
- **THEN** the server refuses it and nothing starts

### Requirement: Guests can only take part in their meeting
The system SHALL let people join a meeting by its link without an account and SHALL give them a pass that is valid only for that meeting and for a limited time. With it they may speak, be transcribed, add notes and read that meeting's results.

#### Scenario: Guest speaks
- **WHEN** a guest who joined by link speaks
- **THEN** their words are stored under the name in their pass

#### Scenario: Guest changes the meeting
- **WHEN** a guest sends a request to edit an action item, change settings or generate results
- **THEN** the server refuses it

#### Scenario: No pass
- **WHEN** a request to add a transcript line or to get transcription access arrives without a pass or a membership
- **THEN** the server refuses it

### Requirement: Nothing is started without signing in
The system SHALL refuse to create meetings and projects for people who are not signed in.

#### Scenario: Anonymous visitor
- **WHEN** a visitor who is not signed in tries to start a meeting
- **THEN** they are asked to sign in and no meeting is created

### Requirement: GitHub connections belong to who may use them
The system SHALL connect a GitHub installation to a project only after GitHub has confirmed that the person connecting it has access to it, and MUST NOT offer an installation or its repositories to any other project by itself.

#### Scenario: Another person's project
- **WHEN** a person without access to an installation opens the repository choice of their own project
- **THEN** they see neither the installation nor any of its repositories

#### Scenario: Made-up installation
- **WHEN** a person returns from GitHub with the identifier of an installation they have no access to
- **THEN** the server refuses to connect it

#### Scenario: Already installed
- **WHEN** a person connects GitHub and the App is already installed on an account they can access
- **THEN** they can choose it without installing it again

### Requirement: Usage is private to the project
The system SHALL show usage and cost of a project only to its owners and developers.

#### Scenario: Visitor opens the usage page
- **WHEN** a visitor who is not signed in opens the usage page
- **THEN** they see no meeting titles and no figures
