# Warlog Battle Simulator - Implementation Plan

> Status: discussion draft. No production code has been written yet.
> Deployment target: Cloudflare Worker (`wrangler.toml`, `dist/server/index.js`).
> Goals: (A) win-rate and loss prediction, (C) line-up and tech recommendations.

This is the design plan. See [Operations](operations.md) for the current deployment and storage behavior and [Simulator versions](simulator.md) for implemented mechanics and measured results.

| Status | Work |
|---|---|
| Implemented | Report decoding and analysis, saved lineups, V4 skill simulation, PvP sample pool and fitter |
| In progress | [V4 calibration milestones](V4-CALIBRATION-PLAN.md) and validation across more matchups |
| Open | Full fidelity for the Gorilla and troop mechanics, and the damage a report totals for a drone that its log does not carry |

## 0. Confirmed facts

- Battle reports are server-authoritative, action-by-action logs (`LwBattleReport`, version 8 / type 8). The damage formula is not in the client and can only be approximated.
- Measured on one 183 KB report: `player[2]`, `units[14]`, `summonUnits[1]`, `detail.actions[3640]`.
- Unit types: `type=1` heroes (5v5), `type=2` (heroId 1000, no HP and no soldiers, uniquely carries `skillDamageMap`), `type=4` (heroId 1000000, has HP and soldiers, probably the Gorilla / dominator), `type=3` summoned units.
- Action fields: `order / time / phase / casterIndex / skillId / effectId / targets[] / bulletIndex / actionParamType / casterState / summonUnit`.
- **Per-hit damage numbers are in the actions.** Every `targets[]` entry is a `.protobuf.TargetHit` carrying `damage / crit / miss / shieldChange / shieldTotal / dotDamageOnce / buffChanges / attackBack`. Measured on the built-in report `1447880387786606626`: 3640 actions, 2811 of them with targets, 4412 hits in total — 1716 with `damage`, 229 with `crit`, 765 with `shieldChange / shieldTotal`, 108 with `dotDamageOnce`, 873 with `buffChanges`, 94 with `attackBack`. Hit damage sums to 186,750,011, against 171,214,550 from the 10 heroes' `stat.damage`. The per-unit aggregates (`stat.damage / injured / critNum / critDamage / physicalDamage / magicDamage / dotDamage` and friends) still exist and stay the reconciliation target.
- `src/read.js` already parses `detail.actions` and keeps every action (711–4955 per report). Nothing is skipped any more, so the old "biggest waste" is closed; what remains is turning the kept actions into the normalised timeline that the rule skeleton and the calibration consume.

## 1. Target architecture

Keep the `default.fetch` + `dist/server/index.js` deployment shape and restructure only the source:

```
src/
  schema.js              256 protobuf message definitions (standalone module)
  proto/read.js          schema-driven generic reader (keeps actions)
  report/normalize.js    LwBattleReport -> Battle model
  model/army.js          Army / Unit / Side types, validation, editability
  sim/engine.js          round and phase state machine (rule skeleton)
  sim/damage.js          calibrated damage model (coefficients + confidence)
  sim/counterfactual.js  counterfactual runs (swap heroes, change tech)
  dict/                  hero / skill / effect / science / card / soldier names and values
  i18n/                  zh / en / de
  ui/                    pages and interaction
worker/index.js          fetch: / /report /app.js /data/:id /api/sample
scripts/build.mjs        esbuild bundle -> dist/server/index.js
tests/fixtures/          6 raw .bin reports + expected JSON
docs/PLAN.md
```

The build moves from string concatenation in `assemble.mjs` to an esbuild bundle, with behaviour unchanged.

## 2. Data model

**Battle** (normalised report)

- `meta`: uuid, version, type, fightResult, totalTime, battlePointInfo
- `sides[2]`: power breakdown, soldier counts and loss detail, death and injury rates with `source_id` attribution, `progress` (science / equipId / three power values), battleCard, soldierEleven, chipTotalLevel, extraPowers
- `units[]`: index, side, unitType, heroId, level, rank, weaponLevel, maxHp, soldiers[], skills[], equips[], effects[], stat{}
- `summons[]`, `timeline.actions[]`

**Army** (editable, required by C)

- Derived from one side's units + soldiers + scienceEffects + cards + chips + soldierEleven
- Supported edits: swap hero, change level / rank / weapon, upgrade a science tab, change battle cards, change troop mix
- An edited army must still pass validation before it enters the simulator

## 3. Simulator core

### 3.0 Locked route: hybrid (rule skeleton + calibrated numbers)

The skeleton follows rules: all structural knowledge of the combat flow is induced from the action log, with no subjective assumptions. Numbers come from regression.

| Layer | Content | Source |
|---|---|---|
| Rule skeleton | phase and round structure, action order, target selection, skill timing, summon lifecycle, casualty and death rules | induced from the action log |
| Calibrated numbers | damage coefficient per skillId / effectId, attacker strength mapping, defender mitigation mapping, crit rate and crit damage, damage-to-casualty conversion, duration | regression over the sample pool, with confidence intervals |

Boundary rules:

