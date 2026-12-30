# Fixed-formula low-star batch A: Murphy base Cannon Fire and four de-gated support families

Task `WL-LOWSTAR-BATCH-A-20261230`, 2026-12-30, on top of `1cad678`. This
implements the 2026-12-29 fixed-description/formula ruling
(`PROJECT_RULES.md`, "低星技能实现策略") for five base low-star families in V4.1
only (`!isDemo && useBuffs`). Every projection is a **skill-table estimate, not
battle-report-confirmed**. No EW low-star family is expanded, and no paid,
auth, dependency or network behavior is touched.

## Scope

| Family | Projected variants | Module | Not touched |
| --- | --- | --- | --- |
| Murphy base Cannon Fire | `500600`–`500604` (stars 0–4) | `src/sim41-murphy-base-normal-low-star.js` | fitted EW donor `500645`, EW `500640`–`500645`, top `500605` (no fitted model) |
| Williams base Iron Will | `500710`–`500712` (stars 0–2) | `src/sim41-williams-base-iron-will-front-low-star.js` | `500713`/`500714` module, fitted `500715`, EW `500750`/`500770` |
| Marshall base Command Strategy | `500810`–`500814` (stars 0–4) | `src/sim41-marshall-base-command-low-star.js` | fitted `500815`, EW `500850` |
| Murphy base Barrier | `500610`–`500614` (stars 0–4) | `src/sim41-murphy-base-barrier-low-star.js` | five-star `500615` (keeps its report-gated path), EW `500650` |
| Scarlett Flame Barrier, self branch | `502610`–`502614` (stars 0–4) | `src/sim41-scarlett-self-table.js` | fitted `502615`, shield-window and shadow modules, ally marker and shield |

23 projected variants. `500713`/`500714`, `500715`, `500815`, `500645`,
`500640`–`500645`, the Scarlett top/shield/shadow modules and every legacy EW
module are unchanged.

## What changed in gating

- The report / peer / opening-proof / tactic-speed gates of the earlier
  estimates (`sim41-williams-low-iron-will.js`,
  `sim41-williams-base-iron-will.js`, `sim41-marshall-low-command.js`,
  `sim41-murphy-base-barrier.js`, `sim41-scarlett-self-estimate.js`) are no
  longer wired into the V4.1 schedule. The legacy modules and their browser
  helpers stay exported and unit-tested, but they no longer schedule anything.
- The new table-only projections read the selected roster actor alone: no
  opened report, no peer, no opening wire, no awakening field, no modeled
  tactic-speed writer. An explicit opening tactic-speed writer `75750` of
  exactly +10% on the actor is used only as a deterministic clock input
  (Williams, Scarlett).
- Only the five-star base Barrier row `500615` keeps its report-gated path
  (`applyMurphyBaseTop` / `isMurphyBaseTopCarry`).
- Shared guard: `lowStarActorOK` gained `requireAttack` (default `true`). The
  four buff-only projections pass `false`, because their compiled row never
  reads attack; every other admission condition is unchanged. This keeps the
  frozen `scripts/gold17-runtime-audit.mjs` support fixtures (which carry no
  attack) counting the same 13 Alpha-only support variants.

## Fixed values per family (pinned 1.0.328 compact dictionary)

### Murphy base Cannon Fire `500600`–`500604`

Rows: `g 500600`, `at 1`, `na 1`, `iv = cd = 1600`, `rg 40`, `pr 1`, `dt 1`,
`oc "1"`, no `dp`/`bf`/`pp` or other selector/child field; top `500605`
`dr 3.7`, also without `dp`.

| Skill | Star | `nr` | `ml` | `dr` | Ratio `1.2207 × dr / 3.7` |
| --- | --- | --- | --- | --- | --- |
| 500600 | 0 | 1 | 1 | 1 | 0.3299189189 |
| 500601 | 1 | 6 | 1 | 1.3 | 0.4288945946 |
| 500602 | 2 | 11 | 5 | 1.7 | 0.5608621622 |
| 500603 | 3 | 16 | 10 | 2.2 | 0.7258216216 |
| 500604 | 4 | 21 | 20 | 2.85 | 0.9402689189 |

Clock 1600 / 1600 ms, one hostile physical target, no buff, shield, child or
marker. The compiled row copies the fitted EW donor `500645` template (slots
`1:383, 2:236, 3:39, 4:31, 5:9`, Gorilla `294`, buff state, `rule: null`) and
is never mutated. Weapon `0` only: EW1 replaces `500600` with `500640`, so a
positive or unknown weapon abstains.

