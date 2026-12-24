# Design

## Context

Runs are rows in `CodeChangeRequest`; an implementation points at its spec run through `specRequestId`. Action items had no link to either, and a pull request merged on GitHub was never noticed.

## Decisions

- **Derived, not stored**: an item points at the spec run that covers it; `itemProgress()` works the status out from there. Only ticking off by hand is stored. Alternative: a status column kept in step by every route — rejected, it drifts.
- **Reopening lets go of the run**, otherwise a merged one would keep the item done.
- **GitHub is asked when the owner's browser polls a run**, at most once a minute per run. Alternative: webhooks — better once the app is shared, needs a public endpoint and a secret.
- **A specification merged on its own does not finish an item**; only an implementation does.

## Risks / Trade-offs

- Nothing is checked while the owner is out of the room → the status is brought up to date when they open the meeting.
- One specification covers several items, so they all become done together even if the implementation missed one → reopen it by hand; the spec review proposal addresses the cause.
