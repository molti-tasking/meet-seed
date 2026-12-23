import assert from "node:assert/strict";
import { test } from "node:test";
import { itemProgress } from "./progress";

const spec = (status: string) => ({ id: "s", specRequestId: null, status, prUrl: "pr" });
const build = (status: string) => ({ id: "b", specRequestId: "s", status, prUrl: "pr" });
const item = { status: "open", specRequestId: "s" };
const state = (...runs: ReturnType<typeof spec | typeof build>[]) => itemProgress(item, runs).state;

test("an item follows the runs that cover it", () => {
  assert.equal(state(spec("running")), "specifying");
  assert.equal(state(spec("needs_input")), "specifying");
  assert.equal(state(spec("needs_review")), "specified");
  assert.equal(state(build("running"), spec("needs_review")), "implementing");
  assert.equal(state(build("needs_review"), spec("needs_review")), "review");
  assert.equal(state(build("merged"), spec("needs_review")), "done");
});

test("failed work puts it back a step", () => {
  assert.equal(state(spec("failed")), "open");
  assert.equal(state(build("failed"), spec("needs_review")), "specified");
});

test("untouched items are open; done by hand always counts", () => {
  const untouched = { status: "open", specRequestId: null };
  assert.equal(itemProgress(untouched, [spec("needs_review")]).state, "open");
  assert.equal(itemProgress({ status: "done", specRequestId: null }, []).state, "done");
});
