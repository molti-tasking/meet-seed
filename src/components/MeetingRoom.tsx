"use client";

import { useState } from "react";
import Link from "next/link";
import "@livekit/components-styles";
import {
  ControlBar,
  LiveKitRoom,
  RoomAudioRenderer,
  useLocalParticipant,
  useParticipants,
} from "@livekit/components-react";
import { Check, Loader2, UserPlus } from "lucide-react";
import { VideoGrid } from "./VideoGrid";
import { ConversationPanel } from "./ConversationPanel";
import { CurrentFeatures } from "./CurrentFeatures";
import { ResultsPanel } from "./ResultsPanel";
import { SectionHeader } from "./SectionHeader";
import { SetupPanel } from "./SetupPanel";
import { ScreenShareCapture } from "./ScreenShareCapture";
import { useConversation } from "@/hooks/useConversation";
import { useMeeting } from "@/hooks/useMeeting";
import { useNextSteps } from "@/hooks/useNextSteps";
import type { Meeting } from "@/lib/meeting";
import { message, send } from "@/lib/request";
import { allows, type Role } from "@/lib/roles";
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
  title,
  roomName,
  role,
  defaultName,
  initial,
}: {
  title: string;
  roomName: string;
  // From the server; null for someone who has only the link. What the room
  // offers follows from it, and the server checks every request again.
  role: Role | null;
  defaultName: string;
  initial: Meeting | null;
}) {
  const [name, setName] = useState(defaultName);
  const [meeting, setMeeting] = useState(initial);
  const [token, setToken] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setJoining(true);
    try {
      const joined = await send<{ token: string; serverUrl: string | null }>(
        "POST",
        "/api/token",
        { roomName, name: name.trim() || "Guest" }
      );
      // Joining comes with the pass that lets a guest read the meeting.
      if (!meeting) {
        setMeeting((await send<{ meeting: Meeting }>("GET", `/api/meetings/${roomName}`)).meeting);
      }
      setToken(joined.token);
      setServerUrl(joined.serverUrl);
    } catch (e) {
      setError(message(e));
    } finally {
      setJoining(false);
    }
  }

  if (!token || !serverUrl || !meeting) {
    return (
      <div className="dark flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="font-heading">{title}</CardTitle>
            <CardDescription>
              {role === "reader"
                ? "An earlier meeting that can only be read."
                : "What you say is transcribed for everyone in the meeting."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={join} className="space-y-3">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                aria-label="Your name"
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
      <MeetingWorkspace initial={meeting} role={role ?? "guest"} />
    </LiveKitRoom>
  );
}

const TABS = [
  { id: "conversation", label: "Conversation" },
  { id: "results", label: "Results" },
  // Only for members of the project: a guest sees this meeting, not the product.
  { id: "features", label: "Features" },
  { id: "setup", label: "Setup" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/**
 * The room: the call, and beside it (below it on a phone) one panel with what is
 * being said, what comes out of it, and what the meeting works with.
 */
function MeetingWorkspace({ initial, role }: { initial: Meeting; role: Role }) {
  const state = useMeeting(initial);
  const { meeting } = state;
  const speaking = useConversation(state, {
    takesPart: allows(role, "guest"),
    sortsTopics: useSortsTopics(),
  });
  const canManage = allows(role, "developer");
  const nextSteps = useNextSteps(state);
  const [tab, setTab] = useState<Tab>("conversation");
  const project = allows(role, "client") ? meeting.project : null;

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2">
        <h1 className="min-w-0 truncate font-heading text-sm font-semibold">
          {meeting.title}
          {project && (
            // A new tab, so that the call goes on.
            <Link
              href={`/projects/${project.id}`}
              target="_blank"
              className="ml-2 font-normal text-muted-foreground hover:underline"
            >
              {project.name}
            </Link>
          )}
        </h1>
        {canManage && <InviteButton roomName={meeting.roomName} title={meeting.title} />}
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="flex h-[30dvh] shrink-0 flex-col md:h-auto md:min-w-0 md:flex-1 md:shrink">
          {allows(role, "guest") && <ScreenShareCapture meetingId={meeting.id} />}
          <div className="min-h-0 flex-1">
            <VideoGrid />
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col border-t md:w-[26rem] md:flex-none md:border-l md:border-t-0">
          <div role="tablist" className="flex shrink-0 border-b">
            {TABS.filter((t) => t.id !== "features" || project).map((t) => (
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
            {tab === "conversation" && (
              <ConversationPanel
                meeting={meeting}
                speaking={speaking}
                onSuggest={
                  canManage && nextSteps.ready
                    ? () => {
                        setTab("results");
                        void nextSteps.suggest();
                      }
                    : undefined
                }
              />
            )}
            {tab === "results" && (
              <ResultsPanel state={state} canManage={canManage} nextSteps={nextSteps} />
            )}
            {tab === "features" && project && (
              <div className="h-full overflow-y-auto p-4">
                <SectionHeader title="Features" hint="What the product does today." />
                <CurrentFeatures projectId={project.id} />
              </div>
            )}
            {tab === "setup" && (
              <SetupPanel state={state} canManage={canManage} canAdd={allows(role, "guest")} />
            )}
          </div>
        </div>
      </div>
      {/* Nothing around the bar may clip: its device menus open above it. */}
      <div className="relative z-10 shrink-0">
        <ControlBar />
      </div>
    </div>
  );
}

// One browser keeps the topics up to date: of the developers in the call, the one
// whose identity sorts first. The server marks developers in their LiveKit token.
function useSortsTopics(): boolean {
  const { localParticipant } = useLocalParticipant();
  const developers = useParticipants()
    .filter((p) => p.attributes.developer === "yes")
    .map((p) => p.identity)
    .sort();
  return developers.length > 0 && developers[0] === localParticipant.identity;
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
