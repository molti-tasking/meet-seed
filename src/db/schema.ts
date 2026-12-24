import { randomUUID } from "crypto";
import {
  pgTable,
  text,
  timestamp,
  doublePrecision,
  boolean,
  integer,
  index,
  vector,
  primaryKey,
} from "drizzle-orm/pg-core";
import type { AdapterAccount } from "next-auth/adapters";
import { createId } from "@paralleldrive/cuid2";
import type { MemberRole } from "@/lib/roles";

// Collision-resistant string ids (cuid2), so lookups that accept "id OR
// roomName" can compare arbitrary strings without a uuid cast error.
const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => createId());

const createdAt = () =>
  timestamp("createdAt", { precision: 3 }).notNull().defaultNow();

// --- Auth.js (NextAuth v5) Drizzle adapter tables ---

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccount["type"]>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })]
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })]
);

// The home of one software product: its repository, people and meetings.
export const projects = pgTable("Project", {
  id: id(),
  name: text("name").notNull(),
  githubRepoUrl: text("githubRepoUrl"),
  // GitHub App installation, set only after GitHub confirmed that the person
  // choosing the repository can write to it. Null for a repository typed by hand.
  githubInstallationId: text("githubInstallationId"),
  createdAt: createdAt(),
});

export const projectMembers = pgTable(
  "ProjectMember",
  {
    projectId: text("projectId")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<MemberRole>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.projectId, t.userId] }),
    index("ProjectMember_userId_idx").on(t.userId),
  ]
);

// Someone invited who has not signed in yet; becomes a member when they do.
export const projectInvites = pgTable(
  "ProjectInvite",
  {
    projectId: text("projectId")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    email: text("email").notNull(), // lower case
    role: text("role").$type<MemberRole>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.email] })]
);

export const meetings = pgTable("Meeting", {
  id: id(),
  // Null only for old meetings nobody signed in for; those can be read, not changed.
  projectId: text("projectId").references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  roomName: text("roomName").notNull().unique(),
  // The project's repository at the time, so old links stay right if it changes.
  githubRepoUrl: text("githubRepoUrl"),
  // LEGACY — no longer written or read; the connection belongs to the project.
  githubInstallationId: text("githubInstallationId"),
  // Who started it. Rights come from the project, not from here.
  ownerId: text("ownerId").references(() => users.id, { onDelete: "set null" }),
  status: text("status").notNull().default("active"), // active | ended
  // LEGACY — see CodeChunk below; no longer used.
  codebaseChunks: integer("codebaseChunks").notNull().default(0),
  // Deepgram transcription language: "multi" (auto DE/EN/…) or a code like "de".
  language: text("language").notNull().default("multi"),
  // Domain terms (JSON string[]): fed to Deepgram as keyterms to sharpen live
  // capture, and used to normalize spellings when organizing the transcript.
  glossary: text("glossary").notNull().default("[]"),
  createdAt: createdAt(),
}, (t) => [index("Meeting_projectId_idx").on(t.projectId)]);

// LEGACY — no longer written or read (agents read the checked-out repo
// themselves). Kept so existing data is not dropped; remove in a later
// migration. Was: embedded chunks of the connected codebase (voyage-code-3).
export const codeChunks = pgTable(
  "CodeChunk",
  {
    id: id(),
    meetingId: text("meetingId")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: 1024 }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("CodeChunk_meetingId_idx").on(t.meetingId),
    index("CodeChunk_embedding_idx").using(
      "hnsw",
      t.embedding.op("vector_cosine_ops")
    ),
  ]
);

export const transcriptSegments = pgTable(
  "TranscriptSegment",
  {
    id: id(),
    meetingId: text("meetingId")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    speakerIdentity: text("speakerIdentity").notNull(), // LiveKit participant identity
    speakerLabel: text("speakerLabel").notNull(), // human-friendly display name
    text: text("text").notNull(),
    startTs: doublePrecision("startTs").notNull(), // seconds from meeting start
    isFinal: boolean("isFinal").notNull().default(true),
    // The topic this line belongs to; null until the live pass has sorted it.
    topicId: text("topicId"),
    createdAt: createdAt(),
  },
  (t) => [index("TranscriptSegment_meetingId_idx").on(t.meetingId)]
);

// What the conversation is about, one row per topic in the order they first came
// up. Kept up to date while people talk (POST .../topics): new lines are sorted
// into existing topics or open a new one, and `summary` is the one line shown for
// it. Lines point back through TranscriptSegment.topicId.
export const transcriptTopics = pgTable(
  "TranscriptTopic",
  {
    id: id(),
    meetingId: text("meetingId")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    points: text("points").notNull().default("[]"), // LEGACY — no longer written or read
    orderIndex: integer("orderIndex").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("TranscriptTopic_meetingId_idx").on(t.meetingId)]
);

