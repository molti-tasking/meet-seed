"use client";

import { useEffect, useState } from "react";
import "@livekit/components-styles";
import { LiveKitRoom, RoomAudioRenderer, ControlBar } from "@livekit/components-react";
import { Check, Loader2, UserPlus } from "lucide-react";
import { VideoGrid } from "./VideoGrid";
import { TranscriptPanel } from "./TranscriptPanel";
import { ContextSidebar } from "./ContextSidebar";
import { ActionItemsPanel } from "./ActionItemsPanel";
import { AgentsPanel } from "./AgentsPanel";
import { FeedbackPanel, type FeatureRequest } from "./FeedbackPanel";
import { RolesPanel } from "./RolesPanel";
import { ProtocolPanel } from "./ProtocolPanel";
import { ScreenShareCapture } from "./ScreenShareCapture";
import { UsageFooter } from "./UsageFooter";
import { useMeetingRoles } from "@/hooks/useMeetingRoles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type Meeting = {
  id: string;
  title: string;
  roomName: string;
  githubRepoUrl: string | null;
  githubInstallationId: string | null;
  language: string;
  glossary: string[];
  transcript: {
    id: string;
    speakerIdentity: string;
    speakerLabel: string;
    text: string;
  }[];
  topics: { id: string; title: string; summary: string; points: string }[];
  context: { id: string; type: string; content: string }[];
  actionItems: {
    id: string;
    title: string;
    description: string;
    fileRefs: string;
    priority: string;
  }[];
  featureRequests: FeatureRequest[];
};

