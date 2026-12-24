# Tasks

## 1. Data

- [ ] 1.1 Tables `Project`, `ProjectMember`, `ProjectInvite` and `Meeting.projectId`
- [ ] 1.2 Migration of existing meetings, tried on a copy of the live data

## 2. Access

- [ ] 2.1 `access()` with roles and guest pass, with unit tests
- [ ] 2.2 Use it in every route; replace `ownerGuard`
- [ ] 2.3 Test that fails when a route has no check
- [ ] 2.4 Guest pass from `/api/token`; speaker names from the pass

## 3. GitHub

- [ ] 3.1 User authorization in the callback and the check against the user's installations
- [ ] 3.2 Choose an existing installation; remove both automatic fallbacks
- [ ] 3.3 New settings in `DEPLOY.md`, `/help/github` and the health check

## 4. Interface

- [ ] 4.1 Start page: my projects, start a meeting in one or in a new one
- [ ] 4.2 Project page: meetings with protocols, repository, members and invitations
- [ ] 4.3 Setup in the room without repository and people
- [ ] 4.4 Usage per project

## 5. Verification

- [ ] 5.1 Each scenario against a local database, as owner, developer, client, guest and stranger
- [ ] 5.2 Two GitHub accounts: neither sees the other's repositories
- [ ] 5.3 Phone size for the start page and the project page
