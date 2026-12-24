# Deploying to Coolify

This app is a single Next.js container plus a database. The only genuinely
involved piece is **LiveKit** (real-time video needs a media server) — use
LiveKit Cloud unless you have a reason to self-host.

## 0. What you need first

- A running Coolify instance with a wildcard domain or a hostname you can point
  at the app (e.g. `meetings.example.com`).
- **Deepgram** API key and **Anthropic** API key (external SaaS — nothing to host).
- A **LiveKit** server (see step 2).

> ⚠️ **HTTPS is mandatory.** Browsers only grant camera/mic access (`getUserMedia`)
> on `https://` or `localhost`. Coolify provisions TLS automatically via its
> Traefik proxy — just set a domain and it works. Plain HTTP will silently break
> video + transcription.

## 1. The app container

The repo ships a `Dockerfile`. In Coolify:

1. **New Resource → Application → Public/Private Git Repository**, point it at this repo.
2. **Build Pack: `Dockerfile`** (Coolify auto-detects it).
3. Set the **Port** to `3000`.
4. Add a **Domain** (e.g. `https://meetings.example.com`) — TLS is automatic.

### Environment variables (Coolify → Environment Variables)

| Variable                  | Notes                                                                                                                                                                                                                                   |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_LIVEKIT_URL` | **Mark as "Build Variable".** `NEXT_PUBLIC_*` values are baked into the browser bundle at _build_ time, not read at runtime — if it's only a runtime var the client gets `undefined`. The `Dockerfile` already declares it as an `ARG`. |
| `LIVEKIT_API_KEY`         | runtime                                                                                                                                                                                                                                 |
| `LIVEKIT_API_SECRET`      | runtime                                                                                                                                                                                                                                 |
| `DEEPGRAM_API_KEY`        | runtime — the key needs the **Member** role (Deepgram Console → API Keys → Create Key → Advanced). A default key gets `403 Insufficient permissions` and transcription stays off. |
| `ANTHROPIC_API_KEY`       | runtime                                                                                                                                                                                                                                 |
| `DATABASE_URL`            | see step 3                                                                                                                                                                                                                              |

Deepgram and Anthropic are called server-side or browser→SaaS directly, so no
extra proxying or open ports are needed for them.

## 1b. Auth (Auth.js — magic-link + GitHub)

Sign-in uses Auth.js (NextAuth v5). Set these runtime env vars:

- `AUTH_SECRET` — generate with `openssl rand -base64 33`.
- `RESEND_API_KEY` + `EMAIL_FROM` — magic-link email via Resend (`m.seedlabs.tech`
  must be the verified domain). Without the key, links are logged server-side only.
- `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` — a **GitHub OAuth App** (separate from
  the repo GitHub App), with callback `https://<your-domain>/api/auth/callback/github`.

Anyone who can receive an email can sign in and create projects, which use this
server's Anthropic, Deepgram and LiveKit accounts.

- `ADOPT_MEETINGS_EMAIL` (optional) — meetings from before projects existed that
  nobody was signed in for belong to nobody and can only be read by link. The
  person signing in with this address gets them, in a project "Earlier meetings".

**Set `AUTH_URL=https://<your-domain>` and `APP_URL=https://<your-domain>`** (full
URL with `https://`, no trailing slash). Behind Coolify's proxy the app otherwise
builds sign-in links and GitHub redirects for `localhost:3000`; a value without
the scheme makes every `/api/auth/*` route fail with HTTP 500.

## 2. LiveKit

### Option A — LiveKit Cloud (recommended)

Create a project at <https://cloud.livekit.io>. It gives you a `wss://…livekit.cloud`
URL and an API key/secret. Put them in `NEXT_PUBLIC_LIVEKIT_URL`,
`LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. Done — nothing to host.

### Option B — self-host LiveKit on Coolify (advanced)

Deploy the `livekit/livekit-server` image as a separate Coolify resource. This
is more work because WebRTC needs media ports, not just HTTP:

- Open a **UDP port range** (e.g. `50000-50100/udp`) plus `7881/tcp`, and either
  expose `7880` behind TLS or run LiveKit's built-in TURN. On a single small VPS
  behind NAT this is the fiddly part — you must set `rtc.use_external_ip: true`
  and map the UDP range through.
- Point `NEXT_PUBLIC_LIVEKIT_URL` at the public `wss://` hostname you give it.

