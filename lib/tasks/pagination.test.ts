import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_TASK_LIMIT,
  resolveTaskLimit,
  resolveTaskOffset,
} from "./pagination";

test("resolveTaskLimit defaults to the cap when unset", () => {
  assert.equal(resolveTaskLimit(undefined), MAX_TASK_LIMIT);
  assert.equal(resolveTaskLimit(Number.NaN), MAX_TASK_LIMIT);
});

test("resolveTaskLimit clamps to [1, MAX_TASK_LIMIT]", () => {
  assert.equal(resolveTaskLimit(0), 1);
  assert.equal(resolveTaskLimit(-5), 1);
  assert.equal(resolveTaskLimit(20), 20);
  assert.equal(resolveTaskLimit(MAX_TASK_LIMIT + 500), MAX_TASK_LIMIT);
});

test("resolveTaskLimit floors fractional input", () => {
  assert.equal(resolveTaskLimit(20.9), 20);
});

test("resolveTaskOffset defaults to 0 for missing/invalid input", () => {
  assert.equal(resolveTaskOffset(undefined), 0);
  assert.equal(resolveTaskOffset(Number.NaN), 0);
  assert.equal(resolveTaskOffset(-3), 0);
});

test("resolveTaskOffset floors a valid offset", () => {
  assert.equal(resolveTaskOffset(40), 40);
  assert.equal(resolveTaskOffset(40.7), 40);
});
