import assert from "node:assert/strict";
import { test } from "node:test";
import { byTopic, conversationStack, glance } from "./stack";

const topics = ["a", "b", "c"].map((id) => ({ id, title: id.toUpperCase(), line: "" }));
const lines = (...topicIds: (string | null)[]) =>
  topicIds.map((topicId, i) => ({ id: String(i), speaker: "S", text: `line ${i}`, topicId }));

test("earlier topics keep their order; a new current topic has no slot", () => {
  const s = conversationStack(lines("a", "b", "b", "c", null), topics);
  assert.equal(s.current?.id, "c");
  assert.deepEqual(s.slots.map((x) => [x.topic.id, x.gap]), [["a", false], ["b", false]]);
});

test("a topic come back to leaves a gap in its place", () => {
  const s = conversationStack(lines("a", "b", "c", "a"), topics);
  assert.equal(s.current?.id, "a");
  assert.deepEqual(s.slots.map((x) => [x.topic.id, x.gap]), [["a", true], ["b", false], ["c", false]]);
});

test("the transcript is cut where the topic changes; unsorted lines continue", () => {
  const parts = byTopic(lines("a", null, "b", "a", null), topics);
  assert.deepEqual(parts.map((p) => [p.topic?.id, p.lines.length]), [["a", 2], ["b", 1], ["a", 2]]);
});

test("a glance shows the last sentence, and a page of a long one", () => {
  assert.equal(glance("First. Second one"), "Second one");
  assert.equal(glance("one two three four five", 2), "… five");
  assert.equal(glance("one two three four", 2), "… three four");
});
