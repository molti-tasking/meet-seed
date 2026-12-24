# Spec Delta

## Purpose

Lets a person use Meet for a call held in another application, such as Microsoft Teams, without the other participants having to join Meet.

## ADDED Requirements

### Requirement: Listening to a call elsewhere
The system SHALL let the owner start a meeting that listens to a call in another application on their computer, transcribing both their own microphone and the sound of that call.

#### Scenario: Teams meeting with two client employees
- **WHEN** the owner is in a Teams call with two people and starts listening
- **THEN** what all three say appears in the transcript, and the two others have neither joined nor installed anything

#### Scenario: Results
- **WHEN** the call is over
- **THEN** action items, specification and protocol can be made as from any other meeting

### Requirement: Only after everybody agreed
The system MUST NOT listen before the owner has confirmed that everybody in the call agreed. It SHALL keep who confirmed this and when, and SHALL offer a sentence with which to ask.

#### Scenario: Not confirmed
- **WHEN** the owner has not confirmed the agreement
- **THEN** listening cannot be started

#### Scenario: Someone withdraws
- **WHEN** a participant no longer agrees and the owner stops listening
- **THEN** nothing said from then on is transcribed

### Requirement: Sound and picture are not kept
The system SHALL keep only the text. It MUST NOT store the sound of the call, and MUST NOT send or store the picture the browser captures along with it.

#### Scenario: After the call
- **WHEN** the call is over
- **THEN** there is a transcript and no recording

### Requirement: Telling voices apart
The system SHALL attribute the owner's words to the owner, tell the voices in the call apart, and let the owner and developers name them, for lines already spoken as well.

#### Scenario: Naming a voice
- **WHEN** the owner names "Speaker 1" as "Ms Berger"
- **THEN** all earlier and later lines of that voice carry her name

### Requirement: The owner can see that it works
The system SHALL show whether the microphone and the call are being heard, and SHALL say what to do when no sound arrives or the browser cannot capture it.

#### Scenario: Shared without sound
- **WHEN** the owner shares the call but does not include its sound
- **THEN** the system says that the others cannot be heard and how to change it

#### Scenario: Sharing ends
- **WHEN** the sharing is ended in the browser during the call
- **THEN** the owner is told at once that the call is no longer heard and can resume
