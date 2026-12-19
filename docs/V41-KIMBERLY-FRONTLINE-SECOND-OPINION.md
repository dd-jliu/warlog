# WL-109 second opinion: frontline Kimberly and early damage

Diagnostic only. Pinned revision `2bfd2290b31435b0ae3d78648337850ad129ecb8`.
No runtime, selector, Fit, default-model, sealed-data or push change. This
document does not unblock WL-103 and does not supersede any reviewed patch.

## The question contains two different questions

The brief asks why a 63.36M Tank lineup with frontline Kimberly underperforms
a 53.83M Air lineup, and offers target distribution, defensive
coverage/ordering, or a fitted damage term as competing explanations. The
evidence separates these cleanly, because they answer different questions:

- **The front-versus-rear difference** (Tank win share 20.55% to 93.55%) is
  *initiated* by selection: learned pooled slot weights on single-target
  normal attacks. The damage formula has no slot term, so the fitted terms
  do not choose the recipient, but they scale the changed hit mix and
  therefore shape the size of the gap. Shield coverage absorbs the same
  aggregate share in both arms, which does not exclude skill-specific
  coverage differences.
- **The absolute level** (why the Tank side sits near 20% at all while
  front) is a *fitted-term and model-structure* question, dominated by the
  counter coefficient and hero factors, plus Kimberly's unmodelled
  `500955` volley.

Ranking the three branches for the front/rear difference gives target
distribution first by a wide margin, defensive coverage/ordering last, and
the fitted damage term is excluded by construction. Ranking them for the
absolute bias reverses the order. A single-cause answer to the brief would
therefore be wrong in one direction or the other.

## Lane separation

**Verified game observation.** Nothing in this repository observes the
outcome of this matchup. `docs/V41-TANK-FRONTLINE-GEAR-DIAGNOSTIC.md:5-13`
states the two lineups are references assembled from separate saved reports,
"not a paired game-outcome observation. No raw report or winner label was
opened." `docs/V41-TANK-AIR-CALIBRATION-DIAGNOSTIC.md:25-27` states that
neither 48.83% nor 79.45% is a verified game win rate. Real-report
observations exist only for other cases: the two Kimberly `500955` openings
(`docs/V41-KIMBERLY-OPENING-PACKET-AUDIT.md:38-47`, 16 P2 rows over 6
recipients and 20 over 5) and the opening-excess case.

**Model finding.** Everything numeric below is a simulation result at this
pin.

**Hypothesis.** Any transfer of the learned weights to the real matchup class
remains an open question, as
`docs/V41-FRONT-SLOT-TARGET-ROUTING.md:28` states.

## Checks I ran independently

### 1. The detached-observer receipt reproduces byte for byte

I re-ran the author's own probe
(`run-kim-selection-2bfd229.local.mjs` with
`probe-v41-known-kim-pair-2bfd229.local.mjs`, both in the shared artifact
folder) against its pinned inputs. The output is JSON-identical to the
submitted `kim-selection-receipt-2bfd229.json` in all four arms and every
key. I did not open the pair itself; the script reads it and emits aggregates
only.

### 2. The brief's 45.16% and 2.36% are the 64-seed observer, not the 4,000-run diagnostic

Those two figures appear nowhere in tracked documentation. They are exactly
reproducible from the receipt's V4.1 arms: 2,601 of 5,760 early decisions
selected Kimberly's slot in the front arm (45.1562%) and 136 of 5,760 in the
rear arm (2.3611%). The 20.55%/93.55% win shares come from a different run
entirely (four seeds, 1,000 battles each,
`docs/V41-TANK-FRONTLINE-GEAR-DIAGNOSTIC.md:5-18`). The brief therefore
combines two experiments with different sample sizes; neither is a game
observation.

### 3. The whole front/rear difference is single-target normal selection

Decomposing the receipt's V4.1 arms by skill class, for hits landing on
Kimberly's slot inside the first 20 s:

| Measure | Kimberly front (slot 2) | Kimberly rear (slot 3) | Change |
| --- | ---: | ---: | ---: |
| Normal-attack hits | 2,601 | 136 | -94.8% |
| Non-normal hits | 583 | 647 | +11.0% |
| Normal-attack gross | 253.8M | 12.5M | -95.1% |
| Non-normal gross | 183.7M | 245.0M | +33.4% |
| Total gross | 437.5M | 257.5M | -41.1% |
| HP actually removed | 226.7M | 133.5M | -41.1% |

