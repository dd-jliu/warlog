# Murphy: base Ironclad Barrier source estimate (WL401)

**V4.1 Alpha only. Not report-verified; this is a partial physical-protection estimate.**
The ordinary base tactic family is separate from the exclusive-weapon
Ironclad Barrier II and its companion mitigation charge. V4, its Fit,
the generated dictionaries, and the EW marker stay unchanged.

## Pinned source

From client 1.0.328 (same digest pins as
`scripts/gold17-ew-carry-audit.py`), `lw_hero[50006]` lists ordinary
groups 500600/500610/500620/500630 in slots 1–4, unlocked at hero level
1/5/21/31, rank 1/1/1/21; max raw rank is 26. The weapon's level-10
replacement removes group 500610 and adds 500650. The base tactic can
still exist with EW1–9, but this estimate admits **only EW0**, explicit
non-awakening, matching ordinary original mode/version 8, unchanged
selected side and fully coherent original carries. Skill slot 2 must
actually be unlocked. Lower-star EW rows are source-inactive, not an
extra set of legal casts (WL439/WL461).

| Stars | Raw rank | Skill → single PvP effect → marker | Skill level cap | 76051 nominal value at level L | Duration | Regular allied recipients |
|---:|---|---|---:|---|---:|---|
| 0 | 1–5 | 500610 → 5006100 → 500610 | 1 | .15 + .003L | 5 s | Front two |
| 1 | 6–10 | 500611 → 5006110 → 500611 | 1 | .15 + .003L | 6 s | Front two |
| 2 | 11–15 | 500612 → 5006120 → 500612 | 5 | .20 + .003L | 6 s | Front two |
| 3 | 16–20 | 500613 → 5006130 → 500613 | 10 | .20 + .003L | 7 s | Front two |
| 4 | 21–25 | 500614 → 5006140 → 500614 | 20 | .20 + .003L | 7 s | All five |
| 5 | 26 | 500615 → 5006150 → 500615 | 30 | .20 + .003L | 8 s | All five |

Here the raw `lw_buff.para` level convention is one-based (the
separate compact description coefficients are not substituted for it).
All are active, zero-damage, no-projectile casts with pre_cd and
attack_interval 10000 ms, friendly target code 4, position code 5
at 0–3 stars and 0 at 4–5 stars. The shared English star previews
1000037–1000041 confirm duration 6s, +5 percentage points,
duration 7s, whole-team protection, duration 8s. The base locale
1500610 describes physical protection to the front row, not a shield.

## Narrow implementation and limits

A matching, explicit zero (75750) opening tactic-speed property and no
modeled tactic-speed changes are required; the estimate uses a nominal
first/repeat clock of 10s without assuming another observed EW cadence.
The source-owned marker is separate from the existing flattened
76051 map. No marker is added at the opening. The cast grants only
the original living regular recipients in the modeled scope, without
a random target draw or rear fallback. A dead caster does not cast.
Grant windows end at their exact expiry; no stacks or same-ID
double application, no HP shield, Gorilla, or extra charge.
An opening 76051 on any regular allied recipient keeps stock behavior.

Only existing exact single-owner, single-effect, direct physical
payouts listed below may consume the estimate. Their pinned PvP
effect equals skill ID × 10; each has action type 1, PvP damage
type 0, cast count 1 and no attached buff. Unknown/mixed/alias
effects, support units, energy effects and any currently live legacy
76051 on the same target keep their old read unchanged. No inference
from hero-wide damage type or exclusive-weapon donor is used.

`500645, 500705, 501304, 501305, 501404, 501405, 501415, 501505,
501904, 501905, 502005, 502104, 502105, 502145, 502205, 502245,
502605, 502705`.

For an eligible physical hit only, multiply the incumbent live
numerator by the new marker's marginal calibrated factor
`(1-value)^0.098` before the existing shield pipeline. In
particular, the 76051 value is not a flat damage cut. The learned
denominator, exponent, static resistance and prior physical/energy
behavior remain unchanged. The typed grant is a partial source-table
estimate, not full physical-packet classification, amount
calibration, scope validation for Gorilla or proven real-game
timing. Other base hero skills and EW1–9 base-tactic admission remain
separate tasks.

## Reproduction

Run the archive/locale-only audit
`python3 scripts/audit-v41-murphy-base-barrier-source.py --archive <pinned.zip> --locale <en.json>`.
Run `node --test tests/sim41-murphy-base-barrier.node.mjs` with
Node v24.24.0. Synthetic in-memory ordinary opening packets exercise
both sides and all six ranks, exact fields and slot unlock checks;
fixed direct hits compare physical, energy, unknown, overlap, timing
and target bounds with no report input. The scheduling receipt is not
a real battle observation or proof that a caster survived to cast.

## 2026-12-30 update (WL-LOWSTAR-BATCH-A-20261230)

The report / opening-proof / tactic-speed admission described above now
applies only to the five-star row `500615` (`applyMurphyBaseTop`). Under the
2026-12-29 fixed-formula ruling the zero- to four-star rows `500610`–`500614`
are projected table-only by
`src/sim41-murphy-base-barrier-low-star.js` (weapon 0–9, parent slot 2,
`valueBps = (star < 2 ? 1500 : 2000) + 30·L`, windows 5000/6000/6000/7000/7000
ms, two front recipients for stars 0–3 and all five for star 4, declared
10000 / 10000 ms clock). The compiled cast is registered in the existing
cast-ownership map, so the exact physical-skill whitelist and the shared
`(1 − value)^0.098` transform are unchanged. An explicit opening `76051` on any
hero of the side still vetoes the projection, as does an already compiled
`500610` / `500650` group row. Consumer branches outside the whitelist remain
uncovered and are disclosed. Skill-table estimate, not report-confirmed.
