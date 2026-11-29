import { MODULE_ID } from "./constants.mjs";
import { getFinanceDoc, getShipDocs } from "./data.mjs";
import { createDialogV2 } from "./window-base.mjs";

function esc(s) {
  return (s ?? "").toString().replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

const OWNER = () => CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
const OBSERVER = () => CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER;

// "Everyone" means the document's default ownership is Owner, so it also
// covers players who join the world later, not just today's list.
function everyoneCanEdit(doc) {
  return (doc.ownership?.default ?? 0) >= OWNER();
}

async function buildPermissionsHtml() {
  const financeDoc = await getFinanceDoc();
  const shipDocs = getShipDocs();
  const docs = [financeDoc, ...shipDocs].filter(Boolean);
  const players = game.users.filter(u => !u.isGM);

  if (!players.length) {
    return "<p>There are no non-GM players in this world yet.</p>";
  }
  if (!docs.length) {
    return "<p>Nothing to manage yet — open the Traveller Trading panel first so Group Finance exists.</p>";
  }

  const th = "text-align:center; padding:4px 8px; font-weight:normal; white-space:nowrap;";
  const header = `<th style="${th} font-weight:bold;">Everyone</th>`
    + players.map(u => `<th style="${th}">${esc(u.name)}</th>`).join("");
  const rows = docs.map(doc => {
    const everyone = everyoneCanEdit(doc);
    const everyoneCell = `<td style="text-align:center;"><input type="checkbox" data-everyone="${doc.id}" ${everyone ? "checked" : ""}></td>`;
    const cells = players.map(u => {
      const level = doc.getUserLevel ? doc.getUserLevel(u) : (doc.ownership?.[u.id] ?? doc.ownership?.default ?? 0);
      const checked = everyone || level >= OWNER() ? "checked" : "";
      return `<td style="text-align:center;"><input type="checkbox" data-doc="${doc.id}" data-user="${u.id}" ${checked} ${everyone ? "disabled" : ""}></td>`;
    }).join("");
    const label = doc.name.replace(/^Starship: |^Storage: /, "");
    return `<tr><td style="padding:4px 8px; white-space:nowrap;">${esc(label)}</td>${everyoneCell}${cells}</tr>`;
  }).join("");

  // The table scrolls inside the dialog (both ways) rather than stretching
  // it, so any number of players or ships still fits on screen.
  return `
    <p style="margin-bottom:10px;">Tick a box to let that player <strong>edit</strong> (not just view) Group Finance or a ship/storage location — e.g. make one player the purser for Group Finance, or a merchant for a ship's Cargo/Passengers/Costs. <strong>Everyone</strong> lets every player edit that entry, including players who join later. Everyone can already view everything.</p>
    <div class="tt-permissions-scroll" style="overflow:auto; max-height:60vh; max-width:100%;">
      <table style="border-collapse:collapse; margin:0;">
        <thead><tr><th style="text-align:left; padding:4px 8px; font-weight:normal;">Entry</th>${header}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

async function applyPermissions(form) {
  const everyone = new Map();
  form.querySelectorAll("input[type=checkbox][data-everyone]").forEach(cb => everyone.set(cb.dataset.everyone, cb.checked));
  const byDoc = new Map();
  form.querySelectorAll("input[type=checkbox][data-doc]").forEach(cb => {
    if (!byDoc.has(cb.dataset.doc)) byDoc.set(cb.dataset.doc, {});
    byDoc.get(cb.dataset.doc)[cb.dataset.user] = cb.checked ? OWNER() : OBSERVER();
  });
  for (const [docId, ownership] of byDoc.entries()) {
    const doc = game.journal.get(docId);
    if (!doc) continue;
    const all = everyone.get(docId);
    // With Everyone on, each player is Owner too, so unticking Everyone
    // later leaves them able to edit until their own box is unticked.
    const users = all ? Object.fromEntries(Object.keys(ownership).map(id => [id, OWNER()])) : ownership;
    await doc.update({
      ownership: { ...doc.ownership, ...users, default: all ? OWNER() : OBSERVER() }
    });
  }
  ui.notifications.info("Traveller Trading: permissions updated.");
}

// Settings-menu entry replacing the need to use Foundry's own per-document
// "Configure Permissions" dialog (which requires a right-click context menu
// that isn't reliably available in every setup). Uses the same
// ApplicationV2-with-overridden-render trick as the Drinax Tracker's Reset
// Data menu, since Foundry rejects a settings-menu "type" that isn't a
// FormApplication/ApplicationV2 subclass — the actual UI is a plain DialogV2.
export class TravellerTradingPermissionsMenu extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = { id: "tt-permissions-menu", window: { title: "Traveller Trading — Permissions" } };

  async render(options) {
    const content = document.createElement("div");
    content.innerHTML = await buildPermissionsHtml();
    const players = game.users.filter(u => !u.isGM).length;
    // Read from the LIVE rendered form (button.form) inside the button's
    // own callback, not from this detached `content` element — DialogV2
    // stringifies `content` and rebuilds fresh DOM from it, so this
    // element (and the `checkboxes` NodeList queried from it) is never
    // actually shown or interactive (confirmed via Foundry's own
    // DialogV2 docs, 2026-09-16).
    const dlg = createDialogV2({
      window: { title: "Traveller Trading — Permissions", resizable: true },
      content,
      // Wide enough for a few players; beyond that the table scrolls.
      position: { width: Math.min(900, Math.max(520, 260 + 100 * (players + 1))) },
      buttons: [
        {
          action: "save", icon: "fa-solid fa-check", label: "Save", default: true,
          callback: (event, button) => applyPermissions(button.form)
        },
        { action: "cancel", icon: "fa-solid fa-xmark", label: "Cancel", callback: () => {} }
      ],
      rejectClose: false
    }, () => {});
    await dlg.render(true);
    // Wired after render, against the real DOM (see createDialogV2 in
    // window-base.mjs): ticking Everyone ticks and locks that row's player
    // boxes; unticking unlocks them, keeping their ticks.
    dlg.element?.addEventListener("change", (event) => {
      const box = event.target.closest?.("input[data-everyone]");
      if (!box) return;
      for (const cb of dlg.element.querySelectorAll(`input[data-doc="${box.dataset.everyone}"]`)) {
        if (box.checked) cb.checked = true;
        cb.disabled = box.checked;
      }
    });
    return this;
  }
}

export function registerPermissionsSettings() {
  game.settings.registerMenu(MODULE_ID, "managePermissions", {
    name: "Manage Permissions",
    label: "Manage Permissions",
    hint: "Choose which players can edit Group Finance or each starship/storage location (e.g. a purser for Group Finance, a merchant for a ship's cargo), or let everyone edit an entry. Everyone can already view everything.",
    icon: "fa-solid fa-user-lock",
    type: TravellerTradingPermissionsMenu,
    restricted: true
  });
}
