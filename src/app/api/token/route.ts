import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { eq } from "drizzle-orm";
import { givePass, meetingRole } from "@/lib/access";
import { db, schema } from "@/lib/db";
import { allows } from "@/lib/roles";
import { log } from "@/lib/logger";

// Join a meeting: a short-lived LiveKit JWT for one room and one participant.
export async function POST(req: Request) {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!apiKey || !apiSecret) {
    log.warn("token: LiveKit credentials not configured — video/audio disabled");
    return NextResponse.json(
      { error: "LiveKit credentials are not configured" },
      { status: 500 }
    );
  }
  if (!process.env.NEXT_PUBLIC_LIVEKIT_URL) {
    log.warn("token: NEXT_PUBLIC_LIVEKIT_URL not set (must be a build-time var)");
  }

  const body = await req.json().catch(() => ({}));
  const name = (body.name ?? "").toString().trim().slice(0, 60) || "Guest";
  const roomName = (body.roomName ?? "").toString().trim();
  const [meeting] = await db
    .select()
    .from(schema.meetings)
    .where(eq(schema.meetings.roomName, roomName))
    .limit(1);
  if (!meeting) {
    return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
  }

  // The link is enough to join. Everyone gets a new identity and a pass for this
  // meeting, which says under which name they speak.
  const identity = `${name}-${crypto.randomUUID().slice(0, 8)}`;
  await givePass({ meeting: meeting.id, identity, name });
  const { role } = await meetingRole(meeting);

  const at = new AccessToken(apiKey, apiSecret, {
    identity,
    name,
    ttl: "2h",
    // Signed by us, so other participants can rely on it.
    attributes: { developer: allows(role, "developer") ? "yes" : "no" },
  });
  at.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    canUpdateOwnMetadata: false,
  });

  const token = await at.toJwt();
  return NextResponse.json({
    token,
    identity,
    name,
    serverUrl: process.env.NEXT_PUBLIC_LIVEKIT_URL ?? null,
  });
}
