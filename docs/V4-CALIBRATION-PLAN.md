# V4 calibration milestones

**Status:** Planned; no calibration changes have been made under this checklist.

Keep the V4 cast timeline and calibrate the hit layer at the narrowest level supported by evidence. Do not change global damage multipliers, rebuild the timeline, or assume missing skill coefficients from game tables. Any new parameter needs documented provenance, a fallback, and out-of-sample evidence.

## Evidence and baselines

| Observation | Result | How to use it |
|---|---|---|
| Earlier crit-cut check, Account A vs. Account C | A won 0/60; mean 27.3 s | Historical snapshot, not the current regression gate. See [FINDINGS §26.14](FINDINGS.md#2614-the-crit-chance-is-a-cut-not-a-share). |
| Later state-calibrated comparison, same matchup | A won 0/400; mean 38.7 s against 64.5 s in the report, which A won. Paired damage ratios were 1.185 (A) and 1.424 (C). | Candidate baseline to reproduce, not a result to compare directly with 0/60. Confirm exact engine, model, fixture construction, seed, and options first. |
| Pool-level state calibration | Predicted/logged damage moved from 1.149× to 0.987×. | Shows that the approach can move the aggregate in the right direction; not evidence that the matchup or every skill is calibrated. |

[FINDINGS §26.13](FINDINGS.md#2613-the-second-fight-cast-by-cast-and-hit-by-hit) records **older** cast/hit measurements. Do not combine its original skill ratios with §26.14 or the later comparison as if all came from one engine snapshot. The handoff identifies `d8c919e` as a source checkpoint; do not infer that it, its built-in model, or any production fit implicitly reproduces the later run.

## Milestone checklist

| Priority / status | Work and evidence to record | Pass / stop rule |
|---|---|---|
| P0 · Pending: freeze the replay | Record engine SHA, model ID and parameter/data hash (including built-in vs. fitted, cap, and flags), replay script SHA, fixture IDs/checksums and lineup normalization, ordered seeds, run count, and report duration/outcome. Freeze a calibration set, a separate held-out set, and the two other handoff matchups as regression controls. Deduplicate refetched or overlapping reports by replay ID and group related replays when splitting; do not tune on the final holdout. Use identical seeds per before/after pair and report sample sizes and dispersion. | Proceed only when the comparison is reproducible and exclusions are recorded. If historical runs cannot be reproduced, keep them labeled historical and establish a new, repeatable baseline instead. |
| P1 · Pending: count hits before changing damage | Start with `501655`, `502715`, and `501765`. Anchor cast counts on action IDs with phase 1; align the subsequent logged effects to their casts. For each cast, count separately: declared targets, distinct targets receiving positive damage, and all positive-damage hit events (including repeated hits on one target). Show zero-hit casts, repeated hits, available/live target count and unmatched casts separately. Compare the same metrics for the simulator. | Require a documented, mechanically defensible rule that reduces count error on independent replays without degrading the control matchups. If linkage or sample size is insufficient, keep the current rule and flag the gap; do not hardcode a matchup mean. |
| P2 · Pending: localize crit residuals | Compare crits/eligible hits by caster, target state, and skill. Start with Gorilla, `150013`, and `50009`; distinguish unit-level and skill-level effects. Try pooled fallback with shrinkage for sparse groups, then test on frozen held-out reports. | Ship a group-specific adjustment only if it improves held-out calibration and does not consistently worsen control matchups. Otherwise use the pooled baseline. |
| P3 · Pending: attribute Account C's remaining damage | After P1/P2, check `501855`, `502145`, `501905`, `502705`, `501955`, and `501775`. With counts and seeds controlled, isolate per-hit magnitude and live dealt/taken state effects; use diagnostic toggles for attribution, not production fixes. Preserve a reusable per-cast/per-hit residual export (see below). | Change a state factor only if paired evidence explains the error and improvement repeats on held-out reports. Keep unexplained residuals explicit; do not bury them in a global factor. |
| P4 · Pending: decide whether to test forward fitting | After P1–P3, repeat the frozen comparisons. If paired-hit overprediction remains above 1.20× and simulated duration is still at least 40% shorter than the report (sim/log ≤ 0.60), across the fixed seeds and independently reproduced replays, compare the present ratio model with a narrowly scoped forward-fit prototype that applies state once. Keep the existing timeline in both arms. | Do not replace the hit layer on the strength of one 0% result. Proceed only if the residual thresholds replicate and the prototype beats the existing approach on held-out hit metrics without regressing duration, outcomes, or controls. Otherwise keep V4 and document the limiting evidence. |

## Keep three scorecards separate

1. **Hit calibration:** Treat the observable action log as the primary target for per-cast hit counts, per-hit damage and crits. Publish anonymized rows keyed by fixture, side, caster/skill, cast ordinal or phase-1 ID, and seed. Include matched/unmatched events, declared/damaging target counts, repeated hits, observed and simulated hit magnitude, crit rates and model/state contributions. Summarize by skill and unit with coverage; preserve both signs of error.
2. **Report reconciliation:** Track `unit.stat.damage` and action-log sums side by side, with coverage and gaps for support units (especially drones). Until the accounting difference is understood, do not use aggregate damage to fill unobserved hits or force the two totals to agree.
3. **Outcome validation:** Independently track win/draw counts and durations across seeds, plus observed outcome and duration for each held-out report. A recorded win is one realization, not a measured win probability; neither the screenshot's 15% nor behavior from one report is a tuning target.

Update this checklist at each milestone with its status, date, exact SHA/model, anonymized evidence location and gate decision. Record negative results and failed controls as well as improvements.
