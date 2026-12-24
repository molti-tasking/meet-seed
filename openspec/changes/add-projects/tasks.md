# Tasks

## 1. Data

- [x] 1.1 Tables `Project`, `ProjectMember`, `ProjectInvite` and `Meeting.projectId`
- [x] 1.2 Migration of existing meetings, tried on made-up data of the same kind

## 2. Access

- [x] 2.1 `access()` with roles and guest pass, with unit tests
- [x] 2.2 Use it in every route; replace `ownerGuard`
- [x] 2.3 Test that fails when a route has no check
- [x] 2.4 Guest pass from `/api/token`; speaker names from the pass

## 3. GitHub

- [x] 3.1 User authorization in the callback and the check against the user's installations
- [x] 3.2 Choose among the repositories the person can write to; remove both automatic fallbacks
- [x] 3.3 New settings in `DEPLOY.md`, `/help/github` and the health check

## 4. Interface

- [x] 4.1 Start page: my projects, start a meeting in one or in a new one
- [x] 4.2 Project page: meetings with protocols, repository, members and invitations
- [x] 4.3 Setup in the room without repository and people
- [x] 4.4 Usage per project

## 5. Verification

- [x] 5.1 Each scenario against a local database, as owner, developer, client, guest and stranger
- [x] 5.2 Two simulated GitHub accounts: neither sees the other's repositories
- [ ] 5.3 The same with the real GitHub App
- [x] 5.4 Phone size for the start page and the project page
