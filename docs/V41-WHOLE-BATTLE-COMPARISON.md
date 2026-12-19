# Whole-battle A/B: V4 against V4.1 on one fixed input

`scripts/compare-v41-whole-battle.mjs` runs one authored pair through `engineVersion` `v4` and
`v4.1` with the same model, the same seed and the same run count, and prints each arm
separately together with the delta. It is an offline engine comparison.

## What it does

- Reads one JSON envelope from stdin. It imports no `fs` and never opens a report file. The
  input is authored JSON: the pair is the two rosters in the shape `src/sim41.js` uses, so a
  tracked sample has to be converted by the caller before it is piped in. The runner itself
  reads no tracked report.
- Requires an explicit `seed` in 1 to 4294967295. The engine reduces the seed to 32 bits and
  treats 0 as 1, so only this range makes the stated seed equal the seed the generator actually
  starts from.
- Bounds `cap` at 3600 seconds. The engine multiplies the cap by 1000 with no ceiling, so an
  unbounded cap is refused.
- Rejects anything that is not an exact envelope: unknown keys, a pair that is not two rosters,
  a run count that is not a positive safe integer at or below 1000, a missing or out-of-range
  seed, a non-positive or oversized cap, an unknown option key, an option whose value has the
  wrong type, or input above 1 MiB.
- Reports `effective`, the runs, seed and cap the engine really used, so no reader has to infer
  a default.
- Reports per arm: runs, the three win counters, the reported average seconds, per-side
  per-hero `grossDamage` and `grossTaken`, an `opening` block holding the first action time and
  the acting side, slot, hero and skill, and a separate `firstRun` block holding the action count
  and hit count of the retained first run.
- Reports `roster`, the ordered hero ids per side, so the per-hero columns can be read.
- Reports `delta`, every entry being V4.1 minus V4: win counters, seconds, per-hero gross damage
  and gross taken, the opening clock and `firstActionSame`, and the first-run totals.
- Reports `notCompared`, which currently lists `opening-hp`: this runner reads no HP series, so
  opening HP is not compared.
- Reports the V4.1 engine metadata: requested and effective version, the reason when nothing
  was applied, and the applied rule entries.
- Fails closed. An arm is evaluable only when it has a run count, win counters, a duration, at
  least one hero damage row per side, and a first-run trace carrying a clock, a hit list and an
  identified first actor. A pair with no heroes simulates nothing and is reported `incomplete`
  with a reason, never `same`.
- Exit codes: `0` both arms evaluated and identical, `2` invalid input, `3` both arms evaluated
  and different, `4` at least one arm could not be evaluated.

## What the numbers are

- `grossDamage` and `grossTaken` are the model's own gross values produced by this simulation.
  They are not game measurements and must not be read as such.
- The `opening` block describes the first action only. The `firstRun` totals describe the whole
  retained first run, not the opening.
- The reported seconds value is passed through from the engine; this runner does not re-derive it.
- Opening HP is not compared.

## What it does not establish

- An arm difference is an engine difference on one fixed input. It is not an accuracy claim,
  not a win-rate correction, and not evidence that either engine matches the game.
- A pair that carries no qualifying rule context produces `unverified-opening-provenance` or
  another stated reason, and the two arms can then be identical. That is not a validation.
- Equal arms mean the two engines agreed on this input. They do not mean the rules are
  equivalent, and a difference does not mean one arm is wrong.
- No Fit, model, default-engine, sealed-data, raw-report or deployment change follows from this
  tool. Independent whole-battle validation still needs authorized reports that were not used
  for fitting.

## Reproduce

```bash
node --test tests/v41-whole-battle-compare.node.mjs
printf '%s' '{"pair":[{"name":"A","power":1000,"heroes":[]},{"name":"B","power":1000,"heroes":[]}],"runs":1,"seed":1397}' \
  | node scripts/compare-v41-whole-battle.mjs --stdin
```

The second command exits 4: an empty roster simulates nothing, so the runner refuses to report
it as two equal arms.
