# V4.1 blocked base low-star families: McGregor Unyielding Heart and Adam Counter Defense

Task `WL-BLOCKED-FAMILIES-DOC-20261230`, 2026-12-30, written against
`104a932546c2a84046265eb2342d9985cc27150e` (`origin/main`). This records what is now known
about the last two unimplemented base low-star families, which previously recorded blockers
are false, and what would actually unblock what is left. **Docs-only.** No `src/`, `tests/`,
`scripts/`, `tools/` or coverage-census file is touched; no skill is scheduled.

**Evidence tags.** Every statement below carries exactly one:

- **[verified]** — re-derived in this worktree from the pinned artifacts, with the command in
  §Reproduction, or stated on the coordinator's verified list.
- **[report §n]** — taken from the research report (path in §Pointers) at the named section and
  *not* re-derived here. Re-deriving it is not implied by the tag.
- **[UNVERIFIED]** — open. Not a value, not a rule, not a basis for an implementation.
- **[recommendation]** — a judgement, not a finding.

Table claims are bound by two pinned artifacts, whose SHA-256 I recomputed here [verified]:
archive `LastWar_1.0.328_tables_lua.zip` `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`,
locale `re-locale-en.json` `cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d`.
Both match the hashes already pinned at `docs/V41-ADAM-LOW-COUNTER-DEFENSE-DIAGNOSTIC.md:7`.

## 1. Scope and status

> **Superseded on 2026-12-30.** The "not implemented [verified]" statement and the
> `source-listed-not-scheduled` / `missing` assessment below were true when this document was
> written and are kept as the historical record; they are no longer the current status. Both
> families are now implemented as guarded skill-table projections: McGregor by §2.4 (branch
> `wl-mcgregor-lowstar-20261230`) and Adam by §3.4 (branch `wl-adam-wiring-20261230`, which also
> adds the engine counter-attack). For the current status of the Adam family see §3.4; for
> McGregor see §2.4.

`docs/v41-alpha17/skill-gaps.json` `scope.roster` contains both heroes: McGregor `50013` and
Adam `50022` [verified]. Both families were, at authoring, **base low-star 0–4★**, and both
were then deliberately **not implemented** — a recorded decision, not an omission [verified at
authoring against `104a932`; superseded 2026-12-30, see the status column and §2.4/§3.4]:

| Family | Open rows | `v4.admission` | Census assessment | Status on 2026-12-30 |
|---|---|---|---|---|
| McGregor 50013, group `501310` "Unyielding Heart" | `501310`–`501313` (0–3★) | `source-listed-not-scheduled` | `needs-evidence`, "no native simulation" | implemented, §2.4 |
| Adam 50022, group `502210` "Counter Defense" | `502210`–`502214` (0–4★) | `source-listed-not-scheduled` | `missing`, "no exact schedule or write" | implemented with the engine counter-attack, §3.4 |

The four columns to the left of the last one are the record as written; the last column is the
dated current status.

Already live and untouched by this document: McGregor `501314`/`501315` (both
`v4-exact-scheduled`, writing marker `75200`) and Adam `502215` (`v4-exact-scheduled`)
[verified]. The McGregor rows `501310`/`501313` are absent from `src/dict/skillmodel.js`
[verified].

**Current status (2026-12-30).** Adam `502210`–`502214` are scheduled by the V4.1 table
projection and arm an engine counter-attack (§3.4); McGregor `501310`–`501314` are scheduled by
§2.4. The rows "already live" above are unchanged.

## 2. McGregor 50013, group `501310` "Unyielding Heart", rows 501310–501313

### 2.1 What is known

**The tactic is a two-branch enemy control cast, and each branch is a separate marker**
[verified]. `lw_hero_skill_B[501310]` carries `buff "501310|501320"` and
`pvp_buff_ID "501310|501320"`; `lw_hero_skill_effect_pvp[5013100]` the same pair per clause.

- **Branch 1, marker `50131x`** — `type 1`, `sub_type 0`, `is_debuff "1"`, `additive_type 1`,
  `max_level 1`, own-number group, and `para = "75200;<base>;0.0015"` [verified]. Stat **75200
  is a reduction of the bearer's Attack**: the locale says so twice — `["1501310"]` =
  `"Prioritizes taunting 2 front enemies, reducing their attack by {0} for 8s (Cooldown: 10s)."`
  and the independent second user `["1401210"]` (marker `lw_buff[401210].para =
  "75200;0.05;0"`) [verified for `1501310`; second user report §A-1]. The stat dictionary itself
  is silent: `lw_effect_number[75200]` has no `name`/`desc` [report §A-1], and the repo's
  compiled entry is `{"name":"","type":1,"seq":0}` [verified].
- **Branch 2, marker `50132x`** — `type 7`, `sub_type 0`, **no `para` field at all**, and
  `obtain_dialog_effect "buff_effect_name_taut"` → `"TAUNT!"` [verified]. `hero_buff_taunt` =
  `"<color=#FFC83F>Taunt</color>: Taunted units will prioritize auto-attacking McGregor."`
  [verified]. **The empty effects map in the compiled row is by design, not a gap**:
  `lw_buff[501320]` carries no numeric para, so there is nothing for a reader to compile.

Per-star fixed values, all read from `lw_buff` / `lw_hero_skill_effect_pvp` in the pinned
archive [verified]:

| Star | Skill row | 75200 `para` base | Slope | Marker `50131x` duration | Taunt `50132x` duration | Width (`pvp_pos_num`) |
|---|---|---|---|---|---|---|
| 0 | 501310 | 0.06 | 0.0015 | 6 000 ms (vExt 12 = `[6000,0]`) | 8 000 ms (vExt 14 = `[8000,0]`) | `2\|2` |
| 1 | 501311 | 0.08 | 0.0015 | 6 000 ms | 8 000 ms | `2\|2` |
| 2 | 501312 | 0.08 | 0.0015 | 6 000 ms | 8 000 ms | `3\|3` |
| 3 | 501313 | 0.10 | 0.0015 | 6 000 ms | 8 000 ms | `3\|3` |
| 4 | 501314 | 0.10 | 0.0015 | 6 000 ms | 8 000 ms | `4\|4` |
| 5 | 501315 | 0.12 | 0.0015 | 6 000 ms | 8 000 ms | `4\|4` |

