import Anthropic from "@anthropic-ai/sdk";
import { parseRepoUrl } from "@/lib/github";
import { isGithubAppConfigured, mintInstallationToken } from "@/lib/githubApp";

// Shared client; reads ANTHROPIC_API_KEY from the environment.
const anthropic = new Anthropic();

const GITHUB_MCP_URL = "https://api.githubcopilot.com/mcp/";

// AGENT_ID + ENVIRONMENT_ID are created once by `scripts/setup-agent.ts`.
const AGENT_ID = process.env.AGENT_ID;
const ENVIRONMENT_ID = process.env.ENVIRONMENT_ID;
// Global-PAT fallback (used when a meeting has no GitHub App installation).
const VAULT_ID = process.env.VAULT_ID;
const GITHUB_PAT = process.env.GITHUB_PAT || process.env.GITHUB_TOKEN;

// The agent + environment must exist, and we need at least one auth path:
// a GitHub App (per-meeting installs) or the global PAT + vault.
export function isCodingAgentConfigured(): boolean {
  const hasAuth = isGithubAppConfigured() || Boolean(VAULT_ID && GITHUB_PAT);
  return Boolean(AGENT_ID && ENVIRONMENT_ID && hasAuth);
}

export type ActionItemBrief = {
  title: string;
  description: string;
  fileRefs: string[];
  priority: string;
};

// Build the task brief the agent receives. When a synthesized, code-grounded
// spec is available it's the task; otherwise the raw action items are. The
// final-line contract (PR_URL/PR_ERROR) is how we read the result back out.
function buildBrief(args: {
  meetingTitle: string;
  repoUrl: string;
  branch: string;
  actionItems: ActionItemBrief[];
  spec?: string;
}): string {
  const task =
    args.spec ??
    args.actionItems
      .map((a, i) => {
        const refs = a.fileRefs.length
          ? `\n   files: ${a.fileRefs.join(", ")}`
          : "";
        return `${i + 1}. [${a.priority}] ${a.title}\n   ${a.description}${refs}`;
      })
      .join("\n\n");

  return [
    `This task came out of the meeting "${args.meetingTitle}".`,
    `The repository is checked out in your workspace (cloned from ${args.repoUrl}).`,
    "",
    "Implement the following:",
    task,
    "",
    "First determine the correct BASE branch to start from. If the repository has a",
    "single main branch, use it. If there are multiple long-lived branches (e.g.",
    "main + develop/staging/release) or it is otherwise ambiguous which branch this",
    "work should target, STOP and ask which base branch to use — do NOT guess.",
    `Once the base is settled, create a NEW branch named "${args.branch}" off it.`,
    "Keep changes minimal and focused on what was asked. Run any available build/tests",
    "to verify. Commit, push the branch, and open a pull request with the GitHub",
    "tools. Do NOT merge it — a human reviews and merges.",
    "",
    "When finished, end your final message with exactly one of these lines:",
    "  PR_URL: <the full URL of the pull request you opened>",
    "  PR_ERROR: <a short reason you could not open one>",
  ].join("\n");
}

const RESULT_CONTRACT = [
  "When finished, end your final message with exactly one of these lines:",
  "  PR_URL: <the full URL of the pull request>",
  "  PR_ERROR: <a short reason you could not open one>",
];

