# Meet

Video meetings for software teams and their clients. What is said is transcribed
and sorted by topic while people talk, turned into action items and an OpenSpec
specification on a branch of the project's repository, and summed up in a
protocol.

## The meeting room

The call, and beside it (below it on a phone) one panel with three tabs:

| Tab | What it is |
|---|---|
| **Conversation** | *Topics*: the current topic, where it stands, and the earlier ones, kept up to date while people talk. *Transcript*: every line, under its topic. |
| **Results** | Action items, then the specification written from them, then the protocol. "Copy whole meeting" puts all of it on the clipboard as Markdown. |
| **Setup** | Notes and links, spoken language and names. |

Meetings belong to a **project**, which has one repository and its people. Owners
and developers control what costs money or writes to the repository; clients see
everything. Guests join a single meeting by link, without an account.

## Architecture

```
Browser (per participant)
  ├─ LiveKit room  ── audio/video grid (@livekit/components-react)
  ├─ mic audio ──► Deepgram WS (direct, short-lived key) ──► transcript text
  │                         ├─► published over the LiveKit data channel (speaker = identity)
  │                         └─► POST /api/meetings/[id]/transcript (persisted)
  └─ one developer: new lines ──► POST .../topics every few lines

Next.js API routes (Node)
  ├─ /api/token            LiveKit JWT (livekit-server-sdk)
  ├─ /api/deepgram/token   short-lived Deepgram grant token
  ├─ /api/meetings...      CRUD + transcript / context (Drizzle + Postgres)
  ├─ .../topics            sorts new lines into topics (small, fast model)
  └─ .../action-items, .../protocol   Claude over transcript + context

Access: every route asks src/lib/access.ts first (requireUser, projectAccess,
meetingAccess). Members have a role in the project; joining a call gives a signed
pass for that meeting. `npm test` fails for a route without a check.

One copy of the meeting: loadMeeting() (src/lib/meeting.ts) feeds the first render
and every re-read; useMeeting() holds it in the browser and re-reads on a sync signal.
```

**Why transcription is client-side, per participant:** each browser streams its
own mic to Deepgram with a short-lived server-minted token, then shares the
result over LiveKit's data channel. This avoids running a separate LiveKit
Agents worker (Next.js can't host one inline) and gives speaker attribution for
free (one mic = one speaker). The production path — a server-side LiveKit Agents
worker with the Deepgram plugin — is noted as future work.

## Tech stack

Next.js 16 (App Router) · TypeScript · Tailwind · LiveKit · Deepgram · Anthropic
Claude (`ANTHROPIC_MODEL`, default `claude-opus-5-6`) · Octokit · Drizzle ORM + PostgreSQL.

## Coding agent (meeting → merge request)

Agent work goes through a specification: **Results → Specification → Write**
starts an **Anthropic Managed Agents** session that writes the action items up as
an OpenSpec change on a new branch and opens a draft pull request. **Implement
this spec** starts a second session on that branch. **Merge** is done server-side
through the GitHub API; the agent never merges.

One-time setup creates the persistent agent + environment:

```bash
npm run setup:agent   # prints AGENT_ID / ENVIRONMENT_ID / VAULT_ID
```

**Connecting GitHub per project (recommended):** register a **GitHub App** as
described in [DEPLOY.md](DEPLOY.md). A developer signs in to GitHub on the project
page and chooses one of the repositories they can write to. Each run gets a
**short-lived, repo-scoped installation token** (held in an ephemeral per-run vault
that's archived when the run finishes).

**Fallback:** if no App is configured, set a global `GITHUB_PAT` + `VAULT_ID`
(from `setup:agent`) and all projects share that token.

Requires the Managed Agents beta on your Anthropic account. Repo source is
cloned into Anthropic's hosted sandbox.

## Planned work (OpenSpec)

Features are specified before they are built, as OpenSpec changes under
`openspec/changes/<name>/` (proposal, spec deltas, design, tasks).

```bash
npx @fission-ai/openspec list            # changes in flight
npx @fission-ai/openspec show <name>     # read one
npx @fission-ai/openspec validate --all --strict
```

In Claude Code, `/openspec-propose "idea"` drafts a new change and
`/openspec-apply-change <name>` implements one.

## Agent sessions

Three kinds of work, three separate contexts, with the git branch as the hand-off:

1. **Meeting** — plain Messages API calls from this app (action items, topics,
   protocol). State lives in Postgres.
2. **Specification** — a Managed Agents session that writes an OpenSpec change
   into `openspec/changes/…` of the connected repo and opens a draft PR.
3. **Implementation** — a second Managed Agents session that checks out the spec
   branch and implements exactly that change. It never sees the transcript.

After upgrading, re-run `npm run setup:agent` once (the agent's system prompt
changed) and apply the new migration with `npm run db:migrate`.

Models: set `ANTHROPIC_MODEL` (default `claude-opus-5-6`) and optionally
`ANTHROPIC_AGENT_MODEL` and `ANTHROPIC_LIVE_MODEL` (topics, default
`claude-haiku-5-5`). For models missing from the price table in
`src/lib/usage.ts`, set `ANTHROPIC_PRICE_IN` / `ANTHROPIC_PRICE_OUT` (USD per 1M
tokens) so the cost estimate is right.

## Setup

1. **Install dependencies** (already done if you cloned a built tree):
   ```bash
   npm install
   ```

2. **Configure environment.** Copy `.env.example` to `.env` and fill in:
   - `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` / `NEXT_PUBLIC_LIVEKIT_URL` — from
     [LiveKit Cloud](https://cloud.livekit.io) or a self-hosted server
   - `DEEPGRAM_API_KEY` — from [Deepgram](https://console.deepgram.com)
   - `ANTHROPIC_API_KEY` — from [the Anthropic Console](https://console.anthropic.com)
   - `GITHUB_TOKEN` — optional, for private repos / higher rate limits
   - `DATABASE_URL` — a PostgreSQL connection string (run one locally with
     `docker run -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16`)

3. **Set up the database** (applies the committed migration):
   ```bash
   npm run db:migrate
   ```
   When you change `src/db/schema.ts` during development, run `npm run db:generate`
   to create a new migration, then `npm run db:migrate` to apply it.
   (`npm run db:studio` opens Drizzle Studio to inspect data.)

4. **Run the dev server:**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000.

## Using it

1. Sign in (without `RESEND_API_KEY` the link is printed in the server log) and
   start a meeting in a new project.
2. Open the room in two browser tabs and join with different names to see the
   video grid populate.
3. Speak — the transcript streams into both tabs, labeled per speaker.
4. Connect a repository and add notes or links in the **Setup** tab.
5. Share your screen and hit **Capture to context** for anything worth keeping.
6. In **Results**, generate action items, write the specification and the protocol.

Inspect persisted data with `npm run db:studio` (Drizzle Studio).

## Notes & limitations

- This MVP has no authentication or multi-tenancy; meetings are reachable by
  anyone with the room URL. Add auth before any real-world use.
