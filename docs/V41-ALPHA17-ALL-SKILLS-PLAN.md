# V4.1 Alpha Full Skill Coverage Plan for 17 Heroes (Internal)

The **[full implementation acceptance checklist](V41-GOLD17-FULL-IMPLEMENTATION.md)** defines the current goal, including weapon and skill levels, trigger, first/repeat clocks, targets and payload. The frozen planning inventory below is not a completion metric.

**Goal: track every usable skill mechanism for these 17 heroes in an engine plan that can be regenerated and verified.** A hero with one correction does not count as complete. This plan freezes scope at `542e60c` and the engine at `1386353`. The V4 default and Fit are unchanged. No battle reports were read and nothing was deployed for this plan.

- [Execution queue by skill group](v41-alpha17/queue.md): **168 rows** listing exact variants, existing paths, gaps, and the smallest next step.
- [Machine-readable manifest](v41-alpha17/skill-gaps.json): **718 source compact definitions**. Each retains its original fields and exact ID and links to `heroId/groupId`, the local V4 compiler result, and any Alpha table-derived or manual assessment. Definition fingerprint: `7eb98f704628a3ec9be198d800e61074cd4a4d5a4b7d21ba7d7abdd966682c89`.
- [Released rule coverage](V41-ALPHA-COVERAGE.md): the frozen release baseline had **15 targeted acceptance checks** (two exact Lucius families shared one item). Those checks cover only specific mechanisms. In the generated queue, “Current reachable paths” refers to the frozen engine. Later releases, including Marshall's `500855` cadence and Lucius's team shield duration, belong to the separate coverage ledger; an older “local candidate” or validation item in the frozen queue is not their current release status.

## How to Read the Coverage Counts

A group is keyed by the exact hero ID and the skill table's `g` field. If `g` is absent, use the exact skill ID. Star tiers stay in the same group but can have different parent triggers, child effects, conditions, or model states. Keep same-name exclusive-weapon families, regular slots, internal summon templates, and independent skill IDs distinct. The 718 definitions are a source coverage check, not 718 independent skills.

- V4's Lv.1 **static single-carry compile probe** found 87 native schedules across 80 groups. This includes 13 inert timers without a usable payload and 5 state writes that the current damage path does not read. Another 88 groups have no native schedule. The probe is not a real battle and does not establish that the Lv.1 skill can actually be equipped, who receives the effect, or what triggers it.
- Count the 33 same-group Alpha basic-attack estimates separately. They do not overlap the 87 native schedules and do **not** make unscheduled groups count as supported in real battles. A group can have more than one status: for example, two existing branches, lower tiers with estimates only, and an unimplemented passive.
- `implemented` applies only to the listed prediction branch or narrow correction. `estimate-only` identifies an approximation rather than observed evidence; it can include inherited V4 approximations, not just the 33 Alpha additions. `missing` identifies a specific active branch that is unimplemented or does not yet consume an existing state. `needs-evidence` identifies a missing target, trigger, timing, value, or proof that an effect is already baked into opening stats. A review-origin `implemented` assessment can also confirm a supplied opening input or a PvP exclusion; it does not add an Alpha rule. Mark `duplicate-confirmed` only with the exact ID, the identity of the effect, an explicit `duplicateOf` entry, and the reason. Do not remove a source solely because a name or displayed ID is shared or because damage values look similar.
- `review.group` and `variantsNotExplicitlyReviewed` form the remaining review queue. Groups without an assessment shard, and star tiers covered only by a group-level note, remain pending rather than counting as implemented. A partially implemented skill can still have gaps. Do not combine these statuses into a single completion percentage.
- Initial rollup: assessment shards cover 168/168 groups. Of those, 28 groups still contain 78 specific definitions that need tier-by-tier evidence, listed by ID. The 66 `missing` and 124 `needs-evidence` assessments count mechanisms, and multiple assessments may belong to one skill group. Shared names or effects, visual entries, and potential passives do not establish duplication.

## Parallel Workstreams and Acceptance Checks

| Workstream | Heroes | Deliverable and safeguards |
|---|---|---|
| A: Front line, scheduling, and team protection | Murphy, Williams, Marshall, McGregor | [Assessment shard](v41-alpha17/skills-a.json). Verify team damage reduction, shield recipients, Rapid Start and resets, and taunt and self-state separately. A positive marker does not establish every trigger. |
| B: High damage, follow-up hits, and exclusive-weapon skills | Kimberly, Morrison, Stetmann, Fiona | [Assessment shard](v41-alpha17/skills-b.json). Evaluate multiple arrivals, back-row targeting, charge counts, and dispels separately from their shared parent triggers. |
| C: Core damage, control, and summons | Swift, Tesla, DVA, Schuyler, Carlie | [Assessment shard](v41-alpha17/skills-c.json). Verify basic and extra hits, declarations without payloads versus actual impacts, which paths read control states, and summon instances separately. |
| D: Weapon state and effect resolution | Lucius, Adam, Scarlett, Sarah | [Assessment shard](v41-alpha17/skills-d.json). Separate implemented durations from actual parent triggers, determine which effects were applied or not granted, and distinguish remaining shield balance from damage absorbed. |

1. Use source tables, the current model, and confirmed summaries of older evidence to record each branch's status and next step: implemented, missing, estimate only, needs evidence, or confirmed duplicate. Keep skill levels, exclusive-weapon tiers, and same-ID markers from different sources distinct. Name the missing evidence rather than inventing a rule.
2. Start with changes that are ready and independent of other groups. Where source tables and the current engine clearly disagree, change only the narrow proven branch and test fixed seeds and event order. Leave unproven effects unchanged. Test a negative case first for inert scheduled skills; a timer does not justify adding an attack. Add runtime handling for an entry passive only after establishing that its effect is not already applied at the start, to avoid stacking it twice.
3. For each active branch added to real prediction, keep controls for different targets and scopes, activation and nonactivation, same-millisecond ordering, refresh and no refresh, and unrelated heroes. Use separate acceptance checks for damage, buffs, shields, triggers, and duration-only changes.
4. After checking the skill in an ordinary lineup, compare independent full PvP battles under the same parameters. Score opening state, damage, duration, and winner separately. Do not expand the default scope automatically, refit, or retune global parameters to match one battle's result before the new rule passes review.
5. After each check passes, update the group's shard and verified evidence, record the exact variant or mechanism status and the smallest next step, then regenerate both inventories. No new reports are needed at this point. Pause only the branches that lack specific evidence and keep other work moving.

## Reproduce the Inventory

```bash
node scripts/alpha17-skill-gap-manifest.mjs > docs/v41-alpha17/skill-gaps.json
node scripts/alpha17-skill-gap-manifest.mjs --markdown > docs/v41-alpha17/queue.md
node --test tests/alpha17-skill-gap-manifest.node.mjs
```

The generator recomputes the inventory from the release scope and dictionary. A shard can contain only its assigned groups; wrong hero IDs, IDs from another star-tier family, and duplicate shards are rejected. When adding an explicit skill definition or release rule, update the baseline and review the scope delta before changing expected counts. Do not edit generated outputs by hand.
