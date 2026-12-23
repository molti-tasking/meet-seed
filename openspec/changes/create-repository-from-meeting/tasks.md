# Tasks

## 1. GitHub

- [ ] 1.1 Read the installation's account type, login and permissions in `githubApp.ts`
- [ ] 1.2 Route to create a repository in the installation's organisation behind `ownerGuard`, with clear errors for taken names, personal accounts and missing permission
- [ ] 1.3 Verify whether a created repository must be added to a "selected repositories" installation, and handle it
- [ ] 1.4 Bind the new repository to the meeting and send the context sync signal

## 2. Interface

- [ ] 2.1 "New repository" form in `RepositoryPicker` with name, visibility and confirmation
- [ ] 2.2 Explain why creation is unavailable when it is

## 3. Agents

- [ ] 3.1 Empty-repository instructions in the spec and implementation briefs
- [ ] 3.2 Combined first-run brief and its start control for repositories created in the meeting

## 4. Documentation

- [ ] 4.1 Add the permission to `DEPLOY.md` and `/help/github`

## 5. Verification

- [ ] 5.1 Create a repository in a test organisation and run a spec on it
- [ ] 5.2 Confirm the refusal on a personal-account installation
