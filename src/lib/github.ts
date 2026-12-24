// Parse "owner/repo", a full github.com URL, or a .git clone URL.
export function parseRepoUrl(
  input: string
): { owner: string; repo: string } | null {
  const cleaned = input.trim().replace(/\.git$/, "");
  const urlMatch = cleaned.match(
    /github\.com[/:]([^/]+)\/([^/?#]+)/i
  );
  if (urlMatch) return { owner: urlMatch[1], repo: urlMatch[2] };
  const shortMatch = cleaned.match(/^([\w.-]+)\/([\w.-]+)$/);
  if (shortMatch) return { owner: shortMatch[1], repo: shortMatch[2] };
  return null;
}

export function repoSlug(input: string): string | null {
  const r = parseRepoUrl(input);
  return r ? `${r.owner}/${r.repo}` : null;
}

export function sameRepo(a: string, b: string): boolean {
  const x = repoSlug(a);
  return x !== null && x.toLowerCase() === repoSlug(b)?.toLowerCase();
}
