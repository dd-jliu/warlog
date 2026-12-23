# DVA Overdrive: opening cast versus damage arrival (V4.1 Alpha)

Overdrive was already simulated. This change corrects **when the cast is counted**, not how much damage it deals. For a qualifying duel, V4.1 counts DVA's single cast at battle start against the two regular front hero positions. Its existing payment still occurs at its fitted time, **1,144 ms**, if the existing *simulator* reaches and pays that event. A launch is not a hit. For example, when DVA dies between declaration and impact, this Alpha correction retains one cast without inventing posthumous damage.

## Why separate those events?

| Evidence | What it establishes | What it does not establish |
| --- | --- | --- |
| Current player-provided exclusive-weapon preview, **[Tactics Boost] Overdrive** | At battle start DVA casts Steel Barrage against two front units; tooltip 718.17% ATK as energy damage. | A frame-accurate impact, damage on an already defeated unit, rear fallback, or a multiplier for the fitted model. |
| Version 1.0.328: `lw_hero_skill` family 501770–501775 and `lw_hero_skill_effect_pvp` | Same combat fields across the six internal rows; opening pre-CD zero; bullet coefficient 1.941 × 3.7 = 7.1817. Exact EW30 row 501775 is in scope. | Five different player-visible star effects or another independently timed cast. |
| Existing fitted [skill model](../src/skillmodel.js) for 501775 | One scheduled event at 1,144 ms; unchanged native median 1.9876. Of 48 casts, 43 declared three slots; front slots one/two appear 47/48 times and Gorilla 43. | Declaration (`P1`) weights are not numbers of successful damage payments. Do not multiply 1.9876 by 7.1817. |
| Archived Findings §81, referenced by the [aircraft audit](V41-AIRCRAFT-ALL-SKILL-TARGETS.md); archived audit receipt SHA-256 `729e44cae3d93d66d186c3cfa1cd13f3e1f67eeb301af234d0246fc8c3a9b4eb` | In 38 ordered same-key declaration/impact packets the concrete target records include 75 regular enemies and 33 Gorilla occurrences. | The counter distinguishes actor type, not regular slot or positive HP debit. Do not equate its 108 target records with 108 damaging hits. |
| Two separate archived focal fights, Findings §32.2 and the [active-recipient audit](V41-DVA-STETMANN-ACTIVE-TARGETS.md) | Both opposing front heroes and Gorilla were hit in each; impact offsets 945 and 918 ms. | A guaranteed Gorilla hit, an independently timed issue at zero, or rear fallback. |

The archive SHA-256 is `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`. No historical raw battle was opened for this change. The declaration at model time zero is a **tooltip/source estimate**, not a new measured battle timestamp. Other earlier observations have different arrival times; 1,144 ms remains a model parameter, not a game constant.

## Admission and output

- The original ordinary-v8 human-versus-human report, selected side, five-star DVA at EW30, exact legal carries, and the two regular front positions must be corroborated. The two simulator players may originate from different authenticated input reports and their original attack/defend side may differ from simulator output A/B.
- At EW30 the [pinned family census](GOLD17-EW-CARRY-CENSUS.md) gives seven families. The positive estimate requires all four core carries in slots 1–4 and the three additions in distinct, present slots 5–7. Actual record order and the three additions' relative order are immaterial; this is a bounded intake, not proof of a universal wire slot mapping. Duplicate **families**, missing slots and unrecognized layouts keep prior behavior.
- Core attack, tactic and passive may be at levels 1–40 at EW30; Super Sensing is level one. For the two non-specialist additions (501745 and 501775), this correction accepts levels 1–30 only, the pinned per-row maximum. It makes no claim that higher levels cannot occur in the game. The level-one Aircraft Specialist may be exact 501780 (archived carry) or 501785 (five-star source row), not both. No level is inferred from weapon level, hero stars or a missing wire field.
- Both displayed originals and separately opened inputs must agree on their battle participant kind and on original source sides. The opening unit projections for the caster and both front positions are compared in memory. Positive opening HP requires the explicit pre-battle HP field: max HP, post-battle HP and outcome are not substitutes.
- V4 remains unchanged. In a qualifying Alpha run the cast moves from the impact bucket to the opening bucket. Regular damage, crits, RNG, shield, Gorilla hits and winners remain unchanged. The optional first retained trace separates `openingCasts[].castAtMs` and `nominalImpactMs` from an actual simulator payment event at `trace[].t`. No extra simulated hit is generated for either hero or Gorilla.
- The ordinary UI explains the distinction in English, Chinese and German. Missing inputs retain stock behavior, as do fights with uncertain front availability or an unsupported schedule. This is not a new scheduled hero skill, an implementation of Storm Surge, or a conclusion about rear-slot fallback.

## Reproduce locally

Node 24.24.0: `node --test tests/sim41-dva-overdrive-opening.node.mjs` and `node tests/sim41-browser.smoke.mjs --dva-overdrive-opening`. Controls use synthetic reports, including mirrored source sides, separate originals, missing/duplicate opening HP, restored selections, actor and target death before payment, normal and enhanced reads, Gorilla present/absent, and V4 invariance. The browser test uses cached fixtures only and does not request reports from the network.
