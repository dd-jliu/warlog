# V4.1 Alpha: Williams's unsupported Overwhelm timer

Williams's exact exclusive-weapon normal child is skill 500780, PvP effect
5007800, marker 500780. In the pinned 1.0.328 definitions it is a
trigger-type-6 child of normal family 500740. The
[tank targeting audit](V41-TANK-ACTIVE-TARGETING.md) separates old
conditional marker applications from any direct damage or fixed timer.
The normal child is not the tactic's independent 5007810 / 500781
branch. Actual trigger ordinal, recipients, status enforcement, and timing
remain unimplemented.

The stock compiler creates a 2.700 s first/repeating event with a target
histogram but no damage ratio, buff, or shield. This event consumes draws
in the scheduler even though it pays nothing. With seed 1397 and the
authored EW10/Lv33 normal in the focused test, one such event changes the
2.700 s normal's gross damage from 6,040.675 to 7,125.479 while retaining
the exact same slot. This demonstrates simulator noise, not game accuracy.

The Alpha adapter drops only that exact empty event on an unambiguous
regular five-star Williams with the exact native 500745. The weapon cap
also guards any carried tactic or All-Around Armor companion, not only
the normal; a wrong-rank variant, a duplicate group, a one-level
companion above Lv. 1, or changed compiled payload retains stock.
No normal or Iron Will timer parameter, recipient rule or damage formula
is edited. Removing the empty event can still change same-time ordering and
later random targets or hit values. V4, fixed examples, Fit and source
tables are unchanged.
The simulator marks the child as unscheduled and explains that its
actual trigger is not modeled.

This is a correction to the compiled Alpha schedule, not an awakening
rule. At this baseline, the report-unit parser exposes awakening field
25, but the selected player projection does not preserve it, and
neither native compilation nor the scheduler reads it. There is no
500780-specific scheduler consumer beyond the generic row: zero ratio
skips hit selection and damage, an empty buff list skips all effects,
and a null shield skips shield handling. Only the scheduled event,
its tie-break draw and any cast-count/trace/duration contribution
remain. Direct and parsed/saved inputs with the same compiled row
therefore receive the same correction whether field 25 is zero,
nonzero, or absent. An absent value is not interpreted as zero.
This establishes neither the unit's real awakening status nor a claim
that Overwhelm behaves the same with and without awakening in the game.

`node --test tests/sim41-williams-overwhelm-clock.node.mjs`

Synthetic controls only; no reports are read.
