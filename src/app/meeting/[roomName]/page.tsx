import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { MeetingRoom } from "@/components/MeetingRoom";
import { meetingRole } from "@/lib/access";
import { db, schema } from "@/lib/db";
import { loadMeeting } from "@/lib/meeting";

export default async function MeetingPage({
  params,
}: {
  params: Promise<{ roomName: string }>;
}) {
  const [meeting] = await db
    .select()
    .from(schema.meetings)
    .where(eq(schema.meetings.roomName, (await params).roomName))
    .limit(1);
  if (!meeting) notFound();

  // Someone who has only the link sees the title until they join.
  const { role, user } = await meetingRole(meeting);
  return (
    <MeetingRoom
      title={meeting.title}
      roomName={meeting.roomName}
      role={role}
      defaultName={user ? (user.name ?? user.email.split("@")[0]) : ""}
      initial={role ? await loadMeeting(meeting) : null}
    />
  );
}
