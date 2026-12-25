# Murphy EW30 tactic charge: offline eligibility and typed decrement diagnostics (WL-458)

**Scope: diagnostic only.** This module is under scripts/ and is not imported by the Simulator. It does not read battle files, open reports, schedule skills, grant a charge, absorb damage, adjust Fit, change a target, or consume RNG. Existing WL-382 modeled declarations and numeric mitigation are unchanged. Neither a source-only eligibility set nor a modeled hit is evidence of a game grant or consumption.

## Reproducible source facts and unresolved questions

The 1.0.328 archive SHA-256 is `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`; pinned English locale `cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d`. WL-396 re-extracted the source using the checked-in [audit](../scripts/audit-v41-murphy-tactic-source.py). See [WL-382](V41-MURPHY-TACTIC-DECLARATION.md) and [the narrower EW1–29 contract](V41-MURPHY-SINGLE-CHARGE-LEDGER.md).

| Carried supplement | Exact PvP effect | Parent | PvP trigger | Own-team selector | Charge marker |
| --- | --- | --- | --- | --- | --- |
| 500660, normal branch | 5006600 | 500640 / 500645 | 8 | pos 9, count 1 | 500640 |
| 500661, tactic branch | 5006610 | 500650 / 500655 | 6 | pos 9, count 3 | 500640 |
| 500662, EW30 normal branch | 5006620 | 500640 / 500645 | 8 | pos 0, other 2 | 500641 |
| 500663, EW30 tactic branch | 5006630 | 500650 / 500655 | 6 | pos 9, count 3 | 500641 |

Both type-20 markers share group 500640 and maximum three layers; nominal parameters are `1;0.5` and `1;0.75`. The English buff description refers to the next received auto-attack; the source does not establish a physical-only rule. These are **source** values, not payable 50% or 75% damage reductions in the fitted engine. The position-9 and count fields do not independently prove the exact game selection, ordering, who may receive a charge, or competition between same-group writers. Bullet 500610's nominal lifetime is not a charge expiry. The actual game's layer owner, stacking, removal and damage denominator remain unverified.

An approved historical summary showed a 5006630-to-500641 event at the own tactic declaration (9,090 ms) and a separate numerical 500615/76051 grant at 9,354 ms. It did not recover an authenticated full set of three recipients or a packet-linked decrement. Numeric protection is not charge delivery; a fixed 264-ms offset is not proved.

## Three explicit offline contracts

Import `sourceEligibility`, `classifyTacticCharge` or `diagnoseRetainedMurphyCharge` from `scripts/classify-murphy-tactic-charge.mjs`. There is deliberately no command that reads arbitrary raw files and no production data adapter.

1. `sourceEligibility({kind:'constructed-source-estimate', owner, weapon:30, rank:26, parent:500655, child:500663, childLevel:1, living, support:'none', ownerCount:1})`: exactly three unique same-side original regular living slots (including the unique Murphy owner), no competing targetable support. The returned unordered candidate IDs are conditional on source assumptions: caster eligible, all three eligible, position/count semantics. A group of 1/2/4/5, unknown support, duplicate identity, or mismatching stage abstains. No actual grant/recipient ordering is inferred.
2. `classifyTacticCharge(slice)`: accepts only explicit `warlog/murphy-tactic-charge-fixture-v1` with `evidence:'constructed-fixture'`, pinned build, ordinary PvP mode 8, complete attested order, original role identities/carries, empty shared group, no competing writer, no unknown pending packet, no support ambiguity. It admits one correct own parent, three distinct explicitly linked child applications, each 0 → 1, three unique explicit hostile direct physical noncritical single-packet impacts (exact approved initial comparison IDs 500605/500645/501405 at Lv30, legal attacker EW stage), separately typed **1 → 0** decrements linked to exact owner/grant/impact/packet, and context fingerprint fields. Different identity at the same slot/caster, same-clock order ambiguity, mixed writer, extra stack, missing packet or decrement, absorbed/zero/critical/multi-packet hit, unrelated impact, duplicate or incomplete ledger all abstain. These are constructed observations, not report-derived assertions; the comparison stratum intentionally excludes other kinds of incoming attacks without concluding that the game does.
3. `diagnoseRetainedMurphyCharge({kind:'warlog/murphy-tactic-retained-model-trace-v1', players, result})`: only call manually on an already available, authorized **modeled** V4.1 result with `trace:true` and its same selected opening players. This checks exact carried scope/side/slot against structural WL-382 receipt and same-time adjacent own modeled parent/child declaration with identical HP snapshots and no direct hits. It does not re-authenticate an original report. Only the retained first simulation trace is used, never a batch aggregate. For each declaration, show source-only eligible slots if exactly three regular holders remain, inventory of possible competing carried writers, count of prior modeled writer events, and same-side writer events until the next own declaration or trace end. Within that observation window, identify narrowly scoped positive modeled hostile auto candidates against these potential holders, with matching attacker slot/hero/carry/stage, noncritical single modeled hit, previously living target and zero modeled HP-shield absorption. Model hits are **not observed game packets**. The next declaration is a convenient viewing boundary, **not** an assumed charge expiration. Missing roster, ambiguous source, support, or trace metadata fails closed; multiple living regular candidates abstain from recipient inference. A known untargetable drone does not count as a holder. Both selected sides and both HP rows must be dense and match the model's compiled layout: a drone remains slot 7 even when it occupies compact HP-array index 5. A support cast must match a corresponding compiled support actor and existing skill; the current Gorilla has no cast inventory. Unbound, invented, sparse or oversized rows and negative synthetic battle clocks abstain. They cannot enter the regular Murphy writer inventory. This is modeled structural validation, not authentication of a game event or marker.

All outputs retain `actualGrant:false`, `consumption:false`, `damageChanged:false`, `fitChanged:false`, `reportVerified:false`; these mean **no such real-world claim**, not proof that no game grant occurred. The synthetic accepted contract may report `explicitSyntheticDecrements:3` and its three matched observation IDs, not real decrements. Retained windows keep `actualLayerState` and `actualLayerOwner` unresolved, even if no competing modeled dispatch occurred. A candidate normal is neither the next actual auto packet nor proof it consumes a charge.

## Validation and next evidence gate

Use Node v24.24.0:
```sh
export PATH="$HOME/.local/node24/bin:$PATH"
/Users/jianpingliu/.local/node24/bin/node --test tests/classify-murphy-tactic-charge.node.mjs
```

All examples are generated in memory; no live, new or sealed real reports. The adapter is tested against real simulator executions of generated ordinary PvP input, comparing output before/after diagnosis and rerunning fixed-seed V4 and V4.1. Source and core hash stay unchanged. No hidden tracing workload during ordinary gameplay.

Actual runtime addition remains blocked: complete independently typed game deliveries, exact original owner and recipient/packet identity, isolated shared-group start and layer changes, and a first hostile auto impact with explicit same-owner decrement. Resolve overlap, packet/order and fitting reference before numeric absorption. In particular do not multiply modeled damage by 0.25 merely because the source names 75% mitigation.
