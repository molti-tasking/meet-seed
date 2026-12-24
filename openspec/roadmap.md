# Roadmap: from meeting tool to project workspace

The project becomes the home of a software product: what it does, what is being
changed and why. Meetings are one way to work on it; asking and writing something
down between meetings are the others.

## Principles

- **GitHub is the source of truth.** OpenSpec is read from the repository. Meet
  keeps no second status that someone has to maintain.
- **Cards move because something happened**, not because someone dragged them.
- **OpenSpec is for features, not a requirement.** Small fixes and projects
  without OpenSpec go through the same board without a specification.
- **Every member of a project sees all of it**: board, specifications, protocols.
- **Specifications are in English.** People may talk, write and ask in their own
  language, German included.
- **One repository per project** for now. GitHub first, GitLab later.

## Steps

| # | Step | Usable result |
|---|---|---|
| 1 | Projects and access (`add-projects`) | Each product has its own space with members, repository and meetings |
| 2 | Board and requests | Everyone sees what is planned, under way and done; requirements can be typed in or pasted, for example from interview notes; small fixes go to an agent without a specification |
| 3 | Read OpenSpec | Main specs, open changes with tasks and design, and the archive are readable in the project and feed the board |
| 4 | Close the loop | After a merge the change is archived and the main specs are updated |
| 5 | Ask the project | A chat, also in German: "Do we have A?" is answered with links to where it says so, and "please add C" becomes a request |
| 6 | Meetings that know the project | Open requests are at hand in the call and new ones are matched to what exists |

Step 1 is built. Of step 3, the current features are built (`show-current-features`);
open changes, tasks and the archive are still to come. Each further step gets its own change when it is next.

## How this fits the open proposals

- `toggle-transcription` stands on its own and can be built at any time.
- `listen-to-external-calls` (Microsoft Teams and others) needs no other step, but
  comes after step 1 so that client conversations are protected. Its first task is
  a trial that can happen at any time.
- `share-decisions-with-participants` uses the guest identity from step 1.
- `review-spec-with-fresh-context` fits after step 4.
- `create-repository-from-meeting` becomes "create a repository for a project".
- Step 2 changes one rule of `meeting-room`: code may be written without a
  specification if the request is marked as a small fix.

## Still to be tried in practice

Built, merged and archived, but only tested with simulated services so far.
What turns up becomes a new change.

- A real meeting with two people: do the topics hold up with real speech?
- One action item from specification to merge with real agents.
