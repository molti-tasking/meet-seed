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
- **Guest pass**: `POST /api/token` already issues the LiveKit token and stays open to everyone with the link. It additionally sets a signed cookie with meeting, identity, name and expiry. Name and identity of transcript lines come from it, not from the request.
- **Roles come from membership**, not from the LiveKit data channel. `useMeetingRoles` and the People section of Setup go away; members are managed on the project page.
- **GitHub connection with user authorization**: "Connect GitHub" sends the person to GitHub's sign-in, not to the installation page. Afterwards Meet lists the repositories GitHub says they can write to, across all installations they can reach, and stores the one they choose together with its installation. The identifier GitHub adds after an installation is ignored. The person's token stays encrypted in their own browser for ten minutes and is not stored.
- **A connection is good for one repository**: agents and merges run only while the meeting's repository is the one the project is connected to. Otherwise someone could type a name first and connect something else afterwards.
- **The server's own GitHub token is off when a GitHub App is configured**, because it would reach repositories the person asking has no right to. Alternative: check that the installing account matches the email — rejected, unreliable.
- **Every meeting has a project**, and typing a new name creates it. Alternative: meetings without a project — rejected, it keeps a second set of rules alive for good.
- **Repository on the project; the meeting keeps the one it was held with**, so old branches and links stay right when a project changes its repository.
- **Clients see everything readable**, agent activity included, as decided. Only cost is left out.

- **Invitations go by email address**, so signing in with GitHub is refused when GitHub has not confirmed the address; anyone can enter someone else's there.
- **One browser sorts the topics**: of the developers in the call, the one whose identity sorts first. The server marks developers in their LiveKit token.

## Risks / Trade-offs

- Anyone who can receive an email can sign in, create a project and use the server's API keys. This is accepted for now → the usage page shows it per project; a list of allowed addresses can be added in one place if it is abused.
- Clients can read all protocols, including those of meetings they were not in → say so in the invitation; internal topics need their own project until something finer is wanted.
- Two more GitHub App values and a Callback URL → the health check reports when they are missing.

## Migration Plan

1. Create the tables. For each owner, group their meetings by repository into projects; meetings without a repository go into one project named "Earlier meetings".
2. Meetings without an owner are not assigned to anyone. They can still be read by link and no longer changed. The deployment can name an address that receives them (`ADOPT_MEETINGS_EMAIL`).
3. GitHub connections are not carried over. Nobody had checked whose they were, and any meeting could have taken over another's. Each project keeps the name of its repository and connects once.

Rolling back leaves the new tables unused; the meeting columns are kept until a later change.

## Open Questions

None. Decided: clients join meetings but do not start them.
