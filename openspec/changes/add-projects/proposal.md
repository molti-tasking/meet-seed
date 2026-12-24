# Proposal

## Why

Several products are developed at the same time, but every meeting stands alone and is connected to its repository again each time. There is no place that belongs to a product, and no members to show it to. At the same time the tool is public: anyone can start a meeting without signing in and is offered the GitHub connection of an earlier meeting.

## What Changes

- A project has a name, one GitHub repository (optional), members and its meetings.
- Signed-in people see their projects on the start page and open a project page with its meetings, protocols and members.
- Members are invited by email and are owner, developer or client. Everyone in a project sees all of it.
- **BREAKING** Starting a meeting needs a signed-in member of a project. Guests still join by link without an account.
- **BREAKING** The GitHub connection belongs to the project. It is no longer taken over from other meetings, and Meet checks with GitHub that the person connecting it may use it.
- Every change to a meeting is checked on the server: by membership for members, by a signed pass for guests.
- The usage page shows a person only their own projects.

## Capabilities

### New Capabilities
- `projects`: what a project is, who belongs to it and what they can see and do.
- `project-access`: how the server decides who may read, change and spend.

### Modified Capabilities
- `meetings`: started by members of a project; run by its developers.
- `repository-connection`: belongs to the project.
- `usage-overview`: private to the project.
- `meeting-room`: controls follow the role in the project.

## Impact

- New tables `Project`, `ProjectMember`, `ProjectInvite`; new column `Meeting.projectId`. Repository and GitHub connection move from the meeting to the project.
- All routes under `/api/meetings`, `/api/github`, `/api/token` and `/api/deepgram/token`; the start page and the usage page; `RepositoryPicker` moves from Setup to the project.
- The GitHub App needs its client ID and secret in the environment and a Callback URL.
- Supersedes the guest identity planned in `share-decisions-with-participants` (tasks 1.1 and 1.2).