// SPEC run: turn what was discussed into an OpenSpec change on its own branch.
// No application code is written — the branch is the hand-off to a later,
// separate implementation run, and the thing the customer can review.
function buildSpecBrief(args: {
  meetingTitle: string;
  repoUrl: string;
  branch: string;
  actionItems: ActionItemBrief[];
}): string {
  const items = args.actionItems
    .map((a, i) => {
      const refs = a.fileRefs.length ? `\n   files: ${a.fileRefs.join(", ")}` : "";
      return `${i + 1}. [${a.priority}] ${a.title}\n   ${a.description}${refs}`;
    })
    .join("\n\n");

  return [
    `This task came out of the meeting "${args.meetingTitle}".`,
    `The repository is checked out in your workspace (cloned from ${args.repoUrl}).`,
    "",
    "Your job in THIS run is to write a SPECIFICATION, not code. Capture the",
    "following as ONE OpenSpec change (https://github.com/Fission-AI/OpenSpec):",
    items,
    "",
    "How:",
    "- If the repo already uses OpenSpec (an `openspec/` directory), read its",
    "  project instructions, existing specs and existing changes first, and follow",
    "  the conventions you find there exactly.",
    "- If it does not, initialise it with `npx -y @fission-ai/openspec@latest init`",
    "  (non-interactively; if that is not possible create the standard `openspec/`",
    "  layout by hand) and say so in the pull request description.",
    "- Read the relevant code so the change is grounded in what exists: name real",
    "  files, modules and current behaviour.",
    "- Create the change under `openspec/changes/<kebab-case-change-id>/` with the",
    "  proposal (why / what changes / impact), the spec deltas with requirements and",
    "  testable acceptance scenarios, and the task checklist for implementation.",
    "- Validate with the OpenSpec CLI (`npx -y @fission-ai/openspec@latest validate`)",
    "  and fix whatever it reports. Mention in the PR if you could not run it.",
    "- Where the meeting left something undecided, do NOT invent an answer: list it",
    "  under open questions in the proposal.",
    "- Do NOT modify application code, tests, or configuration in this run.",
    "",
    "Determine the correct BASE branch first. If the repository has a single main",
    "branch, use it. If it is ambiguous which branch this work should target, STOP",
    "and ask — do NOT guess.",
    `Create a NEW branch named "${args.branch}" off the base, commit, push, and open`,
    "a DRAFT pull request titled `spec: <change title>` whose description summarises",
    "the proposal and lists the open questions. Do NOT merge it.",
    "",
    ...RESULT_CONTRACT,
  ].join("\n");
}

// IMPLEMENT-FROM-SPEC run: a fresh session that gets only the spec branch — not
// the meeting transcript. The OpenSpec change on that branch is the whole task.
function buildImplementSpecBrief(args: {
  repoUrl: string;
  branch: string;
  prUrl?: string | null;
}): string {
  return [
    `The repository is checked out in your workspace (cloned from ${args.repoUrl}).`,
    `Check out the existing branch "${args.branch}". It contains an OpenSpec change`,
    "under `openspec/changes/` that was reviewed and approved for implementation",
    args.prUrl ? `(pull request: ${args.prUrl}).` : ".",
    "",
    "Implement that change:",
    "- Read the proposal, the spec deltas and the task checklist of the change that",
    "  this branch adds. They are the complete brief; do not widen the scope.",
    "- Work through the tasks in order and tick each one off in the checklist as you",
    "  complete it.",
    "- Add or update tests so the acceptance scenarios in the spec are covered, and",
    "  run the project's build and tests.",
    "- If the spec is contradictory or a task cannot be done as written, STOP and",
    "  ask ONE concise question instead of guessing.",
    "- Do NOT archive the change and do NOT merge.",
    "",
    `Commit and push to the SAME branch "${args.branch}" so the existing pull request`,
    "updates (open one if none exists), and mark it ready for review.",
    "",
    ...RESULT_CONTRACT,
  ].join("\n");
}

