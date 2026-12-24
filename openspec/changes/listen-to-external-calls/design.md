# Design

## Context

Each browser opens its own microphone and streams it to Deepgram. One microphone is one speaker, which is how lines get their names. In a Teams call the others arrive mixed into one sound.

## Goals / Non-Goals

- Goal: works for a call the user is in, on their own computer, with nothing to install and nothing for the others to do.
- Non-goals: a bot that joins the call, reading names from Teams, storing sound, phones.

## Decisions

- **Capture in the browser** with `getDisplayMedia` and its sound option. The browser demands a picture as well; it is discarded and never sent.
  - Teams in a Chrome or Edge tab: share that tab with its sound.
  - Teams as an app: share the screen with system sound. Windows offers this. On a Mac it is reported to need Chrome 141 or later and macOS 14.2 or later.
  - Firefox and Safari do not offer system sound; Meet says so before starting.
- **Two separate streams**, microphone and call, each with its own Deepgram connection. This keeps the user's own words apart without guessing.
- **Speaker recognition only on the call stream**, giving "Speaker 1", "Speaker 2" until someone names them. Deepgram's documentation contradicts itself on the option for live streams (`diarize` or `diarize_model`), so this is tried first.
- **Consent is a step, not a hint**: listening cannot start before the user confirms that everybody agreed. Meet stores who confirmed and when, and offers a sentence to read out or paste into the chat of the call.
- **Alternatives rejected for now**: a bot in the Teams call needs approval in the client's Microsoft organisation; a desktop app gives the most reliable sound but has to be built, signed and installed. The desktop app is the way forward if the browser proves too fragile.

## Risks / Trade-offs

- Muting in Teams does not mute Meet → Meet has its own microphone switch and says so.
- With loudspeakers the microphone also hears the others, so lines appear twice → echo cancellation on, headset recommended, tested in the first task.
- System sound includes music and notifications → recommend the tab where possible.
- Voices can be confused → names are correctable and the protocol does not present them as certain.
- Consent and information duties (in Germany § 201 StGB and the GDPR) stay with the user → to be checked by a lawyer before this is offered to customers.

## Open Questions

- Several people in one room behind the user's own microphone: also tell them apart?
- Is a confirmation by the user enough as a record, or should participants confirm by link?