Both durations are flat (`vExt[…][2] = 0`), so the description's "for 8s" is the **taunt**, not
the attack reduction [verified]. Widths 2, 2, 3, 3, 4, 4 match
`docs/v41-gold-targets/missiles.md:16` [verified]. Cadence: `pre_cd = attack_interval =
"10000"`, `actionType 2`, `pvp_cast_count 1`, and **no damage branch** —
`pvp_damage_type 0`, `pvp_bullet 0`, `pvp_bullet_critical 0` [verified]. A carried base row
implies weapon 0–9: `docs/GOLD17-EW-CARRY-CENSUS.md:18` lists `501310→501350` under EW10
[verified].

**Fitted cross-check.** The repo's own `src/dict/skillmodel.js` reproduces the ladder exactly,
which is why the formula is not an inference [verified]:

- `skillModel["501314"].buffs["501314"].effects["75200"] = {n:4, value:0.1015}` = `0.10 + 0.0015 × 1`
- `skillModel["501315"].buffs["501315"].effects["75200"] = {n:17, value:0.165}` = `0.12 + 0.0015 × 30`

Zero residual at an integer skill level in both cases; the star ladder is separately
corroborated by the enhancement strings `1000016` "Additional 2% Boost to Attack Reduction" and
`1000017` "Fire attraction target +1" [verified for the strings; their binding to stars 1/3/5 and
2/4 is report §A-5].

**Disclosed fitted-vs-table divergence** [report §A.2] — *not re-derived here; it was the
pre-correction fit, and the 2026-12-31 fitted-clock correction re-fit these durations to the
table's 6 000 / 8 000 ms; any future projection must still disclose the historical divergence*:
the fitted 5★ marker durations were 16 082 ms (`501315`) and
17 853 ms (`501325`) against the table's 6 000 / 8 000, and the compiled 5★ recipient width is a
weighted 3 targets, not the source width 4. `missiles.md:16` records the width part: "501314/15
write a weighted enemy attack marker on three targets, not a behavioral target lock or the source
width four" [verified].

### 2.2 What is missing

1. **No engine reader for 75200** [verified]. `src/buffmodel.js:21` `DEALT_EFFECTS =
   {75950,75952,75150,75151}` and `:23` `TAKEN_EFFECTS = {76050,76051,76052,75251}`; live
   `isBuffEffect(75200) === false`, `isBuffEffect(76050) === true`. `75200` appears in no
   `src/`, `tests/`, `scripts/` or `tools/` file outside the two generated dicts [verified].
   Making it act needs three things no available source supplies — a negative-sign dealt set
   (`DEALT_EFFECTS` is documented as effects that *raise* the bearer's damage and `each`
   hard-codes `1 + v`), an Attack-share → damage-share mapping, and a state exponent fitted on
   75200-conditioned hits that no report in the pool ever measured [report §A.2].
2. **No engine model of the taunt** [verified]. `grep` for taunt / counterattack / reactive
   rules returns nothing in `src/targetrules.js`, `src/sim41-core.js` or `src/sim4.js`;
   `tests/sim41-mcgregor-base-taunt-window.node.mjs:1-6` states the fixture "establishes no real
   taunt, target count, timing, same-clock priority, fallback, or hard lock", and its `:97`
   `assert.deepEqual(bare, stock)` shows an arm with an **empty** effects map is bit-identical to
   the arm carrying 75200. Even the observed EW taunt is not a hard lock: 30 of 34 strictly
   scoped ordinary releases, 4 still choosing rear (`docs/V41-SUPPORT-AND-TAUNT-TARGETING.md:9`).
3. **A shape-only projection is not result-neutral** [verified]. The grant loop draws
   `rand()` once per recipient per buff at `src/sim41-core.js:451`, and
   `tests/v41-adam-low-counter-defense-diagnostic.node.mjs:115-128` proves in-repo that an
   apparently inert extra 10 000 ms clock with `buffs: []` and `ratio: 0` changes unrelated later
   hits (`assert.notDeepEqual` on the post-10 000 ms trace). A projected 501310 cast at width 2
   with two buffs would draw up to four extra values, perturbing every existing report that
   contains a McGregor base tactic while adding no semantics.
4. **[UNVERIFIED]** the `pvp_pos_condition` code→predicate mapping (9, 10) and
   `pvp_buff_condition` (the base rows carry `"5"` in `lw_hero_skill_effect_pvp` and `"0"` in
   `lw_hero_skill_B` — an internal archive disagreement I reproduced for both sides [verified];
   the meaning of either value is open) [report §D.1.1, §D.1.6]. `max_level = 1` alongside a
   per-level `para` slope: the level-scaled reading is confirmed by the fitted values above, but
   what `max_level` counts is not established [report §D.1.2]. The fitted 5★ `perCast` asymmetry
   (4 on `501315`, 3 on `501325`, both reproducible from `src/dict/skillmodel.js` [verified]) has
   no established cause [report §D.1.4].

### 2.3 Recommendation

> **Superseded on 2026-12-30 by §2.4.** The family is now implemented as a guarded skill-table
> projection with an engine reader for 75200. The paragraph below is kept as the historical
> record of why it was not implemented before; it is no longer the current guidance.

**Do not implement** [recommendation]. Not because fixed values are missing — every number,
duration, width, ladder and cadence is in the pinned archive and locale [verified] — but because
both branches lack an engine reader, the only non-semantic deliverable is provably not
result-neutral, and `501314`/`501315` already write the marker today, so a later correct 75200
model is a global recalibration rather than a local addition [report §A.5, recommendation].
Per the 2026-12-29 ruling recorded in `PROJECT_RULES.md` ("低星技能实现策略", cited the same way
by `docs/FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-A.md:5`), mechanics must not be fabricated.

### 2.4 Implemented status (2026-12-30) — supersedes §2.3

**§2.3's "Do not implement" recommendation no longer stands for the McGregor family.** It was
written when 75200 had no engine reader and is kept above as the historical record. The family
is now implemented as a guarded skill-table projection, on branch
`wl-mcgregor-lowstar-20261230`, with the reader §2.2 item 1 asked for. Nothing in §2.1 or §2.2
is changed by this subsection, and the Adam family (§3) is untouched.

**What exists.**

- `src/sim41-mcgregor-unyielding-low-star.js` projects rows `501310`–`501314` (0–4★) inside the
  single `if (!isDemo && useBuffs)` block of `src/sim41.js`, with the output and rule-note wiring
  in `src/sim41-basic-star-output.js` and `src/simulator-rule-notes.js`.
- `src/sim41-core.js:396-398` is the sole reader for stat 75200: it reads the **caster's own**
  live effects for 75200 and applies `effectiveAttack = me.attack * (1 - value)` on that hit,
  multiplying `dealtScale` separately. A unit without the marker falls through with
  `effectiveAttack === me.attack` and is bit-identical; with `useBuffs` false the reader is
  bypassed. 75200 still does not go through `stateScale`.
