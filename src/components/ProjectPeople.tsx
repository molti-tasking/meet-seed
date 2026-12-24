"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProjectContents } from "@/lib/projects";
import { message, send } from "@/lib/request";
import { ROLE_LABEL, allows, type MemberRole } from "@/lib/roles";

const ROLES = Object.keys(ROLE_LABEL) as MemberRole[];
const select = "h-9 rounded-md border border-input bg-background px-2 text-sm";

/** Who belongs to the project. Developers invite; owners change and remove. */
export function ProjectPeople({
  projectId,
  members,
  invites,
  me,
  role,
}: {
  projectId: string;
  members: ProjectContents["members"];
  invites: ProjectContents["invites"];
  me: string;
  role: MemberRole;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>("client");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const canInvite = allows(role, "developer");
  const isOwner = role === "owner";
  const url = `/api/projects/${projectId}`;

  async function run(task: () => Promise<string | null>) {
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      setNote(await task());
      router.refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  const invite = () =>
    run(async () => {
      const { sent } = await send<{ sent: boolean }>("POST", `${url}/invites`, {
        email,
        role: inviteRole,
      });
      setEmail("");
      return sent
        ? `${email} was sent an email.`
        : `${email} is invited, but the email could not be sent. Send them the address of this page.`;
    });

  const remove = (userId: string) =>
    run(async () => {
      await send("DELETE", `${url}/members/${userId}`);
      if (userId === me) router.push("/");
      return null;
    });

  return (
    <section>
      <h2 className="font-heading text-lg font-semibold">People</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Everyone here sees all meetings and protocols of the project.
      </p>
      <ul className="mt-3 divide-y rounded-xl border">
        {members.map((m) => (
          <li key={m.userId} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
            <span className="min-w-0 truncate" title={m.email}>
              {m.name ?? m.email}
              {m.userId === me && <span className="text-muted-foreground"> (you)</span>}
            </span>
            <span className="flex shrink-0 items-center gap-1">
              {isOwner ? (
                <select
                  aria-label={`Role of ${m.name ?? m.email}`}
                  value={m.role}
                  disabled={busy}
                  onChange={(e) =>
                    run(async () => {
                      await send("PATCH", `${url}/members/${m.userId}`, { role: e.target.value });
                      return null;
                    })
                  }
                  className={select}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="py-2 text-muted-foreground">{ROLE_LABEL[m.role]}</span>
              )}
              {(isOwner || m.userId === me) && (
                <Remove
                  label={m.userId === me ? "Leave" : "Remove"}
                  who={m.userId === me ? "the project" : (m.name ?? m.email)}
                  disabled={busy}
                  onConfirm={() => remove(m.userId)}
                />
              )}
            </span>
          </li>
        ))}
        {invites.map((i) => (
          <li key={i.email} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
            <span className="min-w-0 truncate text-muted-foreground" title={i.email}>
              {i.email}
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <span className="py-2 text-muted-foreground">
                {ROLE_LABEL[i.role]}, invited
              </span>
              {canInvite && (
                <Remove
                  label="Withdraw"
                  who={`the invitation for ${i.email}`}
                  disabled={busy}
                  onConfirm={() =>
                    run(async () => {
                      await send("DELETE", `${url}/invites`, { email: i.email });
                      return null;
                    })
                  }
                />
              )}
            </span>
          </li>
        ))}
      </ul>
      {canInvite && (
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void invite();
          }}
        >
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            aria-label="Email address to invite"
            required
            className="min-w-32 flex-1"
          />
          <select
            aria-label="Role"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as MemberRole)}
            className={select}
          >
            <option value="client">{ROLE_LABEL.client}</option>
            <option value="developer">{ROLE_LABEL.developer}</option>
          </select>
          <Button type="submit" variant="outline" disabled={busy}>
            Invite
          </Button>
        </form>
      )}
      {note && <p className="mt-2 break-words text-sm text-muted-foreground">{note}</p>}
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </section>
  );
}

// Asks once more in place, since access is gone right after.
function Remove({
  label,
  who,
  disabled,
  onConfirm,
}: {
  label: string;
  who: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  return asking ? (
    <button
      type="button"
      autoFocus
      disabled={disabled}
      onClick={() => {
        setAsking(false);
        onConfirm();
      }}
      onBlur={() => setAsking(false)}
      className="min-h-9 px-1 font-medium text-destructive"
    >
      {label}?
    </button>
  ) : (
    <button
      type="button"
      disabled={disabled}
      onClick={() => setAsking(true)}
      aria-label={`${label} ${who}`}
      className="flex size-9 items-center justify-center text-muted-foreground hover:text-destructive"
    >
      <X className="size-4" />
    </button>
  );
}
