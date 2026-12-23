# Tasks

## 1. State

- [ ] 1.1 Add `transcriptionPaused` to the `Meeting` table and generate the migration
- [ ] 1.2 Accept the flag in `PATCH /api/meetings/[id]` behind `ownerGuard`; return it from `GET`

## 2. Enforcement

- [ ] 2.1 Reject `POST /api/meetings/[id]/transcript` with 409 while paused
- [ ] 2.2 Make `POST /api/deepgram/token` take the meeting id and refuse while paused
- [ ] 2.3 Store a marker row when the state changes

## 3. Interface

- [ ] 3.1 Pass the flag to `useDeepgramTranscription({ enabled })` in `useConversation`; the shared meeting state (`useMeeting`) already carries changes to everyone
- [ ] 3.2 Add the owner's pause / resume control and a state indicator visible to everyone
- [ ] 3.3 Render pause markers in the transcript

## 4. Verification

- [ ] 4.1 Two browsers: pause as owner, speak in both, confirm no new lines; resume, confirm lines return
- [ ] 4.2 Post a transcript line by hand while paused and confirm the 409