Start with Option A and revisit this only if you need to keep media on your own
infra.

## 3. Database (PostgreSQL)

The app uses Drizzle ORM against Postgres (`src/db/schema.ts`), with a generated
migration committed under `drizzle/`.

1. In Coolify, create a **PostgreSQL** resource and set its image to
   `pgvector/pgvector:pg17` — a migration runs `CREATE EXTENSION vector`, which
   the stock Postgres image does not ship.
2. Copy its connection string into the app's `DATABASE_URL` env var. If the
   database runs inside the same Coolify project, use the **internal** hostname
   Coolify gives you (e.g. `postgresql://user:pass@<service>:5432/<db>`) so
   traffic stays on the internal network.

No persistent volume is needed on the app container — Postgres owns the data and
survives redeploys, and it handles concurrent writers once more than one meeting
runs at a time.

### Migrations apply automatically

The container's start command is `npm run db:migrate && npm run start` —
i.e. `drizzle-kit migrate` then `next start` (see the `Dockerfile` CMD). On every
deploy it applies any not-yet-applied migrations from `drizzle/` and is a no-op
when the DB is already up to date — so the schema is created on the first deploy
and kept in sync on later ones, with no manual step.

> The app container may start before Postgres is reachable on a cold first
> deploy. `drizzle-kit migrate` will error and the container restarts until
> Postgres accepts connections — Coolify's restart policy handles this, but if
> the first boot logs a connection error, give it a few seconds to retry.

## 3b. Coding agent (optional, for meeting → PR)

The merge-request feature uses **Anthropic Managed Agents** (beta — must be
enabled on your Anthropic account). Run the one-time setup in the deployed
container — Coolify → the app → **Terminal** — where `ANTHROPIC_API_KEY` is
already set:

```bash
npm run setup:agent
```

(Or locally: `ANTHROPIC_API_KEY=sk-ant-... npm run setup:agent`. Prefix
`GITHUB_PAT=...` only if you want the global-token fallback and a `VAULT_ID`.)

It prints `AGENT_ID` and `ENVIRONMENT_ID` (plus `VAULT_ID` with a PAT) — set those as runtime env vars
on the app in Coolify.

**GitHub connection — pick one:**

- **GitHub App (preferred):** register an App (Contents + Pull requests: write,
  Metadata: read). Enter `https://<your-domain>/api/github/app/callback` twice, as
  **Callback URL** and as **Setup URL**, and turn on "Redirect on update". Set
  `GITHUB_APP_ID` / `GITHUB_APP_SLUG` / `GITHUB_APP_PRIVATE_KEY`, and
  `GITHUB_APP_CLIENT_ID` / `GITHUB_APP_CLIENT_SECRET` (App settings → Client ID,
  Client secrets → Generate). Each project connects one repository, and only one
  that GitHub says the person connecting it can write to. Tokens are short-lived
  and repo-scoped.
- **Global PAT (only without an App):** set `GITHUB_PAT` (Contents + Pull requests
  write) and `VAULT_ID`; all projects share it, so everyone who can sign in can use
  it. It is ignored as soon as an App is configured.

If neither is configured the app still runs; the feature just returns "coding
agent not configured." Repo source is cloned into Anthropic's hosted sandbox.

## 4. Deploy

Click **Deploy** in Coolify. The build runs `next build`; the container then runs
`drizzle-kit migrate` and `next start`. Watch the build logs the first time to
confirm the migration applied.

## Redeploys & migrations

Each deploy re-runs `drizzle-kit migrate`, which only applies _new_ migrations and
is a no-op otherwise. When you change `src/db/schema.ts`, run `npm run db:generate`
locally, commit the new file under `drizzle/`, and push — Coolify applies it on
the next deploy.
