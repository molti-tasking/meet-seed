"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { message, send } from "@/lib/request";

/** Rename the project or, for owners, delete it. Folded away: rarely needed. */
export function ProjectSettings({
  projectId,
  name,
  isOwner,
}: {
  projectId: string;
  name: string;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [newName, setNewName] = useState(name);
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function run(task: () => Promise<void>) {
    setError(null);
    try {
      await task();
      router.refresh();
    } catch (e) {
      setError(message(e));
    }
  }

  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted-foreground">
        {isOwner ? "Rename or delete" : "Rename"}
      </summary>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await send("PATCH", `/api/projects/${projectId}`, { name: newName });
          });
        }}
      >
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          aria-label="Project name"
          maxLength={100}
          required
        />
        <Button type="submit" variant="outline">
          Rename
        </Button>
      </form>
      {isOwner && (
        <form
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await send("DELETE", `/api/projects/${projectId}`);
              router.push("/");
            });
          }}
        >
          <label htmlFor="confirm-delete" className="text-muted-foreground">
            Deleting removes all meetings, transcripts and protocols for everyone and cannot be
            undone. Nothing changes on GitHub. Type the project&apos;s name to confirm.
          </label>
          <div className="mt-2 flex gap-2">
            <Input
              id="confirm-delete"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="off"
            />
            <Button type="submit" variant="destructive" disabled={confirm.trim() !== name.trim()}>
              Delete
            </Button>
          </div>
        </form>
      )}
      {error && <p className="mt-2 text-destructive">{error}</p>}
    </details>
  );
}
