# Armor: all configured progressions and the incoming-crit boundary

**Both V4 and V4.1 use incoming crit effects from the original wearer's saved final attributes.** The current gear-swap control does not rebuild or move those attributes. Treat the item tables as configuration, not as instructions to add a second bonus. Runtime baseline: Warlog `eb9d2ed`; client source: pinned 1.0.328. No saved roster, report, outcome, Fit or deployed engine changed.

## Every configured Armor identity and two independent axes

The [item matrix](armor.json) maps exact identities and literal base/promotion indices to [292 distinct numeric leaves](armor-base-effects.json) of the pinned attribute table. Those are **606 base references** and **225 promotion-base references**, not 831 unique attribute rows. Level and promotion contribution points are separate: 54 and 48 references, respectively. Neither the next numeric value in a fixture nor a source reference is proof of an eligible in-game equip or upgrade.

| Quality / identities | Literal base indices per item | Base attributes | Authored milestone scope |
| --- | --- | --- | --- |
| 2: 110200, 120200, 130200 | 1 | Flat HP and DEF | No corresponding level or promotion milestone. Do not invent a progression from the generic tables. |
| 3: 210200, 220200, 230200 | 1–16 | Flat HP and DEF | No authored additional milestones. |
| 4: 310200, 311200, 320200, 321200, 330200, 331200 | 1–31 | Flat HP and DEF, plus monster-only mitigation 76053 | 76053 at levels 10/20/30; the three 311/321/331 aliases additionally list a P10 76053 entry with no complete promotion base sequence. That does not make it an ordinary-PvP buff or prove the raw code is attainable. |
| 5: 410200, 411200, 420200, 421200, 430200, 431200 | 1–41 | Flat HP and DEF, plus % HP 75050 / DEF 75250 | HP at levels 10/30, typed physical 76058 at 20/40; promotion bases 1–25 and explicit milestones at 5/10/15/20/25. |
| 6: 510200, 520200, 530200 | 1–41 | All three use the gold 410200 base references and the shared gold promotion-base rows | Physical 76058 at levels 10/20/30/40. Promotion milestones as above. P25 names **50153 .15**, not 50154. |

The alternate gold 420200/430200 base references differ from 410200 but their decoded numeric values match at all 41 indices; that is not proof of interchangeability or an equip conversion. Flat item-local HP 50005 and DEF 50010 are not the opening HP or final combat DEF 50017, and the 75050/75250 source fields are not an incremental multiplier to apply to an already-saved profile. Before a field is decoded, neither the base index nor the nominal milestone ladder can be added to actual stats. The three source gold-to-red replacement tuples, independent red identities, and item code reported by a live match are separate identifiers; capture the actual transition instead of deducing when or how an accumulated promotion effect survives it.

In isolation, **606** authored level metadata values and **546** independent generic promotion metadata values left the model's wearer HP, final defense, physical resistance and 50153/50154 unchanged. Both engines read the modified gear level/promote/tier metadata, so this is not a claim that the full fitted simulator ignores gear. With fitted scaling off the 2,304 before/after model outputs agree; with it on a same-slot armor/radar swap can alter the generic gross scale, without changing crit chance or crit damage. A missing 50153/50154 is neutral in the reader, not evidence that the underlying game stat was zero.

## Which reduction actually acts on a hit?

| Effect | Item-local source example | Both simulator readers |
| --- | --- | --- |
| **50153** incoming crit chance | Armor P25 .15; independent of physical resistance 76058 | Takes `1.133 × value` **percentage points** from the attacker's opening rate, with a zero floor. An attributable aggregate .15 leaves .33005 from .50. Negative values raise the chance. Does not reduce the damage of a roll that remained critical. |
| **50154** incoming crit damage | [Radar P25](radar.md) .30; it is **not another crit-chance effect** | Multiplies the full critical-hit multiplier by `max(0, 1 − .2749 × value)`. An attributable aggregate .30 keeps .91753 of that critical hit before other terms. It does not change the roll or regular noncrit damage. Negative values increase critical damage. |

These fitted readers work in both physical and energy hit controls, even when the separate equipment/power scale is disabled. Matched signed tests put the same value on the attacker and observe no change to its outgoing crit. The old saved aggregate example (.224 and .40) therefore corresponds to a .253792 chance cut and a .89004 crit multiplier share in the current model, not to independent item contributions that can be added again. Gear swaps leave both fields with their original bearer, whereas moving that hero to another formation slot moves the fields as well. A selected hit on a new wearer cannot claim an unavailable old wearer effect.

A test-only signed live marker combines additively in the chance cut and multiplicatively in the critical-damage share with the target's static values. The only learned live 50154 rows are four negative Gorilla-family entries; the regular fielded Gorilla support has no scheduled skills here. No live effect or in-game stacking is proven by the isolated fixture. There is also a diagnostic distinction: the output trace uses **`crit: multiplier > 1`**, not a record of the roll. A zero/missing base 50012 falls back to 1; under 50154=.30 a forced successful roll then pays .91753 of a normal hit and the exported flag is false. Do not use that flag to validate a chance model in such fixtures. Negative 50153 can yield a threshold above 1; the uniform draw still saturates at certainty. Neither corner authorizes changing the game math.

## Before admitting an item change

1. **Verify the same wearer and a legal exact loadout:** old and new wire `equipId/equipLv/promote`; exact quality, slot, army alias and if relevant the actual gold-to-red replacement. Keep level and promotion independent. Use existing data first. A table row without a corresponding observed equip/upgrade or an unsupported level remains source-only.
2. **Capture old and new authoritative opening fields:** same hero, soldier count, position, gear except the one item, mode, research and support context. Record final HP, DEF 50017, 76058, 50153 and 50154, distinguishing omitted from explicit zero and separating any timed effect. Start at one legal milestone such as a level-10 physical row or a known P25 conversion; compare one adjacent non-milestone step and undo/re-equipping control.
3. **Prove the effect direction and avoid recomposition guesses:** compare physical and energy with fixed stats, regular/critical rolls and original bearer versus recipient. Check identical-item no-op, valid same-slot swap, reverse swap, and cross-slot rejection. Only an authoritative old/new final delta or isolated reversible decomposition makes a simulated swap recompute stats safely.

Until those inputs exist, the accurate UI description is that equipment swaps change item configuration but preserve original final combat attributes. A safe diagnostic-only follow-up is to keep raw roll and adjusted multiplier separate in offline crit receipts; do not change prediction, infer a crit floor, or rerun Fit.

Reproduce with `node --test tests/v41-armor-crit-wearer.node.mjs`.