// Resolve the GitHub auth for a run: a per-meeting App installation token (in a
// fresh ephemeral vault) when the meeting is connected via the App, otherwise
// the global PAT + shared vault.
async function resolveGithubAuth(args: {
  repoUrl: string;
  installationId?: string | null;
}): Promise<{ token: string; vaultId: string; ephemeralVaultId?: string }> {
  if (args.installationId && isGithubAppConfigured()) {
    const repo = parseRepoUrl(args.repoUrl)?.repo;
    const token = await mintInstallationToken(args.installationId, repo);
    const vault = await anthropic.beta.vaults.create({
      display_name: `mtg-run-${Math.random().toString(36).slice(2, 8)}`,
    });
    await anthropic.beta.vaults.credentials.create(vault.id, {
      display_name: "GitHub MCP (installation token)",
      auth: { type: "static_bearer", mcp_server_url: GITHUB_MCP_URL, token },
    });
    return { token, vaultId: vault.id, ephemeralVaultId: vault.id };
  }
  if (VAULT_ID && GITHUB_PAT) {
    return { token: GITHUB_PAT, vaultId: VAULT_ID };
  }
  throw new Error(
    "No GitHub auth available for this meeting (connect the GitHub App or set GITHUB_PAT + VAULT_ID)",
  );
}

// Kick off a coding session. Returns the session id and (if created) the
// ephemeral vault id so the caller can archive it when the run finishes.
export async function startCodingSession(args: {
  meetingTitle: string;
  repoUrl: string;
  branch: string;
  actionItems: ActionItemBrief[];
  installationId?: string | null;
  spec?: string;
  // spec           — write an OpenSpec change only
  // implement      — implement the action items directly (legacy path)
  // implement_spec — implement the OpenSpec change already on `branch`
  mode?: "spec" | "implement" | "implement_spec";
  prUrl?: string | null;
}): Promise<{ sessionId: string; vaultId?: string }> {
  const mode = args.mode ?? "implement";
  const brief =
    mode === "spec"
      ? buildSpecBrief(args)
      : mode === "implement_spec"
        ? buildImplementSpecBrief(args)
        : buildBrief(args);
  const titlePrefix =
    mode === "spec" ? "Spec" : mode === "implement_spec" ? "Implement spec" : "Code changes";
  const auth = await resolveGithubAuth({
    repoUrl: args.repoUrl,
    installationId: args.installationId,
  });

  // Managed Agents requires a canonical https://github.com/{owner}/{repo} URL
  // (no .git). The repo may be stored as "owner/repo" or a full/.git URL.
  const parsed = parseRepoUrl(args.repoUrl);
  if (!parsed)
    throw new Error(`Could not parse the repository "${args.repoUrl}"`);
  const repoHttpsUrl = `https://github.com/${parsed.owner}/${parsed.repo}`;

  const session = await anthropic.beta.sessions.create({
    agent: AGENT_ID!,
    environment_id: ENVIRONMENT_ID!,
    vault_ids: [auth.vaultId],
    title: `${titlePrefix}: ${args.meetingTitle}`.slice(0, 200),
    resources: [
      {
        type: "github_repository",
        url: repoHttpsUrl,
        authorization_token: auth.token,
      },
    ],
  });

  await anthropic.beta.sessions.events.send(session.id, {
    events: [
      {
        type: "user.message",
        content: [{ type: "text", text: brief }],
      },
    ],
  });

  return { sessionId: session.id, vaultId: auth.ephemeralVaultId };
}

// Archive an ephemeral per-run vault once the run reaches a terminal state.
export async function archiveVault(vaultId: string): Promise<void> {
  try {
    await anthropic.beta.vaults.archive(vaultId);
  } catch {
    /* best-effort cleanup */
  }
}

// Turn a built-in tool call into a readable thread line ("Read src/x.ts",
// "Ran: npm test", "Searched: TODO") instead of a generic "Used a tool".
function describeToolUse(name: string, input: Record<string, unknown>): string {
  const str = (k: string) => (typeof input[k] === "string" ? (input[k] as string) : "");
  const cut = (v: string, n = 80) => (v.length > n ? `${v.slice(0, n)}…` : v);
  const path = () => str("path") || str("file_path");
  switch (name) {
    case "bash":
      return `Ran: ${cut(str("command"))}`;
    case "read":
      return `Read ${path()}`;
    case "write":
      return `Wrote ${path()}`;
    case "edit":
      return `Edited ${path()}`;
    case "glob":
      return `Listed files: ${cut(str("pattern"))}`;
    case "grep":
      return `Searched: ${cut(str("pattern") || str("query"))}`;
    case "web_fetch":
      return `Fetched ${cut(str("url"))}`;
    case "web_search":
      return `Searched web: ${cut(str("query"))}`;
    default:
      return name;
  }
}

