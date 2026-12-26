# Fiona base tactic recurrence: V4.1 Alpha

**Change:** only regular Fiona (50014) carrying base Atomic Blast (501415, exact PvP effect 5014150), with precisely one explicit +10% opening tactic cooldown-speed entry (75750). The first cast remains 9,090 ms. The already-scheduled subsequent interval changes from 10,000 to 9,090 ms. No new damage formula, target choice, first-attack change, shield, control or weapon effect.

## Ordinary PvP evidence

In the previously exposed 67-file manifest, verified by manifest SHA-256 `6fb09a545f191505f2a57b04d971085fb4ba77ecb182a36e9d833ad0e972109b` and individual BIN digests, four explicit mode-8 reports contain this exact carry with +10% opening speed and no recorded 75750 changes on the actor. These provide 11 strictly ordered same-clock P11→P1 pairs. All four first releases are at 9,090 ms. All seven observed recurrence gaps are exactly 9,090 ms (old 10,000 ms comparator 0/7). One mode-9 and one mode-omitted further gap also match; mode 11/20 provide first clocks only and are not treated as independent recurrence evidence. The fixed old evidence matrix separately has eight positive exact P2 witness reports. No raw damage or result was read for the clock projection. This is a fixed-stratum historical check, not an independent trial or a general cooldown-speed formula.

The pinned source declares 10,000 ms and the release effect above; the measured skill model keeps a 9,090 ms first cast and median gap. The stock runtime chooses the table interval for later casts. The isolated adapter recognizes that exact mismatch. It writes one schedule field, never re-applies a percentage to the 9,090 ms first clock, and does not infer a rate from the owner's name, missing effects, another hero, or a report ID. Explicit zero, other speed, any duplicate/malformed 75750, competing tactic, alternate weapon tactic and data drift all keep existing behavior. The simulated payoffs still use the same fitted parameters/rules. No historical Fit parameter changes.

## Why other speed rates are not adjusted

The pinned source's 10,000 ms first/repeat settings and the nominal +10% out-of-battle bonus on passive `501430` do not specify a speed-to-cooldown formula. All four accepted mode 8 observations have an explicit +10% opening `75750`; there is no accepted comparison at another rate. A missing opening field is not zero, and carrying the passive does not establish its contribution to the final field. For other rates, preserving V4 is a fallback, not evidence that its timing is accurate.

The synthetic selected-lineup test holds `501430` constant. Missing, zero, and the two binary32 values immediately adjacent to +10% preserve the full V4 result; exact +10% changes only the recurrence. To widen the gate, first establish the exact carry at a different explicit opening rate in comparable ordinary PvP, with at least two ordered P11→P1 releases and no intervening speed write. Verify first release and repeat independently, retaining the +10% controls.

## Ordinary roster and gear safety

For this narrow recurrence adjustment the pinned 1.0.328 equipped skill list supplies a negative check. An unequipped Fiona has the 501400 basic family. Weapon levels 1–9 replace it with 501440 while retaining the 501410 tactic family. From level 10 the tactic is replaced by 501450 (and at level 30 by 501460); the separate 501470 passive appears only at levels 20–30. Two known basic carries, a known basic contradicting the explicit weapon level, or a carried 501470 alongside the base tactic therefore retain the stock recurrence. Absent weapon data with one possible basic family still qualifies. Preview-only 501480 and unverified child 501499 neither establish a weapon level nor, by themselves, veto the base tactic. This check does not give either branch an effect. The four original ordinary-PvP carry/speed projections all omit weapon level and still admit byte-for-byte identical clock adjustments: 11 observed releases and seven exact 9,090-ms gaps. That comparison did not reread winners, damage, or terminal state.

### WL494: explicit contradictory rank and unarmed level

The same pinned 1.0.328 top form `501415` has five stars, minimum raw rank 26 and native maximum skill level 30. A selected own positive integer rank 1–25, or an explicit weapon level 0 with carried `501415` above skill Lv. 30, now leaves the **already compiled stock recurrence** intact and emits no Fiona adjustment receipt. The existing incompatible EW10+ and source-family checks remain unchanged. The source-rank/cap pins are checked independently of the measured cadence. Missing or malformed rank and missing weapon metadata retain the previous fallback; neither proves legal game behavior. EW1–9 retain their existing handling and separate weapon caps (including legal higher skill levels), not a newly inferred native cap. This is correction of the scope of an existing experimental interval only. No lower-tier carry admission, damage or recipient change, new skill, or real-game observation is claimed.

The Simulator passes the currently selected/edited hero list to the engine. A same-slot gear swap changes only the gear arrays; it does not exchange hero effect arrays. Input restoration does not refill hero effects. The 1.0.328 extracted `lw_equip` and `lw_equip_attribute` tables (84 and 1,188 rows) have no 75750 equipment attribute. The adapter uses the selected hero's own opening field under these supported swaps and never recalculates from equipment or adds Super Sensing a second time. This does not claim that arbitrary external edits or later in-game builds preserve the same stat.

Experimental comparison, identical synthetic selected lineups and seeds 1397 / 2137 / 3929:

| Arm | Four releases at ms |
| --- | --- |
| V4 stock | 9090 / 19090 / 29090 / 39090 |
| V4.1 adjusted | 9090 / 18180 / 27270 / 36360 |

Exact prefix equality through 9,090 ms, untouched V4, fixed-seed unrelated or ineligible parity, and sync/async parity were tested. The UI note states later cadence and explicit +10% in Chinese, English and German; it is not shown as a first-attack adjustment.

**Other branches:** Stetmann base Lightning Rush (501015) already has a measured 9,090/9,090 ms schedule, so it remains unchanged. Stetmann weapon charge/control guard and Fiona weapon dispel are not enabled: the old set has no exact weapon carry for either owner; see [Stetmann](V41-STETMANN-CHARGE-PROTOTYPE.md) and [Fiona source evidence](FINDINGS.md#206-fiona-weapon-has-separate-damage-and-dispel-candidates). Fiona 501414 has one old exact release but no observed positive payout; do not borrow its sibling's amount.

**Separate existing issue, not patched here:** `restoreSimulationInputs` can access `null.sides` if asked to restore a malformed player with no `reportId` and no original. Normal saved records retain that field. The new clock rule does not read it, and integration tests also exercise the engine directly without any report identity.

```sh
node scripts/audit-v41-fiona-base-tactic-clock.mjs "$OLD_MANIFEST" 6fb09a545f191505f2a57b04d971085fb4ba77ecb182a36e9d833ad0e972109b
node --test tests/sim41-fiona-tactic-clock.node.mjs tests/sim41-fiona-tactic-selected-engine.node.mjs
```