The multi-target tactics are position-independent by construction: DVA
`501765` and Sarah `502715` draw six without replacement with positive
weights in every slot and land 128 hits in both arms. The one tactic that
moves the other way is Schuyler `501855`, whose learned back-slot weights
give slot 3 a 92.10% inclusion
(`docs/V41-FRONT-SLOT-TARGET-ROUTING.md`); it rises from 16 to 119 hits and
from 12.3M to 94.4M gross. So the rear arm is not simply *safer*: it trades
normal-attack exposure for tactic exposure, and still nets -180M gross.

### 4. Eligibility did not change; only the weight did

In all four arms Kimberly's slot was inside the initial weighted pool in
100% of the tracked decisions (5,760 of 5,760 in both V4.1 arms), and the
chooser was never the deterministic `position-rule` path (0 occurrences).
The engine never excluded her; it drew her far less often. This separates
"target distribution" from "rule admission or eligibility" cleanly.

### 5. Aggregate absorbed shares are equal, which does not exclude skill-specific coverage

Absorbed share of gross damage on Kimberly's slot: 210.8M of 437.5M = 48.19%
in the front arm, 124.0M of 257.5M = 48.14% in the rear arm. One V4.1
front-arm skill (`501775`) is fully absorbed (34.38M gross, 34.38M absorbed,
zero net), so shields are demonstrably working.

**This equality is an aggregate and does not exclude skill-specific shield or
mitigation changes.** The two arms do not receive the same skills: normal
hits fall from 2,601 to 136 while non-normal hits rise from 583 to 647, and
`501775` does not appear in the rear arm at all. Per-skill absorption can
differ between arms and still average to the same share, so this number
cannot be read as "coverage was equivalent in kind". The tracked diagnostic
states that shield attribution by skill needs a separate event ledger, and
shield ordering is not verified against real combat. What the equality does
support is narrower: coverage does not obviously account for the swap on
aggregate gross.

### 6. No slot term in the damage formula bounds, but does not exclude, the fitted terms

`src/sim41-core.js:289` multiplies attack, ratio, rate, hero factor, spread,
crit, defence cut, counter, statics, dealt/taken state scales and the fitted
scale. None of these reads a slot, and both arms used the same pinned model.

**That does not make the fitted terms irrelevant to the gap.** A coefficient
without an explicit slot term can still interact with the changed hit mix:
the arms do not receive the same skills, and the fitted ratio, state and
counter terms are per skill and per target state. The bounded claim is that
the fitted terms cannot *select* a different recipient - only the weighted
draw at `src/sim41-core.js:253-267` does that - so they are not the origin of
the swap difference. They can still shape its magnitude through the mix, and
they set the absolute level.

### 7. New finding: position and gear edits drop different admission scopes

The brief asks whether position **or gear** changes also altered which Alpha
rules were admitted. Both halves are answered here, and they do not behave
the same way.

`scripts/v41-frontline-position-admission-probe.mjs` authors one synthetic
ordinary-PvP v8 original, then runs two separate edits against that *same*
opened original: a pure exchange of slots 2 and 3 of side 0, and a pure gear
edit that raises one item level on a side-0 hero carrying none of the gated
skills. Every other gear, skill, effect and HP field is unchanged in each
arm. The row objects move wholesale, exactly as the UI swap does
(`src/ui.js:728`). Result:

| Scope | As authored | Slot-2/3 exchange | Gear edit |
| --- | --- | --- | --- |
| `openedMurphyBarrierScopes` | 1 row (side 0, slot 1) | 0 rows | 0 rows |
| `openedLuciusAirOnlyScopes` | 2 rows (both sides) | 1 row (side 1 only) | 2 rows (unchanged) |
| `marshallRapidStartSides` | `[true, true]` | `[false, true]` | `[false, true]` |
| `openedKimberlyTriggerScopes` | 1 row (side 0, slot 2) | 1 row (side 0, slot 3) | 1 row (side 0, slot 2) |
| `openedClockCandidates` | 1 row (DVA, side 1) | unchanged | unchanged |
| all of the above, no context | empty / false | empty / false | empty / false |