- `tests/sim41-mcgregor-unyielding-low-star.node.mjs` (18 tests) covers the source-row shape,
  the donor pins, the amount formula, every guard, the receipt, idempotency, the collider gate,
  the engine reader proof and the mutations. The reader proof builds a caster that carries a
  75200 marker on itself and compares it with the same caster, same seed and same lineups
  without the marker: the marked caster deals exactly `(1 - value)` times the unmarked caster's
  damage and the non-carrier side is bit-identical. The proof fails when the reader line is
  disabled on disk and passes again when the file is restored byte-identically (sha256 compared).

**The reader's law.** Damage scales as `(1 - v)^k` with `k = 1.1314 ± 0.1528` (95% CI
0.792–1.608), fitted from 147 battle reports (`WL-CALIBRATION-FIT-20261230-REPORT.md`, an
internal report held outside the repository). `k = 1` lies inside every interval, so the reader
uses exponent 1; `k = 0` and the `buffmodel` exponent 0.653 are both rejected, which is why 75200
is not routed through `stateScale`.

**Disclosed assumptions.** Every one of these is an approximation, not a verified mechanic.

1. **The position reading was derived, then contradicted by the wire.** §2.2 item 4 records the
   derived reading of `pvp_pos_condition` code 9 ("front row first, then Gorilla, then back
   row"). Over 218 five-star casts the wire shows the slots used are roughly uniform (110–170
   each; slot 5 used 158 times) and the Gorilla Overlord is a recipient in 81 of 218; recipients
   per cast are `{1: 12, 2: 12, 3: 15, 4: 179}`. The single four-star cast marked enemy slots
   1, 2 and 5 and the Gorilla. The projection therefore uses near-uniform weights
   `1:1, 2:1, 3:1, 4:1, 5:1` over hero slots 1–5 with `count` from the source `pvp_pos_num`
   (2/2/3/3/4), not the strict derived order.
2. **The engine cannot reach supports.** `src/sim41-core.js:95` computes
   `n = Math.max(base[0].length, base[1].length)` and the recipient pool is
   `Array.from({ length: n }, (_, k) => k)`, i.e. hero slots only. The Gorilla Overlord,
   summons and soldiers are outside the drawable range, so **the projection never reaches the
   Gorilla** even though the wire shows it as a recipient in 81 of 218 casts. This limitation
   is recorded in the module header and in the rule notes.
3. **Timing is a mix of two clocks.** The first cast is at 9 090 ms, taken from the fitted donor
   `501315`; repeats run on the declared 10 000 ms source clock (`iv`/`cd` of the rows).
4. **The taunt is observational.** Marker `50132x` is scheduled as an empty-effects control state
   for the archive's 8 000 ms; it changes no targeting. "Taunted units will prioritize
   auto-attacking McGregor" is a priority rule and is not reproduced.
5. **The collider gate is defensive.** No stacking was ever observed (801 grants, zero overlaps,
   every span 6 000 ms, re-grants only at or after expiry, no value changes), so the projection
   models neither a sum nor a last-wins replacement. The gate enumerates compiled 75200 writers
   and abstains when another writer's reach intersects the recipients this projection can reach;
   today the only compiled writers are McGregor's own fitted rows, so it is a no-op in practice.
6. **The fitted rows are no longer inert.** `501314`, `501315` and `501355` already wrote the
   marker before this reader existed and the marker did nothing. With the reader live those
   markers act, and every expectation that moved because of it is listed with its justification
   in `WL-MCGREGOR-FINISH-20261230-REPORT.md` (an internal report held outside the repository).
   The projection abstains whenever any `g501310` row is already compiled, so it never doubles a fitted row.
7. **Fitted-vs-table durations.** Before the fitted-clock correction the fitted
   durations were 15 688–24 190 ms for 75200 and 17 853–26 190 ms for the taunt
   marker; the correction (2026-12-31) fits them to the archive's declared
   `buff_time` (6 000 ms / 8 000 ms), so the durations no longer diverge. Only
   the description's "8s" claim for 75200 remains a disclosed discrepancy.
8. **Evidence level.** Skill-table estimate, `reportVerified: false`, not independently
   cross-checked against the 1.0.328 `tables_lua` archive. The projection admits weapon 0–9
   only, because group `501310` is replaced by `501350` at EW10.

**Census.** The guarded low-star census moves from 140 to 145 variants (68 normals, 77 tactics)
across the same sixteen heroes: `501310`–`501314` are five tactics in the source (no `na`) with
`501315` as the family's donor, and hero 50013 was already counted through
`src/sim41-mcgregor-low-star.js` (`501340`–`501344`).

## 3. Adam 50022, group `502210` "Counter Defense", rows 502210–502214

### 3.1 What is known

