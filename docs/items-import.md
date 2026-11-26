# Import items bundles (2.2.0)

An **items bundle** is one JSON file (`*.tt-items.json`) plus a folder of
transparent WebP images, made by an external tool from an equipment book.
The first two are Mongoose's *Central Supply Catalogue* and *High Guard
Update 2022* (starship equipment; see [Starship equipment](#starship-equipment)).
This module imports each bundle into its own world compendium of mgt2e
Items, and uploads the images to your server. On the Forge, the images go to
your Assets Library.

Two GM-only entries are added under **Game Settings › Configure Settings ›
Traveller Trading**:

- **Import Items Bundle** (button: *Import Items*)
- **Item image folder**: where images are uploaded. The default is
  `traveller-trading/items`. Each source gets its own sub-folder, so an
  image ends up at `<folder>/<source key>/<asset path>`.

Re-importing follows the same rules as lore import:

- it only changes what has changed;
- it always shows a dry run first;
- it never deletes anything unless you tick the option to;
- items keep their IDs, so links to them keep working.

## What gets created

- **A compendium** called `world.<pack name>`, with the bundle's label (for
  example "Central Supply Catalogue"). It's created on first import if it
  doesn't exist. If the compendium is locked, it's unlocked while the import
  writes, then locked again.
- **Folders** inside the compendium, following each item's `folder` path.
- **One Item per bundle entry.** Each item's image points at its uploaded
  file, or at a system icon (format v2) that ships with Foundry or mgt2e. An
  item with no image uses the item type's default icon.

The importer recognises its own items and folders by internal keys
(`flags.traveller-trading.itemKey` and `folderKey`), never by name. Anything
else in the compendium is left alone, including items and folders you add
yourself. A folder of the importer's that also holds something of yours is
never removed.

Copies of items that you or your players drag onto actors, or into the
world's Items directory, belong to you. The importer never writes to them.

## Importing

1. Open **Import Items Bundle**.
2. Click **Choose bundle…** and pick the `.tt-items.json` file. It's
   validated first, and any description HTML outside the allowed tags is
   removed and reported. The window header then names the book and the
   compendium it imports into.
3. Click **Choose images folder…** and pick the bundle's images folder. If
   your browser can't pick folders, use **…or image files** and select the
   images themselves.

   Files are matched to the bundle's asset paths by their path inside the
   folder you chose. If a path doesn't match, a file is matched by its
   name, as long as no other asset has the same name. The window shows how
   many images matched.

   You can skip this step on a re-import if all the images are already
   uploaded.
4. Review the **dry run**:
   - items to create, update, leave unchanged or orphan;
   - items that were edited in Foundry;
   - images: system icons used (never uploaded), images to upload, already
     uploaded or missing, and system icons the server doesn't have;
   - item types that the mgt2e system doesn't define;
   - item warnings, which don't stop the import: weapon traits mgt2e
     doesn't know, and costs that look like they're in the wrong unit (see
     [Units](#units)).

   Open **Details** for the full lists.
5. Choose your options:
   - **Re-upload images that already exist** (off by default). Normally an
     image already on the server isn't uploaded again, which keeps
     re-imports fast.
   - **Remove orphaned items from this source** (off by default). An orphan
     is an item from this source that's no longer in the bundle. With the
     option on, orphans are deleted, along with any of the importer's
     folders that are left empty. With it off, orphans are kept and listed.
6. Click **Apply Import**. Images upload one at a time with a counter, then
   the items are written in batches. A report appears in the window and is
   also saved to the **Import Log** journal.

   That journal is shared with lore imports. Worlds that already have a
   "Lore Import Log" keep using it under that name.

If a bundle's `bundleVersion` is lower than one you've already imported from
the same source, the dry run warns you, and you'll be asked to confirm.

### Missing images

An asset is **missing** if you didn't choose its file and it isn't already on
the server.

- A new item with a missing image gets the type's default icon.
- An existing item with a missing image keeps the image it has now.
- Missing images are listed in the dry run and in the report.

Choose the images and import again to fill them in.

A **system icon** (format v2) is checked once per session with a `HEAD`
request for its path. One that doesn't exist is handled like a missing
image: a new item gets the type's default icon, an existing one keeps its
image, and the icon is listed in the dry run and the report.

### Items edited in Foundry

If someone edits an imported item in the compendium, the next dry run lists
it under **Edited in Foundry**. On apply, a copy of the edited item is first
saved to the world's Items directory, in a folder named
`<source short> edits (backup)` such as "CSC edits (backup)". Only then is
the compendium item overwritten. Nothing is lost silently.

The backup copy is an ordinary world Item, and the importer never touches it
again. Moving an item to a different compendium folder doesn't count as an
edit.

Only the `system` keys the bundle sent are compared. Keys mgt2e fills in as
defaults (such as a hardware item's `advantages`), or that a later mgt2e
version adds, never make an item look edited.

mgt2e's item sheet sometimes saves a hardware item when it's opened, for
example to recalculate a computer's processing from its TL. The bundle
already stores those values and the compendium is locked after import, so
this shouldn't happen. If a computer that nobody edited is reported as
edited, this is the likely cause.

### Item data

Each item's `system` data from the bundle is merged over the mgt2e defaults
for its type. Any field the bundle leaves out gets its default value, both
when the item is created and when it's updated.

An ordinary update can't change an item's type. If a bundle changes one,
the report says so; delete the compendium item and re-import to recreate it.

A hardware item's `hardware.weapons` is always `{}` in the compendium,
whatever the defaults say. It links installed weapons by the IDs of items on
one ship, so it can't mean anything in a compendium.

## Units

mgt2e uses different cost units for different item types. Bundles follow
them, and the importer never converts anything:

| Type | `system.cost` | Other |
|---|---|---|
| hardware | **MCr** | `hardware.tons` in dtons; `hardware.power` in Power points |
| weapon (spacecraft scale) | **Cr** | `weapon.power` in Power points |
| weapon (personal scale) | Cr | `weight` in kg |
| software | Cr | `software.bandwidth` |
| item (missiles, canisters…) | Cr | |

A hardware item costing over 100,000 (MCr), or a spacecraft weapon costing
under 1,000 (Cr), gets a warning in the dry run: either is almost certainly
a unit mistake.

## Starship equipment

The *High Guard* bundle imports into its own compendium, "High Guard",
alongside the Central Supply Catalogue. It holds mgt2e **hardware**
(armour, drives, power plants, fuel, bridges, computers, sensors,
staterooms, weapon mounts, point defence, screens and spacecraft options),
**spacecraft-scale weapons**, ship **software**, and ship stores such as
missiles and sandcaster canisters as plain **items**. Drag them from the
compendium onto a Spacecraft actor, and mgt2e's ship sheet works out
tonnage, cost and power.

- **Weapons need a mount.** Drag a mount (for example Triple Turret,
  Barbette or Small Bay) and one or more weapons onto the ship. Open the
  mount and use **+** beside each weapon to install it. A weapon shows up
  under a mount only when the mount types match: turret weapons fit
  turrets, barbette weapons fit barbettes, and so on.
- **Turret weapons on a fixed mount.** mgt2e only offers a weapon to mounts
  whose type starts with the weapon's mount type, so a weapon set to
  "turret" doesn't appear under a Fixed Mount. To put one on a fixed mount,
  change the ship copy's Mount to Fixed.
- **Barbettes, bays and spinal mounts.** The mount holds the tonnage; the
  weapon holds the cost and Power, as the book prices them. Set a spinal
  mount's tons by hand to the weapon's size.
- **Rating conventions.** Many components carry their size in **Rating**,
  and the ship sheet works out tons, cost and power from it and the hull.
  Each item's *Import notes* say what the rating means, for example "set the
  rating to the tonnage of the craft carried". Drives use Jump or Thrust
  ratings, and the sheet sets TL, tons and power. Armour uses Protection
  points.
- **Missile and torpedo types.** Launchers fire standard missiles or
  torpedoes. The other missile and torpedo types are store items with their
  stats in the description. To fire one, change the launcher's damage,
  Thrust and traits on the ship copy.
- **Hull options aren't items.** Heat shielding, radiation shielding,
  reflec, stealth, hull configurations and the advanced or prototype drive
  options are settings on the Spacecraft actor and its hardware in mgt2e,
  so the bundle doesn't include them.

## Bundle format (v1 and v2)

```jsonc
{
  "format": "tt-items-bundle",           // required
  "formatVersion": 2,                    // required; 1 or 2, anything higher is rejected
  "source": { "key": "csc-2023", "title": "Central Supply Catalogue Update 2023 (Mongoose)", "short": "CSC", "order": 10 },
  "bundleVersion": 1,                    // required integer; raise it on each regeneration
  "generatedAt": "2026-10-23T15:00:00Z",
  "pack": { "name": "central-supply-catalogue", "label": "Central Supply Catalogue" },   // required
  "assets": [ "weaponry/club.webp", "weaponry/gauss-pistol.webp" ],                       // image paths
  "items": [ {
    "key": "csc-2023:weaponry:gauss-pistol",   // required, unique, stable across regenerations
    "name": "Gauss Pistol",
    "type": "weapon",                          // an mgt2e Item type
    "folder": ["Weaponry", "Slug Pistols"],    // folder path inside the compendium
    "img": "weaponry/gauss-pistol.webp",       // one of assets, a system icon (v2), or null
    "page": 143,                               // book page (informational)
    "system": { /* mgt2e system data, merged over the type's defaults */ }
  } ]
}
```

**Field rules:**

- `source.key` uses only `a-z`, `0-9` and `-`.
- `pack.name` uses only `a-z`, `0-9`, `-` and `_`.
- Asset paths must be plain relative image paths: no leading `/`, no `..`,
  no `\` and no drive letters.
- Every `img` must be listed in `assets`, except system icons in v2.
- Folder names must not contain `/`.

**Version 2** adds **system icons**: an `img` that isn't in `assets` may
name a file that ships with Foundry or the mgt2e system, such as
`systems/mgt2e/icons/hardware/turret_double.svg`. It's used as it is and
never uploaded. It must match
`^(systems|icons)/[A-Za-z0-9_./-]+\.(svg|webp|png)$` and must not contain
`..`. A v1 bundle can't use system icons. Nothing else changed; a v1 bundle
imports exactly as before.

**Starship equipment** is checked against mgt2e's own lists (from
`module/sheets/item-sheet.mjs` and `module/helpers/config.mjs`):

- `hardware.system`: `armour bridge cargo common computer defence dock fuel
  general j-drive m-drive power r-drive sensor stateroom weapon`;
- `hardware.tonnage.tonCalc`: `pcByRating pcByHull tonByRating fixedTons`;
  `costCalc`: `costByItem costByHull costByRating fixedCost`; `powerCalc`:
  `powerByItem powerByHull powerByRating fixedPower`;
- `hardware.mount`, on `weapon` hardware: `fixed turret1 turret2 turret3
  turret4 barbette bay.small bay.medium bay.large spinal`;
- a spacecraft-scale weapon's `weapon.mount`: `fixed turret barbette
  bay.small bay.medium bay.large spinal`, and `weapon.spaceRange`:
  `adjacent close short medium long verylong distant`;
- `cost`, `tl`, `hardware.tons`, `hardware.power`, `hardware.rating` and
  `weapon.power` must be numbers when present (a missing one takes mgt2e's
  default);
- `hardware.weapons` must be `{}`. A bundle that sends anything else is
  **rejected**, not silently reset: links between items on one ship mean the
  converter has a bug.

Hardware keys that aren't in mgt2e's `template.json` (such as `tonCalc`,
`bridgeType`, `isComputerCore` or the sensor flags) are stored as given,
because mgt2e (0.25) has no data model for `hardware` to strip them.

**Weapon items** set `tl`, `weight` (kg), `cost` (Cr), `quantity`, `notes`
and `description` (HTML), plus these `weapon` fields: `scale`, `range`,
`minRange`, `damage`, `magazine`, `ammo`, `magazineCost`, `characteristic`,
`skill`, `parryBonus`, `damageBonus`, `damageType`, `attackBonus` and
`traits`.

`traits` uses mgt2e's own format: comma-separated trait IDs, each with an
optional value, such as `"ap 3, auto 2, zeroG"`.

**Description HTML** may only use `p`, `ul`, `ol`, `li`, `strong`, `em`,
`br`, `table`, `tr`, `th` and `td`. Anything else is removed and reported.

The importer rejects a bundle, with a message saying what's wrong, if:

- it's over 25 MB;
- it isn't JSON;
- `format` is wrong, or `formatVersion` isn't supported;
- an item key or asset is duplicated;
- an `img` isn't listed in `assets` and isn't a valid system icon (v2);
- an asset path is unsafe;
- a starship equipment value isn't one mgt2e allows (the message names the
  item key).

Item types are checked against the mgt2e system when the dry run is built.
Items of an unknown type are skipped and reported. They aren't treated as
orphans, so nothing is deleted because of them.

**Copyright.** Real bundles and their images come from published books, so
never commit them to a public repository. This repository's `.gitignore`
excludes `*.tt-items.json`. The only bundles in the repository are the
fictional fixtures `tests/fixtures/sample.tt-items.json` and
`tests/fixtures/sample-ship.tt-items.json`, with their images in
`tests/fixtures/images/`.

## Stored data

Each imported item keeps two flags:

```js
flags["traveller-trading"].itemKey = "<item key>"
flags["traveller-trading"].item = { source, bundleVersion, hash, page, asset, editHash, editShape }
```

- `hash` is FNV-1a (32-bit) over canonical JSON of
  `{name, type, folder, img, system}` from the bundle. Here `img` is the
  asset path (or system icon path), not the server URL. If an item's `hash`
  is unchanged, the import doesn't write to it.
- `editHash` covers the item as Foundry stored it after the import wrote it:
  its name, type, image, and the system data at the keys the bundle sent.
  `editShape` (JSON) records those keys, so the next import compares the
  same keys even if the bundle has added or dropped some since. If the item
  no longer matches `editHash`, it was edited in Foundry.
- Items written by 2.1.0 carry `docHash` instead, over the whole document.
  They're still checked that way until the next import writes them.
- Each importer folder in the compendium carries
  `flags.traveller-trading.folderKey = "<source key>:<folder path joined by />"`.
- The Import Log journal keeps `itemSources`, which records the latest
  version imported from each source.

## Verification

The tests run under Node's built-in test runner:

```sh
node --test tests/items-bundle.test.mjs
```

They cover:

- validation failures and HTML stripping;
- hash order-independence;
- planning against an empty index;
- idempotency: re-planning against the result of an import gives zero
  changes;
- a change to one weapon's damage giving exactly one update;
- orphans and empty folders;
- manual-edit detection;
- which images get uploaded;
- missing images;
- unknown types;
- the warning for a lower bundle version;
- matching chosen files to assets;
- format v2: system icons, unsafe icon paths, `formatVersion` 3;
- starship equipment validation, trait and unit warnings;
- the ship fixture: creates, idempotency, uploads only its one asset;
- hardware defaults (and keys a bundle adds) not counting as edits.

Then check these by hand in Foundry:

1. Import the fixture (`tests/fixtures/sample.tt-items.json` with the
   `tests/fixtures/images` folder). The compendium, folders and items
   appear, and the Test Blaster has its image.
2. Re-import it. The dry run shows zero item changes and zero uploads.
3. Change one value in the fixture and re-import. Only that item updates,
   and its UUID stays the same.
4. Edit an item in the compendium, then re-import. The edit is kept in the
   "TEST edits (backup)" folder.
5. Drag an item onto a Traveller, edit the copy, then re-import. The actor's
   copy is untouched.
6. On the Forge, check that the images are in the Assets Library under
   `traveller-trading/items/sample-items/`.
7. Roll attacks with the imported weapons, including the Destructive Test
   Big Gun. Damage and traits behave as normal.

Starship equipment:

1. Import the ship fixture (`tests/fixtures/sample-ship.tt-items.json` with
   the same images folder). Check the compendium, folders, system icons, and
   the one uploaded image (`test/torpedo.webp`).
2. Re-import it. The dry run shows zero changes and zero uploads.
3. Import the real High Guard bundle into a world that already has the CSC
   compendium. Two compendiums exist and the CSC one is untouched. The dry
   run counts 375 creates, 4 uploads and 371 system icons.
4. Build a 200-ton Spacecraft and drag on: Jump Drive (Jump 2), Manoeuvre
   Drive (Thrust 2), Fusion Power Plant (TL12) (Power 120), Crystaliron
   Armour (Armour 4), Bridge, Computer/10, Military Grade Sensors, Triple
   Turret, 3 × Pulse Laser, Docking Space (rating 20) and Fuel Processor
   (rating 2). Tons, cost and power on each item, and the ship's totals,
   match the book.
5. Install the three pulse lasers in the triple turret and fire it with the
   spacecraft attack dialog. It uses Gunner (turret), and damage is 2D6 plus
   the multi-weapon bonus. mgt2e 0.25's `rollSpaceAttack` ignores
   `weapon.attackBonus`, so the pulse laser's DM+2 must be typed into the
   dialog; note whether that's still true. Repeat with a Missile Rack: a
   salvo token is created with Thrust 10.
6. Add a Medium Missile Bay to a larger ship. The salvo size is 24 and the
   damage is multiplied by the bay's damage multiple.
7. Edit an item in the High Guard compendium and re-import. The edit is kept
   in "HG edits (backup)".
8. On the Forge, system icons display on the items, in the compendium and on
   the ship, and only the four missile pictures land in the Assets Library,
   under `<Item image folder>/hg-2022/`.
