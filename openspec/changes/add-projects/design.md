# Design

## Context

Meetings carry `githubRepoUrl`, `githubInstallationId` and `ownerId`. `ownerGuard` protects agents, protocol and topics, but lets everything through for meetings without an owner. Eight routes that write or cost money have no check. The repository list falls back to the installation of the latest meeting, or to the only one that exists. The callback stores whatever `installation_id` it is given; GitHub's documentation warns that this value can be made up. The usage page lists all meetings for anyone.

## Goals / Non-Goals

- Goal: one place that decides access, used by every route.
- Goal: keep joining a call as easy as opening a link.
- Non-goal: the board, OpenSpec reading and the project chat (see `openspec/roadmap.md`).
- Non-goal: teams or billing above projects, several repositories, GitLab.

## Decisions

- **One access function**: `access(meetingOrProject, request)` returns owner, developer, client, guest or none, and each route names the least it needs. It replaces `ownerGuard`. A test lists every route file and fails if one has no check, so a new route cannot be forgotten.
- **Guest pass**: `POST /api/token` already issues the LiveKit token. It additionally sets a signed cookie with meeting, identity, name and expiry. Name and identity of transcript lines come from it, not from the request.
- **Roles come from membership**, not from the LiveKit data channel. `useMeetingRoles` and the People section of Setup go away; members are managed on the project page.
- **GitHub connection with user authorization**: the App requests user authorization during installation. The callback exchanges the code and accepts only an installation that GitHub lists for that user. The same list offers installations that already exist, which replaces the automatic fallback. The user's token is used once and not stored. Alternative: check that the installing account matches the email — rejected, unreliable.
- **Every meeting has a project**, and typing a new name creates it. Alternative: meetings without a project — rejected, it keeps a second set of rules alive for good.
- **Repository on the project; the meeting keeps the one it was held with**, so old branches and links stay right when a project changes its repository.
- **Clients see everything readable**, agent activity included, as decided. Only cost is left out.

## Risks / Trade-offs

- Anyone who can receive an email can sign in, create a project and use the server's API keys. This is accepted for now → the usage page shows it per project; a list of allowed addresses can be added in one place if it is abused.
- Clients can read all protocols, including those of meetings they were not in → say so in the invitation; internal topics need their own project until something finer is wanted.
- Two more GitHub App settings → the health check reports when they are missing.

## Migration Plan

1. Create the tables. For each owner, group their meetings by repository into projects; meetings without a repository go into one project named "Earlier meetings".
2. Meetings without an owner are not assigned to anyone. They can still be read by link and no longer changed. The deployment can name an address that receives them (`ADOPT_MEETINGS_EMAIL`).
3. Carried-over GitHub connections stay with the project of the meeting they were stored on.

Rolling back leaves the new tables unused; the meeting columns are kept until a later change.

## Open Questions

- Should a client be able to start a meeting on their own, or only join?