**`dp[0]` is a per-row declared marker duration, not an amount, and it is monotone**
[verified]. The repo rows carry `dp = [[5,.06]], [[6,.06]], [[6,.06]], [[7,.06]], [[7,.06]],
[[7,.06]]` for stars 0–5 — the sequence 5, 6, 6, 7, 7, 7 is monotone non-decreasing. Each value
is `desc_para[1]` (`lw_hero_skill_B[502214].desc_para = "5,7,0.06"`; the repo drops element 0, the
constant `5` that fills `{0}` in `skill_desc_502210` = "Enters a \"Counter Defense\" state for
{0} seconds…") [verified for the row and the locale string; the drop is report §0.2], and each
equals the `buff_time[0]` of the same-numbered mitigation marker with zero residual:
`lw_buff[502220].buff_time` → vExt 112 = `[5000,60]`, `502221`/`502222` → 114 = `[6000,60]`,
`502223`/`502224`/`502225` → 115 = `[7000,60]` [verified]. No formula is needed, because no
interpolation is needed: each row declares its own value and the 0★/1★ rows are capped at
`maxLevel 1`. The repo already reads it this way — `src/sim41-adam-base-affinity.js` derives
`ADAM_BASE_WINDOW_MS = 7000 + 60*30` from `dp[0]`, with the comment "Pinned 1.0.328
`lw_buff[502225].buff_time` → `vExt[115] = [7000,60]` ms" [verified].

**The mitigation ladder** [verified], from `lw_buff`, matching the repo's `pp` and the
`nominalBps` ladder in `scripts/v41-adam-low-counter-defense-diagnostic.mjs`:

| Star | Marker | `para` | Duration ms | Type-8 counter marker | Counter `para` |
|---|---|---|---|---|---|
| 0 | 502220 | `76050;0.025;0.001` | 5000 + 60 L | 502210 | `0.7;1000` |
| 1 | 502221 | `76050;0.04;0.001` | 6000 + 60 L | 502211 | `0.7;1000` |
| 2 | 502222 | `76050;0.055;0.001` | 6000 + 60 L | 502212 | `0.85;1000` |
| 3 | 502223 | `76050;0.07;0.001` | 7000 + 60 L | 502213 | `0.85;1000` |
| 4 | 502224 | `76050;0.085;0.001` | 7000 + 60 L | 502214 | `0.85;1000` |
| 5 | 502225 | `76050;0.1;0.001` | 7000 + 60 L | 502215 | `1;1000` |

All mitigation markers are `type 1`/`sub_type 1`, `additive_type 1`, `max_level 1`, group
`502220`; `76050` **is** in `TAKEN_EFFECTS` [verified]. Fitted confirmation:
`skillModel["502215"].buffs["502225"].effects["76050"] = {n:8, value:0.11}` = `0.10 + 0.001 × 10`
[verified].

**The 4★/5★ four-clause shape, and the compact row is the stale side of it** [verified].
`src/dict/heroskills.js` / the census rows carry `bf "502214|502224|502214|502224"` and
`pn "2|2|1|1"`, which `lw_hero_skill_B[502214]` reproduces verbatim. The authoritative PvP effect
row disagrees: `lw_hero_skill_effect_pvp[5022140].pvp_buff_ID =
"502234|502224|502214|502224"` with `pvp_pos_num "3|3|1|1"`, and `5022150` is
`"502235|502225|502215|502225"` — clause 1 is the **separate type-8 ally marker** `502234`/`502235`
(`type 8`, group `502230`), not a reuse of the row's own id [verified]. Three independent
adjudications favour the PvP effect row:

1. the fitted buff-id set of `502215` is exactly `{502215, 502225, 502235}` — the compact
   `bf` would require `{502214, 502215, 502224, 502225}` [verified];
2. the 4★ enhancement string `skill_levelup_effect6` = `"Front row units also receive Counter
   Defense state."`, bound to `502214` via `level_up_desc` [verified];
3. `docs/v41-gold-targets/missiles.md:85` already records "two allied position-7 clauses
   (width 3, unrestricted/filtered)" [verified].

`docs/V41-ADAM-LOW-COUNTER-DEFENSE-DIAGNOSTIC.md:19` says the same of the compact row, and
`src/sim41-adam-base-affinity.js:31-32` pins it against drift while refusing to read its
alternate marker ids [verified]. Note the direction of that guard: the drift test
`tests/v41-adam-low-counter-defense-diagnostic.node.mjs:130-140` *rejects* the archive's true
PvP values (`bf '502234|…'`, `pn '3|3|1|1'`) as drift. It is pinning a known-stale field; it is
not evidence that the archive is wrong.

**The type-8 counter-attack mechanic has no engine mechanism** [verified]. `skill_desc_502210`
describes "Responds with a normal attack upon taking damage, up to once per second", and the
`;1000` in every counter tuple matches that per-second restriction; but no reactive rule exists
in `src/targetrules.js`, `src/sim41-core.js` or `src/sim4.js`, and
`docs/v41-gold-targets/missiles.md` records "no counterattack-damage consumer" for the Adam EW
row. The branch is *observable* — `TargetHit.attackBack` exists in the wire and
`src/report-skill-usage.js:127` and `src/report-analysis.js:116` route such hits to
`damageUncertain` rather than modelling them [verified]. What `para[0]` (0.7 / 0.85 / 1) is
measured against is **[UNVERIFIED]**: the 2★/5★ enhancement "Counterattack Damage +15%" is
consistent with a damage reading but the 2★ step is +21.4 %, not +15 % [report §B-9, §D.1.3].
Cadence and gate [verified]: `pre_cd = attack_interval = 10000`, `pvp_cast_count 0`,
`pvp_damage_type 0`, `pvp_bullet 0`, and `docs/v41-gold-targets/missiles.md:80` EW10
`502210→502250`, so a carried base row implies weapon 0–9.

### 3.2 What is missing: one blocker, precisely located

**The starting-marker inventory cannot be obtained from a battle report** [verified, and
strengthened beyond the report]. `.protobuf.LwBattleUnit` has 26 numbered fields (`heroId` …
`heroSkinId`), none matching `buff`/`marker`/`activeStatus`; `.protobuf.BattleEffectInfo` is
`[effectId, value, reasons]` only [verified]. The protocol **does** define the inventory —
`.protobuf.ArmyUnitBuff = {buffId, effectId, value, expireTime, battlePlanSource}`, reachable in
the schema as `ArmyUnitInfo.unitBuffs` and `ArmyUnitEffectInfoProto.unitBuffs` /
`.tempUnitBuffs` — but a reachability walk over `.protobuf.LwBattleReport` in `src/schema.js`
visits 56 messages and **none of `ArmyUnitBuff`, `ArmyUnitInfo` or
`ArmyUnitEffectInfoProto` is among them**; `LwBattleReport` field 39 `monsterBuffList` is an
int list and monster-scoped [verified, own walk]. So the requirement of an already-scheduled /
idempotency guard cannot be met: the engine starts `carried` empty and `liveEffects` reads only
`carried`, so supplied opening effects are structurally invisible, and the diagnostic's identical
opening bytes with different action deltas produce identical receipts while
`completeEffects === false` [report §B.3; the schema half is verified here].

Two further rows-specific unknowns remain, both **[report §B-11/§B-12/§D.1.5]**:

- the **position-7 / width-3 resolver** — which three allied units the 4★ clauses reach, and
  whether the Missile filter applies before or after the width is filled. Position 7 / count 2 is
  established as "living regular front slots 1 and 2" (`docs/V41-WILLIAMS-BASE-IRON-WILL.md:6`);
  width 3 is not [report §B-11].
- whether the **numerical marker is written to position 7 at all** at 4★: the PvP effect row
  writes `502224` there [verified], the enhancement text mentions only the Counter Defense state
  [verified], and the two readings bound the mitigation in opposite directions [report §B-12].
- Which of the two conflicting archive tables the client actually loads is **[UNVERIFIED]**; the
  fitted set favours `lw_hero_skill_effect_pvp` strongly but no client code was available
  [report §D.1.5]. The decompiled client holds the protobuf only — no table-loading or
  battle-resolution code [report §D].

### 3.3 Recommendation

**Keep the existing offline descriptor; do not schedule** [recommendation]. The family already
has an archive-validated descriptor at `scripts/v41-adam-low-counter-defense-diagnostic.mjs` plus
`scripts/audit-v41-adam-low-counter-defense-source.py`, which I confirmed returns
`reportVerified:false`, `gameplayScheduled:false`, `startingStatusProven:false` [verified], with
25 passing tests on the same revision [report §D]. The "missing fixed values" question for this
family was already closed by WL-453; what this document adds is that the blocker is **not** the
`dp` ladder, not the four-clause shape and not the compact `bf` — all three are resolved — but
exactly one thing, and that thing is not obtainable from a report [verified]. A self-only
0–3★ projection is arithmetically fully determined and would be permitted under the
fixed-formula ruling, but it consumes RNG draws [verified] and would ship with an undetectable
double-count-or-miss in one direction, so it is not recommended [report §B.5, recommendation].

### 3.4 Implemented status (2026-12-30) — supersedes §3.3

**§3.3's "Keep the existing offline descriptor; do not schedule" recommendation no longer
stands for the Adam family.** It was written when the projection would have consumed RNG draws
for a marker that changes nothing and when no engine counter mechanism existed; it is kept above
as the historical record. The family is now implemented as a guarded skill-table projection with
the engine counter-attack §3.2 asked for, on branch `wl-adam-wiring-20261230`. Nothing in §3.1,
§3.2, §4 or §5 is changed by this subsection.

**What exists.**

- `src/sim41-adam-counter-defense-low-star.js` projects rows `502210`–`502214` (0–4★) inside the
  single `if (!isDemo && useBuffs)` block of `src/sim41.js`, behind its own gate
  (`adamCounterDefenseLowStarSafe`), with the output and rule-note wiring in
  `src/sim41-basic-star-output.js` and `src/simulator-rule-notes.js` and the trilingual rows in
  `src/simulator-progress.js`. The guarded low-star census becomes 150 variants (68 normals,
  82 tactics) across seventeen heroes.
- Two markers per cast at 0–3★ (the type-8 counter-state marker `50221x` and Spike Armor
  `50222x`, both on the caster) and four clauses at 4★ (the type-8 marker `502234` on the front
  row capped at 3, Spike Armor `502224` on the front row capped at 3, the state marker `502214`
  on the caster, Spike Armor `502224` on the caster). The state markers live in the compiled
  row's `counterMarkers` field, never in `buffs`, so the stock recipient loop draws no random
  number for a marker that changes nothing.
- `src/sim41-core.js` is the only reader of `counterMarkers` and holds the counter mechanism. A
  unit is a responder **exactly when it carries one of this family's type-8 markers** — the
  caster's `50221x`, plus any unit a four-star cast actually landed `50223x` on. The scope helper
  `adamCounterDefenseResponderScope` is a superset for the gate and the notes and is never the
  engine's responder set.
- The counter hit is the responder's own compiled row whose source row has `na === 1` (the corpus
  shows every Adam counter carrying `skillId 502245`, the 5★ row of the normal-attack group
  `502240`), times the per-tier tuple factor, through the same damage expression as a main-line
  hit. It is not a cast: no `next` write, no `castSum`, no Lucius-aid credit, no Lucius break
  probe, no buff or shield of its own.
