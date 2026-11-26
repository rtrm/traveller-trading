# Task: Starship equipment in items bundles (target 1.27.0)

This extends the items bundle import from 1.26.0 (see `ITEMS_IMPORT_TASK.md`, `scripts/items-bundle.mjs` and `scripts/items-import.mjs`). Read those first and change as little as you can: the flow, the hashing, the upsert rules and the hard rules all stay as they are.

## Goal

The external tool now converts Mongoose's *High Guard Update 2022* into a second items bundle. It holds starship equipment:

- mgt2e **hardware** items: armour, drives, power plants, fuel, bridges, computers, sensors, staterooms, weapon mounts (turrets, barbettes, bays, spinal mounts), point defence, screens and every spacecraft option;
- **spacecraft-scale weapons** (mgt2e `weapon` with `weapon.scale = "spacecraft"`) for turrets, barbettes, bays and spinal mounts;
- ship **software** (`software.class = "spacecraft"`);
- loose stores as **items**: missiles, torpedoes, sandcaster canisters, ammunition.

The import creates or updates these in a second world compendium, "High Guard". From there the GM drags them onto Spacecraft actors, where mgt2e's own ship sheet works out tonnage, cost and power.

The importer is already type-agnostic, so most of the work is a small format change for icons, a few validation rules for the new types, and tests.

## Format v2

Bundles may now declare `"formatVersion": 2`. Accept 1 and 2; keep rejecting anything higher. A v1 bundle (the Central Supply Catalogue) imports exactly as before.

The only change in v2 is **system icons**. An item's `img` may be either:

1. an asset path listed in `assets` (uploaded, as in v1); or
2. a path to a file that ships with Foundry or the mgt2e system, such as `systems/mgt2e/icons/hardware/turret_double.svg`. These are used as they are: not listed in `assets`, never uploaded.

Rules for system icon paths:

- Valid only in v2 bundles. A v1 bundle with such an `img` fails validation, as today.
- The path must match `^(systems|icons)/[A-Za-z0-9_./-]+\.(svg|webp|png)$` and must not contain `..`.
- `itemHash` is unchanged: `img` goes into the hash as the path string.

In the Foundry layer, check that each distinct system icon exists before applying. Use `fetch(path, { method: "HEAD" })` with the relative path. It works locally and on Forge, where `systems/` files are served by Forge rather than the Assets Library. Check each path only once. If an icon is missing, list it in the dry run and use the type's default icon for that item.

The High Guard bundle has 4 asset images (missile pictures) and 371 system icons.

## The new item types

`system` is still passed through and merged over the type's default data (`foundry.utils.mergeObject` on a copy). Before you rely on that, check two things in the installed mgt2e (v0.25 or later):

- **Hardware keys outside `template.json` must survive.** mgt2e declares Item data in `template.json` and has no TypeDataModel for `hardware`, so keys such as `hardware.tonnage.tonCalc`, `costCalc`, `powerCalc`, `bridgeType`, `defenceType`, `defenceEffect`, `isComputerCore`, `concealedDrive`, `autoCost` and the sensor `has…` flags are stored as given. If a later mgt2e adds a data model that strips them, stop and report it rather than working around it.
- **`hardware.weapons` must always be `{}` in the pack.** Weapon-to-mount links are ids of items on one ship, so they can't exist in a compendium. The bundle always sends `{}`. If a merge would ever leave anything else, reset it to `{}`.

**Manual-edit detection.** Hardware defaults add keys the bundle doesn't send. When you compare a pack item against its stored hash, hash the document's data projected onto the keys present in the bundle item, deep, as 1.26.0 should already do. Add a test with a hardware item to prove it: an unedited hardware item must not be reported as edited.

**Opening items in the pack.** mgt2e's item sheet sometimes calls `item.update` when a hardware item is rendered. For example, it recalculates a computer's processing from its TL. The bundle already stores the values the sheet would calculate, and the pack is locked after import. Leave this alone, but if a manual-edit warning appears on a computer item that nobody edited, this is the place to look.

