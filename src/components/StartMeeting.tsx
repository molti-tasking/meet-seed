"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { message, send } from "@/lib/request";

const NEW = "";

/** Start a meeting in one of `projects`, or in a new one named on the spot. */
export function StartMeeting({
  projects,
  fixed = false,
}: {
  projects: { id: string; name: string }[];
  // On a project's own page there is nothing to choose.
  fixed?: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState(projects[0]?.id ?? NEW);
  const [projectName, setProjectName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { meeting } = await send<{ meeting: { roomName: string } }>("POST", "/api/meetings", {
        title,
        ...(projectId === NEW ? { projectName } : { projectId }),
      });
      router.push(`/meeting/${meeting.roomName}`);
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={start}>
      <label htmlFor="title" className="block text-sm font-medium">
        Title
      </label>
      <Input
        id="title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Weekly with Acme"
        required
        className="mt-1.5 bg-background"
      />
      {projects.length > 0 && !fixed && (
        <>
          <label htmlFor="project" className="mt-4 block text-sm font-medium">
            Project
          </label>
          <select
            id="project"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="mt-1.5 h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            <option value={NEW}>New project…</option>
          </select>
        </>
      )}
      {projectId === NEW && (
        <>
          <label htmlFor="project-name" className="mt-4 block text-sm font-medium">
            {projects.length > 0 ? "Name of the new project" : "Project"}
          </label>
          <Input
            id="project-name"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="Acme web shop"
            maxLength={100}
            required
            className="mt-1.5 bg-background"
          />
        </>
      )}
      <Button type="submit" disabled={busy} className="mt-5 w-full gap-2">
        {busy && <Loader2 className="size-4 animate-spin" />}
        {busy ? "Starting…" : "Start meeting"}
      </Button>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </form>
  );
}
