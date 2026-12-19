# V4.1 target selection audit

The [full Gold-17 recheck](V41-GOLD17-ALL-SKILL-TARGET-AUDIT.md) inventories every skill family and exact rank, and summarizes the gates for future engine work.

Keep candidate selection, impact delivery, and damage calculation separate. A match in winner or total damage does not validate any of those individually. Use only already-approved evidence and synthetic fixtures, no Fit or runtime change in this audit.

## Ordinary attacks

Audit each of the 17 priority gold heroes and exact regular or exclusive version separately. Compare the user's lane hypothesis (caster slots 1/3/4 prefer enemy front 1, slots 2/5 prefer enemy front 2) against observed samples and alternatives, with the original five-slot IDs preserved. Do not equate front-heavy hit totals with a slot rule. Compare both sides and separate all-live/no-Gorilla, all-live/with-Gorilla, preferred target dead, both fronts dead, and explicit taunt or other overrides. On a given timestamp, require known alive state at selection, and match later damage by target and packet identity rather than timestamp alone. Publish denominators per hero and slot; classify unknown or conflicting strata instead of combining them into a deterministic default.

The [Gold-17 selector inventory](V41-GOLD17-BASIC-TARGET-MAP.md) measures current model behavior, including variants and depleted formations. The [front-slot control](V41-FRONT-SLOT-TARGET-ROUTING.md) explains why position changes already move large chunks of damage independently of wearer stats. That is a simulator finding, not validation of the game's true rules.

## Active and variant skills

Record exact skill/effect family, targeting phase, allowed recipient units, priority, reselect/fallback, target order, independent secondary packets and relevant status at selection and impact. Keep team support, counterattacks, preselected projectile arrivals and direct offensive targeting distinct. Do not derive the cast target simply from the last damage recipient.

- [Swift and Tesla](V41-SWIFT-TESLA-TARGETING.md): validate lowest current HP percentage separately from splash geometry, and rear priority separately from empty-rear fallback and target order.
- [Tank lane](V41-TANK-ACTIVE-TARGETING.md): Kimberly, Murphy, Williams, Marshall.
- [Schuyler](V41-SCHUYLER-BLAST-FRENZY-TARGETS.md): start count, star unlocks, and target selection are separate.
- [Carlie, Fiona, and Morrison](V41-CARLIE-FIONA-MORRISON-TARGETS.md): all-recipient controls, separate effects, and packet-order gaps.
- [DVA and Stetmann](V41-DVA-STETMANN-ACTIVE-TARGETS.md): exact exclusive branches and missing effects.
- [Adam, Lucius, McGregor and Gold Sarah](V41-SUPPORT-AND-TAUNT-TARGETING.md): keep ally support, counters and taunt separate.
- [Gold Scarlett](V41-SCARLETT-ACTIVE-TARGETS.md): co-recipient selection for an adjacent ally's shield and reduction.

## Admission

For each candidate record source-backed, observed, implemented, and unknown separately. Verify positive, negative, equal-HP/tie, partial formation, and relevant unit-type controls with stable seeds, and verify default V4 remains unchanged. Do not infer universal rules from eligible-only observations. Any selection change must account for how the engine assigns crit and damage rolls to recipients. Do not refit or use one tank/air matchup to tune targeting.
