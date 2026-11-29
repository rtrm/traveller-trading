import test from "node:test";
import assert from "node:assert/strict";
import { addOrMergeLocker, removeLockerQuantity, isHeavyForLocker, suggestedHoldTons, sortLockerRows, quickTransferCount, LOCKER_MAX_KG } from "../scripts/cargo-utils.mjs";

test("items over 10 kg are heavy for the locker; 10 kg itself is not", () => {
  assert.equal(LOCKER_MAX_KG, 10);
  assert.equal(isHeavyForLocker(10), false);
  assert.equal(isHeavyForLocker(10.5), true);
  assert.equal(isHeavyForLocker(undefined), false);
  assert.equal(isHeavyForLocker("12"), true);
});

test("all items of the same kind stack in one row, wherever they came from", () => {
  const ship = {};
  addOrMergeLocker(ship, { itemName: "Hatchet", sourceUuid: "Compendium.x.Item.a", weight: 2, quantity: 1, itemType: "weapon" });
  addOrMergeLocker(ship, { itemName: "hatchet ", sourceUuid: null, weight: 2, quantity: 2, itemType: "weapon" });
  addOrMergeLocker(ship, { itemName: "Hatchet", sourceUuid: "Item.other", weight: 3, quantity: 1, itemType: "weapon" });
  assert.equal(ship.locker.length, 1);
  assert.equal(ship.locker[0].quantity, 4);
  assert.equal(ship.locker[0].sourceUuid, "Compendium.x.Item.a");
  // Same name but a different Item type is a different kind of thing.
  addOrMergeLocker(ship, { itemName: "Hatchet", sourceUuid: null, weight: 2, quantity: 1, itemType: "item" });
  assert.equal(ship.locker.length, 2);
  // A row saved without a type joins the stack of its name and learns the type.
  const old = { locker: [{ id: "x", itemName: "Rope", quantity: 1, weight: 1 }] };
  addOrMergeLocker(old, { itemName: "Rope", quantity: 2, weight: 1, itemType: "item" });
  assert.equal(old.locker.length, 1);
  assert.equal(old.locker[0].quantity, 3);
  assert.equal(old.locker[0].itemType, "item");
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

test("a stack of one or Shift moves one without asking; larger stacks ask", () => {
  assert.deepEqual(quickTransferCount(1, false), { count: 1 });
  assert.deepEqual(quickTransferCount(5, true), { count: 1 });
  assert.deepEqual(quickTransferCount(5, false), { ask: true });
  assert.deepEqual(quickTransferCount(0, false), { count: 0 });
});

test("the locker sorts by name, or groups by category", () => {
  const rows = [
    { itemName: "Vacc Suit", itemType: "armour" }, { itemName: "hatchet", itemType: "weapon" },
    { itemName: "Combination Mask", itemType: "item" }, { itemName: "Blade", itemType: "weapon" }
  ];
  assert.deepEqual(sortLockerRows(rows, "name")[0].rows.map(r => r.itemName), ["Blade", "Combination Mask", "hatchet", "Vacc Suit"]);
  const label = t => ({ armour: "Armour", weapon: "Weapon", item: "Item" })[t] || "Other";
  const groups = sortLockerRows(rows, "category", label);
  assert.deepEqual(groups.map(g => g.category), ["Armour", "Item", "Weapon"]);
  assert.deepEqual(groups[2].rows.map(r => r.itemName), ["Blade", "hatchet"]);
});