# Fixed-formula low-star batch B: Scarlett Armored Shell `502620`–`502624`

Task `WL-BATCH-B-SCARLETT-ARMOR-LOW-STAR-TABLE`, 2026-12-30, branch
`wl-batch-b-scarlett-20261230` on top of `3705756` (batch A). One family only:
Kimberly and DVA are separate single-family branches. This implements the
2026-12-29 fixed-description/formula ruling (`PROJECT_RULES.md`,
"低星技能实现策略") for the Scarlett Armored Shell base family in V4.1 only
(`!isDemo && useBuffs`). Every projection is a **skill-table estimate, not
battle-report-confirmed** (`evidence: 'skill-table-estimate'`,
`reportVerified: false`). No EW low-star family is expanded — this family has
no exclusive-weapon override at all — and no paid, auth, network or dependency
behavior is touched.

## Scope

| Family | Projected variants | Module | Not touched |
| --- | --- | --- | --- |
| Scarlett Armored Shell, ally grant branch | `502620`–`502624` (stars 0–4) | `src/sim41-scarlett-armor-low-star.js` | fitted top `502625` and its report-gated amount correction (`src/sim41-scarlett-armor-amount.js`), the Flame Barrier self table `src/sim41-scarlett-self-table.js`, the shield-window / top-self-window / active-targets modules, the ally marker group `502630`–`502634`, `src/v41-scarlett-ally-scope.js`, Fit, V4 |

Five projected variants, all tactics. `502625` remains the donor and is never a
table receipt.

## Stage A — source-audited amounts and receipts

Pinned 1.0.328 `lw_hero_skill` rows for the group `502620`, verified field by
field (`s`, `nr`, `ml`, `at 2`, `iv 90000`, `dr 1`, `pr 1`, `bf "502620"`,
`pc "10"`, `pn "1"`, `oc "1"`, and every undeclared key absent, including `cd`
and `na`):

| Row | star | `nr` | `ml` | self `pp[75251]` | ally `dp[1]` |
| --- | --- | --- | --- | --- | --- |
| `502620` | 0 | 1 | 1 | `0.1 + 0.005·L` | `0.05 + 0.0025·L` |
| `502621` | 1 | 6 | 1 | `0.2 + 0.005·L` | `0.10 + 0.0025·L` |
| `502622` | 2 | 11 | 5 | `0.3 + 0.005·L` | `0.15 + 0.0025·L` |
| `502623` | 3 | 16 | 10 | `0.4 + 0.005·L` | `0.20 + 0.0025·L` |
| `502624` | 4 | 21 | 20 | `0.5 + 0.005·L` | `0.25 + 0.0025·L` |
| `502625` | 5 | 26 | 30 | `0.6 + 0.005·L` | `0.30 + 0.0025·L` |

`dp[0]` repeats the self pair, so both branches of one cast are the same two
formulas. The rank window is `nr ≤ star < nr+5` and `skillLv ≤ ml`; the actor is
the Tank hero `50026` with `weapon` exactly `0` (no EW override exists in the
dictionary for this family, so none was fabricated).

**The self `pp[75251]` branch is never scheduled.** It is treated as a static
opening property assumed to be already included in the supplied opening totals;
that assumption is not verified from a report, and were it to hold then
scheduling the value as a second cast would double-count.
`scarlettArmorLowStarSelfAmount()` exists as a disclosed descriptor for the
receipt and the player notes only. The projected row carries
`selfWeight: 0`, `count: 1`, ally slots `{4:24, 5:6}` and writes stat `75251`
once, at the ally amount.

## Stage A2 — same-family donor template (implemented, not abstained)

Stock `loadoutOf()` compiles **nothing** for `502620`–`502624` (verified: an
empty row list), so the carried lower tactic has no native cast at all. The
projection therefore copies the compiled shape of the fitted top donor `502625`
once:

- one cast at `264 ms`, `every: Infinity` (no repeat) — the fitted top's own
  first-cast offset and once-only pattern;
- marker lifetime `99999999 ms` (the fitted sentinel value, ≈27.8 h; the
  pre-correction fit stored the raw expiry `100000263`);
- `count: 1`, `selfWeight: 0`, ally slot weights `{4:24, 5:6}`, stat `75251` at
  the star's ally amount;