- `tests/v41-adam-counter-engine.node.mjs` (8 tests) is the engine end-to-end proof; the module
  suite `tests/v41-adam-counter-defense-low-star.node.mjs` (24 tests) covers the projection.

**Disclosed assumptions of the mechanism.**

1. **RULING (owner, 2026-12-30), kept on record:** the counter responders are the two front-row
   heroes before exclusive weapon 10 and the whole team at 10+; the counter targets the attacker
   whose hit triggered it; "up to once per second" is a one-second window from the moment of the
   hit; 76050 is a state added after battle starts.
2. **ASSUMPTION — 0–3★ responders (divergence from the ruling).** The source rows put `50221x`
   on the caster only at 0–3★, so at 0–3★ the caster alone arms. At 4★ the caster plus the front
   row arm; the compiled slot map addresses regular hero slots 1 and 2 only, so the front row
   can never exceed two recipients while the source cap stays at 3, and the Gorilla and any
   summon never receive the marker. Alternative reading: the ruling applied unchanged at 0–3★.
3. **ASSUMPTION — per-tier tuple.** The counter hit is multiplied by the archive `para` factor of
   the tier whose marker the responder carries: 0.7 at 0–1★, 0.85 at 2–4★ (1.0 at 5★, which this
   projection never reaches). What the first element multiplies is uncalibrated. Alternative
   reading: a proc chance or a share of the damage taken.
4. **ASSUMPTION — no cooldown gate (divergence from the ruling).** The engine schedules no window
   at all: one counter per triggering cast per responder and no time gate. Evidence (147-report
   corpus, 5,052 counters): 777 of 5,052 trigger-to-counter gaps exceed 1000 ms, 610 of 5,052
   rolling per-responder 1000 ms windows hold more than one counter, the smallest same-unit gap
   is 1 ms, and a side reaches 7 counters in one second. The counter's observed rate follows the
   responder's own attack cadence (Adam's median same-unit gap is 1350 ms, his own interval; the
   counter falls a median 515 ms after his previous own attack and 502 ms before his next), but
   the engine does not enforce that either: a cadence gate of the responder's own interval would
   have blocked about one Adam counter in eight. Alternative reading: the ruling's 1000 ms gate.
