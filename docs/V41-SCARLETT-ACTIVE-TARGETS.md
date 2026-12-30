# Gold Scarlett: one adjacent support target is not a team shield

**Finding.** The pinned Gold Scarlett tactic intends one adjacent ally to receive both damage reduction and a shield. The current native model does not reproduce that selection: the ally reduction is drawn separately and the shield is split across up to four historical positions on every live cast. The already-shipped 9-second shield window and two non-self exclusions are not fixes for the count, adjacency, or shared recipient. The synthetic probes below demonstrate this mismatch without changing an engine or predicting a match result.

## Exact source and runtime scope

Gold Scarlett `50026` (Tank, promotion from ordinary purple `40006`) owns four source roots. The corresponding families and effect IDs are not aliases:

| Owner and carry | Pinned PvP targeting | Current modeled behavior |
| --- | --- | --- |
| Gold Inferno Strike `502600–502605 / 5026000–5026050` | One enemy physical basic; position code `3`, no allied marker. Source initial/repeat 1,000/4,000 ms. | Only `502605` has a fitted native schedule (1,058/4,000 ms and one learned enemy draw). Local V4.1 Alpha at `6046271` also estimates the legal EW0 slot-1 lower ranks at 1,000/4,000 ms using the donor weights. Neither path grants shields or identifies an in-game lane. |
| Gold Flame Barrier `502610–502615 / 5026100–5026150` | One allied tactic. The three aligned branches use position codes `1/13/13` and counts `1/1/1`: own reduction, adjacent shield `502600`, and adjacent reduction. At five stars the status IDs are `502615` and `502635`. The English and Chinese skill text identify the shield bearer as the same single adjacent ally; the linked adjacency tooltip prefers the nearest rear ally when several qualify. It does not specify complete formation geometry or depleted/tied fallback. | Only `502615` currently compiles; its 9.090 s existing issue has zero hostile targets and zero direct damage. Its self marker is tied to the caster. The allied marker is a historical one-recipient draw with self skipped in Alpha without a replacement. The shield independently allocates its whole estimated pool across every living weighted slot, including the caster if she is in one of those positions. |
| Gold Armored Shell `502620–502625 / 5026200–5026250` | Own defense property `75251` **and** a separate allied grant (position `13`, count `1`). The top-rank ally marker `502625` has an indefinite sentinel, not a repeatedly scheduled 90-second attack. | Only `502625` compiles as a once-only 264 ms support cast. Its live ally marker is drawn from old slots 4/5, and Alpha skips self without drawing again. The model's existing live `75251` is a taken-state input, not a literal newly measured defense percentage. |
| Gold Super Sensing `502630–502635 / 5026300–5026350` | Separate out-of-battle properties and zero PvP casts. | No ally/enemy selection. The carried skill `502635` is not the active marker `502635`; likewise the base basic skill `502600` is not the tactic's shield marker `502600`. Do not apply a passive or source effect twice merely because IDs coincide. |
| Purple `40006` | `400600–400605` is a separate enemy normal with 4,000/4,000 ms source cadence. `400610–400615` is Bastion Guard, a self-only reduction, with no Gold-style adjacent shield. `400620–400625` and `400630–400635` are separate static defense/opening property families. | No tested purple rank uses the Gold native carry or Alpha recipient/shield rules. The names and character art are not an alias. |

The Gold and purple hero records have weapon-family references `5026` and `4006`, respectively. Neither owner is in the pinned `lw_hero_unique_weapon` level table, so this snapshot does **not** show an EW selection override of any of these branches. Do not fabricate an EW30 equivalent.

## Measured boundaries

