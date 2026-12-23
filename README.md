# Meeting Intelligence for Software Consulting

An online meeting tool for software consulting that **captures itself** — so key
users and project managers can verbalize ideas without losing the details to
incomplete notes. It reduces cognitive load by recording the full meeting
context automatically: live transcription, shared-surface interactions, attached
reference material, and a connected codebase — then turns all of it into
concrete technical action items.

> ### The original idea
> Key users and project managers sit together in an online meeting and discuss
> problems and questions about software. They verbalize their ideas and want to
> find solutions. Traditionally they take notes and execute them afterwards, but
> many details are missing because the notes and the meeting context are lost.
> This project improves that through live transcription, session-recorded shared
> websites (DOM interactions), upfront/meanwhile context (notes, links, a
> connected GitHub repo), and contextual technical action items for the next
> steps.

## Features

| Status | Feature |
|--------|---------|
| ✅ MVP | Create / join a meeting room (LiveKit video + audio) |
| ✅ MVP | Live transcription, per-speaker (Deepgram), shared across participants |
| ✅ MVP | Context inputs: notes, reference links, connect a GitHub repo |
| ✅ MVP | AI-generated technical action items from transcript + context (Claude) |
| ✅ MVP | Kick off a coding agent that implements the action items and opens a PR (Anthropic Managed Agents), with one-click merge |
| ✅ | Spec-first agents: **Write spec** turns action items into an OpenSpec change on a `spec/…` branch (draft PR, no code); **Implement this spec** starts a separate session that only sees that branch |
| ✅ | Meeting protocol: participants, decisions, open questions, action items and links to the branches / PRs |
| ✅ | Server-side owner: a meeting created while signed in is controlled by that user (start agents, merge, write protocol) |
| ✅ | Phone layout for the meeting room, an **Invite** button (copy link / share sheet), and a read-only guest view |
| 🔜 Next | Email-inbox context ingestion; GitHub OAuth app for per-room repo connection |
| 🔜 Next | Cross-origin external-site DOM capture (needs injected script / extension) |
| 🔜 Next | Server-side LiveKit Agents transcription for recording-grade accuracy |

## Architecture

```
Browser (per participant)
  ├─ LiveKit room  ── audio/video grid (@livekit/components-react)
  ├─ mic audio ──► Deepgram WS (direct, short-lived key) ──► transcript text
  │                         ├─► published over the LiveKit data channel (speaker = identity)
  │                         └─► POST /api/meetings/[id]/transcript (persisted)
  └─ context inputs + "Generate action items"

Next.js API routes (Node)
  ├─ /api/token            LiveKit JWT (livekit-server-sdk)
  ├─ /api/deepgram/token   short-lived Deepgram grant token
  ├─ /api/meetings...      CRUD + transcript / context (Drizzle + Postgres)
  ├─ /api/github/inspect   repo tree + key files (Octokit)
  └─ .../action-items      Claude over the assembled context (@anthropic-ai/sdk)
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

From a meeting with action items and a connected GitHub repo, **Create merge
request** kicks off an **Anthropic Managed Agents** session: it clones the repo
into Anthropic's sandbox, implements the action items on a new branch, and opens
a pull request. The panel polls until the PR is ready, then offers a one-click
**Merge** (done server-side via the GitHub API — the agent never merges).

One-time setup creates the persistent agent + environment:

```bash
npm run setup:agent   # prints AGENT_ID / ENVIRONMENT_ID / VAULT_ID
```

**Connecting GitHub per meeting (recommended):** register a **GitHub App**
(Contents + Pull requests: write, Metadata: read) with its Setup URL pointed at
`/api/github/app/callback`, and set `GITHUB_APP_ID` / `GITHUB_APP_SLUG` /
`GITHUB_APP_PRIVATE_KEY`. Each room then has a **Connect GitHub App** button; on
install we store the installation and mint a **short-lived, repo-scoped
installation token per run** (held in an ephemeral per-run vault that's archived
when the run finishes). No long-lived PAT is stored.

**Fallback:** if no App is configured, set a global `GITHUB_PAT` + `VAULT_ID`
(from `setup:agent`) and all rooms share that token.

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
`ANTHROPIC_AGENT_MODEL`. For models missing from the price table in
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

1. Create a meeting (optionally attach a GitHub repo URL).
2. Open the room in two browser tabs and join with different names to see the
   video grid populate.
3. Speak — the transcript streams into both tabs, labeled per speaker.
4. Add notes / links / a GitHub repo in the **Context** tab.
5. Share your screen and hit **Capture to context** for anything worth keeping.
6. Click **Generate** in the action-items panel to get technical next steps from
   Claude, grounded in the transcript and attached context.

Inspect persisted data with `npm run db:studio` (Drizzle Studio).

## Notes & limitations

- This MVP has no authentication or multi-tenancy; meetings are reachable by
  anyone with the room URL. Add auth before any real-world use.
