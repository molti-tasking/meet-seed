// Who may do what. A member has a role in a project; a guest has a pass for one
// meeting; a reader has a link to an old meeting that belongs to no project.
export type MemberRole = "owner" | "developer" | "client";
export type Role = MemberRole | "guest" | "reader";

const RANK: Record<Role, number> = { reader: 0, guest: 1, client: 2, developer: 3, owner: 4 };

/** Whether `role` includes everything `need` may do. */
export function allows(role: Role | null, need: Role): boolean {
  return role !== null && RANK[role] >= RANK[need];
}

export const ROLE_LABEL: Record<MemberRole, string> = {
  owner: "Owner",
  developer: "Developer",
  client: "Client",
};

export function isMemberRole(v: unknown): v is MemberRole {
  return v === "owner" || v === "developer" || v === "client";
}