## Units (document this in `docs/items-import.md`)

mgt2e uses different cost units by type. The bundle follows them, and the importer must not convert anything:

| Type | `system.cost` | Other |
|---|---|---|
| hardware | **MCr** | `hardware.tons` in dtons; `hardware.power` in Power points |
| weapon (spacecraft scale) | **Cr** | `weapon.power` in Power points |
| software | Cr | `software.bandwidth` |
| item (missiles, canisters…) | Cr | |

## Validation additions (pure, in `items-bundle.mjs`)

Errors (the bundle is rejected):

- `hardware.system` is not one of: `armour bridge cargo common computer defence dock fuel general j-drive m-drive power r-drive sensor stateroom weapon` (from mgt2e's hardware sheet).
- `hardware.tonnage.tonCalc` is not one of `pcByRating pcByHull tonByRating fixedTons`; `costCalc` is not one of `costByItem costByHull costByRating fixedCost`; `powerCalc` is not one of `powerByItem powerByHull powerByRating fixedPower`.
- A `weapon`-system hardware item whose `hardware.mount` is not one of `fixed turret1 turret2 turret3 turret4 barbette bay.small bay.medium bay.large spinal`.
- A spacecraft-scale weapon whose `weapon.mount` is not one of `fixed turret barbette bay.small bay.medium bay.large spinal`, or whose `weapon.spaceRange` is not one of `adjacent close short medium long verylong distant`.
- `cost`, `tl`, `hardware.tons`, `hardware.power`, `hardware.rating` or `weapon.power` is not a finite number.

Warnings (shown in the dry run; the import can go ahead):

- A weapon trait ID that isn't in `CONFIG.MGT2.WEAPONS.traits`. The Foundry layer passes the known trait IDs into the planner, so the pure layer has no Foundry globals.
- A hardware item with `cost` above 100000 (MCr), or a spacecraft weapon with a cost below 1000 (Cr). Either is almost certainly a unit mistake.

Keep these enumerations as constants in `items-bundle.mjs`, with a comment naming the mgt2e source they came from (`module/sheets/item-sheet.mjs`, `module/helpers/config.mjs`).

## Smaller changes

- **Backup folder name.** It was hard-coded as "CSC edits (backup)". Make it `"<source.short> edits (backup)"`, so High Guard edits go to "HG edits (backup)". The existing CSC folder keeps its name.
- **Import window.** Show the bundle's `source.title` and pack label in the window header, so it's clear which book is being imported. Two packs from two bundles is the normal case now.
- **Dry run, images section.** Show three counts: system icons used (no upload), assets to upload, and missing system icons.
- **Import Log.** Already per run; make sure the entry names the source, so CSC and HG runs can be told apart.

## Tests (`tests/items-bundle.test.mjs`, add to the existing file)

Use the new fictional fixture `tests/fixtures/sample-ship.tt-items.json` (provided with this brief). It has a turret mount, a turret weapon, a torpedo bay, a hangar using `tonByRating`, a hull option using `pcByHull`, and a ship program.

- A v2 bundle with system icon paths validates; the same bundle declared as v1 fails on the first system icon.
- `formatVersion: 3` is rejected.
- `img: "systems/../../etc/passwd"` and `img: "https://example.com/a.png"` are rejected.
- An unknown `hardware.system`, `tonCalc`, `hardware.mount`, `weapon.mount` or `spaceRange` is rejected, with the item key in the message.
- An unknown trait gives a warning, not an error, when a list of known traits is passed in.
- A non-empty `hardware.weapons` in the bundle is rejected or reset to `{}`. Pick one, document it and test it.
- Planning the ship fixture against an empty index creates all 6 items and their folders. Re-planning against that index gives zero changes.
- The asset plan for the ship fixture lists only `test/torpedo.webp` for upload, never a `systems/…` path.
- A hardware item whose stored document has extra default keys, such as `advantages` or `weapons`, is not reported as edited.
- The existing CSC-shaped fixture (`sample.tt-items.json`, v1) still passes every existing test unchanged.

## Code layout

No new files. Changes go in `scripts/items-bundle.mjs` (format v2, validation, constants), `scripts/items-import.mjs` (icon check, backup folder name, header, dry-run counts) and `docs/items-import.md`. Bump `module.json` to 1.27.0. Add `tests/fixtures/sample-ship.tt-items.json`. The `.gitignore` rule for `*.tt-items.json` already allows `tests/fixtures/`.

Hard rule 3 still applies: never commit real bundles or their images. That includes `20-hg-high-guard.tt-items.json`.

## Documentation (`docs/items-import.md`, new section "Starship equipment")

Explain how the imported items are meant to be used on a Spacecraft actor:

- **Weapons need a mount.** Drag a mount (for example Triple Turret, Barbette or Small Bay) and one or more weapons onto the ship. Open the mount and use **+** beside each weapon to install it. A weapon shows up under a mount only when the mount types match: turret weapons fit turrets, barbette weapons fit barbettes, and so on.
- **Turret weapons on a fixed mount.** mgt2e only offers a weapon to mounts whose type starts with the weapon's mount type. A weapon set to "turret" doesn't appear under a Fixed Mount. To put one on a fixed mount, change the ship copy's Mount to Fixed.
- **Barbettes, bays and spinal mounts.** The mount holds the tonnage; the weapon holds the cost and Power, as the book prices them. A spinal mount's tons are set by hand to the weapon's size.
- **Rating conventions.** Many components carry their size in **Rating**, and the ship sheet works out tons, cost and power from it and the hull. Each item's *Import notes* say what the rating means, for example "set the rating to the tonnage of the craft carried". Drives use Jump or Thrust ratings; the sheet sets TL, tons and power. Armour uses the Protection points.
- **Missile and torpedo types.** Launchers fire standard missiles or torpedoes. The other missile and torpedo types are store items with their stats in the description; to fire one, change the launcher's damage, Thrust and traits on the ship copy.
- **Hull options aren't items.** Heat shielding, radiation shielding, reflec, stealth, hull configurations and the advanced/prototype drive options are settings on the Spacecraft actor and its hardware in mgt2e, so the bundle doesn't include them.

## Manual acceptance checks (list them in the PR)

1. Import the ship fixture. Check the pack, folders, system icons and the one uploaded image.
2. Re-import it. The dry run shows zero changes and zero uploads.
3. Import the real High Guard bundle into a world that already holds the CSC pack. Two packs exist; the CSC pack is untouched; the dry run counted 375 creates, 4 uploads and 371 system icons.
4. Build a 200-ton Spacecraft actor and drag on: Jump Drive (set Jump 2), Manoeuvre Drive (Thrust 2), Fusion Power Plant (TL12) (set Power 120), Crystaliron Armour (Armour 4), Bridge, Computer/10, Military Grade Sensors, Triple Turret, 3 × Pulse Laser, Docking Space (rating 20) and Fuel Processor (rating 2). Check that tons, cost and power on each item, and the ship's totals, match the book's maths.
5. Install the three pulse lasers in the triple turret, then fire it at a target with the spacecraft attack dialog. The attack uses Gunner (turret), and damage is 2D6 plus the multi-weapon bonus. mgt2e 0.25's `rollSpaceAttack` ignores `weapon.attackBonus`, so the pulse laser's DM+2 has to be typed into the dialog. Note in the PR whether that is still true. Repeat with a Missile Rack and check that a salvo (swarm) token is created with Thrust 10.
6. Add a Medium Missile Bay to a larger ship. The salvo size is 24 and the damage is multiplied by the bay's damage multiple.
7. Edit an item in the High Guard pack and re-import. The edit is kept in "HG edits (backup)".
8. On Forge: the system icons display on items in the pack and on the ship; only the four missile pictures land in the Assets Library, under `<Item image folder>/hg-2022/`.
