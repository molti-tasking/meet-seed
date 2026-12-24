import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { capabilityOf, parseSpec } from "./openspec";

test("only main specs count as features", () => {
  assert.equal(capabilityOf("openspec/specs/sign-in/spec.md"), "sign-in");
  assert.equal(capabilityOf("openspec/changes/x/specs/sign-in/spec.md"), null);
  assert.equal(capabilityOf("openspec/specs/sign-in/design.md"), null);
  assert.equal(capabilityOf("docs/openspec/specs/a/spec.md"), null);
});

test("a spec becomes a title, a purpose and its requirements without scenarios", () => {
  const f = parseSpec(
    "sign-in",
    "# sign-in\r\n\r\n## Purpose\r\n\r\nLets people\r\nin.\r\n\r\n## Requirements\r\n\r\n### Requirement: By email\r\nThe system SHALL send a link.\r\n\r\n```\r\n# not a heading\r\n```\r\n\r\n#### Scenario: Used\r\n- **WHEN** used\r\n\r\n### Requirement: Empty\r\n"
  );
  assert.equal(f.title, "Sign in");
  assert.equal(f.purpose, "Lets people in.");
  assert.deepEqual(f.requirements.map((r) => r.name), ["By email", "Empty"]);
  assert.match(f.requirements[0].text, /send a link.*not a heading/);
  assert.doesNotMatch(f.requirements[0].text, /WHEN/);
});

test("a file that is not a spec does not break the list", () => {
  assert.deepEqual(parseSpec("x", ""), { id: "x", title: "X", purpose: "", requirements: [] });
});

test("Meet's own specs can be read", () => {
  const f = parseSpec("meetings", readFileSync("openspec/specs/meetings/spec.md", "utf8"));
  assert.ok(f.purpose && f.requirements.length > 3 && f.requirements.every((r) => r.text));
});
