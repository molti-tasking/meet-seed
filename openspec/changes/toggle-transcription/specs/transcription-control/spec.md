# Spec Delta

## Purpose

Lets the meeting owner decide which parts of a meeting are transcribed, so that off-topic or confidential conversation stays out of the record.

## ADDED Requirements

### Requirement: Owner can pause and resume transcription
The system SHALL let the meeting owner pause and resume transcription for the whole meeting at any time. Transcription SHALL be on when a meeting starts.

#### Scenario: Owner pauses
- **WHEN** the owner pauses transcription
- **THEN** transcription stops for every participant within a few seconds

#### Scenario: Owner resumes
- **WHEN** the owner resumes transcription
- **THEN** speech from that moment on is transcribed again for every participant

#### Scenario: Guest tries to change it
- **WHEN** a participant who is not the owner tries to pause or resume transcription
- **THEN** the system refuses and the state does not change

### Requirement: Nothing is recorded while paused
While transcription is paused, the system MUST NOT send any participant's speech to the transcription service and MUST NOT store transcript lines for the meeting.

#### Scenario: Speech during a pause
- **WHEN** a participant speaks while transcription is paused
- **THEN** no transcript line for that speech appears, during or after the pause

#### Scenario: A client ignores the pause
- **WHEN** a participant's browser submits a transcript line while the meeting is paused
- **THEN** the server rejects it and stores nothing

### Requirement: Participants can see the transcription state
The system SHALL show every participant whether transcription is currently on or paused, and SHALL mark in the transcript where a pause began and ended without revealing what was said.

#### Scenario: Joining during a pause
- **WHEN** a participant joins while transcription is paused
- **THEN** they see that transcription is paused and their speech is not transcribed

#### Scenario: Reading the transcript later
- **WHEN** someone reads the transcript of a meeting that had a pause
- **THEN** they see a marker where the pause was, with no content from the paused period