### Williams base Iron Will `500710`–`500712`

Stat `75251`, front slots 1 and 2, count 2, self weight 0, declared clock
10000 ms (9090 ms with an explicit +10% `75750` writer on the actor).

| Skill | Star | Rank | `ml` | Amount (bps) | Window |
| --- | --- | --- | --- | --- | --- |
| 500710 | 0 | 1–5 | 1 | 1500 + 50·L (1550) | 6000 ms |
| 500711 | 1 | 6–10 | 1 | 2500 + 50·L (2550) | 6000 ms |
| 500712 | 2 | 11–15 | 5 | 2500 + 50·L (2550–2750) | 8000 ms |

Weapon 0–9 (EW10 `500750`, EW30 `500770`).

### Marshall base Command Strategy `500810`–`500814`

Stat `75151`, all five allied slots, count 5, self weight 0, clock
12000 / 12000 ms, `attackBps = base + 15·L`.

| Skill | Star | Rank | `ml` | Base bps | Window | Crit sibling |
| --- | --- | --- | --- | --- | --- | --- |
| 500810 | 0 | 1–5 | 1 | 600 | 6000 ms | — |
| 500811 | 1 | 6–10 | 1 | 600 | 7000 ms | — |
| 500812 | 2 | 11–15 | 5 | 600 | 7000 ms | not simulated |
| 500813 | 3 | 16–20 | 10 | 900 | 7000 ms | not simulated |
| 500814 | 4 | 21–25 | 20 | 900 | 8000 ms | not simulated |

Weapon 0–9 (EW10 `500850`). Code-state safety: the projection abstains when any
already compiled skill on either side (supports included) writes the live
`75151` attack marker or the `75750` tactic-speed stat.

### Murphy base Barrier `500610`–`500614`

Stat `76051`, clock 10000 / 10000 ms,
`valueBps = (star < 2 ? 1500 : 2000) + 30·L`.

| Skill | Star | Rank | `ml` | Window | Recipients |
| --- | --- | --- | --- | --- | --- |
| 500610 | 0 | 1–5 | 1 | 5000 ms | front two (pc `"5"`) |
| 500611 | 1 | 6–10 | 1 | 6000 ms | front two |
| 500612 | 2 | 11–15 | 5 | 6000 ms | front two |
| 500613 | 3 | 16–20 | 10 | 7000 ms | front two |
| 500614 | 4 | 21–25 | 20 | 7000 ms | all five |

Weapon 0–9 (EW10 `500650`). The compiled cast is registered in the existing
cast-ownership map, so the engine applies the unchanged exact physical-skill
whitelist and the shared `(1 − value)^0.098` transform. An explicit opening
`76051` on any hero of the side vetoes the projection.

### Scarlett Flame Barrier self branch `502610`–`502614`

Stat `76050`, self only (count 1, self weight 1, no enemy or ally slot, no
hostile hit, no shield), window 9000 ms, declared clock 10000 ms (9090 ms with
an explicit +10% `75750` writer), `value = base + 0.002·L`.

| Skill | Star | Rank | `ml` | Base |
| --- | --- | --- | --- | --- |
| 502610 | 0 | 1–5 | 1 | 0.03 |
| 502611 | 1 | 6–10 | 1 | 0.06 |
| 502612 | 2 | 11–15 | 5 | 0.09 |
| 502613 | 3 | 16–20 | 10 | 0.12 |
| 502614 | 4 | 21–25 | 20 | 0.15 |

Weapon 0 (no EW override for this family). The compact `bf` entry
`"<id>|502600|<id+20>"` names the shield id `502600` and an ally marker id
offset of +20 (`502630`–`502634`); it is a **marker-id offset, not a +0.20
amount**.

## Guards, receipts and notes

- Shared fail-closed guards (`sim41-low-star-guards.js`): exact actor identity,
  known distinct carries, canonical parent slot, replacement-family collision,
  exact row shape (including absent fields), rank window, `skillLv ≤ ml`, and
  exact receipt math. Each projection also abstains when its own family, the
  replacement family or the fitted top is already compiled, so nothing is
  scheduled twice.
- Receipts: `evidence: 'skill-table-estimate'`, `reportVerified: false`,
  `sourceVersion: '1.0.328'`, an exact `sourceNote`, and exact amount, clock,
  window, recipient and ratio fields. A tampered receipt is rejected by the
  receipt predicate and never reaches the notes.