- Priority: induced from data > data tables > explicit assumption; every assumption must be labelled as such in the UI
- Each rule records its source and sample size; when samples are thin, fall back to average behaviour and lower the confidence
- Output is always a distribution (win rate + loss interval), never a single point value
- Uncovered heroes and skills use the mean of comparable ones and are marked low confidence

### 3.1 Rule skeleton (inducible from data)

- Action order: `order` + `time` + `phase` give the full phase and initiative structure
- Target selection: distribution of `targets[]` per skill (front row first / random / AOE)
- Skill timing: release frequency and conditions per `skillId + phase`; anything that cannot be induced degrades to a fixed frequency
- Casualties and deaths: `soldierLost` and HP changes

### 3.2 Numeric layer (calibration)

- Labels: per-unit `stat.damage / injured`, physical and magic damage, `critNum`, `soldierLost`, match `fightResult`, `totalTime`
- Features: attacker attributes and effect list, defender maxHp and mitigation attributes, soldier counts and types
- Form: start with an interpretable log-linear model (damage is roughly attacker strength x skill coefficient x (1 + sum of effects) divided by defender mitigation), then fit it on the sample pool
- Randomness: crits (`critNum` / `critDamage` give crit rate and crit damage), target randomness, damage spread, all feeding a Monte Carlo run for intervals

### 3.3 Counterfactual (C)

- Input: baseline Army + a set of edits, re-simulate, then rank by delta win rate / delta losses / delta duration
- Tech advice: `progress.science[{scienceTabId, progress}]` plus `scienceEffects[{id, val}]`, ranking the marginal gain of one extra level per tech (per-level deltas need the data tables)
- **Trust boundary**: coefficients only cover heroes and skills seen in the sample pool; uncovered ones use comparable means and must be labelled low confidence in the UI, never presented as settled conclusions

## 4. Cache and sample pool

- Cache: store the .bin per report ID so the same ID does not hit the game CDN repeatedly; keep rate limiting conservative
- Sample pool: store only the parsed structured Battle, **de-identified**. De-identification covers identity fields only: drop `name` / `uid` / `allianceInfo` / `srcServerId` / `pointId`, and nothing else
- **Battle outcome data is never de-identified.** `duration` (`totalTime`), per-side troops lost (`soldierLost[].lost / injured / wounded / dead`), per-unit `stat.damage / injured / critNum / critDamage / physicalDamage / magicDamage / dotDamage`, `fightResult`, soldier counts and HP before and after, and the full `detail.actions` list are stored verbatim. They are results, not identifiers: the same line-up produces different numbers in every battle, so they cannot single anyone out, and the calibration in section 3 cannot run without them. A de-identification step that drops, masks or rounds an outcome field is a bug; the drop list is exactly the five identity fields above
- Storage depends on hosting capabilities (see 7.1). If D1 and R2 are unavailable:
  - online: in-memory LRU with a short TTL only
  - samples with those five identity fields removed, compressed and committed to `data/samples/` in the private repo
  - calibration runs locally or in CI; the artefact is a coefficient table in code, with no training online

## 5. Calibration and validation

- Backtest metrics: win/loss accuracy, per-unit damage MAPE, loss MAPE, duration error
- Sample thresholds: at least N matches per heroId and M observations per skillId; below that, fall back to hero-level or global coefficients through hierarchical shrinkage
- Version gate: alert and re-run calibration when the schema version or the data table version changes

## 6. Milestones

| Phase | Content | Acceptance |
|---|---|---|
| P0 | Node 20+, modularisation, esbuild, vitest, 6 fixtures | existing site behaviour unchanged, tests green |
| P1 | full parsing (keep actions) + Battle and Army models | 6 reports export to JSON, actions intact, covered by unit tests |
| P2 | data dictionary (names and values) | hero / skill / effect / science / card / soldier readable |
| P3 | calibrated model + backtest | every win/loss correct, per-unit damage MAPE within threshold (suggested below 25 percent) |
| P4 | simulator UI (A) | import both sides, get win rate, loss interval, duration |
| P5 | counterfactual advice (C) | reproducible delta ranking for covered heroes, with confidence labels |
| P6 | sample pool and continuous calibration | imports contribute automatically, version changes alert |

## 7. Open questions and risks

1. **Hosting capabilities**: the Worker binds one KV namespace (`WARLOG_KV`, used for the report-fetch pause) and talks to Postgres over PostgREST. D1 and R2 are not bound, so the sample pool lives in Postgres.
2. **Local environment**: only Node 8.11.1 and Python 3.7.3 are installed, while the repo uses `??=` and optional chaining, so Node 20+ is required first.
3. **Commit path**: the private repo has no shell git credentials. Commits go through the GitHub App tools, not `git push`.
4. **Version drift**: schema and data tables change with game updates; both the parser and the coefficients must detect versions and degrade gracefully.
5. **Privacy**: de-identification must be enforced before writing to the sample pool, not left to callers. It applies to identity fields only; battle outcome fields (duration, troops lost, per-unit damage and crit numbers, actions) are results that differ in every battle and must be kept in full.
6. **Ceiling of C**: advice quality depends entirely on sample coverage; early on it can only cover heroes that have actually been imported.
