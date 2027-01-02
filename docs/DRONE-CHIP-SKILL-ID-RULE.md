# Drone skill chip ids: shape, branch digit and the star-10 displacement

Evidence state: **game-table rows verified against the report sample; not verified in a live game test.** The rule is read out of `lw_drone_skillchip` at table_version 41443 and is consistent with every chip-shaped id in the 147 decoded reports of the V4 sample pool. Nothing here changed a simulated fight **while the chip damage switch was off**: the ids got a damage ratio in the dictionary on 2027-01-01 (see the dated section at the end and `docs/CHIP-DAMAGE-MODEL.md`), and `src/chip-damage.js` — whose exported default was then `false` — is what kept a fight from reading it. The switch shipped on 2027-01-02 (WL-CHIP-DAMAGE-FLIP, item 78), so every figure in this document is an off-arm figure and stays the anchor for an explicit `{ chipDamage: false }`, not the shipped reading.

## Scope

This is about the chips a drone wears as **skill** chips, the ids the decoded report shows on the drone unit's skill list. It is a different subject from the worn-equipment chip slot in `docs/V41-GEAR-CHIP-AUDIT.md`, whose own scope note excludes drone skill chips. `src/chip-skills.js` is the code this document backs: it says which carried ids are chips, what the side's worn-chip list implies about them, and nothing else.

## Table provenance

Read through the pipeline in `tools/dict/README.md`: the check-version endpoint (no credentials) returns `table_version,size,md5`, and the archive is fetched as `table_{version}_{md5}.data`.

- table_version `41443`, size `20,129,355`, md5 `ce3eb2d9b5b3e1bbe0743b9917d16f0f`, SHA-256 `885c16b7602d4c036980f7830ff2b1a5ae81263ec96d956ad4e9f25f1e19816a`, 1362 entries.
- `lw_drone_skillchip` 28,785 B and `lw_drone_skillchip_attribute` 70,803 B were read. `lw_drone_skillchip_exp` 1,336 B was not.

One deliberate deviation from that README: `patch_header.py` plus `dump.lua` **execute** the chunk in a Lua 5.3 interpreter to read the table, and no Lua interpreter was installed for this read, so the archive's bytecode was not run at all. Instead the compiled-prototype structure was parsed read-only (magic `\x1bLuaS`, format byte 1, the game's non-stock header sizes) and the row values were taken from the constant pool. The parsed rows and the archive were kept outside the repository; no table file is committed, and every number below is reproducible from the version and md5 above.

`tools/dict/build_dict.py`'s `build_chips()` keeps `name`, `nameKey`, `icon`, `quality` and `series` from these rows and drops `skill_id` and `additional_skill_id`, which is why `src/dict` carries no id rule and why the rule is written down here instead.

## The id shape

A chip-shaped skill id is six digits:

    7 · family (1-4) · quality − 1 (4 here) · variant (0-1) · branch (2-7) · star digit (0-9)

The third digit is the row's quality minus one: quality 2 → 1, 3 → 2, 4 → 3, 5 → 4, over all 338 six-digit ids in the table with no exception. So the `4` above is "quality 5", not a fixed part of the shape, and `src/chip-skills.js:12`'s `^7[1-4]4\d\d\d$` is a quality-5 filter rather than a chip-id test.

`lw_drone_skillchip` has 32 rows; the 12 quality-5 ones are the rows this module reads, one per cfgId above. Each holds 11 ids in `skill_id`, and six of those (the two series that have variant 1) hold 11 more in `additional_skill_id`: 12 × 11 + 6 × 11 = 198 distinct ids, and they are perfectly regular — six (family, variant) groups, each with three branch bases and eleven rows.

| cfgId | quality | maxStar | family digit | `skill_id` (variant 0) | `additional_skill_id` (variant 1) |
|---|---|---|---|---|---|
| 1501 | 5 | 10 | 1 | 714060…714069, 714070 | 714160…714169, 714170 |
| 1502 | 5 | 10 | 1 | 714040…714049, 714050 | 714140…714149, 714150 |
| 1503 | 5 | 10 | 1 | 714020…714029, 714030 | 714120…714129, 714130 |
| 2501 | 5 | 10 | 4 | 744060…744069, 744070 | 744160…744169, 744170 |
| 2502 | 5 | 10 | 4 | 744040…744049, 744050 | 744140…744149, 744150 |
| 2503 | 5 | 10 | 4 | 744020…744029, 744030 | 744120…744129, 744130 |
| 3501 | 5 | 10 | 2 | 724060…724069, 724070 | none |
| 3502 | 5 | 10 | 2 | 724040…724049, 724050 | none |
| 3503 | 5 | 10 | 2 | 724020…724029, 724030 | none |
| 4501 | 5 | 10 | 3 | 734060…734069, 734070 | none |
| 4502 | 5 | 10 | 3 | 734040…734049, 734050 | none |
| 4503 | 5 | 10 | 3 | 734020…734029, 734030 | none |

