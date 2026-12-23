# Spec Delta

## Purpose

Lets a meeting collect the questions that block a specification and get them answered by the people present, while the meeting owner keeps the final say on every decision.

## ADDED Requirements

### Requirement: Questions are private to the owner until shared
The system SHALL keep each open question visible only to the meeting owner until the owner shares it with the participants.

#### Scenario: New question
- **WHEN** a question is added to a meeting
- **THEN** the owner sees it and no other participant does

#### Scenario: Owner shares a question
- **WHEN** the owner shares a question
- **THEN** every participant, including those who join later, sees the question and its answer choices

#### Scenario: Owner withdraws a shared question
- **WHEN** the owner stops sharing a question that has not been closed
- **THEN** it disappears for the other participants and their answers so far are kept for the owner

### Requirement: Owner can answer any question
The system SHALL let the meeting owner answer any question of the meeting directly, whether or not it is shared.

#### Scenario: Owner answers alone
- **WHEN** the owner answers a question that was never shared
- **THEN** the question is closed with the owner's answer

### Requirement: Participants can answer shared questions
The system SHALL let every participant give one answer to each question that is shared with them, by choosing an offered choice or writing their own, and SHALL show all participants the answers given so far.

#### Scenario: Guest answers
- **WHEN** a guest answers a shared question
- **THEN** the answer is shown to all participants with the guest's name

#### Scenario: Guest changes their answer
- **WHEN** a participant answers a shared question a second time before it is closed
- **THEN** their earlier answer is replaced

#### Scenario: Guest tries to answer an unshared question
- **WHEN** a participant other than the owner submits an answer to a question that is not shared
- **THEN** the system refuses it

### Requirement: Only the owner closes a question
The system SHALL treat a question as decided only when the owner confirms an answer. The owner MAY confirm a participant's answer, give a different one, or reopen a closed question.

#### Scenario: Owner confirms a guest's answer
- **WHEN** the owner confirms an answer given by a guest
- **THEN** the question is closed and the decision records both the answer and who gave it

#### Scenario: Guest tries to close
- **WHEN** a participant other than the owner tries to close or reopen a question
- **THEN** the system refuses it

### Requirement: Decisions appear in the protocol
The system SHALL list every closed question in the meeting protocol as a decision, with its answer and the name of the person who gave it, and SHALL list questions that are still open as open questions.

#### Scenario: Protocol after decisions
- **WHEN** the protocol is written for a meeting with two closed questions and one open question
- **THEN** it shows the two decisions with their answers and the one open question
