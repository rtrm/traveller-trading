import test from "node:test";
import assert from "node:assert/strict";
import { addOrMergeLocker, removeLockerQuantity, isHeavyForLocker, suggestedHoldTons, LOCKER_MAX_KG } from "../scripts/cargo-utils.mjs";

test("items over 10 kg are heavy for the locker; 10 kg itself is not", () => {
  assert.equal(LOCKER_MAX_KG, 10);
  assert.equal(isHeavyForLocker(10), false);
  assert.equal(isHeavyForLocker(10.5), true);
  assert.equal(isHeavyForLocker(undefined), false);
  assert.equal(isHeavyForLocker("12"), true);
});

test("the same item merges into one locker row; different weights stay apart", () => {
  const ship = {};
  addOrMergeLocker(ship, { itemName: "Hatchet", sourceUuid: "Item.a", weight: 2, quantity: 1 });
  addOrMergeLocker(ship, { itemName: "Hatchet", sourceUuid: "Item.a", weight: 2, quantity: 2 });
  addOrMergeLocker(ship, { itemName: "Hatchet", sourceUuid: "Item.a", weight: 3, quantity: 1 });
  assert.equal(ship.locker.length, 2);
  assert.equal(ship.locker[0].quantity, 3);
  // No source (an item that only existed on an actor) merges by name.
  addOrMergeLocker(ship, { itemName: "Lantern", sourceUuid: null, weight: 0.25, quantity: 1 });
  addOrMergeLocker(ship, { itemName: "Lantern", sourceUuid: null, weight: 0.25, quantity: 1 });
  assert.equal(ship.locker.find(l => l.itemName === "Lantern").quantity, 2);
  assert.ok(!("totalWeight" in ship));
});

test("removing from the locker drops a row once it reaches zero", () => {
  const ship = {};
  const row = addOrMergeLocker(ship, { itemName: "Mask", sourceUuid: "Item.m", weight: 1, quantity: 2 });
  removeLockerQuantity(ship, row.id, 1);
  assert.equal(ship.locker[0].quantity, 1);
  removeLockerQuantity(ship, row.id, 1);
  assert.deepEqual(ship.locker, []);
});

test("hold space suggested for locker items is whole tons, at least one", () => {
  assert.equal(suggestedHoldTons(2, 3), 1);
  assert.equal(suggestedHoldTons(2000, 1), 2);
  assert.equal(suggestedHoldTons(1500, 1), 2);
  assert.equal(suggestedHoldTons(0, 5), 1);
});
