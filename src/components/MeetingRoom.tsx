"use client";

import { useEffect, useState } from "react";
import "@livekit/components-styles";
import { LiveKitRoom, RoomAudioRenderer, ControlBar } from "@livekit/components-react";
import { Check, Loader2, UserPlus } from "lucide-react";
import { VideoGrid } from "./VideoGrid";
import { ConversationPanel } from "./ConversationPanel";
import { ResultsPanel } from "./ResultsPanel";
import { SetupPanel } from "./SetupPanel";
import { ScreenShareCapture } from "./ScreenShareCapture";
import { useConversation } from "@/hooks/useConversation";
import { useMeeting } from "@/hooks/useMeeting";
import { useMeetingRoles } from "@/hooks/useMeetingRoles";
import type { Meeting } from "@/lib/meeting";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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
      <MeetingWorkspace initial={meeting} isOwner={isOwner} />
    </LiveKitRoom>
  );
}

const TABS = [
  { id: "conversation", label: "Conversation" },
  { id: "results", label: "Results" },
  { id: "setup", label: "Setup" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/**
 * The room: the call, and beside it (below it on a phone) one panel with what is
 * being said, what comes out of it, and what the meeting works with.
 */
function MeetingWorkspace({ initial, isOwner }: { initial: Meeting; isOwner: boolean }) {
  const state = useMeeting(initial);
  const { meeting } = state;
  const speaking = useConversation(state, isOwner);
  const { myRole, roleMap, setRole, participants, localIdentity } = useMeetingRoles(isOwner);
  const technical = myRole !== "business";
  const [tab, setTab] = useState<Tab>("conversation");

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2">
        <h1 className="min-w-0 truncate font-heading text-sm font-semibold">{meeting.title}</h1>
        {isOwner && <InviteButton roomName={meeting.roomName} title={meeting.title} />}
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="flex h-[30dvh] shrink-0 flex-col md:h-auto md:min-w-0 md:flex-1 md:shrink">
          <ScreenShareCapture meetingId={meeting.id} />
          <div className="min-h-0 flex-1">
            <VideoGrid />
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col border-t md:w-[26rem] md:flex-none md:border-l md:border-t-0">
          <div role="tablist" className="flex shrink-0 border-b">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`min-h-11 flex-1 border-b-2 text-sm font-medium transition-colors ${
                  tab === t.id
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="min-h-0 flex-1">
            {tab === "conversation" && <ConversationPanel meeting={meeting} speaking={speaking} />}
            {tab === "results" && (
              <ResultsPanel state={state} canEdit={technical} isOwner={isOwner} />
            )}
            {tab === "setup" && (
              <SetupPanel
                state={state}
                canManage={technical}
                people={isOwner ? { participants, localIdentity, roleMap, setRole } : null}
              />
            )}
          </div>
        </div>
      </div>
      <div className="shrink-0 overflow-x-auto">
        <ControlBar />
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
      className="inline-flex shrink-0 items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90"
    >
      {copied ? <Check className="size-3.5" /> : <UserPlus className="size-3.5" />}
      {copied ? "Link copied" : "Invite"}
    </button>
  );
}