export function MeetingRoom({
  meeting,
  verifiedOwner,
}: {
  meeting: Meeting;
  // true/false when the meeting has a signed-in owner (checked on the server);
  // null for ownerless meetings, where the creating browser's marker decides.
  verifiedOwner: boolean | null;
}) {
  const [name, setName] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [markerOwner, setIsOwner] = useState(false);
  const isOwner = verifiedOwner ?? markerOwner;

  // The browser that created the meeting holds the owner marker. Read after
  // mount (localStorage isn't available during SSR).
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsOwner(Boolean(localStorage.getItem(`owner:${meeting.id}`)));
    } catch {
      /* no localStorage */
    }
  }, [meeting.id]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setJoining(true);
    try {
      const res = await fetch("/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomName: meeting.roomName, name: name || "Guest" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not join");
        return;
      }
      setToken(data.token);
      setServerUrl(data.serverUrl);
    } finally {
      setJoining(false);
    }
  }

  if (!token || !serverUrl) {
    return (
      <div className="dark flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="font-heading">{meeting.title}</CardTitle>
            <CardDescription>
              Join the meeting room{isOwner ? " — you're the owner" : ""}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={join} className="space-y-3">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
              {error && <p className="text-xs text-destructive">{error}</p>}
              <Button type="submit" disabled={joining} className="w-full gap-2">
                {joining && <Loader2 className="size-4 animate-spin" />}
                {joining ? "Joining…" : "Join"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <LiveKitRoom
      token={token}
      serverUrl={serverUrl}
      connect
      audio
      video
      data-lk-theme="default"
      className="dark h-dvh"
      onError={(e) => console.error("[livekit] room error:", e.message, e)}
      onConnected={() => console.info("[livekit] connected", serverUrl)}
      onDisconnected={(reason) => console.warn("[livekit] disconnected", reason)}
    >
      <RoomAudioRenderer />
      <MeetingWorkspace meeting={meeting} isOwner={isOwner} verifiedOwner={verifiedOwner} />
    </LiveKitRoom>
  );
}

// "transcript" and "actions" are tabs on phones only; from md up those two
// panels have their own column on the right and are always visible.
type Tab =
  | "context"
  | "feedback"
  | "people"
  | "agents"
  | "protocol"
  | "transcript"
  | "actions";

function MeetingWorkspace({
  meeting,
  isOwner,
  verifiedOwner,
}: {
  meeting: Meeting;
  isOwner: boolean;
  verifiedOwner: boolean | null;
}) {
  const { myRole, roleMap, setRole, participants, localIdentity } =
    useMeetingRoles(isOwner);
  const technical = myRole === "owner" || myRole === "technical";
  const [tab, setTab] = useState<Tab>("context");

  // Derive the visible tab so a role change can't strand someone on a tab they
  // no longer have access to (no setState-in-effect needed).
  const tabAllowed =
    tab === "context" ||
    tab === "feedback" ||
    tab === "protocol" ||
    tab === "transcript" ||
    tab === "actions" ||
    (tab === "agents" && technical) ||
    (tab === "people" && isOwner);
  const activeTab: Tab = tabAllowed ? tab : "context";
  // A phone-only tab is selected: on phones the right-hand column takes over
  // the content area; on desktop the left area falls back to Context.
  const sideTab = activeTab === "transcript" || activeTab === "actions";

  // Layout: one column on phones (video, tabs, content, controls — the left
  // column dissolves via `contents` so its children can be ordered around the
  // side panels); two columns from md up. Transcript and action items are
  // always mounted — the transcript panel owns the live transcription, so
  // hiding it must not unmount it.
  return (
    <div className="flex h-dvh flex-col bg-background text-foreground md:grid md:grid-cols-[1fr_380px]">
      <div className="contents md:flex md:min-h-0 md:flex-col md:overflow-hidden">
        <div className="order-1 h-[34dvh] min-h-0 shrink-0 border-b border-border md:h-1/2 md:shrink">
          <VideoGrid />
        </div>
        <div className="order-2">
          <ScreenShareCapture meetingId={meeting.id} />
        </div>
        <div
          className={`order-3 flex min-h-0 flex-col md:flex-1 ${sideTab ? "flex-none" : "flex-1"}`}
        >
          <div className="flex items-end gap-2 border-b border-border px-2 pt-2">
            <div className="flex min-w-0 flex-1 items-end gap-1 overflow-x-auto">
            <TabButton active={activeTab === "context"} onClick={() => setTab("context")}>
              Context
            </TabButton>
            <span className="contents md:hidden">
              <TabButton active={activeTab === "transcript"} onClick={() => setTab("transcript")}>
                Transcript
              </TabButton>
              <TabButton active={activeTab === "actions"} onClick={() => setTab("actions")}>
                Actions
              </TabButton>
            </span>
            <TabButton active={activeTab === "protocol"} onClick={() => setTab("protocol")}>
              Protocol
            </TabButton>
            {technical && (
              <TabButton active={activeTab === "agents"} onClick={() => setTab("agents")}>
                Agents
              </TabButton>
            )}
            {isOwner && (
              <TabButton active={activeTab === "people"} onClick={() => setTab("people")}>
                People
              </TabButton>
            )}
            <TabButton active={activeTab === "feedback"} onClick={() => setTab("feedback")}>
              Feedback
            </TabButton>
            </div>
            {isOwner && <InviteButton roomName={meeting.roomName} title={meeting.title} />}
          </div>
          <div className={`min-h-0 flex-1 ${sideTab ? "hidden md:block" : ""}`}>
            {(activeTab === "context" || sideTab) && (
              <ContextSidebar
                meetingId={meeting.id}
                initialContext={meeting.context}
                initialRepoUrl={meeting.githubRepoUrl}
                githubInstallationId={meeting.githubInstallationId}
                initialGlossary={meeting.glossary}
                canManage={technical}
              />
            )}
            {activeTab === "feedback" && (
              <FeedbackPanel
                meetingId={meeting.id}
                initialRequests={meeting.featureRequests}
                canBuild={technical}
              />
            )}
            {activeTab === "people" && isOwner && (
              <RolesPanel
                participants={participants}
                roleMap={roleMap}
                setRole={setRole}
                localIdentity={localIdentity}
              />
            )}
            {activeTab === "agents" && technical && (
              <AgentsPanel meetingId={meeting.id} canStart={isOwner || verifiedOwner === null} />
            )}
            {activeTab === "protocol" && (
              <ProtocolPanel
                meetingId={meeting.id}
                canGenerate={isOwner || (verifiedOwner === null && technical)}
              />
            )}
          </div>
        </div>
        <div className="order-5 shrink-0 overflow-x-auto">
          <ControlBar />
        </div>
        {technical && (
          <div className="order-6 hidden md:block">
            <UsageFooter meetingId={meeting.id} />
          </div>
        )}
      </div>

      <div
        className={`order-4 min-h-0 flex-1 flex-col border-border md:flex md:border-l ${
          sideTab ? "flex" : "hidden"
        }`}
      >
        <div
          className={`min-h-0 border-border md:block md:h-1/2 md:border-b ${
            activeTab === "transcript" ? "h-full" : "hidden"
          }`}
        >
          <TranscriptPanel
            meetingId={meeting.id}
            initialLanguage={meeting.language}
            initialFinals={meeting.transcript}
            initialTopics={meeting.topics}
            initialGlossary={meeting.glossary}
          />
        </div>
        <div
          className={`min-h-0 md:block md:h-1/2 ${activeTab === "actions" ? "h-full" : "hidden"}`}
        >
          <ActionItemsPanel
            meetingId={meeting.id}
            initialItems={meeting.actionItems}
            canEdit={technical}
          />
        </div>
      </div>
    </div>
  );
}

// Copies the meeting link, or opens the phone's share sheet where there is one.
// Anyone with the link can join as a guest by entering a name.
function InviteButton({ roomName, title }: { roomName: string; title: string }) {
  const [copied, setCopied] = useState(false);

  async function invite() {
    const url = `${window.location.origin}/meeting/${roomName}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: `Join "${title}"`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* share sheet dismissed or clipboard unavailable */
    }
  }

  return (
    <button
      onClick={invite}
      className="mb-1 inline-flex shrink-0 items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90"
    >
      {copied ? <Check className="size-3.5" /> : <UserPlus className="size-3.5" />}
      {copied ? "Link copied" : "Invite"}
    </button>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-t-md px-3 py-1.5 text-xs font-medium transition-colors ${
        active ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
