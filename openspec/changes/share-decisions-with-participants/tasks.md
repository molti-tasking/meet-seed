# Tasks

## 1. Identity

- [ ] 1.1 Issue a signed participant token from `POST /api/token` and send it with meeting API requests
- [ ] 1.2 Add a helper that resolves a request to owner, known participant, or anonymous

## 2. Data and API

- [ ] 2.1 Add `MeetingQuestion` and `MeetingAnswer` tables and generate the migration
- [ ] 2.2 List route with owner / participant visibility
- [ ] 2.3 Owner routes: create, share, withdraw, answer, confirm, reopen
- [ ] 2.4 Participant route: answer a shared question

## 3. Interface

- [ ] 3.1 Decisions panel: owner view with share and confirm controls
- [ ] 3.2 Guest view: shared questions, choices, answers so far
- [ ] 3.3 Sync signal so new and shared questions appear for everyone

## 4. Sources of questions

- [ ] 4.1 Extend the spec agent's result contract with a questions block and store it when the run finishes
- [ ] 4.2 Feed a confirmed answer back to the running spec session as a follow-up message

## 5. Protocol

- [ ] 5.1 Add closed questions as decisions and open ones as open questions

## 6. Verification

- [ ] 6.1 As a guest, request the list and confirm unshared questions are absent
- [ ] 6.2 As a guest, try to close a question and confirm the refusal
