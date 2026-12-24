# Proposal

## Why

Clients often invite to Microsoft Teams. Those meetings leave nothing behind in Meet, because Meet only hears people who join its own room. The person who uses Meet already hears everybody on their computer, so Meet can listen there without the others installing or joining anything.

## What Changes

- A meeting can be started as "listen to a call elsewhere". It has no video call of its own.
- Once everybody has agreed, Meet transcribes two sources on that computer: the microphone, and the sound of the other call.
- Voices in the other call are told apart and can be given names.
- Topics, action items, specification and protocol work as in any other meeting.
- It works with any call that plays on the computer, not only Teams.

## Capabilities

### New Capabilities
- `external-calls`: listening to a call held in another application, with consent, and attributing what is said.

### Modified Capabilities

## Impact

- `useDeepgramTranscription`: takes a sound source instead of always opening the microphone, and reports the speaker of each line.
- `useConversation` and `MeetingRoom`: a room without a video call.
- `Meeting` table: kind of meeting and the confirmed consent. Speaker names can be changed on stored lines.
- Transcription cost is about twice that of one microphone, because two streams run.