- Trilingual (`en`/`de`/`zh`) notes disclose the fixed formula, the table-only
  status, the weapon boundary and the unmodeled branches.

## Disclosed limits (not report-confirmed)

- Murphy base Cannon Fire: the recipient distribution (slot and Gorilla
  weights, buff state) is **inherited from the EW donor `500645` and was not
  validated for the base rows**; the donor target rule stays `null` (fitted
  accuracy 0.67 < 0.9); there is **no base native positive cohort**.
- Williams `500710`–`500712`: two-front recipients and the amount are source
  declared; the 9090 ms clock is a deterministic projection of an explicit
  +10% writer, not a measurement for these ranks.
- Marshall `500810`–`500814`: the +10% crit-rate sibling of stars 2–4 has no
  live consumer and is not simulated (`critRateNotSimulated`).
- Murphy base Barrier: only the existing exact physical-skill whitelist
  consumes the marker; other damage types, overlapping markers, Gorilla and
  every consumer branch outside that whitelist are not covered.
- Scarlett self branch: only the self branch is modeled; the adjacent-ally
  reduction marker and the `502600` shield are not projected and their
  recipient branches remain unmodeled.
- Buff-only projections no longer check modeled cooldown-speed writers; a
  modeled in-battle tactic-speed change is therefore not reflected in these
  clocks.

## Wiring, output and progress copy

- `src/sim41.js`: the five projections run in the single V4.1
  `!isDemo && useBuffs` path, after the legacy blocks; each one abstains on an
  already compiled family row, so no fitted `skillOf` row is overwritten.
- `src/sim41-basic-star-output.js`: the five receipt predicates are added to
  the schedule-status additions and exported note builders.
- `src/simulator-rule-notes.js`: the five note builders are rendered.
- `src/simulator-progress.js`: the guarded low-star census copy is now
  **115 variants (58 normals, 57 tactics) across fourteen heroes** (the five
  Murphy base Cannon Fire normals are added); new trilingual rows describe the
  de-gated table-only status of the four support families without a new count.
  Superseded on 2026-12-30 by the integrated tree at `4b8e05e`, where the
  guarded low-star census in `src/simulator-progress.js` (the authoritative
  surface) is **140 variants (68 normals, 72 tactics) across sixteen heroes**.
  The 115 / 58 / 57 / fourteen figures in this section are this branch's own
  snapshot and are kept as history.
- `scripts/gold17-runtime-audit.mjs`, its counts and the
  `docs/v41-alpha17` manifest are not changed. The frozen
  `docs/v41-alpha17/queue.md` and `skill-gaps.json` rows for these families are
  stale snapshots and were not regenerated.

## Tests

- New: `tests/v41-murphy-base-normal-low-star.node.mjs`,
  `tests/v41-williams-base-iron-will-front-low-star.node.mjs`,
  `tests/v41-marshall-base-command-low-star.node.mjs`,
  `tests/v41-murphy-base-barrier-low-star.node.mjs`,
  `tests/v41-scarlett-self-table.node.mjs`.
- Updated old-policy tests: `tests/v41-murphy-base-cannon-fire.node.mjs`,
  `tests/sim41-murphy-star-tiers.node.mjs`,
  `tests/sim41-williams-low-iron-will.node.mjs`,
  `tests/sim41-williams-base-iron-will.node.mjs`,
  `tests/sim41-williams-low-mode-identity.node.mjs`,
  `tests/sim41-williams-base-wire-inputs.node.mjs`,
  `tests/sim41-support-slot-unlock.node.mjs`,
  `tests/sim41-marshall-low-command.node.mjs`,
  `tests/sim41-murphy-base-barrier.node.mjs`,
  `tests/v41-scarlett-opening-evidence.node.mjs`,
  `tests/simulator-rule-notes.node.mjs`,
  `tests/sim41-morrison-fiona-low-star-cross.node.mjs`,
  `tests/simulator-progress.node.mjs`.
- The legacy report-gated modules keep their own unit-level contract tests;
  their engine-level assertions now state that the engine reads no report.

Run: `node --test tests/v41-murphy-base-normal-low-star.node.mjs
tests/v41-williams-base-iron-will-front-low-star.node.mjs
tests/v41-marshall-base-command-low-star.node.mjs
tests/v41-murphy-base-barrier-low-star.node.mjs
tests/v41-scarlett-self-table.node.mjs`.
