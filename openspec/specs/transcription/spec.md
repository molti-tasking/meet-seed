# transcription Specification

## Purpose

Turns what is said in a meeting into text while people talk, attributed to the person who said it.

## Requirements

### Requirement: Everyone is transcribed under their own name
The system SHALL transcribe each participant from their own microphone and attribute the words to them.

#### Scenario: Two people talk
- **WHEN** two participants speak one after the other
- **THEN** each line stands under the name of the person who said it

### Requirement: Words appear while they are spoken
The system SHALL show every participant what is being said as it is spoken, and SHALL keep each finished line with the meeting.

#### Scenario: Joining late
- **WHEN** someone joins after others have talked
- **THEN** they can read the lines said before

### Requirement: Muted means not transcribed
The system MUST NOT send sound to the transcription service while a participant's microphone is off.

#### Scenario: Muted participant speaks
- **WHEN** a participant speaks with the microphone off
- **THEN** nothing they say is transcribed

### Requirement: Language and names
The system SHALL let the owner and developers choose the spoken language, with automatic recognition as the default, and list names that should be spelled correctly.

#### Scenario: Adding a product name
- **WHEN** a developer adds a product name
- **THEN** lines spoken from then on are transcribed with that name as a hint

### Requirement: Meetings work without transcription
The system SHALL keep the call usable when transcription is not available.

#### Scenario: Service not set up
- **WHEN** a meeting is held without a transcription service
- **THEN** video, sound and notes work and no transcript appears
