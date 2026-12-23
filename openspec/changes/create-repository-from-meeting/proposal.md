# Proposal

## Why

A meeting can only work with a repository that already exists. When two people have an idea and want to turn it into software on the spot, they first have to leave the meeting, create a repository on GitHub and connect it.

## What Changes

- The owner can create a new GitHub repository from inside the meeting and it becomes the meeting's repository.
- Creation is offered for organisations where the GitHub App is installed with permission to create repositories. Personal accounts are not supported in this change, because GitHub App installations cannot create repositories there.
- Spec and implementation runs work on an empty repository: the first run sets up the initial commit and the OpenSpec structure.
- For a brand-new repository the owner can start one combined run that writes the first spec and a first implementation.

## Capabilities

### New Capabilities
- `repository-creation`: creating a repository from a meeting, where that is possible, and how agent runs behave on a repository with no history.

### Modified Capabilities

## Impact

- GitHub App permissions: needs repository creation (GitHub's narrower `repository_creation: write`, or repository administration on older setups). Existing installations must approve the new permission.
- New route to create a repository; `githubApp.ts` gains the installation's account type and login.
- `RepositoryPicker`: a "New repository" form next to the repository picker.
- `agents.ts`: briefs handle an empty repository; a combined first run.
- `DEPLOY.md` and `/help/github`: the extra permission.
