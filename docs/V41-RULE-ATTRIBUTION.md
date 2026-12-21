# V4.1 per-rule attribution and the default-switch gate

Baseline `9c6ffa5`. This is an offline, authored-input attribution check. It changes no engine, Fit, default-engine, sealed-data or deployment state, and it is not a decision to make V4.1 the default.

## What the runner does

`scripts/attribute-v41-rules.mjs` reads one authored JSON envelope on stdin and, for each arm, compares `engineVersion` `v4` against `v4.1` on the same model, the same seed, the same cap and the same run count. It reuses the whole-battle comparison in `scripts/compare-v41-whole-battle.mjs`, so the metrics and the delta direction (V4.1 minus V4) are the same ones WL-121 established.

An arm is attributed to one rule only when all of the following hold. Otherwise the arm is reported with a reason and no delta is emitted.

| Requirement | Why it exists |
| --- | --- |
| `engineExperiment.applied` holds exactly one entry, and that entry classifies to the declared `ruleId` | A bundled admission cannot be attributed to one rule. |
| Every entry classifies to exactly one known rule id | An unknown or ambiguous entry must not be guessed into a rule. |
| `openedLuciusAirOnlyScopes` and `marshallRapidStartSides` are both empty | These two admissions never appear in `applied`, so a hidden scope would silently ride along. |
| The control pair admits nothing and its V4.1 result is deep-equal to its V4 result | The V4.1 scheduler must add nothing when no rule is admitted. |
| The pair and the control differ only inside the declared `toggle` paths | The arm and its control must be the same battle with one input flipped. |

Exit codes: `0` every arm attributed and no arm changed, `2` invalid input, `3` every arm attributed and at least one arm changed, `4` at least one arm was not attributed.

## Rules this runner can and cannot isolate

| Rule id | Isolable here |
| --- | --- |
| `fiona-tactic-recurrence`, `tesla-tactic-repeat-estimate`, `scarlett-shield-window`, `sarah-aircraft-buff-window`, `adam-team-defense-window`, `mcgregor-self-marker-window`, `dva-first-normal` | Yes, with authored pairs. |
| `lucius-team-marker-window` and `lucius-team-shield-window` | Not as separate arms: one Lucius build admits both, so the runner refuses it as a bundle. |
| `basic-star-addition` | Classified, but no shipped arm yet. |
| `murphy-barrier-window`, `kimberly-inert-trigger-suppression`, `marshall-observed-tactic-clock`, `dva-clock-candidate`, `mcgregor-clock-candidate` | No. Each needs opened original reports, a saved-opening assumption or the built-in demo pair. This runner supplies none of them, and an arm that admits one is refused as `requires-opened-context`. |

## What the shipped arms show

The six shipped arms are synthetic single-hero pairs against one plain opponent. They are attribution fixtures, not matchups, and they say nothing about accuracy.

- `fiona-tactic-recurrence` and `dva-first-normal` moved the whole battle: the V4.1 arm is shorter, and the DVA arm's first action moves later.
- `scarlett-shield-window`, `sarah-aircraft-buff-window`, `adam-team-defense-window` and `mcgregor-self-marker-window` changed no compared metric at all on these pairs. A rule that is admitted is not automatically a rule that changes a whole battle, and an admitted rule with a zero delta here is not evidence that the rule is inert in real play.
- Opening HP is not compared; the runner reads no HP series from either arm.

## What must be true before V4.1 becomes the default

This list records conditions, not a verdict. None of them is satisfied by this document.

1. Every rule that is to ship has an attributed arm whose delta has been read against a real, already-authorized comparison, not only against a synthetic pair.
2. The rules that cannot be isolated offline today — the opened-context admissions above — either gain an isolable arm or are explicitly accepted as un-attributed in the release note.
3. The Lucius marker and shield windows are either separated into two arms or shipped and described as one bundle.
4. The whole-battle comparison has been run over tracked reports with fixed seeds, and the per-rule deltas reconcile with the bundle delta.
5. The open evidence items stay open until they are closed: WL-127 has not established whether the game already includes individual or stacked Specialist in reported opening stats, so no Specialist arithmetic may be inferred from this runner.
6. A reviewer other than the author has passed the exact artifact.

## What stays unchanged

Default V4 stays the default. Production Fit, the default model, sealed and blind-test data, and every deployment step are untouched. The runner writes no file, imports no `fs`, and opens no report.

## Reproduction

```sh
node --test tests/v41-rule-attribution.node.mjs
node scripts/attribute-v41-rules.mjs --stdin < envelope.json
```

The first command is the focused test. The second prints one JSON object and exits `3` for the shipped envelope, because two arms change.