A position edit and a gear edit are therefore **not interchangeable**. The
position edit drops all three position-bound scopes on the edited side,
because `exactOriginal` and `openedClockCandidates` in
`src/sim41-opened-report.js`, `originalTeam` in
`src/sim41-lucius-aircraft-scope.js` and `marshallRapidStartSides` in
`src/v41-marshall-rapid-start.js` all compare `input.heroes[i]` with
`originals[i]` at the same index. The gear edit drops Murphy and Marshall but
keeps both Lucius rows, because `originalTeam` compares ids, unit index,
weapon and skills and never reads `gear`, while the other two do compare it.
The Kimberly trigger scope is id-keyed through `sourceById` and survives both
edits, which is what its own comment claims. A diagnostic that mixes a
position change with a gear change cannot attribute a difference to either.

Two consequences:

1. **The receipt experiment cannot have changed admission at all.** Its
   observer refuses `openedReports`, `marshallOpenedReports` and
   `demoLineups` in `opts`, and the runner passes only `engineVersion` and
   `trace`. Nothing was admitted on either arm, so admission is not a
   confounder for the 45.16% to 2.36% result.
2. **A front-versus-rear or gear-edited diagnostic that passes opened
   originals is confounded only when the edited arm actually loses a
   position-bound scope.** The UI path does pass opened originals for V4.1
   (`src/ui.js:880-881`), but supplying them does not by itself guarantee
   that a swap changes admission: the masks stay equal when no matching
   opened report is available, when the report carried is unrelated or
   nonmatching, or when the qualifying rule context is unchanged on both
   arms. The tracked sentence "Alpha's other admitted changes were identical
   as a set" (`docs/V41-TANK-FRONTLINE-GEAR-DIAGNOSTIC.md:20-21`) therefore
   holds only if that 4,000-run diagnostic had no matching opened reports, or
   the same admitted conditions on both arms. The historic 4,000-run context
   is unknown: no tracked script reproduces that run, so which case applies
   cannot be settled from this repository. The claim is not disproved; it is
   unverifiable, and it should carry that condition. Any such run should be
   read through the before/after comparator, which prints both arms'
   admission before gear or position is compared.

`node --test tests/v41-frontline-position-admission.node.mjs` gives 6/6.

## Ranked diagnosis

**1. Target distribution - pooled single-target normal-selection slot weights.
High confidence for the front/rear difference.** The receipt reproduces the
tracked theoretical inclusions within sampling noise (DVA normal 42.3%
observed against 43.37% theoretical at slot 2; Sarah 81.4% against 82.97%;
Schuyler 25.8% against 25.51%), and the per-skill means in the tracked
diagnostic point the same way. The learned positional *rules* are not
admitted at all: the compile step at `src/sim4.js:232` keeps a learned target
rule only when `targetRule.accuracy >= 0.9`, and `src/sim41-core.js:249` then
requires `enemyCount === 1` with no live Gorilla split before that rule is
used instead of the weighted draw. The best learned front rules here are
.597, .862 and .931, of which only the last clears the threshold, and only
when the Gorilla is absent. The asymmetry therefore comes from pooled
weights, not from a hard positional rule. *Uncertainty:* these are pooled
declaration weights, not measured probabilities for this matchup class, and
the transfer question is open.

**2. Fitted terms and model structure - the absolute level, and the size of
the gap. Medium confidence; excluded as the origin of the difference, not as
a contributor to its magnitude.** The
tracked ablation is large: Alpha at `counter=.20` gives 48.83% Tank share,
the served `.275` gives 79.45%, and removing hero factors gives 99.28% Air
(`docs/V41-TANK-AIR-CALIBRATION-DIAGNOSTIC.md:12-43`). Separately, Kimberly's
`500955` has no per-rank damage fit and the engine pays one immediate hit per
9,090 ms dispatch while the two exposed openings show 16 and 20 packets over
6 and 5 recipients, most of them off the declared target
(`docs/V41-KIMBERLY-OPENING-PACKET-AUDIT.md`). That structural gap can bias
the absolute result in either direction and must not be assigned the whole
matchup percentage, as that document itself says. *Uncertainty:* the counter
coefficient is a calibrated parameter, not a measured game rule.

