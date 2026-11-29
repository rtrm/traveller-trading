import { MODULE_ID } from "./constants.mjs";

// ---------------------------------------------------------------------------
// 3.0.0 moved the items bundle import to the Traveller Content Import
// module. This shows existing users a one-off pointer to it. Nothing the
// items import created (compendiums, flags, backup folders, the itemSources
// registry, the itemImageFolder setting) is touched here: Traveller Content
// Import reads all of it when it takes over, and it keeps a rollback to
// 2.4.x possible.
// ---------------------------------------------------------------------------

const CONTENT_IMPORT_ID = "traveller-content-import";
const SETTING = "itemsImportMovedNoticeShown";

// Pure: whether to show the notice. When it returns false and the notice
// hasn't been shown, the caller marks it shown anyway, so the check isn't
// repeated on every load.
export function shouldShowMovedNotice({ legacyItemCount, contentImportActive, alreadyShown }) {
  if (alreadyShown) return false;
  if (contentImportActive) return false;
  return (Number(legacyItemCount) || 0) > 0;
}

export function registerItemsMovedNotice() {
  game.settings.register(MODULE_ID, SETTING, { scope: "world", config: false, type: Boolean, default: false });
}

// Counts up to one: all the decision needs is whether there are any.
async function legacyItemCount() {
  for (const pack of game.packs) {
    if (pack.metadata?.packageType !== "world" || pack.documentName !== "Item") continue;
    try {
      const index = await pack.getIndex({ fields: ["flags"] });
      if ([...index].some(e => e.flags?.[MODULE_ID]?.itemKey)) return 1;
    } catch (err) {
      console.warn(`Traveller Trading | Couldn't read compendium ${pack.collection}`, err);
    }
  }
  return 0;
}

export async function checkItemsMovedNotice() {
  if (!game.user.isGM) return;
  let alreadyShown = false;
  try { alreadyShown = !!game.settings.get(MODULE_ID, SETTING); } catch (err) { return; }
  if (alreadyShown) return;
  const contentImportActive = !!game.modules.get(CONTENT_IMPORT_ID)?.active;
  const count = contentImportActive ? 0 : await legacyItemCount();
  const show = shouldShowMovedNotice({ legacyItemCount: count, contentImportActive, alreadyShown });
  if (show) {
    // Both buttons (and closing the window) mark it shown: it only needs
    // showing once.
    await foundry.applications.api.DialogV2.wait({
      window: { title: "Traveller Trading: the items import has moved" },
      content: `<p><strong>The items import has moved.</strong> Importing items bundles (Central Supply Catalogue, High Guard) is now done by the <strong>Traveller Content Import</strong> module. Your compendiums are untouched. Install Traveller Content Import and accept its takeover prompt to keep re-importing them.</p>`,
      buttons: [
        { action: "ok", label: "OK", icon: "fa-solid fa-check", default: true },
        { action: "never", label: "Don't show again", icon: "fa-solid fa-eye-slash" }
      ],
      rejectClose: false
    });
  }
  await game.settings.set(MODULE_ID, SETTING, true);
}
