# DVA 9.986 s: amount discrepancy verified, recipient attribution not yet possible

**Scope:** existing sanitized ordinary wire-v8 control A only, DVA `501765`, from the
9,090 ms opening issue to the 9,986 ms first positive arrival inside
`[5,000, 10,000)`. The inputs are the [opening attribution note](V41-OPENING-EXCESS-ATTRIBUTION.md),
its [receipt](V41-OPENING-EXCESS-RECEIPT.json), the
[detached opening note](V41-DVA-9986-DETACHED-OPENING.md) and its
[receipt](V41-DVA-9986-RECEIPT.json) as tracked at
`2bfd2290b31435b0ae3d78648337850ad129ecb8`. No original report, outcome,
model or Fit data was read or run for this check.

## What survives in the receipts

| Evidence dimension | Retained | Not supported |
| --- | --- | --- |
| Cast and recipients | The grouped comparison keeps the same five original regular recipients and five positives, across all four seeds per Alpha path. The detached receipt lists each modeled lock order and retains the sixth, Gorilla, as an immediate payment outside the five-recipient comparison. | No raw per-recipient matched gross values, linked recipient payment records or player identity labels. Do not equate modeled lock order with observed wire order, use a support payment to fill a missing regular row, or identify a Kimberly payment. |
| Gross amount before shields | The recorded five total **2.144M**. Alpha saved-only averages **4.187M** (+2.043M, 1.953×), cached-original averages **4.287M** (+2.143M, 2.000× rounded). Moving the payment inside the window keeps the total and hit count. | The discrepancy is on the same-set total, not a claim about each individual hit. These are aggregate ratios, not a per-hit calibration or a mitigation coefficient. |
| Critical flags | The opening note retains prior explicit-crit ratio ranges: **0.94–1.27×** on one ordinary target versus **3.38–3.71×** on another. | The two receipts have no key, flags, per-recipient rolls, amounts or denominators to reproduce those comparisons. Do not assume two of five flags are available or turn missing into noncritical. |
| Active protection | The detached receipt gives modeled target locks and five original regulars alive at the modeled landing. It says native gross and critical proposals are rolled at issue. | No ordered, complete, same-recipient game pre-impact protection snapshots. Model issue state, modeled life, opening effects and later HP are not a substitute. The game’s sampling point remains unknown. |
| Shield debit and HP | Modeled mean absorption at issue → arrival: saved **1,959.500k → 560.431k**, cached **1,439.215k → 856.722k**. Modeled total HP at the arrival anchor shifts **+213.492k / +226.413k**; these are sandbox effects of payment ordering. | The receipts contain no matched raw per-recipient debit, independently signed zero, or same-target shield ledger. These modeled averages and HP shifts do not reconstruct recorded net HP or the cause of the gross gap. |

The receipts thus support **one group amount comparison and zero admitted
per-recipient gross/crit/protection/debit comparisons**. “Not retained in the
receipt” does not say whether a field was present or absent on the wire.

## Smallest useful next witness

Retain separately the exact original caster, original regular recipient,
skill/effect, cast ordinal and each stream's own payment identity. Join the
game and modeled row on that scope, not on equal timestamps or reused
slots. Collect positive gross, an explicit critical flag, and independently
attributable shield debit (including explicit 0) or abstain on that facet.
A missing value is not a recorded 0. For a state-controlled comparison,
require a complete independent prefix with strictly ordered state
**immediately before that exact payment**, including active protection and
shield balance. Include a same-clock shield/state rival or justify its
absence; if order or target identity is unresolved, abstain. Do not copy
state between streams or infer it from the packet under examination. Two
separately known states need not be equal; keep any observed protection
difference explicit rather than calling it a controlled amount contrast.

The standalone fixture checks the two sanitized JSONs and exercises the
gate with authored states only; it creates no new recipient evidence:

```sh
node --test tests/v41-dva-9986-evidence-gate.node.mjs
```

This does not justify a damage, selector, protection, landing or Fit change.