- marker id = the carried skill id (`502620`…`502624`). The compact `bf` entry
  is the literal `"502620"` for **every** row of the family including the top,
  so it identifies the family, not the marker, and was not used as an id;
- `effectId = skillId·10`, as in the sibling table modules.

The donor template is re-derived from `loadoutOf()` and compared exactly before
it is copied, and the fitted model row (`skillOf(502625)`) is checked against
the reviewed shape: 30 casts / 30 casters, `intervalMs: null`, `firstCastMs:
264`, 0 hits, ally targets `{1:30}`, marker `n 30`, `removes 0`, duration
`99999999`, `on {self 0, ally 30, enemy 0, other 0}`, ally slots `{4:24, 5:6}`,
effect `75251` at `0.375`. Any drift fails closed to
`unverified-scarlett-armor-low-star-source`.

## Guards, receipts and notes

- Shared fail-closed guards (`src/sim41-low-star-guards.js`): `sourceAgrees`
  (exact compact rows, no fitted lower row, donor fit agrees),
  `lowStarActorOK({heroId:50026, army:'tank', requireAttack:false})`, exact
  `weapon === 0` (own-property read, so an inherited or string value abstains),
  `lowStarCarryRows` (known ids, distinct slots/skills, positive levels),
  `lowStarParentRow({starGroup:502620, five:502625, parentSlot:3,
  replacedGroups:[]})`, `skillLv ≤ ml`, the rank window, and an
  already-compiled check that abstains when **any** group-`502620` row —
  including the fitted top `502625` — is already present in the unit's compiled
  rows. The projected row itself has id `502620`–`502624`, so a second call on
  the same unit abstains: the module is idempotent and nothing is scheduled
  twice.
- Nothing is mutated: the donor row, its buff, its `slots` and `effects` maps
  and the `state` object are copied, and the unit is rebuilt with
  `[...unit.skills, parentSkill]`.
- Receipts: `kind 'scarlett-armor-low-star-tactic'`, basis
  `'table-projected-scarlett-armor'`, `evidence 'skill-table-estimate'`,
  `reportVerified false`, `sourceVersion '1.0.328'`, an exact `sourceNote`, and
  exact `allyAmount`, `selfAmount`, `selfStaticScheduled: false`,
  `donorSkillId`, `donorAmount`, `donorLevel`, `firstMs`, `repeats: false`,
  `durationMs`, `recipientCount`, `selfWeight`, `allySlotWeights`,
  `compactIvMs`, `markerId`, `compactBf`, `buffStat` and `effectId` fields. The
  predicate recomputes both formulas, so a tampered receipt is rejected and
  never reaches the notes.
- Trilingual (`zh`/`en`/`de`) notes state both formulas, say explicitly that the
  self value is treated as a static opening property assumed to be already
  counted in the supplied opening totals, that the assumption is not verified
  from a report, and that it is never scheduled as a second cast; they disclose
  every unmodeled branch.

## Disclosed limits (not report-confirmed)

- The real lower-star trigger and clock are unmodeled. The compact `iv` of
  `90000 ms` is declared by the source but was never resolved as a real cast
  interval (the fitted top has `intervalMs: null`), so it is **disclosed, not
  adopted**: the grant is projected once, at the donor's 264 ms offset.
- The ally slot weights `4:24` and `5:6` are learned positions of the fitted top
  donor, not adjacency proof. Adjacency, tie-breaking, depletion fallback and
  self-exclusion are unmodeled, as is stacking and the sentinel expiry of
  `99999999 ms`.
- Whether the lower rows share the top's marker shape is assumed by the donor
  template and not proven; no lower-star battle report was opened.
- The `dp[0]` self branch and the `pc/pn/oc` position-code pair are disclosed
  rather than modeled: only the ally grant `dp[1]` is projected.
- The projection abstains wherever the report-gated top correction is active, so
  the existing `502625` amount correction is never doubled.

## Wiring, output and progress copy

- `src/sim41.js`: one added loop in the single V4.1 `!isDemo && useBuffs` path,
  between the Flame Barrier projection and the Marshall base Command block.
- `src/sim41-basic-star-output.js`: `v41ScarlettArmorLowStarNotes()` export and
  the receipt predicate appended to the schedule-status additions, so the
  carried row is not listed as unscheduled.
