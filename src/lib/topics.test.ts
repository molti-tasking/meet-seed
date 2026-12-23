import assert from "node:assert/strict";
import { test } from "node:test";
import { applyTopicPass } from "./topics";

const ids = () => {
  let n = 0;
  return () => `new${++n}`;
};
const known = [
  { id: "a", title: "Checkout" },
  { id: "b", title: "Login" },
];

test("reuses a known topic whatever its case, and opens new ones once", () => {
  const r = applyTopicPass(
    5,
    known,
    "b",
    {
      runs: [
        { upTo: 2, topic: "checkout" },
        { upTo: 4, topic: "Export" },
        { upTo: 5, topic: "export" },
      ],
      gists: [
        { topic: "Export", line: "As Markdown" },
        { topic: "Unknown", line: "x" },
        { topic: "Login", line: " " },
      ],
    },
    ids()
  );
  assert.deepEqual(r.assigned, ["a", "a", "new1", "new1", "new1"]);
  assert.deepEqual(r.created, [{ id: "new1", title: "Export" }]);
  assert.deepEqual(r.gists, [{ id: "new1", line: "As Markdown" }]);
});

test("every line gets a topic even when the runs do not cover them", () => {
  const short = applyTopicPass(3, known, "b", { runs: [{ upTo: 1, topic: "Login" }], gists: [] }, ids());
  assert.deepEqual(short.assigned, ["b", "b", "b"]);
  const past = applyTopicPass(2, known, null, { runs: [{ upTo: 9, topic: "Login" }], gists: [] }, ids());
  assert.deepEqual(past.assigned, ["b", "b"]);
  const none = applyTopicPass(2, known, "a", { runs: [], gists: [] }, ids());
  assert.deepEqual(none.assigned, ["a", "a"]);
  const first = applyTopicPass(1, [], null, { runs: [], gists: [] }, ids());
  assert.deepEqual(first.assigned, ["new1"]);
});