export const contextItems = pgTable(
  "ContextItem",
  {
    id: id(),
    meetingId: text("meetingId")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // note | link | github
    content: text("content").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("ContextItem_meetingId_idx").on(t.meetingId)]
);

export const actionItems = pgTable(
  "ActionItem",
  {
    id: id(),
    meetingId: text("meetingId")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    fileRefs: text("fileRefs").notNull().default("[]"), // JSON array of file paths
    priority: text("priority").notNull().default("medium"), // low | medium | high
    // open | done — "done" only when ticked off by hand; progress through agent
    // runs is worked out from them (src/lib/progress.ts).
    status: text("status").notNull().default("open"),
    // The spec run that covers this item, if any.
    specRequestId: text("specRequestId"),
    createdAt: createdAt(),
  },
  (t) => [index("ActionItem_meetingId_idx").on(t.meetingId)]
);

// LEGACY — the in-meeting "Feedback" tab was removed. Kept so existing entries
// are not dropped; remove in a later migration.
export const featureRequests = pgTable(
  "FeatureRequest",
  {
    id: id(),
    meetingId: text("meetingId")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("feature"), // question | bug | feature
    title: text("title").notNull(),
    detail: text("detail").notNull().default(""),
    // open | planned (agent started) | done | dismissed
    status: text("status").notNull().default("open"),
    createdAt: createdAt(),
  },
  (t) => [index("FeatureRequest_meetingId_idx").on(t.meetingId)]
);

// LEGACY — the rrweb "shared surface" was removed (screen sharing replaced
// it). Kept so existing recordings are not dropped; remove in a later migration.
export const domRecordings = pgTable(
  "DomRecording",
  {
    id: id(),
    meetingId: text("meetingId")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    events: text("events").notNull(), // JSON array of rrweb events (batched)
    createdAt: createdAt(),
  },
  (t) => [index("DomRecording_meetingId_idx").on(t.meetingId)]
);

// AI token usage + cost, one row per model call, attributed to a meeting.
export const usageEvents = pgTable(
  "UsageEvent",
  {
    id: id(),
    meetingId: text("meetingId")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    provider: text("provider").notNull().default("anthropic"),
    kind: text("kind").notNull(), // action_items | vision | coding_agent
    model: text("model").notNull(),
    inputTokens: integer("inputTokens").notNull().default(0),
    outputTokens: integer("outputTokens").notNull().default(0),
    cacheReadTokens: integer("cacheReadTokens").notNull().default(0),
    cacheCreationTokens: integer("cacheCreationTokens").notNull().default(0),
    costUsd: doublePrecision("costUsd").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("UsageEvent_meetingId_idx").on(t.meetingId)]
);

// A coding-agent run kicked off from a meeting: a Managed Agents session that
// implements the meeting's action items and opens a pull request.
export const codeChangeRequests = pgTable(
  "CodeChangeRequest",
  {
    id: id(),
    meetingId: text("meetingId")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    sessionId: text("sessionId").notNull(), // Managed Agents session id
    // spec      — writes an OpenSpec change (proposal/tasks/spec deltas) only
    // implement — writes code (from action items, or from a spec run's change)
    kind: text("kind").notNull().default("implement"),
    // For an implement run started from a spec run: that spec run's id.
    specRequestId: text("specRequestId"),
    // Ephemeral per-run vault holding the GitHub MCP token (archived when done).
    vaultId: text("vaultId"),
    repoUrl: text("repoUrl").notNull(),
    branch: text("branch"), // branch the agent was told to create
    // running | needs_input (agent asked) | needs_review (PR open) | merged | failed
    status: text("status").notNull().default("running"),
    // The agent's pending question when status is needs_input.
    question: text("question"),
    prUrl: text("prUrl"),
    prNumber: integer("prNumber"),
    error: text("error"),
    createdAt: createdAt(),
  },
  (t) => [index("CodeChangeRequest_meetingId_idx").on(t.meetingId)]
);

// The minutes of a meeting, generated on demand and replaced on each run: who
// took part, what was decided, what is still open, and links to the branches /
// pull requests (OpenSpec changes and implementations) that came out of it.
export const meetingProtocols = pgTable("MeetingProtocol", {
  meetingId: text("meetingId")
    .primaryKey()
    .references(() => meetings.id, { onDelete: "cascade" }),
  participants: text("participants").notNull().default("[]"), // JSON string[]
  markdown: text("markdown").notNull(),
  createdAt: createdAt(),
});
