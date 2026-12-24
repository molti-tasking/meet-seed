import type { Meeting } from "@/lib/meeting";
import { STATE_LABEL } from "@/lib/progress";
import { byTopic } from "@/lib/stack";

// The whole meeting as Markdown, to paste into a coding agent or a document.
export function meetingMarkdown(meeting: Meeting): string {
  const out: string[] = [];
  // The protocol starts with the meeting's title.
  out.push(meeting.protocol ?? `# ${meeting.title}`);
  if (meeting.githubRepoUrl) out.push(`Repository: ${meeting.githubRepoUrl}`);

  if (meeting.actionItems.length > 0) {
    out.push(
      "## Action items in detail",
      ...meeting.actionItems.map((a) =>
        [
          `### ${a.title}`,
          `Priority: ${a.priority}. Status: ${STATE_LABEL[a.state].toLowerCase()}${a.prUrl ? ` (${a.prUrl})` : ""}.`,
          a.description,
          ...(a.fileRefs.length > 0 ? [`Files: ${a.fileRefs.join(", ")}`] : []),
        ].join("\n\n"),
      ),
    );
  }
  const said = meeting.topics.filter((t) => t.line);
  if (said.length > 0) {
    out.push("## Topics", said.map((t) => `- **${t.title}**: ${t.line}`).join("\n"));
  }
  if (meeting.context.length > 0) {
    out.push("## Notes and links", meeting.context.map((c) => `- ${c.content}`).join("\n"));
  }
  if (meeting.transcript.length > 0) {
    out.push("## Transcript");
    for (const part of byTopic(meeting.transcript, meeting.topics)) {
      if (part.topic) out.push(`### ${part.topic.title}`);
      out.push(part.lines.map((l) => `**${l.speaker}:** ${l.text}`).join("\n\n"));
    }
  }
  return out.join("\n\n") + "\n";
}
