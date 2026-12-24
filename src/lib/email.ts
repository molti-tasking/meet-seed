import "server-only";

// Default sender uses the Resend-verified domain (m.seedlabs.tech).
const FROM = process.env.EMAIL_FROM || "Seedlabs Meetings <noreply@m.seedlabs.tech>";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Sends via Resend when RESEND_API_KEY is set; otherwise only logs the link
// (dev-friendly).
async function send(to: string, subject: string, html: string, url: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[email] ${subject} — for ${to}: ${url}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to, subject, html }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Resend failed (${res.status}): ${detail.slice(0, 200)}`);
  }
}

export async function sendMagicLink(email: string, url: string): Promise<void> {
  await send(
    email,
    "Sign in to Meet",
    `<p>Click to sign in:</p><p><a href="${esc(url)}">${esc(url)}</a></p><p>This link works once and expires in 24 hours.</p>`,
    url
  );
}

export async function sendInvitation(
  email: string,
  invite: { project: string; from: string; role: "developer" | "client"; url: string }
): Promise<void> {
  // One line each: these go into the subject.
  const project = invite.project.replace(/\s+/g, " ");
  const from = invite.from.replace(/\s+/g, " ");
  await send(
    email,
    `${from} invited you to ${project}`,
    `<p>${esc(from)} invited you to the project <strong>${esc(project)}</strong> as ${invite.role}.</p>` +
      `<p>You can read all its meetings and protocols, including those you did not take part in.</p>` +
      `<p><a href="${esc(invite.url)}">Open the project</a> and sign in with this email address, ${esc(email)}.</p>`,
    invite.url
  );
}