5. **ASSUMPTION — target model (divergence from the ruling as briefed).** The counter targets
   the **earliest attacker of the responder inside a trailing 1500 ms window**, else the
   responder's own last target, else any attacker still standing (most recent first). Measured
   on the same corpus: that rule reproduces 81.2% of the 915 Adam counters (77.6% corpus-wide,
   3,922 of 5,052), and 99.5% of Adam counters hit some attacker inside the window; the most
   recent attacker reproduces 48.0% (48.3% corpus-wide), the responder's own last target 24.6%,
   the most frequent attacker in the window 78.3%, and the previous counter's target 49.3%.
   The window is sharp: 1000 ms gives 49.1%, 1300–1500 ms gives 81–84%, 2000 ms gives 64.3%.
   The briefing's evidence that "the ruling fails" was computed against the **most recent**
   attacker, not the first; scoped to the window, the ruling's "whoever attacked first" is the
   best-supported rule, and it wins in 65 of the 85 reports that carry Adam counters (loses in
   3, ties in 17). Alternative reading: the most recent attacker, which the engine can be
   switched to by reversing one loop in `adamCounterTarget`.
   **On record — where that measurement was anchored, and the Gorilla's own rule (owner ruling,
   2026-12-31).** *Recorded with the ruling:* the published rule's evidence base was measured with
   the attacker window anchored at the counter's **damage action**; the most recent attacker
   reproduced 48.1% of Adam's counters there, which is why the rule was published as "the earliest
   attacker inside a trailing 1500 ms window". *Measured:* the Gorilla design study (the same
   147-report corpus, 631 Gorilla `attackBack` counters) anchored the window at the counter's
   **declare** instead. The declare carries the timestamp of a plain incoming hit on that Gorilla in
   631 of 631 cases, and the counter's target is the caster of that hit in 630 of 631 (99.8%); for
   the other responders the declare equals an incoming hit's time in 93.9-100% of cases. With the
   window anchored at the damage action, "the target is the caster of the triggering hit" matches 0
   of the 631 Gorilla counters, and the published "earliest attacker inside 1500 ms" matches 398 of
   631 (63.1%) when anchored at the declare. *Interpretation:* these are two anchorings of one
   measurement, not a finding that the published Adam rule is wrong - a declare stamped with the
   triggering hit's own time is consistent with "the counter is caused by that hit", and which
   attacker the published rule selects depends on where the window is placed. The owner ruled that
   Adam's rule, its pins and its published numbers are not re-estimated or changed. The Gorilla's
   counter (`src/sim41-gorilla-riot-counter.js`, off unless a caller opts in) uses "the caster of
   the triggering hit" for itself, which is what its own wire shows, and shares no state with the
   Adam mechanism.
6. **ASSUMPTION — dedicated random stream.** The counter's own crit roll, spread roll and marker
   recipient draws come from a second LCG seeded from the model seed, never from the shared
   `rand()`. A battle with the counter enabled and one with it disabled (the same lineups with
   the `counterMarkers` field removed) produce bit-identical main-line casts, hits, damage rolls,
   hit points and outcomes when every counter hit is zeroed by a 76050 = 1 marker on the
   attackers. Alternative reading: the shared stream, which shifts every later hit of the fight.
7. **ASSUMPTION — starting-marker inventory.** The starting 76050 marker inventory is assumed
   empty, because the owner ruled 76050 is added after battle starts. That inventory cannot be
   read from a battle report (§3.2). Alternative reading: an opening inventory this projection
   would double-count.
8. **ASSUMPTION — anti-recursion.** A counter hit never arms a counter: every counter hit goes
   through the same recorder as a main-line hit and is refused there while a counter is settling.
   A trigger raised by a counter hit would be labelled `counterTrigger: 'counter'`, `counterDepth:
   2`; the suite asserts there is none.
9. **ASSUMPTION — one counter per triggering cast per responder.** A cast that lands several hits
   on the same responder (a volley) produces one counter, not one per hit. This is not a time
   gate.
10. **ASSUMPTION — the counter is a normal attack.** It reads the responder's own live effects
    (dealt state, a 75200 marker on the responder), the target's live effects (taken state,
    76050, the Swift self-mitigation replacement, the Murphy base physical factor), the troop
    counter, the static boosts and the scale, and it goes through the target's shields. It does
    not run the Lucius break probe, is not inspected by the Murphy typed observer, and a
    responder with no compiled `na === 1` row is skipped with the named reason
    `adam-counter-defense-responder-without-normal-attack`, never silently.

**Assumptions that come with the projection** (unchanged from the module's own disclosures):
DERIVED position readings (code 1 is the caster, code 7 is the front row, `pos_num` caps
recipients, the side comes from `target_type` 4); the stale compact `bf`/`pn` of `502214`; the
marker duration `dp[0][0]` seconds plus 60 ms per carried tactic level; the Spike Armor amount
as the per-star base plus 0.001 per carried tactic level; the source 10000 ms clock; the weapon
rule (a carried base row exists at exclusive weapon 0–9 only); the 76050 collider gate; and the
4★ front-row filter guard with its named reason
`unverified-adam-counter-defense-low-star-front-row-filter`.

**Measured magnitude (EVIDENCE, independent review 2026-12-30, and this branch's own
reproduction).** In 5v5 with natural clocks and the real projection:

| Tier | Counters per 20 s | Per second | Most in a rolling second | Smallest gap | Counter damage as a share of the side's damage | Against the no-counter arm | Outcomes |
|---|---|---|---|---|---|---|---|
| 0–3★, carrier in the back row | 1–3 | 0.05–0.15 | 1 | — | +0.9–2.0 % | — | unchanged |
| 4★, same lineup | 23–24 | 1.15–1.2 | 5 | 50 ms | +16.8–18.1 % | +20.2 % | 22 of 200 draws became wins |

At 4★, 20 of the 23 counters came from the front-row allies, not from the caster. This branch
reproduced the same shape with its own fixture (Adam in slot 3, four missile allies, five tank
enemies, seed 1397, 20 s cap): 0★ 1 counter and +0.63 %, 2★ 1 and +0.76 %, 3★ 2 and +1.1 %, 4★
23 counters (1.15 per second, 5 in a rolling second, 50 ms smallest gap), +16.83 % of side-A
damage and +20.24 % against the no-counter arm, with 20 of the 23 counters from the front row;
over 200 seeds the 4★ outcome changed in 26 of them. The 4★ tier is therefore an order of
magnitude larger than the 0–3★ tiers, and most of it is the front row's. `tests/v41-adam-counter-engine.node.mjs`
bounds the 4★ counter damage share inside a stated band (15–18 % of side-A damage, 21–25 counters
per 20 s, at least 60 % of them from the front row) so a re-tune of the marker duration cannot
silently scale it: measured on that fixture, a marker duration of x0.5 gives 13 counters and
9.58 %, x0.75 gives 18 and 13.24 %, and x1.25 or more saturates at 26 and 18.72 % because the
10 s cast cadence re-grants the marker. A re-tune of the 1500 ms target window does not move that
fixture's count or share (500 ms and 3000 ms both give 23 counters and 16.83 %), so window changes
are guarded by the target-selection tests, not by this band.

**Engine receipt — what a consumer must know.**

- The receipt's counter totals (`counterHitsBySide`, `counterDamageBySide`, `recursionSuppressed`,
  `noTarget`, `skippedWithoutNormalAttack`) are summed over **every run of the batch**, while
  `result.damage` and `result.taken` are per run. At `runs > 1` a consumer must divide the counter
  totals by `runs` before comparing them with `result.damage`. This is documented, not normalised.
