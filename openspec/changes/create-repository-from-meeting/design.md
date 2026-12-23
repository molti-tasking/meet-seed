# Design

## Context

A meeting holds `githubInstallationId` and `githubRepoUrl`; the repos route lists what the installation can access, and agent runs get a short-lived installation token scoped to one repository. Both briefs assume a base branch exists.

## Goals / Non-Goals

- Goal: no long-lived or user-level GitHub credentials are introduced.
- Non-goal: personal accounts (would need GitHub sign-in and user access tokens), templates, choosing a licence or visibility beyond private / public.

## Decisions

- **Create with the installation token** via `POST /orgs/{org}/repos`. GitHub allows this for organisation installations and not for personal ones, hence the scope. The route checks the installation's account type and permissions first and returns a precise reason when creation is not possible.
- **Installations limited to selected repositories**: a repository created by the installation is not automatically in its selection. The route adds it to the installation after creating it; if that is refused, it tells the owner to add it on GitHub. To be verified against GitHub's current behaviour before building.
- **Empty repository handling in the brief**, not in app code: the brief tells the agent that when the repository has no commits it must create the default branch with a README and the OpenSpec structure first. Alternative: seed the repository through the API with `auto_init` — simpler and chosen for the README; the OpenSpec structure stays with the agent.
- **Combined run** is a fourth brief that does spec then implementation in one session on one branch. It deliberately gives up the context separation, which is acceptable for a first version of a new idea where no client reviews the spec.

## Risks / Trade-offs

- Extra permission must be approved by each organisation → detect it and explain, do not fail silently.
- A typo creates a real repository → private by default, name shown for confirmation; deleting is left to GitHub.
- The combined run skips spec review → label it clearly as a quick start; later changes use the normal spec-first path.

## Open Questions

- Should the meeting title be offered as the default repository name?
