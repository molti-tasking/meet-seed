# Proposal

## Why

Not everything said in a meeting belongs in the record: small talk at the start, or commercial topics at the end. Today every participant's speech is transcribed for the whole call, and the only way to keep something out is to mute.

## What Changes

- The meeting owner can pause and resume transcription for the whole meeting.
- While paused, no participant's speech is sent to the transcription service or stored.
- Everyone sees whether transcription is on or paused.
- The server refuses transcript lines while the meeting is paused, so a guest's browser cannot keep recording.

## Capabilities

### New Capabilities
- `transcription-control`: who can switch a meeting's transcription on and off, what happens to speech while it is off, and how participants are told.

### Modified Capabilities

## Impact

- `Meeting` table: a new flag for the transcription state.
- `PATCH /api/meetings/[id]`, `POST /api/meetings/[id]/transcript`, `POST /api/deepgram/token`.
- `useConversation` and `useDeepgramTranscription` (already has an `enabled` switch that is hard-wired to on).
- Protocol and action items simply see fewer transcript lines; no change needed there.