- The receipt is emitted only when a counter fired or a responder was skipped for a missing normal
  attack. A battle whose only counter outcome was `noTarget` or `recursionSuppressed` shows no
  receipt at all.
- `cooldownGate: false` is a literal in the receipt. It is not derived from the engine, so only
  the behavioural test (`there is no cooldown gate: one responder counters twice inside one
  second`) detects a gate.
- The cast that first arms a responder cannot itself trigger that responder's counter: a cast
  grants its markers after its own hits.

**Status of §5's unblock conditions.** A-1 (starting-marker inventory) and A-4 (calibration of
the type-8 counter tuple) are unchanged: the first is assumed, the second is scheduled with an
uncalibrated factor. The engine mechanism itself no longer waits on either.

## 4. Disproved blockers

Each was recorded as a blocker by an earlier pass and is now shown false.

| Statement | Verdict | Evidence |
|---|---|---|
| Adam `dp[0]` is non-monotonic (5, 6, 6, 7, 7, 7), so no formula is derivable | **False on both halves** | 5, 6, 6, 7, 7, 7 is monotone non-decreasing, and `dp[0]` is not an amount — it is the mitigation-marker duration in seconds, equal to `lw_buff[50222x].buff_time[0]` on all six tiers with zero residual (§3.1, [verified]). No formula is required because each row declares its own value. |
| McGregor's second marker `50132x` has an empty effects map, which is a missing fixed value | **False — it is a control state with no `para` by design** | `lw_buff[501320]` is `type 7` with **no `para` field** and `obtain_dialog_effect "buff_effect_name_taut"` → `"TAUNT!"`; `hero_buff_taunt` states the rule (§2.1, [verified]). The empty compiled map is the documented compile-time policy for a buff with nothing the engine reads (`src/sim4.js` header, "A buff that changes nothing the engine reads … is left out"). The name "HP Boost" the pass attached to it belongs to the **passive** skill 501320 (`property "76050;0.06;0.003"`), a different object sharing the number [report §Part C; `missiles.md:17` warns about the collision]. |
| The pinned gold17 repo may contain engine fields, fixtures or docs that current main lacks | **False** | `699f51c7c925a3e402790bc9561eed8e2e653c4c` is an ancestor of HEAD and `diff` of the two `git ls-tree -r --name-only` listings shows **0** paths present in gold17 and absent from main [verified here]. `src/buffmodel.js`, `src/sim4.js`, `src/schema.js` and the four relevant dicts are byte-identical at gold17 [report §0.3]. |

## 5. Unblock conditions

What would resolve each remaining unknown, and where it must come from. Nothing here proposes
inventing a mechanic.

| # | Unknown | What unblocks it | Where it must come from |
|---|---|---|---|
| M-1 | Whether 75200 changes the bearer's dealt damage, in which direction and by what law | Matched hits by the same enemy caster, same skill, same target, with and without an active `50131x` marker, enough to fit a state exponent the way `src/buffmodel.js` fitted its exponents | **A battle report.** The wire already carries it: `UnitBuffChange {buffId, effectChanges, skillLevel, remove, buffDuration}` and `BattleEffectInfo {effectId, value, reasons}`. Not obtainable from any table [report §A-U1]. |
| M-2 | Whether "reducing their attack by {0}" means a share of Attack, a flat Attack subtraction, or a share of damage | Game-side clarification | `lw_effect_number[75200]` has no `name` and no `desc` in the archive, so **no table will answer this**; the only textual evidence is the two skill descriptions, which say "attack" [report §A-U2; hash absence of the strings is [verified]] |
| M-3 | The taunt: a forced-target mechanism, or an explicit decision to keep it observational | Release-time eligible candidate sets plus competing control order, enough to separate issuer selections from the rear counterexamples | **A battle report**, not a table. This is the narrower requirement already written at `docs/V41-SUPPORT-AND-TAUNT-TARGETING.md:12` [report §A-U3] |
| M-4 | The `pvp_pos_condition` / `pvp_buff_condition` code→predicate tables (9, 10, 5) | A game-side enum, or a client source that reads these fields | **A client source.** The decompiled tree contains the protobuf but no table-loading or battle-resolution code, so it cannot supply them [report §A-U4, §D] |
| A-1 | A versioned original starting-marker inventory proving Adam does not enter battle with an active dynamic 76050 marker | An actual inventory, or a documented equivalent completeness guarantee | **Not a battle report** — the inventory message is unreachable from `LwBattleReport` (§3.2, [verified]). Needs a different artifact: an army-state / DB-unit-info capture at battle start, or a versioned game initialization contract, as `docs/V41-ADAM-LOW-COUNTER-DEFENSE-DIAGNOSTIC.md:33` already directs [report §B-U1] |
| A-2 | The position-7 / width-3 resolver at 4★ | A game-side enum for `pos_condition`, or a 4★ `502214` cast whose `TargetHit.buffChanges` identify all recipients and their slots | Either a game-side source or **a battle report**; `UnitBuffChange` is already decoded by `src/read.js` [report §B-U2] |
| A-3 | Whether the 4★ numerical marker reaches position 7 at all | Game-side clarification, or a 4★ report with recipient-identified `buffChanges` for `buffId 502224` | Either [report §B-U3] |
| A-4 | Calibration of the type-8 counter tuple `0.7/0.85/1;1000` | Adam's counter-attack with `TargetHit.attackBack = 1` plus a matched non-`attackBack` hit and the triggering packet | **A battle report.** The data path exists: `src/report-skill-usage.js:127` routes `attackBack` to `damageUncertain` rather than discarding it [report §B-U4; routing [verified]] |
| A-5 | An engine mechanism for "responds with a normal attack upon taking damage, up to once per second" | Design work, not evidence — and the trigger law (who responds, how many) is itself unestablished | The repo's EW-level reactive evidence (§182: 71 reversed declarations tied to 29 earlier hostile packets, "including multiple responding allies for one packet") is explicitly "reactive targeting, not taunt, and does not prove a trigger for unmarked attacks" (`docs/V41-SUPPORT-AND-TAUNT-TARGETING.md:7`) [report §B-U5] |

## 6. Pointers

- Research report (335 lines, source of every `[report §n]` tag above):
  `WL-BLOCKED-FAMILIES-RESEARCH-20261230-REPORT.md`. This is an **internal report held outside
  the repository**, so it is not addressable from a clone; the document restates what it claims,
  with its section numbers, and this repository's own docs and pinned artifacts carry the evidence.
