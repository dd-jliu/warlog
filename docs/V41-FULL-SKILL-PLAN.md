# V4.1: full skill coverage for the 17 priority heroes

**Goal:** all 17 heroes’ distinct gameplay skill mechanics, not one Alpha change per hero. Start from the deployed `1386353` [coverage snapshot](V41-ALPHA-COVERAGE.md). The snapshot counts 12/17 heroes with an Alpha-specific change and 33 estimated basic-attack variants; neither number measures completion. The skill dictionary has 718 rows in scope. Rows may be ranks, skill levels, conditional versions, weapon stages, or aliases rather than separate skills. Keep each row traceable to its family without double-counting it.

## Workstreams

| Workstream | Heroes | First queue to resolve (not an exhaustive list) |
| --- | --- | --- |
| A | Murphy, Williams, Marshall, McGregor | Murphy support and exclusive shield eligibility, Williams control, Marshall additional support triggers, McGregor counter and taunt branches |
| B | Kimberly, Morrison, Stetmann, Fiona | Kimberly extra triggers and multiple hits; Morrison flight and successive targets; Stetmann charge/consumption; Fiona weapon branches and dispel |
| C | Carlie, Swift, DVA, Schuyler, Tesla | Carlie summon and buff writes; Swift burn and follow-up; DVA Vortex stacks; Schuyler EMP recipient/application; Tesla effect/impact timing |
| D | Adam, Lucius, Sarah, Scarlett | Adam counter and distinct weapon branches; Lucius follow-up/shield grants; promoted Sarah and Scarlett passive, recipient, stacking, and level variants |

## Tracking and completion

1. Enumerate every family and attach all source row IDs. Record active, passive, static/prebattle, exclusive-weapon, conditional and child effects separately whenever behavior differs. A repeated row is an alias only when the behavior is demonstrated equivalent and it links to its canonical family.
2. For each family, track eligibility and stage, first release and repeats or trigger, target and position restrictions, impact or effect, duration and stacking, and model status. Distinguish **implemented**, **estimated**, **unimplemented**, **blocked on evidence**, and **equivalent alias**. A family can be partial; an inherited V4 schedule is not proof that its targeting, effects or lifecycle are complete.
3. Keep a next action and accepted evidence/test reference for each unresolved primitive. Prioritize rules with reliable existing evidence and effects on ordinary lineups; research gaps in parallel without blocking unrelated work. A copied table or report replay is not proof that the simulator can predict the behavior from a lineup.
4. Check every admitted rule on a qualifying case and an unaffected control, preserve default V4, check cross-skill behavior, and use comparable model parameters for V4/Alpha regression. Publish narrow verified increments to the opt-in Alpha. Do not silently substitute unknown behaviors, open sealed reports, change default versions, or trigger Fit as part of this plan.
5. The finish line is **every distinct gameplay family at the required level of implementation and verification**, with rank/weapon variants mapped and negative cases tested. Estimated or blocked families remain open. Track estimated and blocked rows separately from fully covered families; do not report a percentage until the distinct-family denominator is audited.

**Current step:** four inventories have been merged into the [all-skills review and work queue](V41-ALPHA17-ALL-SKILLS-PLAN.md). Its pinned audit predates the subsequent Marshall `500855` cadence release, recorded in the [release coverage snapshot](V41-ALPHA-COVERAGE.md). The [exposed two-report comparison](V41-1386353-EXPOSED-COMPARISON.md) is a diagnostic, not blind or winner validation. Alongside the inventory, compare releases using the same fitted parameters and already-open evidence to see whether individual changes improve sequencing and duration in combination.