// One entry in the agent's live activity thread (for the Agents tab UI).
export type ThreadEntry = {
  id: string;
  kind: "message" | "thinking" | "tool" | "status";
  text: string;
};

export type SessionThread = {
  // running        — actively working
  // needs_input    — idle, asked a question / waiting on the human
  // needs_review   — opened a PR
  // failed         — gave up / terminated without a PR
  status: "running" | "needs_input" | "needs_review" | "failed";
  prUrl?: string;
  prNumber?: number;
  error?: string;
  question?: string;
  entries: ThreadEntry[];
  usage: {
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
  };
};

// List a session's events, build the activity thread, and derive its lifecycle.
export async function getSessionThread(
  sessionId: string,
): Promise<SessionThread> {
  const session = await anthropic.beta.sessions.retrieve(sessionId);
  const usage = {
    inputTokens: session.usage?.input_tokens ?? 0,
    outputTokens: session.usage?.output_tokens ?? 0,
    cacheReadTokens: session.usage?.cache_read_input_tokens ?? 0,
  };

  const entries: ThreadEntry[] = [];
  let allText = "";
  let lastAgentMessage = "";

  for await (const event of anthropic.beta.sessions.events.list(sessionId)) {
    if (event.type === "agent.message") {
      const text = event.content
        .filter((b) => b.type === "text")
        .map((b) => (b as { text: string }).text)
        .join("");
      if (text.trim()) {
        entries.push({ id: event.id, kind: "message", text });
        allText += text + "\n";
        lastAgentMessage = text;
      }
    } else if (event.type === "agent.thinking") {
      // Collapse consecutive thinking events into one line.
      if (entries[entries.length - 1]?.kind !== "thinking") {
        entries.push({ id: event.id, kind: "thinking", text: "Thinking…" });
      }
    } else if (event.type === "agent.tool_use") {
      entries.push({ id: event.id, kind: "tool", text: describeToolUse(event.name, event.input) });
    } else if (event.type === "agent.mcp_tool_use") {
      entries.push({
        id: event.id,
        kind: "tool",
        text: `${event.mcp_server_name}: ${event.name.replace(/_/g, " ")}`,
      });
    }
  }

  const running =
    session.status === "running" || session.status === "rescheduling";

  const urlMatch = allText.match(/PR_URL:\s*(\S+)/);
  if (urlMatch) {
    const prUrl = urlMatch[1];
    const numMatch = prUrl.match(/\/pull\/(\d+)/);
    return {
      status: "needs_review",
      prUrl,
      prNumber: numMatch ? Number(numMatch[1]) : undefined,
      entries,
      usage,
    };
  }

  if (running) return { status: "running", entries, usage };

  const errMatch = allText.match(/PR_ERROR:\s*(.+)/);
  if (errMatch) {
    return { status: "failed", error: errMatch[1].trim(), entries, usage };
  }

  if (session.status === "terminated") {
    return {
      status: "failed",
      error: "The agent session terminated.",
      entries,
      usage,
    };
  }

  // Idle without a PR and without an explicit error → the agent is asking for
  // input. Surface its last message as the pending question.
  return {
    status: "needs_input",
    question: lastAgentMessage || "The agent is waiting for input.",
    entries,
    usage,
  };
}

// Send a message into a session — answers a question or steers a running run.
// Managed Agents queues it and processes it in order.
export async function sendToSession(
  sessionId: string,
  message: string,
): Promise<void> {
  await anthropic.beta.sessions.events.send(sessionId, {
    events: [
      { type: "user.message", content: [{ type: "text", text: message }] },
    ],
  });
}
