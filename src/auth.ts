import NextAuth from "next-auth";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import GitHub from "next-auth/providers/github";
import Resend from "next-auth/providers/resend";
import { db, schema } from "@/lib/db";
import { sendMagicLink } from "@/lib/email";
import { acceptInvites } from "@/lib/projects";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: schema.users,
    accountsTable: schema.accounts,
    sessionsTable: schema.sessions,
    verificationTokensTable: schema.verificationTokens,
  }),
  // Trust the proxy host (Coolify / Traefik) for callback URL derivation.
  trustHost: true,
  pages: { signIn: "/login" },
  callbacks: {
    // Invitations and accounts go by email address, so an address that GitHub has
    // not confirmed must not count: anyone can enter someone else's there.
    async signIn({ user, account }) {
      if (account?.provider !== "github") return true;
      const res = await fetch("https://api.github.com/user/emails", {
        headers: { Authorization: `Bearer ${account.access_token}`, "User-Agent": "meet" },
      });
      const emails = res.ok
        ? ((await res.json()) as { email: string; verified: boolean }[])
        : [];
      return emails.some(
        (e) => e.verified && e.email.toLowerCase() === user.email?.toLowerCase()
      );
    },
  },
  events: {
    async signIn({ user }) {
      if (user.id && user.email) await acceptInvites({ id: user.id, email: user.email });
    },
  },
  providers: [
    GitHub,
    Resend({
      apiKey: process.env.RESEND_API_KEY ?? "dev",
      from: process.env.EMAIL_FROM ?? "Seedlabs Meetings <noreply@m.seedlabs.tech>",
      // Reuse our sender (Resend in prod, console-log in dev).
      sendVerificationRequest: async ({ identifier, url }) => {
        await sendMagicLink(identifier, url);
      },
    }),
  ],
});