**3. Defensive coverage and ordering - not excluded by the aggregate. Low
confidence in either direction.** The absorbed share is flat across arms, but
the arms receive different skills, so skill-specific shield or mitigation
changes are not excluded by that equality. Coverage is not shown to explain
the swap, and it is not shown to be irrelevant to it either. It is not
excluded for the absolute level: the tracked protection audit records that
Williams' EW10 `500755` grant can miss Kimberly when the incumbent draw
selects rear Williams and Alpha discards it
(`docs/V41-PROTECTION-RECIPIENT-SHADOW.md:3`), and real shield order is not
verified anywhere. *Uncertainty:* shield attribution by skill needs a
separate event ledger; the receipts here cannot separate a missing grant from
a late one.

## One smallest falsifiable test

**Test.** In one already-authorized ordinary-PvP v8 report, take every
single-target normal declaration from Sarah `502705` where all five enemy
heroes are alive and the Gorilla is alive, and record the exact P1 declared
target together with the exact later P2 recipient, stratified by Sarah's own
caster slot. Compare the observed slot-2 and slot-3 inclusion against the
model's 82.97% and 3.07%.

**Why this one, and what it cannot do.** It needs no new replay, no outcome
field, no refit and no sealed data. It tests **transfer of the target
distribution** to this matchup class, and nothing more. Even a clean match
would confirm only that the pooled weights transfer; it would not confirm
the entire swap mechanism, because skill-specific coverage differences and
the fitted terms' interaction with the changed hit mix stay untested by it. It must be stratified by
Gorilla alive/absent, because the model switches Sarah's selector to a
learned deterministic caster lane when the Gorilla is absent; mixing the two
strata would manufacture agreement or disagreement on its own.

**What would change my mind.** If the observed slot-2 inclusion is
materially below the model's ~83%, or slot-3 materially above ~3%, the pooled
weights do not transfer to this matchup class, the selection explanation
loses its quantitative basis for the swap, and the residual must be sought in
coverage and in the fitted terms. If the observed inclusions match, that supports transfer of
Sarah's pooled weights to this matchup class and nothing more: it is not a
confirmation that selection drives the whole swap, because skill-specific
coverage differences and the fitted terms' interaction with the changed hit
mix remain untested by it, and the absolute level stays a separate
fitted-term question that this test cannot touch.

## Priority for the owner

**Focus is not to be changed without evidence.** Nothing in this diagnosis
authorizes moving target focus, retuning the pooled slot weights, or widening
a positional rule. A change of that kind needs evidence first - the falsifier
above, or a better one, has to come back with a result.

**The matched DVA amount check is the next separate check, not this one.** It
answers a different question: whether a like-for-like per-hit comparison of
gross, critical flag, active protection and shield debit is defensible on the
DVA `501765` opening. That reconciliation is tracked separately as WL-112,
which records that the existing sanitized receipts support one grouped amount
comparison and zero individually joinable per-recipient rows, so the check
stays open rather than resolved. This document neither borrows that result
nor pre-empts it.

## Is a narrow patch justified now

**No.** Three reasons, none of which is a close call:

1. The front/rear difference is explained by measured pooled weights.
   Retuning them against this one matchup is what the tracked diagnostic
   already forbids: "Do not tune a global front-slot multiplier or force the
   observed swap's win share into a target."
2. The new admission finding is a measurement-hygiene requirement, not a
   runtime defect. Any front-versus-rear or gear-edited comparison must either
   pass no opened originals or be read through the WL-101 comparator, which
   prints both arms' admission before comparing gear or position.
3. Kimberly's `500955` remains blocked on a model-owned launch record per
   rocket, which the tracked queue already requires.

## Provenance gaps - not to be read as zero

- The receipt's inputs (`exact.json`, `model.json`) are pinned by SHA-256 but
  live in `/tmp/warlog-exact-pair.3kaAlV/`, outside the repository. A reviewer
  without that folder cannot reproduce the receipt, and `/tmp` is volatile.
- The 4,000-run win-share diagnostic has no tracked reproduction script, so
  its opened-original condition cannot be checked.
- 45.16% and 2.36% are 64-seed observer figures; 20.55% and 93.55% are
  4,000-run figures. They are not two views of one experiment.
- No game observation of this matchup's outcome exists at this revision.
- Shield attribution by skill requires a separate event ledger.
- The eight `src/sim41-*-output.js` modules are imported by `src/ui.js` and by
  no simulator module; they are outside this diagnosis.