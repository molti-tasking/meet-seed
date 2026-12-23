// How far an action item has got. Worked out from the agent runs that cover it,
// so it cannot drift from them; only "done by hand" is stored on the item.

export type ItemState =
  | "open"
  | "specifying"
  | "specified"
  | "implementing"
  | "review"
  | "done";

export const STATE_LABEL: Record<ItemState, string> = {
  open: "To do",
  specifying: "Specification being written",
  specified: "Specified, not built yet",
  implementing: "Being built",
  review: "Built, waiting for your review",
  done: "Done",
};

type Run = {
  id: string;
  specRequestId: string | null;
  status: string; // running | needs_input | needs_review | merged | failed
  prUrl: string | null;
};

// `runs` newest first. The item points at the spec run that covers it; the code
// is written by a later run that points at that spec run.
export function itemProgress(
  item: { status: string; specRequestId: string | null },
  runs: Run[]
): { state: ItemState; prUrl: string | null } {
  const spec = runs.find((r) => r.id === item.specRequestId);
  const build = spec && runs.find((r) => r.specRequestId === spec.id && r.status !== "failed");
  const prUrl = build?.prUrl ?? spec?.prUrl ?? null;

  if (item.status === "done" || build?.status === "merged") return { state: "done", prUrl };
  if (build) {
    return { state: build.status === "needs_review" ? "review" : "implementing", prUrl };
  }
  // A spec run that failed, or whose pull request was closed, covers nothing.
  if (!spec || spec.status === "failed") return { state: "open", prUrl: null };
  const written = spec.status === "needs_review" || spec.status === "merged";
  return { state: written ? "specified" : "specifying", prUrl };
}
