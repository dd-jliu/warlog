# Schuyler base Power Barrage: no regular recipient in the legacy declaration histogram

Base Power Barrage 501800–501805 is distinct from the exclusive-weapon
normal and the separately evaluated EMP tactical mechanism. The
existing [aircraft target audit](V41-AIRCRAFT-ALL-SKILL-TARGETS.md)
documents fifteen Gorilla-only declarations for the exact fitted
501803 carry. Those entries have no matched target-opportunity
denominator.

At `3e71cd7`, only three-star 501803 compiles in either V4 or V4.1
among these six base variants. First and repeat dispatches are
1,000 ms apart. With five live regular opponents plus a Gorilla, the
only positive target weight is Gorilla. Removing Gorilla leaves the
same dispatch timestamps but no hits. This is a property of the
current fitted sample and simulator, not evidence that the actual
skill is meant to target only Gorilla or abstain when Gorilla is absent.

Four previously exposed ordinary v8 PvP reports (suffixes 64544,
06626, 10520 and 94835) contain three regular Schuyler actors, all
rank 26 with original weapon 30 and exclusive normal 501845 at
skill level 40. They cannot establish a base recipient. To repair the
base selector without inventing target weights, collect exact original
base carries and pre-dispatch occupancy in both Gorilla-present and
Gorilla-absent battles, with declared targets and independently linked
impacts. Do not copy exclusive target weights or EMP behavior.

## What the 15 observations can and cannot show

**Source:** The 1.0.328 three-star base carry `501803` (maximum skill level 10) configures a 1,000 ms opening and repeat interval. Its PvP effect `5018030` has position code 3, **no explicit position count**, and cast count 1. The cast count is not a recipient count. The code does not establish a preferred slot, a Gorilla-first rule, or a fallback. Source SHA-256: `lw_hero_skill.lua` `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp.lua` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`.

**Checked-in fit:** Two caster instances supplied 15 single-enemy declarations, all on Gorilla. The pooled median damage-to-attack ratio was **0.2239** (12 accepted positive hits not flagged critical). The [fit builder](../scripts/skillmodel.mjs) counts slots from `c.declare.targets`, but aggregates ratios over `c.resolve` without requiring the resolved recipient to match the declared one or retaining the recipient alongside each ratio. These are hits from casts that **declared** Gorilla, not 12 independently linked impacts on Gorilla. This aggregate supplies neither an independently linked ordinary-target sample nor a per-recipient damage ratio for either unit type. It also does not tell us who else was eligible at declaration.

**Synthetic control:** With even a single live regular opponent and no Gorilla, both engines dispatched `501803` at 1/2/3 s with empty hit lists. Adding Gorilla beside that same opponent changed all three hit lists to slot 6. The existing five-regular fixture gives the same contrast. To separate a target preference from a limitation of the fit, retain the exact carry, pre-cast eligible slots and same-cast declaration/positive impact in matched Gorilla-present and Gorilla-absent cases. To estimate a regular-target ratio, link the original resolved recipient to the declaration and pair that positive gross hit with its caster’s normalized attack reference. The pooled 0.2239 cannot substitute for that evidence.

Run on Node 24.24.0: `node --test tests/v41-schuyler-base-power-barrage.node.mjs` (five regulars) and `node scripts/probe-gorilla-schuyler-boundaries.mjs` (one regular and checked-in aggregate counts). No new report or result is read.
