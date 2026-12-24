import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Connecting a GitHub repository — Meeting Intelligence",
};

export default function GithubHelpPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
      >
        <ArrowLeft className="size-4" /> Back
      </Link>
      <h1 className="font-heading mt-3 text-3xl font-bold tracking-tight">
        Connecting a GitHub repository
      </h1>
      <p className="mt-2 text-muted-foreground">
        A project works on one GitHub repository. Specifications from its
        meetings go there as pull requests, and so does the code written from
        them.
      </p>

      <div className="mt-8 space-y-4">
        <Section title="Connect a project">
          <ol className="list-decimal space-y-2 pl-5 text-sm text-card-foreground">
            <li>
              Open the project and choose <strong>Connect GitHub</strong>. You need to be
              an owner or developer of the project.
            </li>
            <li>
              Sign in to GitHub. Meet uses this only to see which repositories you can
              write to, and forgets it again.
            </li>
            <li>
              Choose the repository. If it is missing, choose{" "}
              <strong>Give Meet access on GitHub</strong> and allow it there.
            </li>
          </ol>
          <p className="mt-3 text-sm text-card-foreground">
            Every meeting of the project works on this repository from then on. All
            developers of the project can have specifications and code written there,
            so invite only people you trust with it.
          </p>
        </Section>

        <Section title="What access it needs">
          <p className="text-sm text-card-foreground">
            The GitHub App requests <strong>Contents: write</strong> (push a
            branch), <strong>Pull requests: write</strong> (open the PR), and{" "}
            <strong>Metadata: read</strong>. Each agent run uses a{" "}
            <strong>short-lived token scoped to just that repository</strong>; it
            expires automatically and is never stored. The agent always opens a{" "}
            <strong>pull request</strong> — it never pushes to your default branch
            or merges on its own.
          </p>
        </Section>

        <Section title="One-time admin setup">
          <p className="text-sm text-card-foreground">
            Connecting a repo only works once an operator has wired up the GitHub
            App (once per deployment):
          </p>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-card-foreground">
            <li>
              Register a <strong>GitHub App</strong> (Contents + Pull requests:
              write, Metadata: read). Enter{" "}
              <Code>https://&lt;your-domain&gt;/api/github/app/callback</Code> both as{" "}
              <strong>Callback URL</strong> and as <strong>Setup URL</strong>, and turn on
              &ldquo;Redirect on update&rdquo;.
            </li>
            <li>
              Set <Code>GITHUB_APP_ID</Code>, <Code>GITHUB_APP_SLUG</Code> (just the
              slug, e.g. <Code>seedlabs-meeting-agent</Code>, not the full URL),{" "}
              <Code>GITHUB_APP_PRIVATE_KEY</Code>, <Code>GITHUB_APP_CLIENT_ID</Code> and{" "}
              <Code>GITHUB_APP_CLIENT_SECRET</Code>. The last two are on the App&apos;s
              settings page under Client ID and Client secrets.
            </li>
            <li>
              Run <Code>npm run setup:agent</Code> once and set the printed{" "}
              <Code>AGENT_ID</Code> / <Code>ENVIRONMENT_ID</Code>.
            </li>
            <li>
              Ensure the <strong>Managed Agents</strong> beta is enabled on the
              Anthropic account.
            </li>
          </ol>
          <p className="mt-2 text-xs text-muted-foreground">
            Full deployment details live in <Code>DEPLOY.md</Code>. A server without a
            GitHub App can use one <Code>GITHUB_PAT</Code> + <Code>VAULT_ID</Code> for
            all projects; do this only if everyone who can sign in may use that token.
          </p>
        </Section>

        <Section title="Troubleshooting">
          <ul className="space-y-2 text-sm text-card-foreground">
            <li>
              <strong>The install page 404s with a doubled URL</strong> —{" "}
              <Code>GITHUB_APP_SLUG</Code> was set to the full URL; use just the
              slug (<Code>seedlabs-meeting-agent</Code>).
            </li>
            <li>
              <strong>There is no &ldquo;Connect GitHub&rdquo; button</strong> — some of
              the five <Code>GITHUB_APP_…</Code> values aren&apos;t set.
            </li>
            <li>
              <strong>GitHub says the redirect_uri is not associated</strong> — the
              Callback URL of the App is missing or differs from this address.
            </li>
            <li>
              <strong>&ldquo;Coding agent is not configured&rdquo;</strong> —{" "}
              <Code>AGENT_ID</Code>/<Code>ENVIRONMENT_ID</Code> are missing, or no
              GitHub auth (App or PAT) is set.
            </li>
            <li>
              <strong>&ldquo;This link has expired&rdquo;</strong> — start again on the
              project page.
            </li>
          </ul>
        </Section>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[12px] text-foreground">
      {children}
    </code>
  );
}