- `src/simulator-rule-notes.js`: the note builder is rendered next to the
  Scarlett self-table row.
- `src/simulator-progress.js`: a new trilingual focus row for the family, and
  the guarded low-star census is now **120 variants (58 normals, 62 tactics)
  across fifteen heroes** (was 115 / 57 / fourteen: five tactic rows and the
  Scarlett hero are added; the module registers in `LOW_STARS` form exactly like
  the other census modules, so it is counted). The frozen gold17 audit cohort in
  the coverage scope strings stays **115 variants / 65 families** — that number
  is the measured generic audit cohort, not this census, and only the
  hero-count phrase changed (fourteen → fifteen).
  Superseded on 2026-12-30 by the integrated tree at `2ede768` (plus the
  `wl-batch-b-lowfix-20261230` lowfix commit), where the merged census is
  **130 variants (63 normals, 67 tactics) across fifteen heroes**. The
  120 / 58 / 62 / fifteen figures in this section are this branch's own
  snapshot and are kept as history.
  Superseded again on 2026-12-30 by the integrated tree at `4b8e05e`, where the
  guarded low-star census in `src/simulator-progress.js` (the authoritative
  surface) is **140 variants (68 normals, 72 tactics) across sixteen heroes**.
  The 130 / 63 / 67 / fifteen figures in the note above, and the
  `合计 120 个变体` wording quoted in the Tests mutation check below, are the
  same branch snapshot and are kept as history.
- `scripts/gold17-runtime-audit.mjs`, its counts and the `docs/v41-alpha17`
  manifest are not changed. The frozen `docs/v41-alpha17` rows for the Scarlett
  armor family are stale snapshots and were not regenerated.

## Tests

- New: `tests/v41-scarlett-armor-low-star.node.mjs` — 8 tests: pinned source
  shape and the `bf` family constant, exact formulas per star/level and
  out-of-band levels, per-tier compiled ally-only grant (both sides, one cast at
  264 ms, no repeat, no damage), the static self branch (no second `75251`
  write, no self recipient, unit otherwise identical), the guard-reason table
  (weapon/actor/carry/parent/rank/level/already-compiled, idempotency, a foreign
  group row), source and donor drift with byte-exact restore, V4 / buffs-off /
  fitted-top / other-family abstention, receipt tampering, and the trilingual
  notes through `simulationRulePresentation`.
- Updated: `tests/sim41-morrison-fiona-low-star-cross.node.mjs` (module list,
  the new armor source-shape block, and the census 120 / 62 / fifteen),
  `tests/simulator-progress.node.mjs` (exact census wording per locale and the
  scope needle).
- Focused: `node --test tests/v41-scarlett-armor-low-star.node.mjs
  tests/v41-scarlett-self-table.node.mjs
  tests/sim41-morrison-fiona-low-star-cross.node.mjs
  tests/simulator-progress.node.mjs tests/sim41-scarlett-armor-amount.node.mjs
  tests/sim41-low-star-guards.node.mjs
  tests/sim41-marshall-base-command-low-star.node.mjs
  tests/sim41-murphy-base-normal-low-star.node.mjs` → **50 tests, 50 pass, 0
  fail**.
- Full node suite after `npm run build`: `node scripts/test-node.mjs` → **1816
  tests, 1815 pass, 1 fail**. The single failure is
  `tests/gorilla-player-projection.node.mjs`,
  `Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'fake-indexeddb'` — a
  pre-existing environment gap in this worktree (its `node_modules` is a
  symlink), not a regression from this change.
- Mutation checks, each restored byte-identically (verified with `sha256sum -c`):
  1. `ALLY_GROWTH` `0.0025` → `0.003` → 6 of 8 dedicated tests fail (source
     agreement and receipt math).
  2. `SELF_WEIGHT` `0` → `1` (would schedule the static self property) → 5 of 8
     fail (donor shape verification, static-branch and idempotency tests).
  3. `isV41ScarlettArmorLowStarReceipt` removed from the
     `src/sim41-basic-star-output.js` schedule-status filter → 1 of 8 fail
     (the row is reported as carried-but-unscheduled).
  4. Census wording `合计 120 个变体` → `121` in `src/simulator-progress.js` →
     2 of 30 fail across the census and progress suites (the copy no longer
     matches the derived count).
