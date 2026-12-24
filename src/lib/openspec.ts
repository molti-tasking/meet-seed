// Reads OpenSpec's main specs, which say what a product does today.

export type Feature = {
  id: string; // the capability's folder, e.g. "sign-in"
  title: string;
  purpose: string;
  requirements: { name: string; text: string }[];
};

/** `openspec/specs/<capability>/spec.md` → `<capability>`, null for other files. */
export function capabilityOf(path: string): string | null {
  return /^openspec\/specs\/([^/]+)\/spec\.md$/.exec(path)?.[1] ?? null;
}

export function parseSpec(id: string, markdown: string): Feature {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const purpose: string[] = [];
  const requirements: { name: string; text: string[] }[] = [];
  let into: string[] | null = null;
  let fenced = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const heading = fenced ? null : /^(#{1,6})\s+(.*?)\s*$/.exec(line);
    if (!heading) {
      into?.push(line);
      continue;
    }
    const requirement = /^Requirement:\s*(.+)$/i.exec(heading[2]);
    if (heading[1].length === 2 && /^purpose$/i.test(heading[2])) into = purpose;
    else if (heading[1].length === 3 && requirement) {
      requirements.push({ name: requirement[1], text: [] });
      into = requirements[requirements.length - 1].text;
    } else into = null; // scenarios and anything else
  }
  const paragraph = (l: string[]) => l.join("\n").trim().replace(/\s*\n\s*/g, " ");
  const words = id.replace(/[-_]+/g, " ").trim();
  return {
    id,
    title: words.charAt(0).toUpperCase() + words.slice(1),
    purpose: paragraph(purpose),
    requirements: requirements.map((r) => ({ name: r.name, text: paragraph(r.text) })),
  };
}