- In the model table, `502615` has 246 declarations with no hostile address. The independent trained rows count 78 caster-only reduction markers, 50 allied reduction markers, and 76 allied shield rows. Their numerical recipient weights are not per-cast co-recipient or lineage data. At the top rank the shield weights cover slots 2/3/4/5; the separate ally reduction draw has weights `2/8/30/10`, respectively. Armored Shell has 30 learned opening grants, with weights `24/6` for slots 4/5. Do not use any of these counts as complete real-game landing or fallback rates.
- In the real native synthetic core, the existing shield protects slots 2/3/4/5 from one issue in every caster slot, in both orientations. A caster moved into those positions is shielded. With caster in slot 5 and only regular ally slot 1 alive, the model shields the caster alone. A depleted slot is removed and the remaining weights are reused. The ordinary Gorilla is not in this shield template. Gross damage and target tape do not change when the shield toggles, only absorption and HP debit.
- On the same exact issue with both support branches enabled, four slots still absorb but only one has the independently tested allied reduction. Across 96 fixed-seed synthetic first casts per skill, the incumbent post-draw Alpha exclusion suppresses 24 Flame Barrier ally writes and 32 Armored Shell writes when the caster is drawn; the other 72/64 writes affect one ally. No replacement is found. The separate own reduction remains active on Scarlett. These synthetic counts exercise the displaced caster, not average real-game frequencies.
- The [prior shield audit](V41-SCARLETT-SHIELD-WINDOW.md) has 17 signed early allied shield grants across 15 old reports and eight known components. It supports the existing nominal **9,000 ms** shield lifetime, not a complete exact recipient trace or actual amount denominator. The [approved ordinary PvP self-marker receipt](V41-SCARLETT-SELF-MITIGATION-CLOCK.md) has four ordered **9,000 ms** self grants from one lineup group. The adjacent marker source nominal `9,090 ms` and the indefinite Armor marker are separate. No approved ordinary receipt here establishes paired adjacent shield/reduction recipients across a position swap, tie, or depletion.

## Smallest useful next check

For exact Gold `502615/5026150`, pair the signed `502600` shield and `502635` mitigation on the same unique parent and original typed side/slot, and keep the caster's own `502615` attach separate. Find a caster position swap and a prior-depletion comparison with one independently known living adjacent/rear ally; count each marker before applying any pooling. This would test the source's same-recipient intent, priority, and fallback without importing a shield amount or another duration. Check exact `5026250` separately because its issue, state type, and lifetime differ. Leave the existing model, Fit and V4.1 production behavior unchanged by this audit.

`node --test tests/sim41-scarlett-active-targets.node.mjs`. Baseline `9eb6a75`; no new or sealed replay, outcome, or terminal record was opened.

Pinned 1.0.328 Lua SHA-256: `lw_hero` `aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05`; `lw_hero_skill` `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`; `lw_hero_unique_weapon` `edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc`. Localization keys: `skill_desc_502610`, `skill_desc_502620`, `position_adjust_desc`.

## 2026-12-30 update (WL-BATCH-B-SCARLETT-20261230)

The learned `24/6` Armored Shell weights above are now an **inherited donor
template** for the lower stars, not a proven lower-star recipient rule. Under the
2026-12-29 fixed-formula ruling `src/sim41-scarlett-armor-low-star.js` projects
`502620`–`502624` table-only in V4.1 (`!isDemo && useBuffs`, weapon 0, parent
slot 3): stock compiles no row for these ranks, so the projection copies the
compiled five-star donor shape once — first cast at 264 ms, no repeat, marker
lifetime `100000263 ms`, `count: 1`, `selfWeight: 0`, ally slots `{4:24, 5:6}` —
and writes stat `75251` at the carried row's ally amount
`base + 0.0025·skillLv` (base 0.05/0.10/0.15/0.20/0.25).

Two boundaries this audit already flagged stay open and are disclosed in the
receipt and the trilingual notes: the marker id is the **carried skill id**,
because the compact `bf` entry is the literal `"502620"` for every row of the
family including the top, so it cannot identify a marker; and the slot weights
are learned top positions, so adjacency, tie-breaking, depletion fallback,
stacking and the sentinel expiry remain unmodeled for stars 0–4. The self
`pp[75251]` branch (`base + 0.005·skillLv`, base 0.1/0.2/0.3/0.4/0.5) is a static
opening property that is assumed to be already counted in the supplied opening
totals; that assumption is not verified from a report, and it is **never
scheduled** (the row carries no self write), which is what forbids a double
count. The projection
abstains whenever any group-`502620` row, including the fitted top `502625`, is
already compiled, so the report-gated five-star amount correction in
`src/sim41-scarlett-armor-amount.js` and the non-self exclusion in
`src/v41-scarlett-ally-scope.js` are unchanged. Skill-table estimate, not
report-confirmed. See
[FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-B-SCARLETT.md](FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-B-SCARLETT.md).