Two things follow directly, and both hold in the sample:

- The id's **family digit is not the cfgId's leading digit**. The mapping is 1→1, 2→4, 3→2, 4→3, and it is not arithmetic in the cfgId: the row's own `skill_type` (1, 2, 3, 4) and `chipSeries` (101, 201, 301, 401) both track the cfgId's leading digit, so the id follows a slot ordering that none of the row's columns states.
- The **variant comes from the field the id sits in**: `skill_id` is variant 0, `additional_skill_id` is variant 1, and only two of the four series have variant-1 rows at all. Sample: family+variant id counts are `10:289 11:289 20:290 30:289 40:290 41:290` — variant 1 appears for family digits 1 and 4 and never for 2 and 3, exactly the table's split.

Chips below quality 5 carry ids too, and this module simply does not read them. All 12 quality-4 rows (1401, 1402, 1403 …) have `maxStar` 10 and 11 ids each — 132 ids in the `7·family·3·…` families, none of them with an `additional_skill_id` set — and the quality 2/3 rows have `maxStar` 0 with one id each (4 + 4). The table's six-digit ids are 198 at quality 5, 132 at quality 4, 4 at quality 3 and 4 at quality 2. Two sides in the sample wear a quality-4 chip whose id that shape excludes, so it reaches neither `skillIds`, `orphans` nor the receipt (see What the code uses). The sample has no empty id list to explain. Over 292 drone sides: 290 wear chip rows and carry at least one id, 2 have no `chips` field at all and carry none, and 0 have the field present as an empty list; 0 sides wear rows without carrying an id. So the low-quality rows are not behind an empty list, and the quality-4 exclusions above are the only place where a worn chip contributes an id the module does not see.

## The branch digit histogram `{1:6, 2:4, 3:2}`

`CHIP_BRANCH_DIGIT` in `src/chip-skills.js` maps `cfgId % 10` to the branch digit. It is the same for every series, so it is a property of the branch, not of the chip:

- Table: for each (family, variant) group, the three cfgId trailing digits 1, 2, 3 sit on bases 6, 4, 2 — decreasing by two, and never any other digit.
- Sample, per worn chip against the ids in the same family slot (`cfgId % 10` → the branch digit actually carried):

      1 → 6 ×603, 7 ×12
      2 → 4 ×642, 5 ×12
      3 → 2 ×456, 3 ×12

  1701 bindings sit on the base digit, 36 sit one above it, and all 36 have a 0 in the last place. Those are the star-10 rows below, so the base mapping has no exception in 1737 ids.
- A side never mixes branches: over 290 sides that carry chip ids, 0 sides wear chips whose `cfgId % 10` takes two values, and 288 sides show a single branch digit across all their carried ids. The two that show two digits wear a star-10 chip alongside star-9 chips on the same side (reports ending 600369 and 530207, both side 0, both on the `cfgId % 10 = 3` branch), which is the displacement, not a second branch. The near-identical tail 530235 is not one of them: all four of its chips are star 10, so its six ids sit on a single rolled digit.

The row also carries `heroType`, whose three values order the same branches as 1, 3, 2. A rule keyed on `cfgId % 10` must not be swapped for `heroType`.

## The star-10 displacement

Each group's eleventh id is the `maxStar` row: a star of 10 is not written as branch digit plus a two-digit star, it **carries one into the branch digit and leaves the remainder in the last place**.

    star 0-9   → digit = base,      last digit = star
    star 10    → digit = base + 1,  last digit = 0

So `714050` is the Aircraft-branch chip 1502 at star 10, and `714070` is the Tank-branch chip 1501 at star 10. Two counts, two questions: 36 ids bind only through this roll (12 per rolled digit, on 7 sides), and 8 sides wear a star-10 chip at all. The side that wears one without contributing a rolled id is report ending 049786, side 0 — its only star-10 chip is cfgId 1401, a quality-4 row, so the id it carries (`713070`) is one this module does not treat as a chip. `714050` itself appears on two sides (reports ending 141147 and 530235, cfgIds 1502/2502/3502/4502, stars `[10,10,10,10]`).

That is why `chipSkillsOf` reports such a side as **branch-only**. The worn list does say which branch the drone is on, but the ids no longer sit on the base digit that `CHIP_BRANCH_DIGIT` gives for it, so the module's `verified` claim ("the ids and the worn chips agree on the branch digit") cannot be made from the base alone. Both sides above are `branchOnly: true, verified: false`, and the branch is still reported.

## Why the last digit is not a chip's star

The last digit is `star % 10`, so it is a star only for stars 0-9, and a reader cannot tell which it is looking at the id alone:

- `714060` is star 0 of the Tank branch and `714070` is star 10 of the same branch; both end in 0.
- Over the sample, every id's last digit equals `star % 10` of a same-branch worn chip (1701 bindings at the base digit, 36 at the rolled digit, 0 exceptions), which is the same statement and no more than that.
- The reverse direction is not a function either: a worn chip has two ids wherever the table has an `additional_skill_id` set, and the report does not record which slot a chip is worn in, so a side carries 6 ids for 4 worn chips. An id cannot be attributed to one chip, so no per-chip star can be read back off the ids.

For the same reason the **family ratio was retracted** as acceptance evidence. It compared each carried id's family digit against the set of family digits in the worn list, but every side in the sample wears exactly one chip in each of the four slots (290 sides × 4 worn rows), so that set is always complete and the ratio is 1 by construction — 290 sides of 290 at 100.0%, including sides whose branch digits did not match at all. It also compared against the cfgId's leading digit, which the table shows is not the family digit. The field is removed from `chipSkillsOf` and from the receipt; `orphans` is the check that carries weight now, because it is per id and it uses the branch and the star together.

## What the code uses

`chipSkillsOf(unit, chips)` registers the ids as they stand and returns:

- `skillIds` — the distinct chip-shaped ids the drone carries, `7[1-4]4\d\d\d`, i.e. the quality-5 ones.
- `cfgIds`, `lv`, `stars` — the worn list, read through. A chip row with no `star` field is `null` in `stars`.
- `branch` — `cfgId % 10` when the side is single-branch, else `null`.
- `verified` — not branch-only, at least one id, and every id's digit equals `CHIP_BRANCH_DIGIT[branch]`.
- `branchOnly` — no single branch, or some worn star is 10 or more.
- `orphans` — ids no worn chip accounts for **on the branch digit and the star**: for each id, some chip of a known `cfgId` must show the id's branch digit under the roll rule and `star % 10` equal to the id's last digit. Those two digits are the whole test; the family digit is never compared, even though the mapping is in hand (§The id shape), so an id from a family the side does not wear would still pass. A missing `star` reads as 0 here, which is the table's own first row.

Over the sample: 292 drone sides, 1737 carried ids over 290 sides (quality-5 shape), all 1737 present among the table's 198 quality-5 ids and 0 outside it; 282 verified, 10 branch-only, 0 unverified; **ORPHAN 0 / 1737**, of which 36 bind only through the star-10 roll. Widening the filter to `^7[1-4][1-4]\d\d\d$` (quality 4 and 5) counts 1739 carried ids instead of 1737 — the two the shipped shape drops are `713070` (report ending 049786, side 0, worn cfgId 1401 at star 10) and `733066` (ending 894863, side 1, cfgId 4401 at star 6) — and nothing else moves: ORPHAN is still 0 and the classification is still 282 / 10 / 0. Requiring the family digit to match as well is also 0 orphans over these 1737 ids, so the shipped orphan test is narrow rather than wrong on this sample. The one id that binds only because a worn row omits its star is `734060` on the side ending 896240 (cfgId 4501, `lv` 590, no `star`) — the sample's single malformed chip row. It is counted, not diagnosed; see Open items.

`withDamage` is 0 over 1668 kept ids **per engine** (both engines together: 3336 kept of 3474 carried, 138 dropped) **with the chip damage switch off, which is how it ships**: with the switch off no chip entry's ratio is read, so this module cannot turn a chip into a hit and none of it is on the fight path. The same run with the switch on keeps 1682 ids per engine and books damage for 832 of them, 59 of those marked `extrapolated`; that arm is measured in `docs/CHIP-DAMAGE-MODEL.md`, and v4.1's receipt reports the off reading because `src/sim41-core.js` calls `chipReceipt` without the fight's options.

## Open items

Recorded here so the next batch does not re-derive them; none is implemented.

- Field-absent is the only real form in this sample: 2 sides carry no `chips` field (reports ending 348308 and 141147, both side 1), and an empty list appears on 0 sides. Those two reach `branchOnly` through `branch === null`, which lumps "nothing worn" together with "branch not derivable", so the receipt cannot tell them apart from a side whose worn rows span two branches. The empty-list case needs its own classification, but it is a hypothesis until some pool shows one; it is a Step 3 question about what the receipt should say.
- The malformed worn row above: of the sample's 1160 worn chip rows, 1 is missing `star` and 0 are missing `lv`, so whether a missing `lv` behaves the same way is untested rather than rare.
- Whether Step 3 should give chip skills a damage channel at all **was answered on 2027-01-01 (item 74): the channel exists, behind a switch that ships off.** What is still open is the modelling, not the permission: 23 of the 64 filled ids are carry-overs of four hits or fewer, 18 measured ids have no dictionary entry at all, and 28 filled ids declare no interval so they fire once at their fitted `firstCastMs`. See `docs/CHIP-DAMAGE-MODEL.md`. The attribute table (`effects`, `power`, `number`, `index`, `data`) is still parsed and uninterpreted; the channel was built from the measured ratio alone, not from it.
- The receipt's inputs are validated by their consumers, not before the work is done; and `chipNote` is not in the option whitelist that `src/ui.js` passes through, so the three-language line the receipt feeds is currently unreachable.

