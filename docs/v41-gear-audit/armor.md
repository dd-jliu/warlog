# Armor source and runtime audit

Source: Last War 1.0.328. The [21-ID matrix](armor.json) keeps table hashes, source row references, and the exact attribute values at authored milestones. It omits raw source tables, intermediate numeric base stats, and local extraction paths. Runtime behavior was checked at `93545d6`; this is not a game damage or equipment-stacking formula.

| Quality / slot | Exact armor IDs | Configured cap / literal base indices | Authored additions or transition |
|---|---|---|---|
| 2 / 2 | 110200, 120200, 130200 | No matching upgrade rule / 1 | No level or promotion milestones |
| 3 / 2 | 210200, 220200, 230200 | 15 / 1–16 | No level or promotion milestones |
| 4 / 2 | 310200, 320200, 330200 | 30 / 1–31 | Level 10/20/30 → 10002 → 76053 .02 each |
| 4 / 2 | 311200, 321200, 331200 | 30 / 1–31 | Same level milestones and promotion code 10 → 10002; no promotion base sequence |
| 5 / 2 | 410200, 420200, 430200 | 40 / 1–41 | Gold milestones below; explicit source replacement `[25,510200]` |
| 5 / 2 | 411200, 421200, 431200 | 40 / 1–41 | Same gold milestones; no replacement on those exact rows |
| 6 / 2 | 510200, 520200, 530200 | 40 / 1–41 | Red milestones below; no further replacement |

Gold levels 10/30 each reference `20004 → 50005 +21000` HP. Gold levels 20/40 and red levels 10/20/30/40 each reference `20002 → 76058 +.10` physical resistance. Gold and red share the promotion base keys 1–25 and milestone sequence: 5/15 `20008 → 50005 +63000` HP; 10/20 `20011 → 76058 +.20`; 25 `20017 → 50153 +.15`. The two red resistance ladders each have a nominal .40 in listed increments. These are separate source rows, not proof that both ladders coexist, add to .80 in the game, or subtract either amount from damage. Promotion 25 specifies incoming **crit chance** reduction, not incoming crit damage `50154`. Purple `76053` is damage taken from monsters. None of the armor rows reference energy resistance `76059` or `50154`.

Quality, army type, equipment level, and promotion code are independent. Literal base indices are preserved rather than assuming an unverified `equipLv` offset. The generic promotion-cost inputs 0–25 do not certify every item/code pair or lower promotion states of an already-red item. The equipment protobuf has no awakening field. The source identifies 520200 as slot 2 despite its current unrelated English display label. No UI change follows from this audit.

## What the simulator reads

- `src/read.js` and `src/players.js` retain the starting HP, unit effects, and equipment as separate fields. Final DEF `50017` and HP are current model inputs. Item-local HP/DEF rows are not additional changes to already-saved values. The [frontline diagnostic](../V41-TANK-FRONTLINE-GEAR-DIAGNOSTIC.md) has two different gear configurations with the same aggregate .40 physical resistance; it cannot isolate armor's contribution.
- At fixed context and before scale clamps, saved bearer `76058=.40` multiplies the current fitted physical term by `.6^0.059034682 = .97029374` relative to zero; energy is unchanged. Unknown damage type currently averages the two resistances, which is not an armor-specific rule. The resistance reader is enabled only with the model's fitted scaling and both side powers.
- Saved target `50153=.15` lowers modeled crit chance by `1.133 × .15` (16.995 percentage points before the zero floor). It does not change the crit multiplier. This is the current fitted reader, not evidence that the game applies the tooltip or exact source fraction directly.
- A same-slot swap changes equipment entries and the generic fitted gear-level, promotion, and red-prefix terms, but leaves HP, DEF, and effects with the original bearer. The current tier feature counts prefix `51`, not quality 6: 520200/530200 do not count. Do not repair a fitted covariate or add armor contributions to saved aggregates as part of this audit.

**Hold stat recomposition.** Require the same wearer's authoritative old/new final HP, DEF, 76058, 50153, and 50154 for one verified legal equipment change with other context held fixed, preserving omitted fields separately from zero. Confirm any deployed delta with physical, energy, and explicit crit controls before predicting. A gold-to-red conversion can change both reference ladders.

Run `node --test tests/v41-armor-gear-audit.node.mjs` from the repository root. The eight checks use only the sanitized matrix and synthetic lineups. No report, Fit, runtime edit, or release.
