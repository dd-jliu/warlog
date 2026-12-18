# V4 and Alpha: live damage reduction is not typed

**Status: confirmed current damage-path defect; no mechanics changed.** This
is separate from static Red Armor/Radar attributes and from the proposed
Lucius ally eligibility correction. It is not safe to describe that recipient
proposal as correct energy-only mitigation.

## Stock synthetic reproduction

Run `node scripts/audit-v41-live-mitigation.mjs` on stock source
`93545d6`. The probe uses both native schedulers, the built-in model, fixed
seed 1397, zero spread and no shields. There is one synthetic Lucius target
with no gear, no opening physical/energy resistance and no other targets.
The active arm adds only the native 502155 cast; the quiet arm carries no
cast. Both use the same incoming normal attack. Before Lucius casts at
9.090 s the arms match. Hits after that cast are:

| Normal attack | Engine's damage type | Impact (s) | Quiet gross | Active gross |
|---|---|---:|---:|---:|
| Murphy 500645 | Physical | 9.600 | 9458.686 | 9309.232 |
| Tesla 501645 | Energy | 9.450 | 4683.015 | 4609.020 |

V4 and Alpha reproduce both rows. The active/quiet factor is
`0.85^0.098 = 0.9841993066` for **each** type. This is the engine's gross
hit, not observed game damage or a claim that the nominal 15% applies
literally. The native cast compiles `502115 → 76052=.2287` and
`502119 → 76052=.15`; existing effective-ID overwrite leaves .15 in this
particular control. No game stacking rule follows. Both the entirely physical
control hit and the energy positive control change, even with no static
gear effects present.

## Why this is not static gear resistance

`buffmodel.js` lists both physical 76051 and energy 76052 in the untyped
`takenModifier`. Both runtimes call it at impact with no packet type (V4
`sim4.js:605`; Alpha `sim41-core.js:281` on this base). Static
`scalemodel.js` deliberately excludes 76052; its direct equipment-relevant
type predicates use 76058 (physical) and 76059 (energy). Injecting .15
**only as a starting 76052 attribute** leaves the static multiplier
unchanged. Injecting .40 separately as starting 76058 or 76059 changes
only its corresponding type (factor 0.9702937403 in this fixture). This
isolates separate paths and IDs; it does not establish how the game stacks
gear and temporary reductions or that historical ratio/scale fitting
eliminated overlap. The probe does not test crit modifiers or rebuild any
equipment attribute.

## The measured denominator must agree with the live feature

`scripts/skillmodel.mjs:228–239,330–335` currently admits positive hits
with a nontruthy critical field, measures gross over attack, and writes the
untyped mean of `takenModifier(liveBuffs(...))` as `buffState.taken` for
each source skill. `sim4.js:234–241` passes that number to both schedulers,
which compute `(live / measured)^0.098`. This is not a clean,
type-neutral reference. Changing physical **only in the numerator** moves
a synthetic .85/.85 cancellation from 1 to 1.0160543635; a synthetic
half-active legacy mean of .925 still gives 1.0076694921. Typed physical
live/mean both 1 and energy both .85 each retain cancellation.

## An exact PvP type source exists, separate from the report's aggregate

The decoded `TargetHit` and `FightAction` schemas have no direct packet
category. A `FightAction.effectId` can link an otherwise qualified impact
to exact game configuration. The existing `herotype.mjs` instead buckets
a hero by settlement `physicalDamage`/`magicDamage`; it is not an
impact-level label. In the 1.0.328 tables, resolving
`lw_hero_skill.effect_pvp` through its `vExt` yields:

| Skill | Exact linked effect | PvP action kind | PvP damage type |
|---|---:|---:|---|
| Murphy normal 500645 | 5006450 | 1 | 0 physical |
| Tesla normal 501645 | 5016450 | 1 | 1 energy |
| DVA tactic 501765 | 5017650 | 1 | 1 energy |
| Lucius tactic 502155 | 5021550 | 2 | 0, not a damage label |

This supports a narrow admission path, not historical coverage. Require a
version-matched exact skill/effect join, positive direct impact and direct
action kind; refuse missing, copied or conflicting effect IDs. Do not
interpret a buff's zero or a skill's presentation type as a packet class.

A later detached comparison should preserve source/recipient identity,
same-millisecond ordering, removal and expiry, retain distinct writers,
and key eligibility to the exact skill variant and known packet class.
Count only explicitly noncritical observations with complete state. Keep the same admitted rows when
comparing legacy and typed features; if admission changes, measure the
empirical ratio and denominator on the same resulting cohort. A
type-neutral control would omit both class-specific effects from **both**
the live calculation and a same-cohort legacy-independent denominator.
That control is a diagnostic: the observed median can still include actual
mitigation. Do not recover the typed mean from the old aggregate, assume
hero-level type proves every packet, or change the 0.098 coefficient
without separate validation. For unknown class, unclear order, concurrent
same-ID writers with unspecified precedence, or missing typed denominator,
leave the prospective branch unsupported.

Keep V4 and the released Alpha untouched for this audit. Before an
opt-in change, require physical negative and energy positive controls,
the mirror 76051 case, static gear on/off by type, and live grant/expiry
and overlap controls. Treat the ally eligibility proposal as separate
and on hold for this decision; it does not resolve damage-type handling.
No real reports or raw labels were read. The bundled skill table was
loaded unchanged; no model was rebuilt, fitted or deployed.

See also [ordered damage-state training features](./V41-ORDERED-TRAINING-FEATURES.md).