## Reproduction

`tools/dict/README.md` steps 1-2 give the endpoint and the archive name for the version and md5 above: the file is `table_41443_ce3eb2d9b5b3e1bbe0743b9917d16f0f.data`, pinned by SHA-256 `885c16b7602d4c036980f7830ff2b1a5ae81263ec96d956ad4e9f25f1e19816a`, and the claims above are members **inside** it: `lw_drone_skillchip`, `lw_drone_skillchip_attribute`. The 147 decoded reports of the V4 sample pool are an internal artifact held outside the repository, so they are not addressable from a clone; the corpus counts above are stated as counts, and the report ids appear here only as their last six digits.

Reading the rows without executing them means walking the compiled prototype's constant pool: the header is the game's Lua 5.3 form (format byte 1 plus four size fields, where stock Lua 5.3 expects format 0 and five), the ids are little-endian int64 constants, and each row's field order is the one `patch_header.py` and `dump.lua` assume. Nothing from the archive was executed, and no Lua interpreter was installed for this read. Then, over the decoded sample, group each drone side's `7[1-4]4\d\d\d` ids by branch digit and each worn chip's `cfgId % 10` against the digits in the same family slot; the two histograms above are the whole result.

## 2027-01-01: chip damage channel opened behind a switch (item 74)

`scripts/chip-damage-snapshot.mjs` filled 64 of the 133 chip entries of `src/dict/skillmodel.js` with a
measured `damageOverAttack` slot, from the WL-CHIP-RATIO candidate table (83 lines / 16 columns / 82 keys:
43 with n>=5, 23 with n=2-4, 16 with n=1; sha256 `0f056e7d9175663281a3350d2e51cc7182bcd74245bb0f4bfb40c19f81a6b52e`).
`src/chip-damage.js` owns the single default that lets a fight read them and it was `false`, so every number
above this section was unchanged in the arm that shipped; the WL-CHIP-DAMAGE-FLIP (item 78) turned that
default to `true`, which makes those numbers the explicit-off anchors. Modelling, coverage and overshoot are in
`docs/CHIP-DAMAGE-MODEL.md`.

**Caliber corrections carried over from the research line.** These five sentences fix claims that were made
in the `/tmp` research reports, which are delivered artifacts and are not edited here; the corrected wording
belongs to the repository.

1. **`34.58 %` was wrong; the ratio-over-own-attack share is `33.882 %`.** Wherever a fit was quoted as
   covering 34.58 % of the ledger, the measured value on the same rows is 33.882 %.
2. **`r != 1` is 6 rows, and every one of them is a kit id.** The chip family is `r == 1` throughout the
   source table, so "the ratio varies across the group" never describes a chip; it describes `7001xx`.
3. **43 keys cover `91.51 %` of the chip observations** (765 of 836 observed hits), not "almost all of them
   in the dictionary": 82 keys were measured, 64 of them are entries of the dictionary, and the 18 that are
   not reach a fight only through the same-group fallback.
4. **The `x3.67` factor holds for `700105` alone.** It is `700105`'s ledger-to-row printing ratio, not a kit
   family constant, and it says nothing about a chip id. Quoting it as a general multiplier overstates it.
5. **Row amounts are never a denominator.** A drone unit's `skillDamageMap` is exactly its `stat.damage`
   (282/282 sides, ratio 1.000000) and is the ledger; the same bucket on action rows prints only
   465,728,226 = **30.26 %** of the kit ledger, and **0** of the chip ledger. Coverage is always
   `engine / ledger`; row sums are disclosure only.

**Reproduced here, and self-verified (已自核).** The receipt arithmetic this document pins was re-run on the
fill branch, both arms, 147 decoded reports, `seed 1397`, runs 1 (`chipNote` is display-only, so runs do not
move it): per engine **carried 1737, kept 1668, dropped 69, withDamage 0**, i.e. both engines together
**3336 kept of 3474 carried, 138 dropped** — the numbers above, byte-equal to the delivered claim. Command:

```
node /tmp/wl-chipimpl/receipt.mjs /tmp/wl-chipimpl/work/inst   # receipt.json
```

With the switch on the same run reads kept 1682 and withDamage 832 per engine, of which 59 ids carry
`extrapolated:true`. The v4.1 row of that table reports 0 withDamage while the switch is on because
`src/sim41-core.js:158` calls `chipReceipt` without passing the fight options; the fight itself is gated,
only the receipt line is not.
