import test from "node:test";
import assert from "node:assert/strict";
import { shouldShowMovedNotice } from "../scripts/items-moved-notice.mjs";

test("the items-moved notice shows only for legacy items without Traveller Content Import, once", () => {
  // Legacy items and no Traveller Content Import: show.
  assert.equal(shouldShowMovedNotice({ legacyItemCount: 812, contentImportActive: false, alreadyShown: false }), true);
  // Traveller Content Import is active: never show.
  assert.equal(shouldShowMovedNotice({ legacyItemCount: 812, contentImportActive: true, alreadyShown: false }), false);
  // No legacy items: nothing to point at.
  assert.equal(shouldShowMovedNotice({ legacyItemCount: 0, contentImportActive: false, alreadyShown: false }), false);
  assert.equal(shouldShowMovedNotice({ legacyItemCount: 0, contentImportActive: true, alreadyShown: false }), false);
  // Already shown: never again.
  assert.equal(shouldShowMovedNotice({ legacyItemCount: 812, contentImportActive: false, alreadyShown: true }), false);
  assert.equal(shouldShowMovedNotice({ legacyItemCount: 0, contentImportActive: true, alreadyShown: true }), false);
});
