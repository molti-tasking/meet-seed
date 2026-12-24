import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { allows } from "./roles";
import { seal, sign, unseal, verify } from "./signed";

process.env.AUTH_SECRET = "test";

test("each role includes the ones below it", () => {
  assert.ok(allows("owner", "developer"));
  assert.ok(allows("client", "guest"));
  assert.ok(!allows("client", "developer"));
  assert.ok(!allows("guest", "client"));
  assert.ok(!allows("reader", "guest"));
  assert.ok(!allows(null, "reader"));
});

test("a signed value cannot be changed, reused elsewhere or used late", () => {
  const pass = sign("pass", { meeting: "a" }, 60);
  assert.deepEqual(verify("pass", pass), { meeting: "a" });
  assert.equal(verify("github-state", pass), null);
  const [, mac] = pass.split(".");
  const forged = Buffer.from(JSON.stringify({ d: { meeting: "b" }, e: 9e9 })).toString("base64url");
  assert.equal(verify("pass", `${forged}.${mac}`), null);
  assert.equal(verify("pass", sign("pass", { meeting: "a" }, -1)), null);
  for (const bad of [null, undefined, "", ".", "a.b", "a.b.c"]) assert.equal(verify("pass", bad), null);
});

test("a sealed value hides its content and notices changes", () => {
  const sealed = seal("github", { token: "ghu_secret" }, 60);
  assert.ok(!Buffer.from(sealed, "base64url").toString("latin1").includes("ghu_secret"));
  assert.deepEqual(unseal("github", sealed), { token: "ghu_secret" });
  const raw = Buffer.from(sealed, "base64url");
  raw[raw.length - 1] ^= 1;
  assert.equal(unseal("github", raw.toString("base64url")), null);
  assert.equal(unseal("pass", sealed), null);
  assert.equal(unseal("github", seal("github", {}, -1)), null);
  assert.equal(unseal("github", ""), null);
});

// Open on purpose: sign-in itself, which integrations exist, and joining by link.
const OPEN = ["auth/[...nextauth]", "health", "token"];

test("every route checks access before anything else", () => {
  const root = join(import.meta.dirname, "../app/api");
  const routes = readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith("route.ts"))
    .map((f) => f.slice(0, -"/route.ts".length));
  assert.ok(routes.length > 15);
  for (const route of routes) {
    if (OPEN.includes(route)) continue;
    const handlers = readFileSync(join(root, route, "route.ts"), "utf8")
      .split(/^export async function /m)
      .slice(1);
    assert.ok(handlers.length > 0, route);
    for (const handler of handlers) {
      const name = `${handler.slice(0, handler.indexOf("("))} ${route}`;
      const check = handler.search(/await (requireUser|projectAccess|meetingAccess)\(/);
      assert.ok(check > 0, `${name} has no access check`);
      assert.match(handler.slice(check), /^[^;]*;\s*if \((\w+)\.denied\) return \1\.denied;/, name);
      const work = handler.search(/\bdb\b\s*\.|anthropic|mintInstallationToken/);
      assert.ok(work === -1 || work > check, `${name} does something before the check`);
    }
  }
});
