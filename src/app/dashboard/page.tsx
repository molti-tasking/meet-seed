import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { SignInFirst } from "@/components/SignInFirst";
import { getUser } from "@/lib/access";
import { db, schema } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

function fmt(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

export default async function DashboardPage() {
  const user = await getUser();
  if (!user) return <SignInFirst next="/dashboard" />;

  const cost = sql`coalesce(sum(${schema.usageEvents.costUsd}),0)`;
  const rows = await db
    .select({
      projectId: schema.projects.id,
      project: schema.projects.name,
      meetingId: schema.usageEvents.meetingId,
      title: schema.meetings.title,
      roomName: schema.meetings.roomName,
      inputTokens: sql<number>`coalesce(sum(${schema.usageEvents.inputTokens}),0)`,
      outputTokens: sql<number>`coalesce(sum(${schema.usageEvents.outputTokens}),0)`,
      cacheReadTokens: sql<number>`coalesce(sum(${schema.usageEvents.cacheReadTokens}),0)`,
      costUsd: sql<number>`coalesce(sum(${schema.usageEvents.costUsd}),0)`,
    })
    .from(schema.usageEvents)
    .innerJoin(schema.meetings, eq(schema.usageEvents.meetingId, schema.meetings.id))
    .innerJoin(schema.projects, eq(schema.meetings.projectId, schema.projects.id))
    .innerJoin(
      schema.projectMembers,
      and(
        eq(schema.projectMembers.projectId, schema.projects.id),
        eq(schema.projectMembers.userId, user.id),
        // Clients see everything but the cost.
        inArray(schema.projectMembers.role, ["owner", "developer"])
      )
    )
    .groupBy(
      schema.projects.id,
      schema.projects.name,
      schema.usageEvents.meetingId,
      schema.meetings.title,
      schema.meetings.roomName
    )
    .orderBy(asc(schema.projects.name), sql`${cost} desc`);
  const projects = [...new Set(rows.map((r) => r.projectId))].map((id) =>
    rows.filter((r) => r.projectId === id)
  );

  const totals = rows.reduce(
    (a, r) => ({
      input: a.input + Number(r.inputTokens),
      output: a.output + Number(r.outputTokens),
      cost: a.cost + Number(r.costUsd),
    }),
    { input: 0, output: 0, cost: 0 }
  );

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
        <ArrowLeft className="size-4" /> Back
      </Link>
      <h1 className="font-heading mt-3 text-3xl font-bold tracking-tight">AI usage</h1>
      <p className="mt-2 text-muted-foreground">
        Claude tokens and estimated cost of the projects you develop. Deepgram and
        LiveKit bill by minutes and are not included.
      </p>

      <div className="mt-8 grid grid-cols-3 gap-4">
        <Stat label="Total cost (est.)" value={`$${totals.cost.toFixed(2)}`} />
        <Stat label="Input tokens" value={fmt(totals.input)} />
        <Stat label="Output tokens" value={fmt(totals.output)} />
      </div>

      {projects.length === 0 && (
        <p className="mt-8 text-sm text-muted-foreground">No usage recorded yet.</p>
      )}
      {projects.map((meetings) => (
        <Card key={meetings[0].projectId} className="mt-8">
          <CardHeader>
            <CardTitle className="font-heading text-base">
              <Link href={`/projects/${meetings[0].projectId}`} className="hover:underline">
                {meetings[0].project}
              </Link>
            </CardTitle>
            <CardDescription>
              ${meetings.reduce((sum, r) => sum + Number(r.costUsd), 0).toFixed(2)} in{" "}
              {meetings.length === 1 ? "1 meeting" : `${meetings.length} meetings`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Meeting</th>
                    <th className="py-2 pr-4 text-right font-medium">Input</th>
                    <th className="py-2 pr-4 text-right font-medium">Output</th>
                    <th className="py-2 pr-4 text-right font-medium">Cache read</th>
                    <th className="py-2 text-right font-medium">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {meetings.map((r) => (
                    <tr key={r.meetingId} className="border-b last:border-0">
                      <td className="py-2 pr-4">
                        <Link
                          href={`/meeting/${r.roomName}`}
                          className="font-medium text-foreground hover:text-primary"
                        >
                          {r.title}
                        </Link>
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums">{fmt(Number(r.inputTokens))}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{fmt(Number(r.outputTokens))}</td>
                      <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                        {fmt(Number(r.cacheReadTokens))}
                      </td>
                      <td className="py-2 text-right tabular-nums">${Number(r.costUsd).toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ))}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="font-heading mt-1 text-2xl font-bold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}
