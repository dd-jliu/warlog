# Murphy: base Cannon Fire is not the measured weapon normal

The exact no-weapon rank-five `500605` belongs to group `500600`.
The measured weapon normal `500645` belongs to group `500640`.
Both compact definitions list 1,600 ms first and repeat clocks and
`dr=3.7`, but only `500645` carries the additional compact damage
parameter `dp=[[2.4679,0.0814]]`. Those shared clock fields do not
establish equivalent impact damage, target selection, or eligibility.

On a synthetic regular Murphy with only the exact carried skill, stock
`loadoutOf` and the Alpha basic-star helper leave `500605` unscheduled.
The helper has no measured same-group donor. The separate `500645`
control schedules 1,600/1,600 ms with a measured damage-to-attack ratio
of 0.9628 (1,581 samples in the bundled model). The unmeasured weapon
rank `500644` remains unscheduled too.

There is no timing-only forecast entry in the existing basic-star
helper: it copies the donor's targeting template and requires a
positive damage ratio, so adding a normal through this path would
schedule damage on eligible targets. A zero-damage placeholder in
the simulator is still a scheduled event and can alter cast counts
and same-clock tie draws. Neither is appropriate for release.
Keep 1,600 ms as a source clock for offline checking only.

To validate the branch, use an exact no-EW regular Murphy carrying
`500605` in ordinary PvP. Require ordered P11 and exact P1 linked to
a positive P2 on the original target. A second ordered release can
test recurrence. Do not copy the weapon normal's damage or targets.

## Exact-rank and exposed-carry follow-up

Both selected engines leave all six exact Cannon Fire base carries
`500600–500605` unscheduled, with level caps 1/1/5/10/20/30. The
separate EW30 `500645` control dispatches and hits in both. The
fixture establishes engine behavior, not a missing or zero-damage game
attack.

In four already-exposed ordinary PvP reports, three regular Murphy actors
all carried `500645`; none carried `500600–500605` or the separate
base Ironclad Barrier family `500610–500615`. The exact EW normal had
94 phase-1 and 88 phase-2 owner/action rows. These are row counts, not
matched cast/impact pairs or inferred misses; no winners were inspected.
Use an exact non-EW carry, not those EW rows, for the release check above.

## 2026-12-30 update (WL-LOWSTAR-BATCH-A-20261230)

The text above describes the state before the 2026-12-29 fixed-formula ruling.
Base Cannon Fire `500600`–`500604` is now a V4.1-only table projection
(`src/sim41-murphy-base-normal-low-star.js`, weapon 0 only, since EW1 replaces
`500600` with `500640`). It is compiled from its declared star tier on the
declared 1600 / 1600 ms source clock, with ratio
`0.9628 × (declared dr / 3.7)` taken from the fitted EW donor `500645`, whose
slot / Gorilla weights and buff state are inherited (`rule: null`). No buff,
shield, child or marker is projected. The donor `500645` and the EW rows
`500640`–`500645` are unchanged, and the projection abstains when any of them
or a base row is already compiled, on donor-fit or dictionary drift, and on a
positive or unknown weapon.

Disclosures: the recipient distribution is inherited from the EW donor and was
not validated for the base rows, and there is no base native positive cohort.
This is a skill-table estimate, not report-confirmed. See
[FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-A.md](FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-A.md)
and `tests/v41-murphy-base-normal-low-star.node.mjs`.
