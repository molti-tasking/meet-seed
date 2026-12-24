"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { Features } from "@/lib/features";
import { message, send } from "@/lib/request";

/**
 * What the product does today, from the specs in its repository. The same list
 * on the project page and in the call.
 */
export function CurrentFeatures({ projectId }: { projectId: string }) {
  const [data, setData] = useState<Features | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      send<Features>("GET", `/api/projects/${projectId}/features`).then(setData, (e) =>
        setError(message(e))
      ),
    [projectId]
  );
  useEffect(() => void load(), [load]);

  function again() {
    setData(null);
    setError(null);
    void load();
  }

  if (!data && !error) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Reading the repository…
      </p>
    );
  }
  if (!data || "missing" in data) {
    const why = error ?? EMPTY[(data as { missing: keyof typeof EMPTY }).missing];
    const retry = !data || data.missing === "github";
    return (
      <p className="text-sm text-muted-foreground">
        {why}{" "}
        {retry && (
          <button type="button" onClick={again} className="text-primary hover:underline">
            Try again
          </button>
        )}
      </p>
    );
  }
  return (
    <ul className="divide-y rounded-xl border">
      {data.features.map((f) => (
        <li key={f.id}>
          <details className="px-4 py-3 text-sm">
            <summary className="cursor-pointer font-medium">
              {f.title}
              {f.purpose && (
                <span className="mt-0.5 block font-normal text-muted-foreground">{f.purpose}</span>
              )}
            </summary>
            <dl className="mt-3 space-y-3">
              {f.requirements.map((r) => (
                <div key={r.name}>
                  <dt className="font-medium">{r.name}</dt>
                  <dd className="break-words text-muted-foreground">{r.text}</dd>
                </div>
              ))}
            </dl>
          </details>
        </li>
      ))}
    </ul>
  );
}

const EMPTY = {
  repository: "The project has no repository yet. Choose one on the project page.",
  access:
    "Meet cannot read this repository. If it is private, connect it to GitHub on the project page.",
  specs:
    "The repository describes no features yet. They appear here once it has OpenSpec specs in openspec/specs.",
  github: "GitHub could not be reached.",
};
