# Gold 17: full skill implementation, not first-patch coverage

For the repeatable synthetic count of compiled and cast paths, see the [Gold17 runtime audit](V41-GOLD17-RUNTIME-AUDIT.md).

The goal is to simulate every applicable skill for all 17 priority gold heroes: original and exclusive-weapon variants, exact star/rank and skill level, first and repeated release times, triggers, eligible targets, payload, level scaling and expiry/stacking. This is a staged engine project. The 12/17 count is historical rollout reach (at least one Alpha change), not this goal's completion metric.

The [source and target audit](V41-GOLD17-ALL-SKILL-TARGET-AUDIT.md) inventories 168 families and 718 definitions, with exact family and effect boundaries. Those numbers count source records, not independent deployable casts. The [runtime census](V41-GOLD17-TARGET-RUNTIME-CENSUS.md) includes synthetic compiler paths, not proven production rules. Neither audit implicitly passes an implementation candidate.

## Acceptance per applicable cell

Use exact owner and skill variant, carried star, weapon **level** or no weapon, skill **level**, and mode. Do not copy effects across adjacent levels simply because the skill's display name is the same. Enumerate legal levels from the appropriate cap and carry source, not a Cartesian product with every definition. Separate player-equippable actions from typed summon/internal child branches, properly excluded modes, and prebattle stats already folded into opening inputs.

1. Prove carry/replacement eligibility, including boundaries immediately below and above exclusive weapon activation and each changed tier. Record which regular or internal actor owns it.
2. Check release conditions and clock separately: first issue, recurring due or one-shot behavior, cooldown modifiers, priority at identical times, status/interrupt/skip behavior and expiry where applicable.
3. Check actual selection and resulting packets independently: primary and secondary targets, valid types, retarget/tie/dead-slot behavior, order of impact and eligibility at each relevant clock. Never infer selection from only positive damage.
4. Verify effect amounts and skill-level parameters, recipient scope, duration and stacking/replacement. A spawned entity, consumed buff, or actual shield debit needs its own positive and negative checks.
5. Opening-only and excluded definitions are not fake scheduled abilities. Verify source and duplicate-application guards or exact opposite-mode/absence behavior respectively.
6. Mark a cell complete only after implementation plus a matching test and evidence reference. Keep unknown, estimate, detached candidate, verified, and deployed distinct; stage isolated changes in Alpha without changing legacy V4 or Fit.

`scripts/v41-skill-release-gate.mjs` defines a small fail-closed checklist for recording one exact cell. It rejects missing scope and partial evidence; it does not authenticate receipts, run the game or switch simulator behavior. `node --test tests/v41-skill-release-gate.node.mjs tests/v41-gold-all-skill-target-coverage.node.mjs` verifies source inventory and checklist behavior.

## Parallel implementation order

| Lane | Current bounded increments | Next after that increment |
| --- | --- | --- |
| Clocks and dispatch | Keep already released first and recurrent checks; map exact skill-level and exclusive stage boundaries | Add ordered trigger/skip/expiry tests for exact unsupported timers; classify inert IDs rather than scheduling them by name |
| Offensive targets | Tesla intact-three, Swift denominator-agree primary; Schuyler and Carlie exact rear-branch limits | Add partial-formation, tie, summon and death controls separately for each hero; do not share unproved fallbacks |
| Multiple impacts and reactions | Kimberly delayed payout with supplied packets; distinct DVA/Morrison/Fiona variants | Prove release-time packet generation, counts and eligibility separately from the mechanics that settle provided impacts |
| Support and defensive recipients | Murphy typed physical mitigation marker, Adam roster-independence, Scarlett co-recipient shields | Scope by original ally/skill branch, prove damage-type and duration/stacking; do not infer HP shield from mitigation |
| Equipment and validation | Reversible armor-only field check stays independent from hero skills | Validate new opening inputs without double-counting gear or changing the fit; isolate hero predicates from equipment |

No ETA or overall correctness percentage follows from the inventory. Report exact scope finished, remaining known implementation gaps, evidence-blocked cells, and what actually entered Alpha.
