import { notFound } from "next/navigation";
import { MeetingRoom } from "@/components/MeetingRoom";
import { loadMeeting } from "@/lib/meeting";
import { getCurrentUser } from "@/lib/session";

export default async function MeetingPage({
  params,
}: {
  params: Promise<{ roomName: string }>;
}) {
  const loaded = await loadMeeting((await params).roomName);
  if (!loaded) notFound();

  const user = await getCurrentUser();
  // null = ownerless (legacy) meeting: the creating browser's marker decides.
  const verifiedOwner = loaded.ownerId ? user?.id === loaded.ownerId : null;
  return <MeetingRoom verifiedOwner={verifiedOwner} meeting={loaded.meeting} />;
}
