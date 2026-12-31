# Protection recipients: Murphy and Williams, isolated from targeting and timing

**Decision: Keep these selectors unchanged.** For the synthetic equivalent of the [recorded position swap](V41-TANK-FRONTLINE-GEAR-DIAGNOSTIC.md) with Kimberly in front slot 2 and Williams in the rear, the exact modeled Murphy 500655 and Williams EW30 500775 grants **already cover Kimberly** before deaths. Their demonstrated omissions are Gorilla and regular slot 1, respectively. Filling either omission without dropping her grant did not change her incoming damage. Williams EW10 500755 is different: Kimberly can miss that grant if the incumbent draw selects Williams in the rear and Alpha discards it. These are conditional statements about exact carries. The test did not inspect the actual player's roster, replay, outcome, or served model.

## Star and exclusive-weapon controls

Source intent and exact links are in the [Tank matrix](v41-gold-targets/tanks.md). This probe adds **204 authored exact-carry/level/engine compilation and first-dispatch controls** at Warlog `22ef0f6`. The EW numbers below are fixture inputs for the corresponding variants, not inferred provenance from a skill ID. Neither engine makes a missing rank inherit a neighboring protection rule.

| Exact source family | Pinned PvP configuration | Native grants in this test |
| --- | --- | --- |
| Murphy base 500610–500615 | Allied position 5 through 500613, then position 0; mark varies by rank. | No dispatch at any rank. |
| Murphy EW10+ 500650–500655 | Same allied position change at 500654; references the corresponding base marks. | Only 500655 writes 500615, to all living regulars and no Gorilla. The regular pool does not refill when one dies. |
| Murphy passive 500620–500625; EW children 500660–500663 | Persistent frontline mitigation and separate linked Mitigation variants; neither is the 500615 timed grant. | Passive has no independent event. All four child timers are inert, with no shield grant or absorb debit. Static mitigation could already be in the opening attributes. |
| Williams base 500710–500715 (also through EW9) | Ally position 7/count 2 at 500710–500712, position 0 at 500713–500715. | Only 500715: all living regular allies, not Gorilla. No Alpha front filter. |
| Williams EW10–29 500750–500755 | Every rank links the same front ally 5007100 and separate rear-enemy 5007810 effect. | Only 500755 draws one 500710 grant. V4 writes the original selection; Alpha discards rear/self selection without another draw. Neither writes 500781. |
| Williams EW30 500770–500775 | 5007500 ally defense, 5007900 enemy vulnerability, and a distinct 5007810 rear-enemy control. | Only 500775. Rear caster: living regular slots 2–5, not 1 or Gorilla, for ally 500750. With Williams himself in slot 1 its self weight restores that slot. Enemy 500790 still reaches four regulars; no 500781 writer. |

The EW10 all-live rear-caster fixture has weights **29, 28, 35** for slots 1, 2 and rear Williams respectively, on either side. Alpha's 256 fixed seeds gave **82 front-1, 79 front-2, 95 no write**; V4 used the identical draw and wrote to rear Williams on those last 95 seeds. Both depleted fronts leave no Alpha grant, and one depleted front does not force the other to receive it. The game has not been shown to use these probabilities, omit one front, or fill both fronts. Position code 0 is not a claim that every target receives an effect.

## Same-draw protection sensitivity

Each arm uses 96 fixed seeds in each orientation, a 16-second all-surviving prefix, one exact protection tactic, and physical and energy attackers. The in-memory shadow redirects one grant attempt, leaves native pool removal unchanged, and verifies the entire cast/target/RNG tape plus the numerics and expiration of each attempt. All unrelated writes are identical. A target-only transfer is not a proof of a server rule; the case in which Alpha originally discarded a draw is explicitly a change from **zero to one** recipient, not a simultaneous two-front buff. With a dead intended recipient, and for EW10 with one front depleted, the shadow abstains. No shield, gear, counter, fit, or stat was adjusted.

| Detached intervention | Kimberly slot | Paired hit changes before a first death |
| --- | ---: | --- |
| Murphy 500655 moves one rear grant to a living Gorilla | 2 | 0 of 1,472 |
| Murphy 500655 moves Kimberly's grant to a living Gorilla | 2 | 688 of 1,472; the affected hits are **3.72% higher** |
| Williams EW10 redirects the rejected attempt to Kimberly | 2 | 300 of 1,474; the affected hits are **3.64% lower** |
| Williams EW10 redirects the same attempts to the other front | 2 | No change for Kimberly |
| Williams EW30 moves one rear grant into the missing regular slot 1 | 1 | 674 of 1,440; the affected hits are **7.53% lower** |
| Williams EW30 repeats that transfer while Kimberly is in slot 2 | 2 | 0 of 1,494 |

Amounts and windows were deliberately frozen at stock (the dictionary values at that time, historical; the fitted-clock correction of 2026-12-31 changed these fitted durations): 500615 `76051=.311/+26280 ms`, 500710 `75251=.315/+24480 ms`, or 500750 `75251=.55/+37470 ms`. The isolated incoming-hit ratios are `(1-value)^.098` when a grant is gained, or its inverse when lost. They apply to both damage types in the **engine's current generic live reader**, not evidence that the game applies Murphy's mitigation to energy. They are changes per *affected matched hit*, not total damage, actual-item percentages, survival odds, or wins. The already approved Murphy ledger includes 114 Gorilla grants and a nominal +8 s marker window; it does not identify which regular, if any, should lose a grant, or prove a shield. Those field/window corrections were not combined with this target experiment.

**Admission gate:** A split by exact owner/carry/effect/rank, caster slot and pre-application live original allies is still needed. For Murphy, join one typed ordered 5006550 cast to all its traceable 500615 applications, including a live Gorilla and a comparable absent/depleted control. For Williams EW10, count linked first/second front applications in the same cast (including rear caster and a depleted front); for EW30 look for a qualified slot-1 application with a rear caster. Keep any consuming hit or shield debit separate from application. Do not rank the two front choices, add a second grant, transfer a child shield, or change duration as part of this scope test. If the necessary era/rank/provenance is unavailable, the evidence gate stays unmet and the known attack-slot exposure can be investigated independently.

Reproduce with `node --test tests/v41-protection-recipient-shadow.node.mjs`. No raw, new or sealed replay; no Fit, deployment, or runtime path.