- Pinned tables archive: file name `LastWar_1.0.328_tables_lua.zip`, SHA-256
  `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`. Every table claim in this
  document is a member path **inside** that archive: `tables_lua/lw_buff.lua`,
  `tables_lua/lw_hero_skill.lua`, `tables_lua/lw_hero_skill_B.lua`,
  `tables_lua/lw_hero_skill_effect_pvp.lua`, `tables_lua/lw_effect_number.lua`. The same archive
  hash is pinned at `docs/V41-ADAM-LOW-COUNTER-DEFENSE-DIAGNOSTIC.md:7`.
- Pinned English locale: file name `re-locale-en.json`, SHA-256
  `cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d` (also pinned at
  `docs/V41-ADAM-LOW-COUNTER-DEFENSE-DIAGNOSTIC.md:7`). Quoted entries are top-level JSON keys:
  `"1501310"`, `"buff_effect_name_taut"`, `"hero_buff_taunt"`, `"1000016"`, `"1000017"`,
  `"skill_levelup_effect6"`, `"skill_desc_502210"`.
- Diagnostic test: `tests/v41-adam-low-counter-defense-diagnostic.node.mjs` (RNG-perturbation
  counterexample `:115-128`, compact-row drift guard `:130-140`)
- Companion docs: `docs/V41-ADAM-LOW-COUNTER-DEFENSE-DIAGNOSTIC.md`,
  `docs/V41-SUPPORT-AND-TAUNT-TARGETING.md`, `docs/v41-gold-targets/missiles.md`,
  `docs/GOLD17-EW-CARRY-CENSUS.md`, `docs/FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-A.md`

## 7. Reproduction

Everything tagged [verified] that this worktree produced came from these commands. `$ARCHIVE` and
`$LOCALE` are placeholders for your own copies of the two pinned artifacts named in §Pointers;
the archive and locale are read-only and nothing from either was executed.

```sh
ARCHIVE=/path/to/LastWar_1.0.328_tables_lua.zip
LOCALE=/path/to/re-locale-en.json

# verify both before trusting any table claim below; any other bytes are a different source
shasum -a 256 "$ARCHIVE" "$LOCALE"
# expected: f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f  $ARCHIVE
#           cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d  $LOCALE

# locale strings, by top-level JSON key
LOCALE="$LOCALE" node -e 'const j=require(process.env.LOCALE);for(const k of ["1501310","buff_effect_name_taut","hero_buff_taunt","1000016","1000017","skill_levelup_effect6","skill_desc_502210"])console.log(k,"=",JSON.stringify(j[k]))'

# Adam rows need no extra tool: this audits the archive, the locale and each member's own SHA-256,
# then re-derives the stars 0-4 table in §3.1 — the 76050 ladder with buff_time [window,60], the
# type-8 counter tuple, the four-clause 4★ matrix with 3|3|1|1 and the group-502230 ally marker,
# and the exact PvP writer list. It exits 0 on the hashes above.
python3 -I scripts/audit-v41-adam-low-counter-defense-source.py --archive "$ARCHIVE" --en "$LOCALE"

# McGregor rows and the cross-checks are read from the same members (tables_lua/lw_buff.lua,
# tables_lua/lw_hero_skill_effect_pvp.lua, tables_lua/lw_hero_skill_B.lua). The repo ships the
# parser for the exporter's restricted-Lua layout — load_table() in tools/dict/parse_skill_lua.py,
# used by scripts/gold17-ew-carry-audit.py, whose :19-24 pin each member hash. Rows and vExt pool
# entries checked: lw_buff 501310-501315 / 501320 / 502210-502214 / 502220-502225 / 502234 and
# vExt 12, 14, 112, 114, 115; lw_hero_skill_effect_pvp 5013100-5013150 / 5022140 / 5022150;
# lw_hero_skill_B 501310 / 502214.

# engine side
node --input-type=module -e 'import {skillModel} from "./src/dict/skillmodel.js"; import {isBuffEffect} from "./src/buffmodel.js"; import {effects} from "./src/dict/effects.js"; console.log(Object.keys(skillModel["501315"].buffs), JSON.stringify(skillModel["501314"].buffs["501314"].effects), JSON.stringify(skillModel["501315"].buffs["501315"].effects), JSON.stringify(skillModel["502215"].buffs["502225"].effects), isBuffEffect(75200), isBuffEffect(76050), JSON.stringify(effects["75200"]), !!skillModel["501310"], !!skillModel["501313"])'
grep -n "DEALT_EFFECTS\|TAKEN_EFFECTS" src/buffmodel.js
grep -n "let r = rand() \* total" src/sim41-core.js
grep -rni "taunt\|counterattack\|retaliat\|reactive\|attackBack" src/targetrules.js src/sim41-core.js src/sim4.js
grep -rln "75200" src tests scripts tools docs
grep -n "attackBack" src/report-skill-usage.js src/report-analysis.js

# schema: field list, ArmyUnitBuff shape, and reachability from LwBattleReport
node --input-type=module -e 'import {schema} from "./src/schema.js"; const s=".protobuf.LwBattleReport"; const seen=new Set([s]),q=[s]; while(q.length){const m=q.shift(); for(const e of Object.values(schema[m]||{})){const t=e[2]; if(typeof t==="string"&&t.startsWith(".protobuf.")&&!seen.has(t)){seen.add(t);q.push(t)}}} console.log(seen.size, ["ArmyUnitBuff","ArmyUnitInfo","ArmyUnitEffectInfoProto"].map(n=>n+"="+seen.has(".protobuf."+n)), Object.keys(schema[".protobuf.LwBattleUnit"]).length, JSON.stringify(schema[s]["39"]))'

# roster, admissions and the compact rows
node -e 'const g=require("./docs/v41-alpha17/skill-gaps.json"); console.log(g.scope.roster.includes(50013), g.scope.roster.includes(50022)); for(const id of [501310,502210]){const a=g.groups.find(x=>x.groupId===id); console.log(id, a.variants.map(v=>v.skillId+":"+v.v4.admission).join(" "))}'

# gold17 adds nothing
G=699f51c7c925a3e402790bc9561eed8e2e653c4c; git merge-base --is-ancestor $G HEAD && diff <(git ls-tree -r --name-only $G) <(git ls-tree -r --name-only HEAD) | grep -c "^<"
```

**No test run is claimed.** This change adds one markdown file under `docs/`; no file in `src/`,
`tests/`, `scripts/` or `tools/` references this document's name (`grep -rn
"V41-BLOCKED-LOW-STAR-FAMILIES" src tests scripts tools docs` → no matches) and none enumerates
the `docs/` directory, so no suite can move. A docs-only change needs no test run.
