"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { message, send } from "@/lib/request";

export function ChooseRepository({ projectId, repos }: { projectId: string; repos: string[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = repos.filter((r) => r.toLowerCase().includes(filter.trim().toLowerCase()));

  async function choose(repo: string) {
    setBusy(true);
    setError(null);
    try {
      await send("PUT", `/api/projects/${projectId}/repository`, { repo, connect: true });
      router.push(`/projects/${projectId}`);
      router.refresh();
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  }

  return (
    <>
      {repos.length > 8 && (
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search"
          aria-label="Search repositories"
          className="mt-5"
        />
      )}
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      <ul className="mt-4 max-h-[60vh] divide-y overflow-y-auto rounded-xl border">
        {shown.map((r) => (
          <li key={r}>
            <button
              type="button"
              disabled={busy}
              onClick={() => choose(r)}
              className="w-full break-all px-4 py-3 text-left text-sm font-medium hover:bg-accent disabled:opacity-50"
            >
              {r}
            </button>
          </li>
        ))}
        {shown.length === 0 && (
          <li className="px-4 py-3 text-sm text-muted-foreground">No repository matches.</li>
        )}
      </ul>
    </>
  );
}
