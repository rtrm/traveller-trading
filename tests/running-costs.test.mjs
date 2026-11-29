import test from "node:test";
import assert from "node:assert/strict";
import { gameDateToDayIndex, dayIndexToGameDate, dueRunningCost } from "../scripts/data.mjs";

const day = (d, y) => y * 365 + d;

test("game dates round-trip, including day 365", () => {
  for (const text of ["001-1105", "100-1105", "365-1105", "042-0"]) {
    assert.equal(dayIndexToGameDate(gameDateToDayIndex(text)), text);
  }
  assert.equal(gameDateToDayIndex(" 7-1105 "), day(7, 1105));
  for (const bad of ["", "000-1105", "366-1105", "1105-001", "abc", null]) assert.equal(gameDateToDayIndex(bad), null);
});

test("without an in-service date, costs charge from the last applied day", () => {
  assert.deepEqual(dueRunningCost({ lastAppliedDay: day(1, 1105), periodDays: 30, nowIdx: day(65, 1105) }), { steps: 2, lastAppliedDay: day(61, 1105) });
  assert.deepEqual(dueRunningCost({ lastAppliedDay: day(1, 1105), periodDays: 30, nowIdx: day(20, 1105) }), { steps: 0, lastAppliedDay: day(1, 1105) });
});

test("nothing is charged before the in-service date", () => {
  const r = dueRunningCost({ lastAppliedDay: day(1, 1105), periodDays: 30, nowIdx: day(90, 1105), startIdx: day(100, 1105) });
  assert.deepEqual(r, { steps: 0, lastAppliedDay: day(1, 1105) });
});

test("charging starts from the in-service date once it has passed", () => {
  // Cost added on day 1, ship in service from day 100, game jumps to day 165.
  const r = dueRunningCost({ lastAppliedDay: day(1, 1105), periodDays: 30, nowIdx: day(165, 1105), startIdx: day(100, 1105) });
  assert.deepEqual(r, { steps: 2, lastAppliedDay: day(160, 1105) });
  // A start date earlier than the last charge changes nothing.
  assert.deepEqual(
    dueRunningCost({ lastAppliedDay: day(50, 1105), periodDays: 7, nowIdx: day(64, 1105), startIdx: day(10, 1105) }),
    { steps: 2, lastAppliedDay: day(64, 1105) });
});
