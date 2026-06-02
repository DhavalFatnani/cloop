import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fromLocalDateInputValue,
  fromLocalDateTimeInputValue,
  toLocalDateInputValue,
  toLocalDateTimeInputValue,
} from "./format-local-datetime";

test("toLocalDateTimeInputValue formats local Y-M-D-H-m (zero-padded)", () => {
  // Local time, constructed via the local-time Date constructor.
  const date = new Date(2026, 5, 2, 21, 30); // 2026-06-02 21:30 local
  assert.equal(toLocalDateTimeInputValue(date), "2026-06-02T21:30");

  const early = new Date(2026, 0, 5, 9, 5); // 2026-01-05 09:05 local
  assert.equal(toLocalDateTimeInputValue(early), "2026-01-05T09:05");
});

test("toLocalDateInputValue formats local Y-M-D", () => {
  const date = new Date(2026, 5, 2, 21, 30);
  assert.equal(toLocalDateInputValue(date), "2026-06-02");
});

test("datetime round-trips through ISO without shifting (tz-independent)", () => {
  const iso = fromLocalDateTimeInputValue("2026-06-02T21:30");
  assert.equal(toLocalDateTimeInputValue(new Date(iso)), "2026-06-02T21:30");
});

test("date-only round-trips to the same local day (noon anchor)", () => {
  const iso = fromLocalDateInputValue("2026-06-02");
  // Noon anchor keeps the day stable across non-UTC offsets.
  assert.equal(toLocalDateInputValue(new Date(iso)), "2026-06-02");
});
