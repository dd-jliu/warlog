# warlog reverse-engineering findings

Evidence log. Every claim here is backed by a reproducible check. Open questions are
kept in the last section and must not be treated as established.

Environment: `export PATH=$HOME/.local/node20/bin:$PATH`. Scripts live in `sim-explore/`
and must be run with that directory as cwd (relative imports).

## DVA Steel Barrage II: separate native self attack-speed timing estimate

Pinned 1.0.328 rows 501760–501765 explicitly describe one self 501742 layer per friendly Aircraft hero after hit. 501742 is +20% Attack Speed with five-layer/100% cap; the linked card says 4 seconds and raw buff table 5 seconds. The narrowly proposed Alpha rule retains existing 501765 settlement and only shortens the owner's later existing 501755 normal inside the common minimum window after a qualified payment with five original living Aircraft, exact EW10–19 carry and no competing speed. It treats separated grants only, not refresh, active EW20–30, lesser layers, lower variants, true projectile arrival or game-measured effects. See `V41-DVA-STEEL-BARRAGE-COMMON-WINDOW.md`.

## Exclusive weapons: lower-star data is not a playable enhanced skill

Pinned 1.0.328 unlock text requires a five-star hero; a retained weapon level is not proof its exclusive skill is active. WL495 excludes only Adam’s five generic Alpha estimates (502240–502244) from ordinary dispatch. Canonical e0450f79 already retained five separately guarded table-projection families: four Carlie native normals, and 20 EW variants for Williams, Lucius, Swift and Murphy (19 normals and five Swift tactics across all five families). These are modeled estimates, not confirmation of a legal lower-star EW unlock or real-game effects. The source definitions and generic audit remain separate from this runtime behavior. [Exact IDs, coverage and reproduction](V41-EXCLUSIVE-LOW-STAR-LOCK.md). Saved gear, existing stock and five-star actions, default V4 and Fit are not changed.
## Five-star admission of four fixed exclusive-weapon variants in V4.1; Lucius scope held

Pinned 1.0.328 excludes temporarily locked exclusive-weapon enhancements before a hero’s fifth star. Fixed V4.1 adjustments for Kimberly 500955, McGregor 501362, DVA 501755 (both paths) and Adam 502255 require explicitly selected rank 26, matching weapon/carry and unimpaired original rank/weapon/carry proof where offered. The original modeled cast and stock V4 remain; the rule does not remove a skill or rewrite the player. WL495 holds the two Lucius runtime admission gates 502155/502165 pending WL496 because they conflict with the already serving canonical team-window expectations on mixed rank or duplicate carries; their source classifier is diagnostic only and existing modeled team/aid forecast is retained, not game-confirmed eligibility. [Exact independent regression and ambiguity boundaries](V41-FIXED-EW-ADMISSION.md).

## Lucius: bounded own-normal aid trigger (source estimate)

The EW aid 502180/502190 is tied to Lucius's normal 502140 group (generic trigger 6, PvP type 8), not an independent shield-break cast. Pinned 1.0.328 normal text describes an aid shield after two own attacks; both aid markers have a three-second horizon. In the exact five-star, sole-living-regular-holder scope with no living target-bearing support, the simulation links the incumbent fitted whole shield to every second completed own normal, including a fully absorbed hit; a strictly corroborated missing parent can no longer issue an orphan. With multiple living holders, the existing forecast remains an estimate until relative/absolute HP and exact recipient evidence are resolved; no max HP is inferred. No new amount, haste conversion, or default V4/Fit change is implied. [Scope and controls](V41-LUCIUS-AID-PARENT.md).

### Lucius aid shield: source selector and grant amount are separate (WL397, 2026-12-25)

Pinned archive v1.0.328: skill 502145 describes an aid shield after two of Lucius's own normal attacks, one low-health ally, a nominal three-second window and Lucius's own maximum HP as the basis. The source description parameter is 0.03; the exact paired PvP marker parameters 502121 and 502123 are both 0.025. They are distinct stored values, not an established conversion or an exact gameplay coefficient. The 502124 shield-break effect is separate attack-speed state, not an HP shield multiplier. A complete source selector O2 census has 15 rows: 12 Swift rows explicitly describe lowest HP percentage, one Murphy ally award and two Lucius ally awards describe lowest HP without a percentage qualifier. This supports but does not prove a shared relative-health selector; tie and auxiliary-unit behavior remain unknown.

The WL498 opening/maxHP proof-only candidate tree b566140191e797cc94a6ee4ce39964f4f37ab3db was used for independently reproduced synthetic diagnostics (author and independent Node v24.24.0, 9/9 each, real exit 0; exact source output SHA 3312215e1f64b5bf77ed80603b2f4eaf044302a50b31f2d8c95e1b006f1c337e). 24 paired current V4/V4.1 multi-holder runs and 12 sole-holder Alpha pairs demonstrate that varying authenticated original maxima can reverse the hypothetical ratio winner while compiled model and complete actual results remain equal. Existing fitted sole-holder grant size likewise does not consume authenticated caster max. Original maximum HP is not proof of final compiled live maximum HP, so even agreement between absolute and original-max ratio order is not a defensible universal live selector. Do not infer a new runtime grant or coefficient; retain existing sole-holder parent-link, V4, Fit and existing payment. Distinguish same-cast recipient ranking with contemporaneous maxima, same-timestamp ordering, and isolated exact grant size (stable ATK vs caster max) as independent remaining evidence requirements. This finding is a source and synthetic diagnosis, not real-game validation, coverage gain or a shipped mechanic.

Author receipt SHA-256 383de865c29bcfb9e45a0109b6211ae91f4686b22f2615fa02e9a5902d61600f; independent review SHA-256 85370be03361bb03e383b86014918b31572bb8058d9a8dd00cec7357c810c2bc.

## Lucius EW30 shield-break speed: isolated single-layer source estimate

Pinned 1.0.328 maps only EW30 team 502122 and aid 502123 shield markers through remove_convert to 502124 (75650, +0.06, 5 s, max three); earlier 502120/502121 do not convert. The [bounded Alpha implementation](V41-LUCIUS-BREAK-SPEED-WINDOW.md) requires exact original ordinary-PvP carries, zero opening speed, no competing writer, no supporting unit and an isolated own authored shield genuinely depleted by enemy damage on the sole surviving holder, who must live. Subsequent complete normal intervals can use 943 ms only strictly inside one 5-second estimate; pending normals are not retimed at the break. Overlapping positive shields or further uncertain layers abstain, stopping only unexecuted future estimates; already completed acceleration is retained. No debit is inferred from expiry or refresh. Source-described behavior and synthetic engine controls, not measured game stacking/timing; multiple layers, other holders, exact phase retiming and game overlap remain open. The estimate never stacks, so the nominal source maximum of three is not an implemented layer cap. No V4/Fit or shield-amount change.

## Murphy: EW30 Power Armor tactic declaration, not charge absorption

Pinned 1.0.328 distinguishes the tactic child 500663 (generic/PvP trigger 6, parent family 500650) from normal child 500662 (generic 6 / PvP 8, parent 500640). The compiled tactic child has no executable damage, numerical buff or HP shield. In 32 synthetic seeds per side, 66/128 present-parent declarations appeared before the owner’s tactic; without that parent another 128 declarations persisted. Alpha records one declaration per modeled parent cast, confirmed by its own positive 500615/76051 write, not per target. This is not a game arrival rule: in one already reviewed EW30/Lv40 first cast, the parent declaration and 5006630→500641 grant were at 9,090 ms, while its 500615 numerical protection arrived at 9,354 ms. The latter delay is not assumed to be fixed. No 500641 charge delivery, consumption, damage effect or coverage increase follows from this correction. [Runtime boundaries, reproduction and remaining evidence](V41-MURPHY-TACTIC-DECLARATION.md).

## Murphy: EW30 charge eligibility and explicit synthetic decrement ledger

The [offline WL-458 diagnostic](V41-MURPHY-TACTIC-CHARGE-DIAGNOSTIC.md) separates source-only exactly-three regular-holder eligibility from typed constructed grants/decrements and from the retained first modeled WL-382 declaration trace. Same-group 500640/500641 writer overlap and actual owner/layer count remain unresolved: the trace lists possible competing writers and narrow modeled incoming-auto candidates, not actual charge packets or consumption. The explicit constructed contract requires three independently linked 0 → 1 applications and same-owner packet-linked 1 → 0 observations; neither lower damage nor elapsed time is an admissible decrement. No runtime, shield, damage, RNG, historical V4 or Fit change. Pinned 1.0.328 and synthetic checks only; see linked source table and tests.

## Gold17: one-to-five-star skill enhancement text (source only)

The 17-hero pinned source has 51 base rankable families (255 localized lines) plus 40 rankable EW families (195 localized lines). DVA’s EW30 Overdrive is the only one with six rank-coded records but no five separate upgrade texts; its PvP child combat fields do not change between them. The 450 resolved lines are not 450 implemented effects. [See the reproducible census and Swift’s no-double-count example](GOLD17-STAR-ENHANCEMENTS.md).

## Gold Scarlett: level of the existing Armored Shell ally grant

For an unchanged ordinary PvP v8 original with promoted Scarlett (50026), five stars (wire rank 26), an explicit zero exclusive weapon and awakening, and a legal submax slot-3 Armored Shell (502625), Alpha uses the level of that carry for the **existing non-self ally grant**. The pinned 1.0.328 archive SHA-256 is `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`. The hero row 502625 (line 308315; hero table SHA-256 `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`) points to 5026250. The PvP effect (line 80472; table `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`) specifies positional code 13, one allied recipient, and marker 502625. Its buff row (line 21328; table `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`) specifies `75251;0.3;0.0025` and the indefinite sentinel `[-1,0]`. Separately, `lw_hero[50026].skills_unlock_lv` (line 12540, vExt 78 at line 37406; table SHA-256 `aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05`) requires hero levels 1, 5, **21**, **31** for slots 1–4. The typed actor-local hero level must agree with the selected, parsed hero and unit projections; an absent, malformed or duplicate field cannot authorize a grant. Unrelated support units do not invalidate this receipt. Applying the source level formula to the ally marker gives 30% + 0.25 percentage point × level: 30.25% at Lv1, 35% at Lv20, 37.5% at Lv30. The separate own property (60% + 0.5 percentage point × level) is **not** added to opening defense.

Stock compiles one support cast at 264 ms; thirty fitted samples yield a pooled 0.375. The adjustment keeps the cast, its existing weighted ally draw (slots 4/5), self exclusion, and incumbent lifetime (100,000,263 ms). Only after a retained non-self draw does it use the source amount at levels 1–29. This changes neither another issuer's marker nor which write takes priority. It is not a new cast, skill definition, verified adjacency rule, or proof of the game's numeric damage formula. In a synthetic paired 10,000-point hit, the same accepted slot took 9,549.843 under stock and 9,653.112 at Lv1; the preceding hit and unselected ally stayed at 10,000. The modeled damage uses the existing 0.098 taken-state exponent. Unknown or edited openings and maximum level retain incumbent behavior. No V4, Fit, dictionary, target, shield or real report changes.

---

## V4.1 Alpha — Gold Scarlett Inferno Strike

Local commit `6046271` preserves the fitted five-star clock (1,058/4,000 ms at
the time; the counter-isolated refit of 2026-12-31 fits 1,000/4,000 ms, and the
re-signed alpha17 carries the refit)
and adds five lower-rank estimates at 1,000/4,000 ms in Alpha only, for legal
Gold Scarlett slot-1 carries at explicit EW0. Payout and target weights are
projected from the fitted same-family donor, not confirmed in battle reports.
Default V4 is unchanged. See [the scoped evidence and gates](FINDINGS-SCARLETT-INFERNO-STRIKE.md).

## V4.1 Alpha — Gold Scarlett Flame Barrier

Local commit `9428d80` estimates only the caster’s nine-second self mitigation
for `502610–502614`, at 9,090 ms initial/repeat. It requires a matching typed
ordinary-v8 original opening, not a saved screenshot or edited lineup.
No shield, adjacent ally reduction, browser admission expansion, or change
to V4 is included. See [scope and synthetic controls](V41-SCARLETT-LOWER-SELF-ESTIMATE.md).
This is a local estimate, not a report-confirmed mechanic or a deployment.

The [separate five-star self-grant estimate](V41-SCARLETT-TOP-SELF-WINDOW.md)
keeps the existing cast, value and allied effects, but gives the caster's
502615 marker a nominal 9,000 ms lifetime at exact original rank 26,
level 30 and EW0. The localized note requires an actual grant. This is
a source-table estimate, not independent PvP confirmation or a new skill.

## 1. LOCKED — per-soldier attribute formula

```
UnitHP      = (report[50065] + lw_soldier[soldierId].50065) * (1 + report[50076])
UnitAttack  = (report[50067] + lw_soldier[soldierId].50067) * (1 + report[50077])
UnitDefense = (report[50069] + lw_soldier[soldierId].50069) * (1 + report[50078])
```

`report[50065/50067/50069]` is an **account-level flat base**. It is identical for every
hero on a side and independent of soldier count. `lw_soldier.soldier_effect_number` is
the **soldier-level** contribution. `50076/50077/50078` are the percentage boosts.

### Derivation

Two soldier levels of the same soldier type give two equations, so the boost multiplier
and the base are both solvable independently of any assumption:

```
lv1  (soldier 3005): soldier_effect_number 50065 = 34.8
lv10 (soldier 3014): soldier_effect_number 50065 = 2514
screenshot lv1  Unit HP = 1815.69
screenshot lv10 Unit HP = 5782.41

M = (5782.41 - 1815.69) / (2514 - 34.8) = 3966.72 / 2479.2 = 1.6   (exact)

B = 1815.69 / 1.6 - 34.8  = 1100.00625
B = 5782.41 / 1.6 - 2514  = 1100.00625     <- identical, two independent levels
```

Report value for `50065` on that account is `1100`; `50076` is `0.60`, i.e. `1 + 0.60 = 1.6`.
The residual `.00625` is below the report's 2-decimal rounding.

### Cross-checks (all four hit the screenshot to 2 decimals)

| quantity | soldier lv10 term | report base | boost | predicted | screenshot |
|---|---|---|---|---|---|
| Unit HP lv1 | 34.8 | 1100.00625 | x1.6 | 1815.68 | 1815.69 |
| Unit HP lv10 | 2514 | 1100.00625 | x1.6 | 5782.40 | 5782.41 |
| Unit Attack lv10 | 20 | 10.28125 | x1.6 | 48.45 | 48.45 |
| Unit Defense lv10 | 4 | 2.2625 | x1.6 | 10.02 | 10.02 |

Screenshot source: IMG_4790 — Unit HP 5782.41, Unit Attack 48.45, Unit Defense 10.02,
Morale 830.25, Power 1647, Squad Load Capacity 2200.

Screenshot Unit HP lv10 / lv1 = 5782.41 / 1815.69 = 3.1849, matching the user's stated
"lv10 is about 3.18x lv1".

---

## 2. LOCKED — soldier identity of 3014

`lw_soldier.json` row `id=3014`:

```
type 1, soldier_lv 10, power 1647, quality 5, level_factor 600,
attackCd 0.1, skillCd 0.03,
soldier_effect_number = "50065;2514|50067;20|50069;4"
```

`power 1647` equals the screenshot Power 1647. Report `soldierBeforeStart` is
`[{soldierId: 3014, ...}]` for all ten heroes of report `1447880470762520751`.

---

## 3. LOCKED — 50065/50067/50069 are account-level, not hero- or soldier-level

Report `1447880470762520751`, all heroes on each side:

```
side 0  Account A       50065 1100  50067 10.28  50069 2.26  50160 15
side 1  Account B      50065 1154  50067 10.96  50069 2.60  50160 30
```

- Identical across all five heroes of a side, including the hero with 498 soldiers vs 545.
- Differs between the two accounts. So the value tracks the account, not the hero or count.
- `50076/50077/50078` are `0.60` on both sides.

---

## 4. CORRECTED — see section 15.1 (the report DOES carry T11, at side level)

Unit keys of report `1447880470762520751`:

```
index, unitType, heroId, name, hp, hpAfter, maxHp, soldiers, soldierBeforeStart,
level, rankLv, weapon, wp, awakenLv, skinId, heroSkinId, summonId, weaponStrengthen,
skills, effects, stat
```

No eleven / T11 / soldier-stage field exists. Consequence: **T11 progress cannot be read
from a battle report**, and whatever T11 contributes is already baked into
`50065/50067/50069/50160`. The simulator does not need to model T11 separately.

---

## 5. LOCKED — lw_soldier.json is the soldier-level source

46 rows. Ids: `3005-3015` (type 1), `4001-4015` (type 2), `5005-5015` (type 3),
`12001-12011` (type 4). Columns:

```
id, type, resource_item, train_cost_consume, train_time, restore_hp, level_factor,
soldier_lv, power, quality, model, model_jc, playback_hero_id, supply_lock_effect,
plunder, cure_consume, cure_time, soldier_effect_number, soldier_multiplier,
buff_plunder_effect, hero_bonus, attackCd, skillCd, train_need_barrack,
train_need_science, train_need_buff, attr_denominator, attr_denominator_time,
rescue_consume, rescue_time, season_mastery
```

Type 1 curve (`soldier_effect_number` / `level_factor` / `power`):

| lv | id | 50065 | 50067 | 50069 | level_factor | power |
|---|---|---|---|---|---|---|
| 1 | 3005 | 34.8 | 0.3 | 0.1 | 205 | 24 |
| 2 | 3006 | 52.2 | 0.5 | 0.1 | 224 | 35 |
| 3 | 3007 | 125 | 1 | 0.2 | 245 | 82 |
| 4 | 3008 | 323.1 | 2.6 | 0.6 | 268 | 215 |
| 5 | 3009 | 624.6 | 5 | 1 | 295 | 409 |
| 6 | 3010 | 881.7 | 7 | 1.4 | 325 | 577 |
| 7 | 3011 | 1187.9 | 9.5 | 1.9 | 370 | 779 |
| 8 | 3012 | 1622.6 | 12.9 | 2.6 | 425 | 1063 |
| 9 | 3013 | 2064.3 | 16.4 | 3.3 | 500 | 1352 |
| 10 | 3014 | 2514 | 20 | 4 | 600 | 1647 |
| 11 | 3015 | 2769.7 | 24.1 | 4.4 | 640 | 1840 |

Types 2 and 3 carry the same `soldier_effect_number` values as type 1.
Type 4 is roughly 1.07x with `soldier_multiplier = 10` and `level_factor` x10.

---

## 6. PARTIAL — T11 (`soldier_eleven_upgrade.json`)

- 1400 rows, every row has length 8.
- Columns: `id, type, stage, progress, cost_resItem, attr_add, power, next_id`.
- 20 types: `101-104` (stage 0), `111-114` (stage 1), `121-124` (stage 2),
  `131-134` (stage 3), `141-144` (stage 4). Last digit is the soldier type (1..4).
- `cost_resItem` and `attr_add` are declared `b'array'` / `b'table'` with the pool flag
  `true`; their cell values are pointers into `vExt`, not literal values.
- `vExt` has 1425 keys, numbered 1..7193.

### Known data limitation

**Only 294 of the 1400 `attr_add` pointers resolve.** `vExt` in this export is incomplete
for `attr_add` beyond roughly the first 48 progress steps of type 101. This is a defect in
the exported data, not a parsing bug: all rows are length 8, the column map is consistent,
and the unresolved pointers are simply absent from `vExt`.

### What the resolved entries do establish

- `attr_add` only ever contains effect ids **50065, 50067, 50069, 50160**.
- Type 101 stage 0 progress 1..48 give `{"50065": p, "50067": p/100}`.
- `50160` (Unit Base Morale) appears as `15` at stage 1 and `30` at stage 3.
  Report `50160` is `15` for Account A and `30` for Account B, so the two accounts sit at
  different T11 stages. This is consistent but not yet a closed proof.

---

## 7. LOCKED — 50014 / 50015 are pre-battle snapshots

- `unit.hp` equals `50014` exactly for all five heroes (zero difference).
- `50015` Hero Attack and `50017` Hero Defense are pre-battle values too.
- In-battle hero HP change lives in `hpAfter`, not in `50014`:

```
Adam      hp 11,918,290 -> hpAfter 11,644,383  delta   273,907
Swift     hp 10,548,878 -> hpAfter 10,237,780  delta   311,098
McGregor  hp 12,539,232 -> hpAfter 11,448,119  delta 1,091,113
Lucius    hp 11,318,010 -> hpAfter 11,318,010  delta         0
Tesla     hp 10,369,488 -> hpAfter 10,279,979  delta    89,509
```

- `stat.injured` is a different and much larger number (Adam 1,579,320 / Swift 1,371,284 /
  McGregor 2,914,446 / Lucius 142,308 / Tesla 263,895), so soldiers absorb most damage.
- `50014` and `50015` are **not** attacker/defender variants. The attacker/defender split
  exists only for `75072/75073`, `75172/75173`, `75272/75273`.

---

## 8. LOCKED — soldier losses exist only at side level

```
side 0 Account A: soldiers 3088  maxSoldierCount 3088  deadRate 0.178  injuredRate 0.60
  lostDetail [{soldierId:3014, lost:92, injured:55, wounded:21, dead:16, total:3088}]
  soldierBeforeStart [{soldierId:3014, total:3088}]
  deadRateBreakdown [{source_id:920003, value:0.20}, {source_id:91001401, value:-0.022}]
  injuredRateBreakdown [{source_id:930003, value:0.60}]

side 1 Account B: soldiers 2964  lost 2964  deadRate 0.00435  injuredRate 0.60
  lostDetail [{soldierId:3014, lost:2964, injured:1780, wounded:1172, dead:12, total:2964}]
  deadRateBreakdown [{91000900, 0.05}, {91001000, 0.005}, {91001100, -0.05}, {91001401, -0.00065}]
  injuredRateBreakdown [{source_id:930004, value:0.60}]
```

- `lost = injured + wounded + dead` (55+21+16 = 92; 1780+1172+12 = 2964).
- Per-hero data is `soldierBeforeStart` only; there is no post-battle per-hero count.
- `deadRateBreakdown` / `injuredRateBreakdown` are signed source breakdowns and are the
  only entry point for decomposing casualty rates.

---

## 9. PARTIALLY CORRECTED — see section 15.3 (a role marker does exist)

- Only three effect pairs are role-dependent: `75072/75073` (HP), `75172/75173` (attack),
  `75272/75273` (defense). Defender id = attacker id + 1.
- `APS_science.json` encodes the same split three ways: `tab` (10 attacker / 11 defender),
  `science_id` prefix (`10xxxxx` / `11xxxxx`), and the effect id.
- A report carries **both** sets with identical values on every report in the pool, and has
  no reliable role marker (`fightResult` is sometimes undefined; `contentId` is inconsistent).
- Convention adopted: **left side = attacker, right side = defender**.
- Cross-check: defender HP `0.21` = the user's 21%; attacker HP `0.345` = 19.5% + 15%
  truck plunder = 34.5%.

---

## 10. LOCKED — crit values are already baked

```
50011 Crit Rate   = 0.8150   screenshot "Increased Critical Rate 44.50%"  -> 0.37 + 0.445
50012 Crit Damage = 2.2100   screenshot "Boost Crit Damage 21.00%"        -> 2.00 + 0.21
```

---

## 11. SUPERSEDED — see section 13

Adam (`heroId 50022`), report `1447880470762520751`:

```
unit hp = 50014 = 11,918,290
soldiers 545 x Unit HP 5782.41 = 3,151,413
```

Every effect on Adam named "Hero HP" other than `50014`:

```
50005    868,558.25
50006    950,304.50
50046     60,000.00
50060    515,329.03
50063    356,400.00
50064    356,400.00
50066  1,969,630.00
50084  1,738,053.63
51000    412,829.31
51001    433,264.34
52005    551,514.00
sum    8,212,283.06
```

`8,212,283.06 + 3,151,413 = 11,363,696` against `50014 = 11,918,290` — gap `554,594` (4.65%).
**Not closed.**

Unexplained candidates on the same unit: `50091 HP Conversion Percentage = 2070`,
`100000 = 8,137,604` (no dictionary name).

Screenshot hero HP `5.7M` versus report `10,548,878` (Swift) is still unexplained.

---

## 12. OPEN — remaining gaps

- Composition of the account-level base (`1100` / `1154` for `50065`) is not decomposed.
  T11 is a candidate source but the report exposes no T11 field, so it cannot be separated
  from report data alone.
- Morale chain: report `50160 = 15` / `30` versus screenshot Morale `830.25` — not solved.
- Hero HP decomposition (section 11).
- Swift 0.27x and Adam 0.35x damage shortfall in the simulator — root cause not located.
  Hero-skill same-group fallback was tested and disproved (80-report regression: 0 win
  changes, 0 flips, only 4 skills recovered).
- Battle duration compression (report 520: real 73.8s vs simulated 28.7s) unverified.
- `soldier_eleven_upgrade` `attr_add` pool is 79% missing from the export (section 6).

---

## 13. LOCKED — Adam Total Hero HP decomposition (screenshot IMG_4791)

Adam, UR Titan, level 175, March Size 545, power 8,137,604. Report `1447880470762520751`,
unit `heroId 50022`.

### 13.1 Total Hero HP = 6,566,274

| screenshot line | value | report effect | report value |
|---|---|---|---|
| Level Boost + Tier Boost | 1,710,124 + 333,030 = 2,043,154 | `50019` | 2,043,154.75 |
| Gear Boost | 868,558 | `50020` (= `50005`) | 868,558.25 |
| Building Boost | 575,329 | `50047` (= `50046` + `50060`) | 575,329 |
| Honor Bonus | 356,400 | `50063` | 356,400 |
| Drone Boost | 1,738,053 | `50084` | 1,738,053.625 |
| Excl. Weapon Boost | 433,264 | `51001` | 433,264.34375 |
| Overlord Trng. Boost | 551,514 | `52005` | 551,514 |

Sum of the report values = `6,566,273.969`, which is the screenshot total `6,566,274`.
The screenshot's eight line items sum to 6,566,272 because each line is rounded separately.

### 13.2 Aggregate effect ids in the 50015-50051 block

- `50019` = Level Boost + Tier Boost (HP). The two are **not** separately present in the report.
- `50020` / `50021` / `50022` = Gear HP / ATK / DEF, identical to `50005` / `50008` / `50010`.
- `50047` = `50046` (60,000) + `50060` (515,329.03) = Building HP.
- `50049` = `50048` (952.40) + `50061` (22,897.39) = Building ATK.
- `50051` = `50050` (190.50) + `50062` (2,017.27) = Building DEF.

So the report carries pre-aggregated display groups, not only raw sources.

### 13.3 Power decomposition

`100000` = 8,137,604, which is the power shown under the portrait.

```
100001  3,336,514
100002    340,320
100003  1,619,203.625
100004    178,200
100006  1,112,794.25
100008    318,941.47
100009    674,818.81
100010    556,812
sum     8,137,604.155   == 100000
```

`100006` = 1,112,794.25 equals the unit's `wp` field (weapon power).

### 13.4 Other confirmed ids on Adam

- `50079` = 545, the soldier count.
- `50015` Hero Attack 149,198.625 = screenshot 149.1K.
- `50017` Hero Defense 29,128.73 = screenshot 29.1K.
- `50011` Crit Rate 0.485, `50012` Crit Damage 2.21.
- `50091` / `50092` / `50093` conversion percentages 2070 / 2060 / 2060.

### 13.5 OPEN — battle HP is still not closed

```
Total Hero HP                          6,566,273.969
x (1 + 75072 PvP Attacking Hero HP 0.345) = 8,831,638.5
+ 545 soldiers x Unit HP 5782.41          = 3,151,413.45
                                          = 11,983,051.9
report 50014 / unit hp                   = 11,918,290
residual                                     +64,762   (0.54% over)
```

The multiplier that would close it exactly is `1.335128`, not `1.345`. One term is missing.

Also unexplained: `50006` (950,304.5), `50066` (1,969,630), `51000` (412,829.31) and one of
`50063` / `50064` are Hero HP effects on the unit that are **not** part of the displayed
Total Hero HP. Their role is unknown.

---
## 14. LOCKED (negative) — the 0.54% battle-HP residual is not a single effect

Report `1447880470762520751` (`~/Downloads/1447880470762520751.bin`, 69,821 bytes,
mtime 2026-12-15T21:38:43Z, duration 22.157s, fightResult 1, type 11).

### 14.1 No effect matches the residual

Adam residual = actual - predicted = `-64,756.5`. Search over all 166 effects on Adam:

| target | value | match |
|---|---|---|
| raw residual | 64,756.53 | none |
| residual / 1.345 | 48,146.12 | nearest `50016` = 48,446.125, 0.6% off — not a match |
| residual / 1.21 | 53,517.80 | none |
| residual / 1.6 | 40,472.83 | none |
| residual / 0.345 | 187,700.10 | none |
| residual / 0.21 | 308,364.45 | none |

The only pair summing to the residual is `50046 + 51051 = 64,749.48`. `50046` is already
inside `50047` (Building HP) and `51051` is a Hero **Attack** effect, so this is coincidence.

### 14.2 The residual is not stable across heroes

| heroId | side | army | residual |
|---|---|---|---|
| 50022 | 0 | missile | -64,756.5 |
| 50015 | 0 | missile | -272,418.3 |
| 50013 | 0 | missile | +30,268.8 |
| 50021 | 0 | air | +314,232.0 |
| 50016 | 0 | missile | -273,293.0 |
| 50006 | 1 | tank | +1,261,833.0 |
| 50007 | 1 | tank | +1,296,133.1 |
| 50008 | 1 | tank | +1,129,505.3 |
| 50009 | 1 | tank | +1,075,517.0 |
| 50010 | 1 | tank | +1,097,308.1 |

A single missing effect would produce a constant or a proportional residual. It does not,
so the 0.54% is not a missing term.

### 14.3 Root cause — the display-group id set is not universal

`impliedTotal = (unit hp - soldiers x Unit HP) / (1 + PvP boost)`
`A = 50019 + 50020 + 50047 + 50063 + 50084 + 51001 + 52005`

| heroId | side | army | impliedTotal | A | A/implied | missing ids |
|---|---|---|---|---|---|---|
| 50022 | 0 | missile | 6,518,128 | 6,566,274 | 1.0074 | - |
| 50015 | 0 | missile | 5,499,978 | 5,702,519 | 1.0368 | - |
| 50013 | 0 | missile | 6,979,795 | 6,957,290 | 0.9968 | - |
| 50021 | 0 | air | 6,273,885 | 6,040,255 | 0.9628 | 50047 |
| 50016 | 0 | missile | 5,366,602 | 5,569,794 | 1.0379 | - |
| 50006 | 1 | tank | 6,148,201 | 5,105,364 | 0.8304 | 50047 |
| 50007 | 1 | tank | 6,073,260 | 5,002,075 | 0.8236 | 50047 |
| 50008 | 1 | tank | 4,792,426 | 3,858,950 | 0.8052 | 50047 |
| 50009 | 1 | tank | 4,664,444 | 3,775,587 | 0.8094 | 50047 |
| 50010 | 1 | tank | 4,466,470 | 3,559,603 | 0.7970 | 50047, 51001 |

`50047` (Building Boost) is absent on all five side-1 heroes and on hero 50021; `51001` is
absent on hero 50010. The set of display-group ids present on a unit varies, so the 7-id sum
is Adam-specific and cannot be generalised.

### 14.4 `50014` is not the same kind of quantity as `50015` / `50017`

- `50014` = 11,918,290 = `unit.hp` = `unit.maxHp`, while the game displays 6.5M for Adam.
  It is an in-battle value.
- `50015` = 149,198.625 and `50017` = 29,128.73 match the screenshot's 149.1K / 29.1K, i.e.
  they are out-of-battle values.

So `50014` must not be read as the same kind of quantity as `50015` / `50017`.

### 14.5 Lead, unverified

`50016` = 48,446.125 and `50018` = 9,414.63 are unnamed and sit in the 50015-50022
display-group block. Adam's implied gap is 48,146.12, which is 0.6% away from `50016` — not a
match, but the block is still not fully identified.

---
## 15. CORRECTIONS and new locks (2026-12-15)

### 15.1 The report DOES carry T11 — at side level

Section 4 was wrong: only `unit` keys were inspected. `side` carries `soldierEleven`.

```
side 0 Account A     soldierEleven {"progressId":12066,
                      "effects":[{"id":50160,"val":15},{"id":50065,"val":100},
                                 {"id":50067,"val":2.32},{"id":50069,"val":0.66}]}
side 1 Account B     soldierEleven {"progressId":13018,
                      "effects":[{"id":50160,"val":30},{"id":50065,"val":154},
                                 {"id":50067,"val":3},{"id":50069,"val":1}]}
```

### 15.2 LOCKED — the account base is a constant plus T11

| effect | Account A report | T11 | constant | Account B report | T11 | constant |
|---|---|---|---|---|---|---|
| 50065 | 1100 | 100 | **1000** | 1154 | 154 | **1000** |
| 50067 | 10.28 | 2.32 | **7.96** | 10.96 | 3.00 | **7.96** |
| 50069 | 2.26 | 0.66 | **1.60** | 2.60 | 1.00 | **1.60** |
| 50160 | 15 | 15 | **0** | 30 | 30 | **0** |

Two independent accounts yield the same constants. The full per-soldier formula is:

```
UnitHP      = (1000 + soldierEleven[50065] + lw_soldier[soldierId][50065]) * (1 + 50076)
UnitAttack  = (7.96 + soldierEleven[50067] + lw_soldier[soldierId][50067]) * (1 + 50077)
UnitDefense = (1.60 + soldierEleven[50069] + lw_soldier[soldierId][50069]) * (1 + 50078)
```

Account A lv10: `(1000 + 100 + 2514) * 1.6 = 5782.40`, screenshot `5782.41`.

`progressId` 12066 / 13018 should map into `soldier_eleven_upgrade.json`, whose type-101 ids
run `11001..11100` (i.e. `11000 + progress`). That mapping is not yet verified.

### 15.3 LOCKED — `side.card.effects` is an attacker/defender marker

```
side 0 Account A     card.effects [{id:75072,val:0.15},{id:75172,val:0.15},{id:75272,val:0.15}]
side 1 Account B     card.effects [{id:75073,val:0.10},{id:75173,val:0.10},{id:75273,val:0.10}]
```

Pool check, 80 reports / 160 sides:

- attacker parity (75072/75172/75272) on side 0: **71**
- defender parity (75073/75173/75273) on side 1: **34**
- both parities in one side: **0**
- neither parity: 5
- no `card.effects` at all: 50

So it is a clean marker whenever present, but it is missing on 50 of 160 sides. Section 9's
"no reliable role marker" is therefore partly wrong: the marker exists, it is just not always
present.

### 15.4 REFUTED — defenders do get Building Boost (50047)

Pool cross-tab, 80 reports / 800 hero units:

- side 0: `50047` on **91 / 400** units
- side 1: `50047` on **99 / 400** units

Essentially equal, so `50047` is not role-dependent. `50046` and `50047` always co-occur
(identical counts), and `50047 = 50046 + 50060`.

Presence varies by report type, not by role:

| type | units | 50046 | 50047 |
|---|---|---|---|
| 11 | 10 | 9 | 9 |
| 13 | 10 | 3 | 3 |
| 14 | 10 | 1 | 1 |
| 20 | 20 | 6 | 6 |
| 8 | 130 | 51 | 51 |
| 9 | 120 | 14 | 14 |
| undefined | 500 | 106 | 106 |

Account A appears on both sides in the pool (30 on side 0, 40 on side 1) and has `50047` on 48
of his 70 units, so it is not even account-constant.

### 15.5 The display-group id set varies per unit

The side-1 hero of report `1447880470762520751` has HP effects Adam does not have, and lacks
ones Adam has:

- present only on side 1: `50039 Hero HP = 45,000`
- absent on side 1: `50019`, `50020`, `50047`
- present on both but outside the 7-id set: `50005`, `50006`, `50060`, `50064`, `50066`, `51000`

So section 13's 7-id decomposition is Adam-specific and cannot be generalised. The battle-HP
formula remains open.

---
## 16. LOCKED — the tactics card's 15% is in the report data

### 16.1 It appears twice, in two places

Report `1447880470762520751`, side 0 Account A:

```
side.card.cards    [{cardId:501201,level:7,slot:1},{cardId:501202,level:8,star:1,slot:2}]
side.card.power    4,867,500
side.card.effects  [{id:75072,val:0.15},{id:75172,val:0.15},{id:75272,val:0.15}]

side.buffs         75072 -> science 0.1950, card 0.1500
                   75172 -> science 0.1950, card 0.1500
                   75272 -> science 0.1950, card 0.1500
unit effects       75072 = 0.3450, 75172 = 0.3450, 75272 = 0.3450
```

Side 1 Account B:

```
side.card.effects  [{id:75073,val:0.10},{id:75173,val:0.10},{id:75273,val:0.10}]
side.buffs         75073 -> science 0.0400, card 0.1000   unit 0.1400
                   75173 -> science 0.0400, card 0.1000   unit 0.1400
                   75273 -> science 0.0350, card 0.1000   unit 0.1350
```

### 16.2 LOCKED — identity `unit[id] == sum(buffs[id])`

Pool, 80 reports, 797 units carrying each role id:

| id | n | buffs sum == unit | buffs empty |
|---|---|---|---|
| 75072 | 797 | 398 | 399 |
| 75073 | 797 | 399 | 398 |
| 75172 | 797 | 398 | 399 |
| 75173 | 797 | 399 | 398 |
| 75272 | 797 | 398 | 399 |
| 75273 | 797 | 399 | 398 |

Every case where `buffs` has entries for that id matches exactly. The remaining cases are the
**opposite-role** id, which carries a unit value but no `buffs` breakdown (e.g. side 0's
`75073 = 0.21`).

### 16.3 `buffs.src` vocabulary

`science` 9715, `deco` 2054, `other` 1125, `skin` 739, `extra` 661, `unit` 616, `card` 325.

### 16.4 Observed card contributions for the role ids

`src: "card"` values for 75072/75172/75272 run 0.01 .. 0.15 in 0.01 steps. 0.15 is the
maximum observed and appears on 7 sides in the pool. Defender ids 75073/75173/75273 run
0.01 .. 0.07.

### 16.5 Correction to an earlier reading

The 0.345 was previously explained as "19.5% + 15% truck plunder". The 15% is the
**tactics card** (`src: "card"`); the 19.5% is `src: "science"`.

### 16.6 Card definition tables

- `battle_card_star.json` (85 rows): `id, card_id, star, cost, attr, skill_list, power`.
  Holds `card_id` 501201 / 501202 / 501301 / 501302 with star 1..5.
- `battle_card.json` (130 rows): keyed by **`type`**, not `id`; `501201` sits in the `type`
  column. So `battle_card_star.card_id` joins to `battle_card.type`.
- `battle_card_change.json` holds these ids in `id_new`.
- `hero_skill_perform.json` also contains 501201/501202/501301/501302 in its `id` column,
  but that is an unrelated collision (`heroid` 50012 / 50013).

### 16.7 Blocked — the card's 0.15 cannot be derived from the tables

`battle_card_star.attr` dereferences to `{}` and `skill_list` pointers 57..76 are absent
from `vExt` (86 keys) — the same incomplete-pool defect as `soldier_eleven_upgrade`.
`battle_card.json`'s `attr_base` / `attr_up` are also pool pointers. So the report is
currently the only reliable source for the card's contribution.

---
## 17. LOCKED — defender gets no card buff; the cross-side pair contradicts the simple HP model

### 17.1 LOCKED — defender gets no card buff

Same account (Account A), same two cards (`501201` Lv.7 slot 1, `501202` Lv.8 star 1 slot 2,
power 4,867,500):

```
report 1447880432917318340   Account A side 0 (attacker)
  card.effects  [{75072,0.15},{75172,0.15},{75272,0.15}]
  buffs 75072 -> science 0.1950, card 0.1500

report 1447880434527928504   Account A side 1 (defender)
  card.effects  null
  buffs 75073 -> science 0.2100            (no card entry at all)
```

So `card.effects` being non-null is itself a role marker, stronger than id parity.

### 17.2 The pair is clean

Both reports are `type 8`, both have 61 `scienceEffects`, and the deco / skin buffs are
identical. Only 12 `buffs` entries differ:

- attacker ids 75072/75172/75272 present in A (science 0.195 + card 0.15), absent in D
- defender ids 75073/75173/75273 present in D (science 0.21), absent in A
- 75054/75154/75254 Missile Hero X Boost: 0.27 vs 0.2625

Nothing else changed, so the pair isolates the PvP role boost.

### 17.3 The pair contradicts the simple model

Hero 50021, identical build signature, n = 498 in both:

```
A: hp 11,302,059   boost 0.345
D: hp 11,117,848   boost 0.210
```

Under `hp = H(1+b) + n*U`:

```
H  = (11302059 - 11117848) / (0.345 - 0.210) = 184211 / 0.135 = 1,364,526
nU = 11302059 - 1364526 * 1.345 = 9,466,772   ->   U = 19,009.58
```

Both results contradict known values: `H = 1.36M` against a Total Hero HP of roughly 6.3M,
and `U = 19,009.58` against the screenshot Unit HP 5,782.40.

Other models tried, all inconsistent:

| model | A implies | D implies |
|---|---|---|
| `H(1+b) + nU` | H = 1,364,526 | (same by construction) |
| `H + nU(1+b)` | H = 9,466,771 | - |
| `(H + nU)(1+b)` | H + nU = 8,402,274 | H + nU = 9,188,304 |

So at least one assumption is wrong: either the per-soldier HP in battle is not the displayed
Unit HP, or the PvP boost does not multiply the whole hero HP.

### 17.4 What is still needed

One more independent constraint. Options that need no opponent data:

1. Total Hero HP breakdown screenshots for the other four heroes (50015 / 50013 / 50021 /
   50016). Adam's 7-id decomposition does not transfer: 50021 lacks `50047`.
2. A same-build pair with **different soldier counts**. The pool has 498 / 513 / 545 but never
   two counts inside one build+side+boost group, so `hp = A + B*n` cannot be fitted.
3. A same-build pair at a different soldier level (lv9 `50065 = 2064.3` vs lv10 `2514`).

---
## 18. LOCKED — Total Hero HP decomposition generalises to all five heroes

Screenshots IMG_4791 (Adam), IMG_4792 (Swift), IMG_4793 (Tesla), IMG_4794 (McGregor),
IMG_4795 (Lucius). Report `1447880470762520751`, side 0.

### 18.1 The id set

| screenshot line | effect id |
|---|---|
| Level Boost + Tier Boost | `50019` |
| Gear Boost | `50020` (= `50005`) |
| Building Boost | `50047`, or `50053` on Lucius |
| Honor Bonus | `50063` (= `50064`) |
| Drone Boost | `50084` |
| Excl. Weapon Boost | `51001` |
| Overlord Trng. Boost | `52005` |

### 18.2 Verification

| hero | heroId | `50019` | level+tier | building id | 7-id sum | screenshot | diff |
|---|---|---|---|---|---|---|---|
| Adam | 50022 | 2,043,154.75 | 2,043,154 | 50047 | 6,566,273.97 | 6,566,274 | -0.03 |
| Swift | 50015 | 1,177,612.38 | 1,177,612 | 50047 | 5,702,519.13 | 5,702,519 | +0.13 |
| McGregor | 50013 | 2,461,233.25 | 2,461,233 | 50047 | 6,957,290.06 | 6,957,290 | +0.06 |
| Lucius | 50021 | 2,367,157.25 | 2,367,157 | 50053 | 6,593,083.86 | 6,593,083 | +0.86 |
| Tesla | 50016 | 1,104,952.38 | 1,104,952 | 50047 | 5,569,794.03 | 5,569,794 | +0.03 |

Section 13's claim that the decomposition is Adam-specific is **wrong**: it holds for all five
heroes, with one id substitution on the Building slot.

### 18.3 The Building slot differs on Lucius

```
Adam / Swift / McGregor / Tesla   50046 = 60,000    50047 = 575,329    50060 = 515,329.03
Lucius                           50046 absent      50053 = 552,829    50060 = 515,329.03
```

`50047 = 50046 + 50060`. Lucius has no `50046` and its `50053 = 50060 + 37,500`.

### 18.4 `50015` / `50017` are out-of-battle for all five

| hero | report `50015` | screenshot | report `50017` | screenshot |
|---|---|---|---|---|
| Adam | 149,198.6 | 149.1K | 29,128.7 | 29.1K |
| Swift | 182,234.3 | 182.2K | 29,651.3 | 29.6K |
| McGregor | 127,559.8 | 127.5K | 28,574.5 | 28.5K |
| Lucius | 123,769.0 | 123.7K | 26,456.3 | 26.4K |
| Tesla | 185,730.6 | 185.7K | 29,440.0 | 29.4K |

### 18.5 Battle HP still does not fit

`hp = Total * (1 + 0.345) + n * 5782.40`

| hero | Total | n | unit hp | predicted | residual | implied U | effective boost |
|---|---|---|---|---|---|---|---|
| Adam | 6,566,274 | 545 | 11,918,290 | 11,983,047 | -64,757 | 5,663.6 | 0.33514 |
| Swift | 5,702,519 | 545 | 10,548,878 | 10,821,296 | -272,418 | 5,282.6 | 0.29723 |
| McGregor | 6,957,290 | 545 | 12,539,232 | 12,508,963 | +30,269 | 5,837.9 | 0.34935 |
| Lucius | 6,593,083 | 498 | 11,318,010 | 11,747,332 | -429,322 | 4,920.3 | 0.27988 |
| Tesla | 5,569,794 | 545 | 10,369,488 | 10,642,781 | -273,293 | 5,280.9 | 0.29593 |

Least squares `hp = a*Total + b*n` over the five points gives `a = 1.382920` (expected 1.345)
and `b = 4,969.82` (expected 5,782.40), max residual 274,664. Neither the fixed model nor a
free two-parameter linear model fits.

---
## Reproduce

```bash
export PATH=$HOME/.local/node20/bin:$PATH
cd sim-explore
node q-lw-soldier-full.mjs     # lw_soldier.json, all 46 rows
node q-eleven-upgrade.mjs      # T11 table expanded by type, dereferenced attr_add
node q-eleven-shape.mjs        # row shapes and vExt pointer coverage
node q-swift-hp.mjs            # both sides' unit stats + hero HP effects
```

Reading a report from Downloads (read-only):

```js
const raw = new Uint8Array(readFileSync(process.env.HOME + '/Downloads/1447880470762520751.bin'))
const r = read(raw)   // ../warlog/src/read.js
```

Reading a Lua-exported table: strip the `b'...'` wrapper from keys, take column positions
from `index` (1-based), and dereference pool-flagged columns through `vExt`.


---

## 19. Reduced-troop pair (1447880470762520751 / 1447880471324557328)

### 19.1 What actually changed between the two reports

| quantity | report A | report B | delta |
|---|---|---|---|
| troops `50079` (Adam/Swift/McGregor/Tesla) | 545 | 539 | -6 |
| troops `50079` (Lucius) | 498 | 492 | -6 |
| `50066` (Adam/Swift/McGregor/Tesla) | 1,969,630 | 1,947,946 | -21,684 |
| `50066` (Lucius) | 1,799,772 | 1,778,088 | -21,684 |
| `50060` | 515,329.03 | 495,329.03 | -20,000 |
| `50047` / `50053` | 575,329 / 552,829 | 555,329 / 532,829 | -20,000 |
| Total Hero HP, 7-id sum (Adam) | 6,566,273.97 | 6,546,273.97 | -20,000 |
| battle HP `50014`, all five heroes | - | - | **-62,898 / -62,899** |

`Δhp` is identical for all five heroes to within integer rounding, even though their
Total and troop counts differ.

### 19.2 `50066` is the pre-multiplier soldier HP pool

`50066 / 50079` = 3614.0000 exactly in both reports, for all five heroes.
3614 = 1000 (account base) + 100 (T11) + 2514 (`lw_soldier` 3014, soldier_lv 10).
Elsewhere in the pool the same ratio is 3006.16 for a different soldier type, so

```
50066 = n * (1000 + soldierEleven[50065] + lw_soldier[soldierId][50065])
```

### 19.3 The soldier-pool coefficient is LOCKED

Over the pool, pairs of rows with the same hero and an identical 7-id Total that differ
only in `50066` / `50068` / `50070` give

```
Δhp / Δ50066 = (1 + 50076) * (1 + 75060)
```

17 of 20 such pairs match to 2e-5. The three that do not all come from a single report
pair whose side-level data also differ (see 19.7).

### 19.4 `75060` is the battle HP boost, not `75072`

`75060` is 0.15 in every k = 1.84 sample and 0.20 in every k = 1.92 sample, matching
`k / (1 + 50076) - 1` exactly. `75160` / `75260` are its attack / defense siblings.
`75072` (0.345 for Account A) belongs to a different triple and is **not** the HP
multiplier. Section 18.5's use of 1.345 is wrong.

### 19.5 The alpha / beta ambiguity is resolved

```
Δhp = (1 + 75060) * ΔT + (1 + 50076) * (1 + 75060) * Δ50066
     = 1.15 * (-20,000) + 1.84 * (-21,684)
     = -23,000 - 39,898.56 = -62,898.56
```

Observed `-62,898.5`. Because the `50066` coefficient is locked independently by 19.3,
the coefficient on T follows uniquely: `(62,898.5 - 39,898.56) / 20,000 = 1.15`,
which is exactly `1 + 75060`.

```
alpha (on Total Hero HP)   = 1 + 75060                       = 1.15
beta  (per troop, lv10)    = 3614 * (1 + 50076) * (1 + 75060) = 6,649.76
```

Neither 5,782.40 (interface Unit HP) nor 5,999.75 survives. No T-only pair exists in
the pool, so this single equation plus 19.3 is the whole evidence for alpha.

### 19.6 The `50060` drop is a deco change, not a troop-count effect

`sides[0].buffs` entries for `50060`:

```
report A   deco 484,328.96875 + skin 11,000 = 495,328.96875   unit 515,329.03125   diff +20,000.0625
report B   deco 464,328.96875 + skin 11,000 = 475,328.96875   unit 495,329.03125   diff +20,000.0625
```

The `-20,000` comes from the `deco` source. `50060` does **not** depend on troop count.
The `+20,000.0625` is a constant offset from a source that is not in `sides[].buffs`.

### 19.7 Unit effects are not the complete input to battle HP

* For 31 ids the unit value differs from the sum of `sides[j].buffs` for that id:
  `50060` +20,000.0625, `50061` +1,302.40, `50062` +190.50, `50012` +2.048, `75050` +0.905,
  `75150` +0.945, `75250` +0.905, `76050` +0.312, `71000` +0.385, ...
* 16 buff ids never reach the unit effects at all: `50071`, `50101`, `50129`, `50212`,
  `50213`, `75054`, `75055`, `75067`, `75154`, `75155`, `75167`, `75254`, `75255`,
  `75267`, `75966`.
* 17 pairs in the pool have **identical unit effect lists** (160 effects, every value
  equal, and `sides[j].heroes[].effects` identical as well) yet different `maxHp`.
  Example: hero 50009, T 4,704,272.44, n 540, `50066` identical, hp 9,806,896 /
  9,879,821 / 9,788,665 across three reports. The side-level fields that differ are
  `buffs` (role-specific `75072`/`75073` family), `tech`, `powers.science`,
  `card.effects` and `extraPowers`.

This is why a hero constant could never be identified from unit effects alone.

### 19.8 The hero part of battle HP is still open

```
X = hp / (1 + 75060) - 50066 * (1 + 50076) - T
```

`X` is not a hero constant. Within one `heroId|level|rankLv` group it spans up to
2,172,998. It grows with level but not cleanly. Given 19.7 the missing input is most
likely one of the side-level channels that never reaches the unit effects.

### 19.8.1 Same-formation Missile Specialist opening comparison (mode 11, v8)

One pair of opening-only captures compares four exact Lv.1 Missile
Specialist carries with three, using the same original side and the same
4 Missile + 1 Aircraft formation. The four-source lineup carries
McGregor `501360`, Swift `501560`, Adam `502280`, and Tesla `501680`.
In the three-source lineup Fiona replaces Adam in the same slot and does
not carry `501470`; the other sources remain. The three common Missile
recipients and one Aircraft control have the same original instances,
positions, recorded builds, and prebattle troop entries. Each of these
four heroes keeps `75060/75160/75260` at nominal **+15%** in both
captures (each stored as the same float32 value), matching the displayed
formation bonus. No bonus normalization was applied.

| Matched originals (within one pair) | Opening fields | Four sources minus three |
|---|---|---|
| 3 Missile recipients: McGregor, Swift, Tesla | `75050/75150/75250` | **+7.5 percentage points in all nine** |
| 1 Aircraft control: Lucius | `75050/75150/75250` | No change in all three |
| Same Missile recipients | Separate Missile-type `75054/75154/75254` | No change |
| All four common originals | Reported `50015` ATK and `50017` DEF | Exactly unchanged |

Recorded opening and max HP agree within each of these rows. Opening HP
is higher in the four-source capture for McGregor (+98,966; +0.79%),
Swift (+47,242; +0.45%), and Tesla (+44,430; +0.43%), and unchanged for
Lucius. The compared fields have no populated writer reasons. The
opponent differs, the selected side's skin progress submessage differs,
and `76050` also changes for McGregor and Swift. This is strong
same-formation evidence that the extra Specialist is represented in
the **reported opening modifier pool** in these captures, not that it
alone caused the HP differences or raised final ATK/DEF. It does not
identify a stacking formula or establish the result in another mode.
Preserve the supplied opening stats; do not apply another +7.5% to
them. The comparison used opening fields only, with no outcome,
action, terminal-HP, or settlement inspection (source review:
`4ff0889`; WL-157).

### 19.9 Reproduce

```bash
node q-sec19b.mjs         # corrected totals, full effect diff of the two reports
node q-sec19c.mjs         # 1.15-model residual, full Adam effect dump
node q-pairs-split.mjs    # 50066-only / T-only pair search over the pool
node q-k-identify.mjs     # k grouping and the b = 75060 identification
node q-verify-75060.mjs   # 17/20 verification of k = (1+50076)(1+75060)
node q-buffs-gap.mjs      # unit value vs side buffs sum
node q-ownside-diff.mjs   # side-block diff of a degenerate pair
node q-deepdiff.mjs       # full field diff of a degenerate pair


---

## 20. Hero-type-specific research tech (army_type -> 7505x)

### 20.1 The hero type axis is `lw_hero.army_type`, not `lw_hero.type`

`lw_hero.type` is 1 for every hero. `lw_hero.army_type` takes three values over the 286
heroes: 1 (151), 2 (61), 3 (74). `army_job` is a separate axis (1: 97, 2: 173, 3: 16).

| army_type | heroes seen in the pool |
|---|---|
| 1 | 50006, 50007, 50008, 50009, 50010, 50026 |
| 2 | 50013 McGregor, 50015 Swift, 50016 Tesla, 50022 Adam |
| 3 | 50017, 50018, 50019, 50020, 50021 Lucius, 50027 |

### 20.2 Each army_type gets exactly one science effect triple

| army_type | HP | ATK | DEF |
|---|---|---|---|
| 1 | `75053` | `75153` | `75253` |
| 2 | `75054` | `75154` | `75254` |
| 3 | `75055` | `75155` | `75255` |

Verified over all 800 hero-unit rows in the pool:

```
army_type 1 -> 75053 : 277     army_type 2 -> 75054 : 190     army_type 3 -> 75055 : 330
army_type 1 -> NONE  : 1                                       army_type 3 -> NONE  : 2
```

797 of 800 rows match. No row ever carries two of the three and no row carries the wrong one.

In `sides[].buffs` all three appear with `src: "science"`, 160 sides each, so they are
research tech and not decoration, skin, card or unit.

### 20.3 The granting science lines

`APS_science.json`, `effect` column, format `effectId;value`:

| effect | science_ids | tabs | name / desc keys | lv1 -> max |
|---|---|---|---|---|
| `75053` | 30003200, 30012200, 140004100, 140010100 | 3, 14 | 211063 / 210173 | 0.01 -> 0.05, 0.02 -> 0.10, 0.0075 -> 0.075, 0.0075 -> 0.075 |
| `75054` | 30009200, 30018200, 150004100, 150010100 | 3, 15 | 211071 / 210174 | same |
| `75055` | 30006200, 30015200, 160004100, 160010100 | 3, 16 | 211067 / 210175 | same |

The ATK and DEF siblings follow the same pattern with the science_id suffix 100 / 200 / 300
(`75153` = 30002100, 30011100, 140004200, 140010200; `75253` = 30002300, 30011300,
140004300, 140010300). The nine `description` keys form one contiguous block 210167..210175,
ordered DEF, ATK, HP and inside each by army_type 1, 2, 3.

### 20.4 The type tech is not the battle HP multiplier

Section 19 locked the multiplier on `T + 50066 * (1 + 50076)` as `1 + 75060`, and that
still holds across types. In the pair where the two differ, hero 50021 (army_type 3) has
`75055` = 0.23 while the observed multiplier is 0.15 = `75060`.

The reduced-troop pair shows the same thing directly: `Δhp` is identical for all five
heroes even though four are army_type 2 (`75054` = 0.305) and one is army_type 3
(`75055` = 0.15). So the type tech cannot multiply `T` or `50066`; it must multiply a
component that did not change between the two reports, which puts it inside the open hero
residual of 19.8.

### 20.5 What the tables do not give

SUPERSEDED by 20.7. The reverse-engineered tables carry no localized text: `language.json`
is a language list (32 rows), `lw_army.json` has an empty `data`, `lw_soldier.name` is empty,
and the science `name` / `description` columns hold numeric localization keys only. The
labels do exist, but in the game locale, which `warlog/src/dict/effects.js` already carries.
The science tab names are still unresolvable (`tech_name_14` / `tech_name_15` /
`tech_name_16`).

`lw_hero.army_type` (1/2/3) and `lw_soldier.type` (1/2/3, soldier ids 3xxx / 4xxx / 5xxx)
look like the same axis, but the pool does not confirm it: Account A's five heroes are
army_type 2 and 3 while every one of them carries soldier 3014 (`lw_soldier.type` 1).

`soldierEleven.progressId` does resolve. 12066 is `soldier_eleven_upgrade` row
`[12066, type 102, stage 0, progress 66]` and 13018 is `[13018, type 103, stage 0, progress 18]`.
The table's id space is 5 major groups x 4 sub groups (`11..14`, `21..24`, `31..34`,
`41..44`, `51..54`), so the sub digit 02 / 03 is a plausible troop-type code, but nothing
in the data ties it to `army_type`.

### 20.6 Reproduce

```bash
node q-armytype.mjs       # army_type table, science rows for the 7505x triples
node q-type-tech.mjs      # science ids per effect + 800-row contingency table
node q-hero-type.mjs      # per-hero 750xx values inside one report
node q-eleven-type.mjs    # progressId -> soldier_eleven_upgrade row
node q-type-label.mjs     # effects.js locale names for the 7505x triples + army_type cross tab
node q-type-label2.mjs    # second labelled effect families vs army_type
node q-tab-names.mjs      # aps_science_tab rows 3 / 14 / 15 / 16
```

### 20.7 LOCKED — army_type 1 / 2 / 3 = Tank / Missile / Aircraft

`warlog/src/dict/effects.js` (generated from `lw_effect_number` plus the game locale) carries
the localized names, and the three HP effects are already labelled:

| effect | English label |
|---|---|
| `75053` | Tank Hero HP Boost |
| `75054` | Missile Hero HP Boost |
| `75055` | Aircraft Hero HP Boost |

The ATK and DEF siblings follow the same order (`75153`/`75154`/`75155` and
`75253`/`75254`/`75255`), and the dict `seq` runs 1..9 in exactly that order: HP 1-3,
ATK 4-6, DEF 7-9. Combined with 20.2 the mapping is:

| army_type | type | HP | ATK | DEF |
|---|---|---|---|---|
| 1 | Tank | `75053` | `75153` | `75253` |
| 2 | Missile | `75054` | `75154` | `75254` |
| 3 | Aircraft | `75055` | `75155` | `75255` |

Two independent confirmations on the pool (80 reports, 800 hero-unit rows):

1. `75053/75054/75055` against `army_type` is a perfect diagonal with no off-diagonal cell
   at all: 277 / 190 / 330 on the diagonal, 0 everywhere else.
2. Four further labelled families — `75066-68` (base HP), `75166-68` (ATK), `75266-68`
   (DEF) and `75965-67` (damage) — are diagonal-dominant in the same orientation. For
   `75066-68`: at1/idx0 260, at2/idx1 162, at3/idx2 292, against off-diagonal cells of
   25 to 68.

`75957-59` (damage caused by Tank / Missile / Aircraft heroes) is present on every hero
row regardless of type (277/277/277 for army_type 1), so it is squad-wide, not per-hero.

`50072` / `50073` / `50074` (Tank Hero March Size / Missile Vehicle Hero March Size / Aircraft Hero March Size) never appear in unit effects in
this pool, so they could not be used as a third check.

## 21. Type-specific HP components, the locale, and the accuracy of the locked model

### 21.1 CORRECTED — the HP component id block is per army_type

Section 18 defined Total Hero HP as the sum of `[50019, 50020, 50047|50053, 50063, 50084,
51001, 52005]`. That is wrong for tank heroes: the building component lives in a different
id block per army_type, and the blocks are mutually exclusive with zero leakage across
800 hero-unit rows.

| army_type | type | block | building id | building mean |
|---|---|---|---|---|
| 1 | Tank | `50039..50044` | `50040` | 510,998 |
| 2 | Missile | `50046..50051` | `50047` | 575,458 |
| 3 | Aircraft | `50052..50057` | `50053` | 502,226 |

Presence is 277/278, 190/190 and 330/332, and no row of one type ever carries an id from
another type's block.

### 21.2 The apparent type HP gap was mostly an artifact

Recomputing the section 19.8 residual `X = hp/(1+75060) - 50066*(1+50076) - T` with the
type-correct building id:

| army_type | X median, old T | X median, corrected T |
|---|---|---|
| 1 Tank | 836,299 | **329,255** |
| 2 Missile | 325,801 | 325,801 |
| 3 Aircraft | 393,869 | 393,869 |

The tank residual loses 507,044, which is almost exactly the missing `50040` component.
After the correction the three types sit within 329k / 326k / 394k of each other, so the
large tank-vs-missile HP gap reported in 20.4 was an artifact of the wrong T definition,
not a real type effect.

### 21.3 The game locale resolves the tech and tab names

`sim-explore/re/{en,zh_CN,de}.json` is the locale that `tools/dict/build_effects.py` reads.
It resolves the keys section 20 left open:

| key | English label |
|---|---|
| 211063 | Track Fortification I |
| 211071 | Missile Expansion I |
| 211067 | Wingman Tactics I |
| 210173 | Tank Hero HP Boost |
| 210174 | Missile Hero HP Boost |
| 210175 | Aircraft Hero HP Boost |
| `tech_name_14` | Tank Mastery |
| `tech_name_15` | Missile Mastery |
| `tech_name_16` | Aircraft Mastery |

So the tabs in 20.3 are named as well, and the three science lines are Track Fortification
(tank), Missile Expansion (missile) and Wingman Tactics (aircraft).

### 21.4 Profession (career) is an invisible channel

`player_career.json` has 50 rows: 5 careers x 10 levels, with `effect` and `effect_add`
pointing into `career_effect.json` (60 rows). The careers are distinguished by icon asset:
`B_FB_IC_nongfu` (type 1), `B_FB_IC_lueduozhe` (type 2), `B_FB_IC_shangren` (type 3), and
`B_FB_IC_jianshezhe` (types 4 and 5). The career names (keys 395100..395104) are **not** in
the locale dump, so the careers cannot be named from the data.

The effect descriptions that do resolve show the split the user described: career type 1
carries repeated troop attack and defense (locale placeholder `{0}`) effects across its levels,
while types 3 and 4 carry Gold Boost, Construction Speed, Research Speed, Warehouse Capacity, and Farm Count — economic
and construction only. Type 5 has one combat-looking entry (`10413`, 5%).

**Career buffs do not appear in the report.** Across all 80 reports `sides[].buffs` has
only `src` values `card`, `deco`, `extra`, `other`, `science`, `skin`, `unit`, and
`sides[].powers` has only `science`, `deco`, `honor`, `skin`, `card`, `formation`,
`dominator`, `soldier`. There is no career channel, so profession is a candidate for the
unexplained part of the hero residual, and it cannot be identified from report data alone.

### 21.5 How close the locked model is

On the 657 rows that carry the complete type-correct component set:

| model | tank | missile | aircraft |
|---|---|---|---|
| locked, coefficient 1 on every component, X = 0 | 3.55% | 3.51% | 4.39% |
| locked + per-type median X | 1.75% | 1.88% | 1.42% |

Values are median relative error on battle HP; p90 is 4.3-5.2% and the worst case 8.4%.

A free per-component least-squares fit reaches 0.70% / 0.76% / 1.20% median error, but it
is **not** a usable formula: the coefficients are unstable across types (`BLD` comes out
0.32, 1.69 and 0.97) and they contradict the alpha = 1.15 lock on the building component
from 19.5. The components are collinear across players, so that fit is overfitting and
must not be written into the model.

### 21.6 Version note

The reverse-engineered tables come from APK 1.0.328. Report `version` is available on
every report in the pool; the locked constants should be re-checked whenever the report
version moves.

### 21.7 Reproduce

```bash
node q-type-comp.mjs    # per-army_type effect id census, 500xx/510xx/520xx
node q-type-bld.mjs     # type-specific building block, X before and after the fix
node q-type-fit.mjs     # per-type component fits and the accuracy table
node q-locale.mjs       # locale resolution of science names, tabs and career effects
node q-career2.mjs      # career tables and the buffs src census
```

## 22. Hero skills: how they are released and when a buff applies

### 22.1 The tables

`lw_hero_skill.json` has 2843 rows and carries everything about release. `lw_buff.json` has
881 rows and resolves a buff id to its effects. `lw_hero_skill_effect_pvp.json` (1967 rows)
holds the PvP overrides (`pvp_actionType`, `pvp_buff_ID`, `pvp_cast_interval`, ...), and
`lw_hero_skill_effect.json` (150 rows) is presentation only.

### 22.2 Release mechanics

| column | meaning | distribution |
|---|---|---|
| `triggerType` | 0 = CD-driven active, 2/3/6/4/7 = triggered passive | 0: 1776, 2: 470, 3: 355, 6: 218, 4: 14, 7: 10 |
| `actionType` | what the cast does | 1: 1301, 3: 825, 2: 696, 4: 20, 5: 1 |
| `apType` | 0 = on cooldown, 1 = on action points | 0: 1773, 1: 1070 |
| `is_normal_attack` | the hero's basic attack | 1: 783 |
| `skill_cat` | 2 is the Overlord set (800xxx ids) | 0: 2346, 1: 382, 2: 115 |
| `attack_interval` | cooldown in ms | median 10,000, max 10,000,000 |
| `pre_cd` | delay before the first cast, ms | median 1,000 |
| `priority` | cast order | 1: 1333, 2: 917, 3: 253, 4: 81, 5: 34 |
| `cast_interval` | always empty | 0 rows |

Worked examples: 700105 Anti-Armor Rocket is `triggerType` 0, `attack_interval` 9000, `pre_cd` 7000,
and its description says "CD: 9 s". 502130 Super Sensing is `triggerType` 2, 502125 Silver Armor is 3,
502180 Shield Breaker is 6 (triggered when a shield breaks).

`attack_interval` is not the whole cadence. For basic attacks the measured gap between two
casts equals it exactly (502145 1000, 800004 1500, 500645 1600, 500845 1250, 500945 1550,
501545 1350, 501005 1450), but for other skills the log disagrees: 700105 measures 7000 against
a declared 9000, 502605 measures 1730 against 4000 (measured before the
counter-isolated refit, which fits the declared 1,000/4,000), 501755 measures 675 against 1350. The
log stays authoritative, which is what `src/dict/skillmodel.js` and `src/dict/castinterval.js`
already do.

### 22.3 Action log semantics

An action is `{id, order, casterIndex, phase, skillId, targets, effectId, time, actionParamType}`.

* `phase` 11 is the cast event: it never carries targets or an `effectId`.
* `phase` 1, 2, 3, 5, 7 are the effect events: they always carry an `effectId` and usually targets.
* `effectId` is `skillId * 10` (734063 -> 7340630, 800023 -> 8000230). It is not a buff id.
* `time` is milliseconds since battle start (max equals `duration * 1000`), but it is missing on
  part of the log: in one 1088-action report 36 actions have no `time`, and the first 14 actions
  are all among them. First-cast timing read from `time` alone is therefore unreliable.

### 22.4 The three buff channels — this answers "battle start or on cast"

| column | distinct ids | in unit effects | in side buffs | in action effectId | when it applies |
|---|---|---|---|---|---|
| `property` | 13 | 12 | 0 | 0 | **already there when the battle starts** |
| `property_out_of_battle` | 17 | 0 | 0 | 0 | **baked into the pre-battle snapshot, invisible in the report** |
| `buff` | 673 | 0 | 0 | 0 | **only after the skill is cast** |

`property` ids: 75953, 76052, 75250, 75150, 76053, 75952, 76050, 50011, 75951, 75050, 50012,
76106, 75251.

`property_out_of_battle` ids: 252, 313, 499, 807, 810, 812, 814, 816, 818, 1105, 1108, 1110,
1112, 1114, 1116, 2378, 2451. Super Sensing ("Own HP, ATK, and DEF +20%; Skill Cooldown Speed +10%")
is one of these: its +20% never appears in the report at all.

### 22.5 LOCKED — the passive value formula

`property` and `lw_buff.para` share one format: `effectId;value;perLevel`.

```
effect value = value + perLevel * skillLv
```

Verified exactly where a single skill feeds the effect: 75952 gives 0.242 at lv1, 0.260 at lv10,
0.280 at lv20, 0.306 at lv33, 0.312 at lv36, 0.314 at lv37; 75951 gives 0.260 / 0.272 / 0.300 at
lv10 / lv16 / lv30; 75251 gives 0.750 at lv30; 76052 gives 0.392 at lv28 and 0.404 at lv31.
The increment is per level, not per level above one. Where several skills or other sources feed
the same effect id the unit value is their sum, so a single-skill check fails there (75050
aggregates to 1.07536).

### 22.6 The buff chain

`skill.buff` -> `lw_buff.id` -> `para` (`effectId;value;perLevel`), `buff_time` (duration),
`additive_type`, `is_debuff`, `max_level`. The raw `buff_time` value below is an index into
this table’s value pool, not a duration in seconds. In particular, index 14 resolves to
`[8000, 0]` for [Murphy’s exact marker](V41-MURPHY-BARRIER-DURATION.md).

| skill | buff | para | raw time index | note |
|---|---|---|---|---|
| 500655 Ironclad Barrier II | 500615 | `76051;0.2;0.003` | 14 | |
| 502155 Knight’s Spirit II | 502115 | `76052;0.1;0.0033` | 14 | |
| 502155 Knight’s Spirit II | 502119 | `76052;0.15;0` | 14 | |
| 502155 Knight’s Spirit II | 502120 | `0.025;0;0` | 14 | `additive_type` 3, first field is not an effect id |
| 800014 Overlord’s Armor | 800014 | `75974;0.35;0.004` | 13 | |
| 800014 Overlord’s Armor | 800050 | `76050;0.04;0.001` | 1 | |
| 502180 Shield Breaker | 502121 | `0.025;0;0` | 8 | `additive_type` 3 |
| 700105 Anti-Armor Rocket | 700105 | `76100;0.25;0` | 11 | `is_debuff` 1 |

### 22.7 Coverage

The pool equips 315 distinct skills and casts 254 of them. `src/dict/skillmodel.js` was built
from 65 reports and held 234 entries, leaving 20 skills the pool actually casts without one.

**FIXED.** All 20 are cast only inside `reports_given.csv` (16 reports), which the generator had
never seen. A second generator run over that file produced measured entries for 18 of them, and
those were merged into the dictionary: 234 -> 252 entries, the original 234 untouched. The 18 are
`500815` (hero 50008), `501963` (hero 50019) and 16 drone chip skills; `src/dict/castinterval.js`
gained the four of them that repeat (`500815`, `501963`, `724048`, `744027`), 125 -> 129 entries.
Every one of the 18 now survives `loadoutOf`.

**The other two cannot be measured.** `501964` and `501965` are cast by `casterIndex` 23, which
has `sideOfIndex` -1 and no unit in the report: a summon the report does not describe. No unit in
the pool carries a `summonId`, so the cast cannot be attributed to a hero or a drone, and no unit
equips either skill, so `loadoutOf` never looks them up. The generator skips them and that stays
correct.

`loadoutOf` keeps a carried skill only when its entry has `intervalMs > 0`, or `firstCastMs != null`
and it damages, buffs or shields; a pure passive never enters the cast list, which is correct,
because its `property` is already in the unit snapshot.

Four tests in `tests/sim4.test.js` used the now-measured skills as their "the pool never saw this
star" fixture; they were moved onto `700104`, `700103`, `714020` and `714040`, which still have no
entry, so they keep exercising the same group fallback.

### 22.8 50046 / 50047 — resolved

They never appear in `sides[].buffs`. Their presence is a function of the hero type alone:

| type | rows | first id | present | second id | present |
|---|---|---|---|---|---|
| tank | 273 | 50039 | 272 | 50040 | 272 |
| missile | 177 | 50046 | 177 | 50047 | 177 |
| aircraft | 331 | 50052 | 329 | 50053 | 329 |

Within missile heroes both ids are present in 100% of rows across every report type in the pool
(8, 9, 11, 13, 14, 20). The earlier reading that they come and go with the report type was an
artifact of counting across all heroes, because tank and aircraft heroes never carry them.
Lucius has no 50046 because he is an aircraft hero and carries 50052 instead.

50046 is not one of the seven Total Hero HP components and is not shown in the interface
breakdown. Its observed values are multiples of 5,000 between 25,000 and 60,000, so it looks
like a discrete table value (rank or star). What it contributes to battle HP is still open; it
is a candidate for part of the residual X of 21.2.

### 22.9 Reproduce

```bash
node q-skill-census.mjs   # skill table census, locale names, pool coverage
node q-skill-cast.mjs     # measured cast gaps against the table, buff channel classification
node q-action-sem.mjs     # phase / effectId / time semantics of the action log
node q-buff-prop.mjs      # lw_buff chain and the passive value formula check
node q-50046.mjs          # 50046 / 50047 presence by hero type and report type
```

## 23. The battle HP formula, recorded for later use

Not wired into the simulator: the engine reads `u.hp` from the report and this formula is only
meant for a what-if path that has no report HP. It must never override a report's own HP.

```
hp = (1 + 75060) * [ T + 50066 * (1 + 50076) + X ]

T  = 50019 + 50020 + BLD(army_type) + 50063 + 50084 + 51001 + 52005
BLD = 50040 (tank) | 50047 (missile) | 50053 (aircraft)
X  = 329,255 (tank) | 325,801 (missile) | 393,869 (aircraft)
```

`X` is a per-type median measured on the pool, not a derived term. Component identity, checked
on report 1447880470762520751 hero 50022 against the interface breakdown:

| id | component | value |
|---|---|---|
| 50019 | Level + Tier | 2,043,154.75 |
| 50020 | Gear | 868,558.25 |
| 50047 | Building | 575,329 |
| 50063 | Honor | 356,400 |
| 50084 | Drone | 1,738,053 |
| 51001 | Exclusive weapon | 433,264 |
| 52005 | Overlord | 551,514 |
| | sum | 6,566,273 (interface Total 6,566,274) |

Accuracy on the 657 rows with a complete component set: median relative error 1.42-1.88%,
p90 4.3-5.2%, worst case 8.4%. See 21.5 for why the free per-component fit is not usable.

## 24. Wiring 50151 / 50153 / 50154 / 75150 / 75154 into the engine: what the pool says

Measured on the 80 reports of the pool, 26,561 hero-on-hero hits (21,869 non-critical).

### 24.1 Which channel each id lives in

`src/buffmodel.js` only ever sees effects a **cast** hands out (`carried` in `src/sim4.js`); a
unit's own static effects are read nowhere except attack, defence, crit rate, crit damage and the
resistance package `src/scalemodel.js` reads. So adding these ids to `DEALT_EFFECTS` /
`TAKEN_EFFECTS` would change nothing at all.

| id | name | as a cast buff in the skill table | as a static unit effect |
|---|---|---|---|
| 50151 | Damage Boost When Countering Enemies | none | 305 of 800 units |
| 50153 | Reduce Chances of Taking Critical Hits | none | 797 of 800 |
| 50154 | Reduced Damage from Critical Hits | 4 entries, all dominator skills (800023/800024/800025, values -0.06 to -0.074, landing on enemies) | 681 of 800 |
| 75150 | Boost Hero Attack | none | 797 of 800 |
| 75154 | Missile Hero Attack Boost | none | 190 of 800 (missile heroes) |

### 24.2 The attack boosts: 7515x is a real multiplier the engine misses, 75150 is not

Fixed-effects regression of `log(damage / attack / (dealt x taken))` on the caster's static
boosts, inside each (skill, skill level) cell:

| predictors | 75150 | troop boost (75153/75154/75155) |
|---|---|---|
| both | 0.031 (se 0.130, t 0.2) | 1.113 (se 0.252, t 4.4) |
| 75150 alone | 0.277 (se 0.115, t 2.4) | - |
| troop alone | - | 1.141 (se 0.224, t 5.1) |

A coefficient of 1 means damage per point of attack rises one-for-one with the boost, i.e. the
boost is **not** inside effect 50015. That is the case for the troop-type attack boost. 75150
carries nothing once the troop boost is controlled for, which is what "already inside the
attack the report gives" looks like - so multiplying a hit by it would count it twice.

Wiring the troop boost needs the state the ratio was measured in, the way `buffState` and
`src/dict/counterstate.js` carry it: a generated per-skill mean over the hits the ratio was
measured on, or a hit is scaled by a boost the measured ratio already carries.

### 24.3 50151: a real signal on countering hits, entangled with the counter itself

Within one caster, the log effect of the relation to the target (non-critical hits):

| relation | caster carries 50151 | caster does not |
|---|---|---|
| caster counters the target | +0.2252 (112 casters) | +0.1169 (166 casters) |
| target counters the caster | -0.3118 (88 casters) | +0.0743 (107 casters) |

The difference on countering hits is +0.108 log, and the median value of 50151 is 0.100
(`log(1.10)` = 0.095). But the baseline is already +0.117 without the effect, and units that
carry it also deal 31% less when they are the countered side - which is the direction the
engine's fitted `counter` parameter works in. `src/counterstate.js` measures the counter state
a ratio was measured in, and `src/sim4.js` does not use it: line 499 applies `counterOf`
absolutely. Until that is wired, 50151 has no state to be divided by.

### 24.4 50153 and 50154: real, but not at their nominal (1 - v)

Paired design - the same caster on the same target, so target toughness cancels:

| target 50154 | pairs | median crit multiplier | caster critMult | ratio |
|---|---|---|---|---|
| 0 | 15 | 2.173 | 2.093 | 1.038 |
| 0.1 | 21 | 2.467 | 2.120 | 1.164 |
| 0.3 | 143 | 1.950 | 2.150 | 0.907 |
| 0.4 | 310 | 1.938 | 2.163 | 0.896 |

The nominal readings predict 1.290 (whole hit x 0.6) or 1.690 (crit bonus x 0.6) at 50154 = 0.4;
the log shows 1.938, about a 10% cut, a quarter of the nominal one.

Crit chance against the caster's own 50011, by the target's 50153 (470 pairs whose target
carries no 50152, so the control is clean):

| target 50153 | observed / caster rate | 1 - 50153 |
|---|---|---|
| 0.020-0.022 | 0.87-1.03 | 0.98 |
| 0.071-0.080 | 0.55-0.94 | 0.93 |
| 0.171-0.176 | 0.46-0.62 | 0.83 |
| 0.221-0.231 | 0.43-0.49 | 0.77 |

The reduction is real and monotone but two to three times stronger than `(1 - v)`. Both effects
also correlate with general target toughness outside crits (a target without 50154 takes 2.5x
the normal-hit damage too), so the nominal share cannot be read off the log.

The engine's own crit roll is the largest gap this exposes: it predicts a crit share of 0.478
from the caster's 50011 while the pool shows 0.272. A fitted `rate` absorbs the level, but not
the difference between units.

## 25. What went into the engine on 2026-12-16, and what did not

### 25.1 Wired

| what | where | how |
|---|---|---|
| the troop counter | `src/sim4.js` through `counterOver` | over the state `src/dict/counterstate.js` measures, as the docs already described; the code had applied `counterOf` absolutely |
| the troop-type hero attack boost 75153/75154/75155 and the counter boost 50151 | `src/sim4.js`, `src/dict/staticstate.js`, `scripts/staticstate.mjs` | `(1 + boost)`, and `x (1 + 50151)` on a hit whose caster counters its target, divided by the mean the skill's ratio was measured under |
| what a target does to a critical hit: 50153 and 50154 | `src/critmodel.js` | measured coefficients 2.7617 (chance) and 0.2749 (damage), not the nominal share |

The static table agrees with the ratio table on the hit count of all 59 skills the 65-report
pool measures; a second run over `reports_given.csv` adds the one skill that pool never cast,
and the three drone skills that carry no counter state need none, because the engine gives a
drone no troop type.

### 25.2 Not wired

- **75150 Boost Hero Attack**: no independent effect once the troop boost is controlled for, so
  it is already inside effect 50015. Multiplying a hit by it would count it twice. The entry it
  has in `DEALT_EFFECTS` is dead: no cast buff in the measured skill table carries it.
- **50011 crit rate and 75650 attack speed as cast buffs**: for the reason `src/buffmodel.js`
  gives, unchanged.
- **50151 as a live buff**: no cast buff in the table carries it; only the static effect is read.

### 25.3 Measured

Two worktrees on the same commit, one with the three files and one without, built-in v4, the 80
reports of the pool, 150 runs, no fit:

| | Win accuracy | Brier | Damage-share MAPE | Duration MAE |
|---|---|---|---|---|
| before | 83.75% | 0.1462 | 100.2% | 10.6 s |
| after | 85.0% | 0.1256 | 100.3% | 11.1 s |

The built-in parameters were never fitted for this. The `rate` of a stored model was fitted
against the old engine, so the model has to be re-fitted before the numbers on the site mean
anything.

## 26. What the two 0% screenshots turned out to be, and what the engine still gets wrong

### 26.1 The report the screenshots came from

Both screenshots show Account A on the left. Report 1447880387786606626 (type 8, 64.548 s) is the
second of them: side 0 Account A 57.71M against side 1 Account C 64.93M, five aircraft heroes.
`fightResult` is 1, Account C is down 3182 of 3182 and Account A is down 2945 of 3088, so Account A
won; `src/analyze.js:197` reads `fightResult === 1` as the attacker winning. The expectation on
record for that screenshot is about 15%, which is the opposite direction. Not resolved.

### 26.2 The cooldown was never shortened

501545 Targeted Strike II casts on 47 cooldown ticks (phase 11) at a spacing of exactly 1350 ms: the
first at 1350, the last at 63450, (63450 - 1350) / 46 = 1350.0, and the table declares
`pre_cd = attack_interval = 1350`. Super Sensing carries 75750 = 0.1 on all ten heroes but only
shortens a tactic: 501555 declares 10000 ms and is cast every 9090 ms, while every normal attack
follows the table. The only other cooldown effects in the table are 75650, a battlefield buff
Account C's five heroes and the gorilla carry (buffId 502124 at 0.06 from 502165 / 502190, and
501742 at 0.2 from 501765 / 501775) which puts their normal attack cadence at 943 ms = 1000 /
1.06, and Rapid Start and Command: Ultimate Reset, neither of which is on the field.

### 26.3 The engine's one hit per cooldown tick is right on the pool average

Over the 65 reports of the pool 501545 has 323 cooldown ticks, 1.29 target declarations and 1.02
damage events per tick, so `enemyCount = modeReaching(s.enemyTargets)` at one hit per cast is
correct on average. In this one fight it is 1.57 per tick, because the five enemy aircraft sit
inside the splash radius; the engine has no positional model and should not be tuned to it. The
extra hits are real hits rather than damage-over-time ticks: the first hit of a tick averages
0.405M with 52% criticals, the extra hits average 0.511M with 71%, and the splash also lands on
the primary target itself (5.6% of pool ticks carry a repeated target).

### 26.4 Ruled out as the cause of 0%

| hypothesis | measurement |
|---|---|
| the engine schedules too few hits per cast | pool average 1.02 damage events per tick against the engine's 1.00 |
| crit is crushed by the target's live buffs | crit explains 1.15-1.25x per hit, and no live 50153 exists in this fight |
| dividing the buff state out of each hit before taking the median ratio | error 0.29-1.70 against 0.50-1.36 for the ratio as it is |
| folding the unit's static dealt and taken effects into the state | rescales both sides alike, B/A 2.49 to 2.61 |
| the defence cut | both sides sit at 28-34k defence and no defScale from 0 to 1e9 moves B/A off 2.5 |

### 26.5 Where the 0% does come from

| | reported | engine | ratio |
|---|---|---|---|
| Account A damage per second | 1.557 M/s | 1.541 M/s | 0.99x |
| Account C damage per second | 1.095 M/s | 2.823 M/s | 2.58x |
| Account C damage in total | 70.7M | 83.0M | 1.17x |
| fight length | 64.5 s | 29.4 s | 0.46x |
| Account A damage taken per second | 1.055 M/s | 2.41 M/s | 2.28x |

Account A's output rate is right and Account C's total is only 17% high; the fight ends 2.2 times
too early because Account A's heroes die too fast. The per-hit side of that gap is the buff-state
normalisation: the targets on Account A's side sit at a live taken modifier of 0.27-0.34 and those
on Account C's side at 0.58-0.64, while `buffState.taken` in the dictionary is the pool mean of
0.36-0.50, so the engine multiplies Account A's hits by 0.61-0.93 and Account C's by 1.31-1.97.
About 2.4x of the gap is still unaccounted for and sits in the fitted multipliers.

### 26.6 Triggered skills need no on-demand scheduling

`triggerType` in the skill table decides when a skill fires: 0 on its own cooldown, 2 an
out-of-battle passive, 3 an in-battle passive, 4 on leaving the field, 6 when `triggerParam`
fires. 218 of the 2843 skills are type 6 and 14 are type 4. In this fight the triggered skills
share their trigger's ticks exactly - 501561 and 501562 with 501555's seven ticks at
9090-63630, 501961 with 501955's - so scheduling them on their own clock is equivalent in
cadence. The engine also does not lose casts that fall on the same moment: it draws one cast
per pass and loops at that moment until every due cast has fired, which the trace confirms.
501963 Pebble Strike! is type 4 but fires at 18180, 36360 and 54540, a fixed cadence, and 502180 and
502190 fire every 2000 ms where the table says 1000; `scripts/castinterval.mjs` takes the table
value unless every report agrees within 2%, so both are deliberate rather than defects.

### 26.7 In-battle passives are dropped, and their values are static

The persistent in-battle passive (triggerType 3) and the troop-type enhancement (triggerType 2) have no entry in
`src/dict/skillmodel.js`, because `scripts/skillmodel.mjs` only records a skill that has a
phase-1 cast, and `droppedOf` lists them all. Their values are already baked into the unit's
static effects: effect 76050 is 0.569 / 0.569 / 0.621 / 0.365 / 0.300 on Account A's five heroes
and 0.440 / 0.440 / 0.363 / 0.363 / 0.363 on Account C's. `staticFields` in `src/sim4.js` reads
only the troop boost, the counter boost and the crit-taken effects, so none of it reaches the
simulation.

### 26.8 Skill level is not read at all

A report carries a level per skill: this fight has 33 entries at level 1, 12 at level 3 and 18
at level 40, among others. `loadoutOf` maps `skillId` and drops `skillLv`. The table's level
curve is value = base + growth * (level - 1), which holds where it can be checked: unit 5's
501625 (effect 75952) at level 40 comes to 0.318 against a static 0.320.

### 26.9 The per-hero skill table

`tools/dict/build_heroskills.py` builds `src/dict/heroskills.js` from the hero and hero-skill
tables: 23 battle heroes (50006-50028, every one quality 5) and the 859 six-digit 5xxxxx skills
they own, a skill belonging to the hero whose id is its own prefix. Trigger types run 0:533,
2:157, 3:133, 4:1, 6:34, 7:1. Thirty-two of the thirty-four type-6 skills resolve to a skill the
same hero carries; 500999 points at 500109 and 501999 at 501110, neither of which that hero
owns. All 170 skills the three reports carry are found under their own hero. The table holds
hero skills only: the 115 gorilla skills (skill_cat 2) and the 382 drone and chip skills
(skill_cat 1) are not in it, and the engine still gives the gorilla `skills: []` although it
dealt 7.15M in this fight.

### 26.10 A generator that writes an all-zero dictionary

`tools/dict/build_skills.py` reads a cell with `row[i - 1]`, which only works when a row is a
list. The only dump reachable from the repository has rows that are objects keyed by the column
position as a string, so every `field()` returns None and the generator writes `[0, 0, '']` for
every skill - no MAX badge, no star pips, no icon - without failing. `build_skillnames.py` and
`build_heroskills.py` already read both shapes.

### 26.11 A measurement error of my own

An earlier note said crit damage was crushed by the target's live buffs. That came from a script
that read a buff duration with `num(b.buffDuration)`, which turns a string duration into 0, so
every buff read as expired and every live modifier came out at exactly 1.0000. Read with
`Number()`, the live 50154 in this fight is small and crit explains 1.15-1.25x per hit.

### 26.12 What a skill's level does to the damage it deals

The skill table declares a level curve for 295 of the 859 hero skills, `base + growth * (level - 1)`,
and the main damage skills of this fight are not among them: 501905, 502245, 502705, 502605 and
700105 carry no `desc_para` in `lw_hero_skill.json`, and neither do the rows their `name` and
`desc` point at. Fitted on the 65 reports and scored on the levels it was not fitted on, that curve
is far worse than predicting nothing: over the 13 skills that have both a curve and enough levels,
held-out error x23.6 against x4.1 for a flat answer. The level itself carries what signal there is,
so the engine uses the level alone, damage ~ (level / reference) ^ exponent.

`scripts/skilllevels.mjs` fits that exponent per skill. It never fits a negative one, because a
level that lowered the damage a skill deals is not a thing the game does; it keeps a skill only
when the fit beats the flat answer on the levels it was not fitted on; and a level outside the
range the log shows is held at the edge of that range, so nothing is extrapolated. 18 skills have
enough levels to fit and 9 are kept - 500745, 501345, 501405, 501415, 501545, 501755, 501905,
501955 and 502145 - while 5 of the 9 dropped fitted a negative exponent. Over the kept skills the
held-out error is x1.260 against x1.364 for no level at all.

`src/sim4.js` now reads `skillLv` off the record: `loadoutOf` scales the measured ratio by that
factor. A skill keeps its ratio at its reference level, a record that carries no level and a skill
read from a measured skill of the same group are left alone, and a skill that is not listed does
not move. The reference level is the level the ratios in `src/dict/skillmodel.js` were measured
at, so `src/dict/skilllevels.js` has to be regenerated whenever that file is. The three fights
barely move - the second goes from 28.5s to 28.0s and Account A still loses 400 of 400 - so the level
is a fidelity fix and not the cause of the 0%.

### 26.14 The crit chance is a cut, not a share

The engine multiplied the caster's crit rate by a share the target's 50153 gives, with the
coefficient 2.7617. That share cuts a caster at 0.815 three times as hard as one at 0.27, and the
log does not show that: over the (caster, target) pairs of the 65 reports of the pool, weighted by
hits, a caster at 0.6 and over crits 0.623 and 0.688 of its hits where the share left it 0.460 and
0.541. Fitted on the pool and scored on the 13 readable reports of the set the pool never saw, the
share missed by -18.7% with a weighted error of 0.1266.

`src/critmodel.js` now cuts the chance by points, `Math.max(0, rate - 1.1330 * 50153)`, the
coefficient the least squares fit over those pairs gives. On the reports it never saw the cut
misses by -3.7% with a weighted error of 0.1085, and the high rates land at 0.604 and 0.607 against
the 0.579 and 0.636 the log shows. The crit damage keeps its share, 0.2749. The second share of
the old line, the one the live buffs of the target give, never did anything: no buff in the
dictionary carries 50153.

In the second fight the engine's crit share per skill now tracks the log over 60 runs - 501545 54%
against 59%, 501855 32% against 29%, 501555 59% against 89% in the fight and 76% in the pool - and
the fight itself does not move: Account A still loses 60 of 60. Over the casts both sides made the
engine still deals 1.22x the log for Account A and 1.63x for Account C at the default seed, and 1.22-1.69
and 1.63-1.93 over five seeds, because what is left is the buff state on the Account C side and the hits
per cast of 501655 and 502715.

The scan over the 13 reports says which heroes the cut still misses: the Gorilla (1000000) crits
31% of its hits with a rate of 0.133 where the cut gives 2%; 150013 crits 50% against 29%; 150007
41% against 30%; 50007 32% against 21%; 50006 28% against 18%; 50008 31% against 22%; and 50009
goes the other way, 13% against 22%, its 500955 at 11% against 22% over 2346 hits.

### 26.13 The second fight, cast by cast and hit by hit

A cast in the log is an action id that declares (phase 1); the other phases of that id carry its
hits and its buffs. Counting action ids counts casts three to four times too often - 501645 has
120 ids and 33 casts - so the k-th cast has to be counted that way before the engine's k-th cast
can be put next to it.

Paired that way over the casts both sides made, the hits per cast agree (Account A 0.82 against 0.85,
Account C 1.01 against 1.01) and the engine deals 1.19x what the log shows for Account A and 1.64x for
Account C. The 2.5x does not survive that alignment as one number: it is two defects pointing opposite
ways.

**Account A's own biggest skills are under-dealt, and the cause is the crit chance.** 501555 (27.1%
of the side's logged damage) deals 0.497x and 501545 (33.2%) 0.739x. The log crits 89% and 59% of
their hits and the pool of 65 reports 76% and 67%, while the engine crits 17% (1 of 6) and 44%
(7 of 16). Both are cast by a unit whose crit rate is 0.815: the engine multiplies that rate by
the target's crit-taken share and the live buff share, and the product lands at 0.17 and 0.44.
501561 goes the same way - 67% in the fight, 79% in the pool, 0 of 2 in the engine. The crit damage
itself is not the problem: the log's crit over non-crit ratio is 1.39-2.26 and the engine's
1.57-2.54.

**Account C's skills are over-dealt, and the cause is the buff state.** Over the shared casts: 502715
3.02x, 501775 2.65x, 502145 2.13x, 501905 1.97x, 501845 1.70x, 502705 1.63x, 501855 1.41x, 501765
1.39x. On the paired non-critical hits the same skills read 1.51-1.99x by default and 0.91-1.30x
with `buffs: 0` (501775 stays low at 0.45), and the side totals move from 1.470 and 1.430 to
1.068 and 1.049.

Three skills also differ in hits per cast: 502715 2.00 against 4.33, 501655 2.00 against 3.00 and
501955 5.33 against 4.00.

The report's own per-unit damage is `unit.stat.damage`, not the sum of the log: 117.07M against
98.99M for Account A and 91.65M against 81.67M for Account C, and the two drones carry 15.57M and 14.69M
of stat damage against 1.86M and 2.70M of logged hits.

## 27. Local PvP replay audit: declaration counts, damage channels and regression baseline

Read-only engine audit at `4cd163301492cbb91d5a94e893099acbf2658fe2` (Node 20).
The uploaded `1447880376000610520.bin` matches the Downloads copy (SHA-256
`3e61c5517bab317fa5f796277888d4103e0434032dd15dd9491664c70ac3babf`).
Of 14 local numbered .bin files, `read` accepted 13; `isPvP` excluded two
NPC/monster reports, leaving 11 version-8 PvP reports. All 11 have
`droppedActions === 0`; that means this parser's 20,000-event cap did not
truncate them, not that every statistic is explained by decoded events.
Both 180-second local samples were excluded as NPC/monster fights; these
PvP samples cannot establish the real time-limit decision rule.

### 27.1 Phase-aware audit

Across these 11 reports, phase 1 had 5,444 declarations with no positive
`TargetHit.damage`; phase 2 had 4,720 positive damage targets. Phase 4
had 5,785 positive damage targets and all its target entries carried
`dotDamageDetail`. Phase 3 carried buff changes, sometimes `dotDamageOnce`,
not positive `damage` values. Phase 7 also carried buff changes.
`TargetHit` defines `miss`, `shieldChange`, `shieldTotal`, `dotDamageOnce`
and `dotDamageDetail`, but no `hpAfter` field. A zero-damage declaration
does not by itself identify a miss, death, ineligibility or a non-damage
branch. Do not equate reported damage, shield loss and HP loss.

The action ID is usable for counting the phase-1 declarations, but not
sufficient to attribute all attached records to that declaration's skill.
In `1447880387786606626`, 546 IDs carried more than one
`(casterIndex, skillId)` pair. Example: ID 827, phase 1 at 18,180 ms and
phase 2 at 19,577 ms both identify caster 10 and skill 502715; the same ID
and 19,577 ms also carry a phase-4 hit from caster 5 with no skill ID.
Conservatively grouping by `(id, casterIndex, skillId)` matched every
positive phase-2 group to a phase-1 declaration in the three focal
reports below. Positive phase-4 groups without that exact declaration
numbered 535 / 576 / 128 in table order; keep these as separate evidence,
not discarded events or proof of a particular generating cast.

For the three target-count suspects, filter to opposing targets in phase 1
and positive phase-2 damage with the exact source key (in time order):

| Report | Skill ID (local dictionary) | Enemy slots declared | Direct damage entries |
| --- | --- | --- | --- |
| 1447880376000610520 | 501655 (Electric Grid Lockdown II) | 3, 0, 3, 3 | 3, 0, 3, 0 |
| 1447880376000610520 | 502715 (Airspace Supremacy) | 0, 6, 0, 6, 0, 4, 0, 4 | 0, 6, 0, 5, 0, 4, 0, 2 |
| 1447880376000610520 | 501765 (Steel Barrage II) | 6, 6, 4, 4, 2 | 6, 6, 4, 4, 2 |
| 1447880387786606626 | 501655 | 0, 3, 3, 3 | 0, 3, 3, 0 |
| 1447880387786606626 | 502715 | 0, 6, 0, 5, 0, 5, 0, 4 | 0, 6, 0, 5, 0, 5, 0, 4 |
| 1447880387786606626 | 501765 | 6, 5, 5 | 6, 5, 0 |

No positive direct-hit entry in those rows repeated its target within a
declaration. This does not rule out repeats elsewhere. The local v4
loadouts use enemy counts 3 / 6 / 6, respectively, and draw distinct live
slots per execution. The modal counts are not uniformly wrong: for
example, all four executing 502715 casts in the second report hit exactly
their 6 / 5 / 5 / 4 declared opponents. Compare eligibility, shrinkage of
the declared set, and non-damage branches before changing a skill constant.
The denominator in older mixed-phase ratios is not interchangeable with
this direct-only evidence.

### 27.2 Outcome, duration and damage are separate checks

Baseline reproduces the page's fresh-record inputs and output options
without network or browser state. Decode each report with `read`, filter
with `isPvP`, take `analyze(report).winner`, then build both sides via
`restoreSimulationInputs(toPlayer(report, side), report)` in report-side
order. Call `simulate4(a, b, {...builtinModel4, seed}, 100,
{taken:true, support:true})` for seeds 1397, 2718 and 314159. The page uses
the async wrapper over the same engine, 1,000 trials, a new seed, current
edited lineups, and may use a fitted v4 from `/model`. No live model or
saved/edited browser matchup is represented here. S0/S1 are report sides.
The three seed batches diagnose specific replay mismatches, not held-out
validation or an estimate of the game's true win probability.

| Report | Actual winner; seconds | Simulated S0/S1 wins; mean seconds |
| --- | --- | --- |
| 1447880376000610520 (upload) | S1; 73.818 | 292/8; 51.85 |
| 1447880387786606626 | S0; 64.548 | 0/300; 38.78 |
| 1447880470762520751 | S0; 22.157 | 300/0; 22.89 |
| 1447880423291388141 | S1; 37.278 | 10/290; 44.65 |
| 1447880402600894835 | S0; 55.896 | 115/185; 47.77 |

The second report's single seed-1397 trace ends at 39.0 s with modeled
S0 troop depletion, not the 180 s cap; its real last recorded action is
at 64.548 s and report-side remaining troops are 143 / 0. For the uploaded
report the equivalent trace ends at 47.0 s with modeled S1 depletion,
while the report ends at 73.818 s with S0/S1 = 0 / 11 remaining.
These are failures to reproduce attrition and side outcome; early
elimination is a symptom and is not proof the stop rule is the cause.

Compare `sum(unit.stat.damage)` over normalized units, then separately
sum positive `targets[].damage` in phases 2 and 4 by known caster side.
Columns below are stat / direct / phase 4, in millions:

| Report | S0 | S1 |
| --- | --- | --- |
| 1447880376000610520 | 86.060 / 80.646 / 0 | 106.537 / 93.203 / 4.118 |
| 1447880387786606626 | 117.068 / 98.994 / 5.557 | 91.651 / 81.672 / 0 |
| 1447880470762520751 | 73.488 / 72.263 / 0.968 | 8.539 / 7.694 / 0 |

In the second report, raw `LwBattleReport.summonUnits` and
`FightAction.summonUnit` both identify caster index 23 (unit type 3,
hero ID 450019). A phase-2 event by index 23 adds 526,419 damage outside
the side totals above; the normalizer omits top-level summon units and
`sideOfIndex` does not assign that index. The summon is one observed gap,
not a reconciliation for the full discrepancy. The two drones carry
15.568M / 14.693M stat damage versus 1.855M / 2.699M logged damage credited
to their indices. Do not inflate the drone model to match aggregate stats.

**Next evidence to collect, in order:** First, build a version-pinned,
phase-aware comparison fixture and compare live/declared/direct-target
sets at the first divergence; distinguish zero-hit casts from low damage
and keep DoT/summons in an explicit unmatched bucket. Second, reconcile
raw damage, shields, HP and troop depletion before changing the endpoint
or adding skill/hero coefficients. Third, run grouped held-out PvP
validation before promoting any change; confirm phase coverage, side
outcomes and duration alongside current fit metrics. Keep the v4
timeline and global multiplier unchanged. These observations neither
establish hidden targeting rules nor require replacing the hit model.

## 28. PvP recheck: compare effects and impact order before changing hit counts

**Scope.** The same 11 v8 PvP files as §27, read again with Node 20
(`src/read.js` → `src/pool.js:isPvP`). Report suffixes refer to §27.
The parser, dictionaries, simulator, UI JS and two generators examined
here are unchanged between local revisions `4cd1633` and `429170e`.
These are offline diagnostics, not held-out validation: built-in tables
may already reflect these reports. No deployed model was tested.

### 28.1 Join at the level being measured

Within each report, let K = (action id, casterIndex, skillId), with
an absent skill kept distinct. Of 11,854 report-local IDs, 2,637 span
multiple K values. After filtering out missing skillId as the generators
do, all remaining 11,853 IDs have one K. The raw collision is not evidence
that the present generators misattribute direct hits.

All 5,444 phase-1 declarations have distinct K. All 3,979 phase-2 rows
join to one declaration each, with matching effectId (4,720 positive
target entries). No positive phase-4 row (3,648 rows) has such a join.
Use `sideOfIndex` for known opposing slots, count each target entry
with damage > 0, and retain multiplicity. For the skills below, "no
impact" means enemy slots declared but no matching phase 2.

| Skill | Reports | Phase 1 | Empty / friendly only / enemy | Declared enemy entries → positive phase 2 | No impact |
| --- | ---: | ---: | ---: | ---: | ---: |
| 501655 | 10 | 31 | 2 / 0 / 29 | 82 → 64 | 5 |
| 502715 | 3 | 22 | 0 / 11 / 11 | 57 → 54 | 0 |
| 501765 | 4 | 11 | 0 / 0 / 11 | 56 → 51 | 1 |
| 501961 | 2 | 9 | 0 / 0 / 9 | 9 → 7 | 2 |
| 501855 | 3 | 15 | 0 / 0 / 15 | 43 → 41 | 0 |

For 501655 both empty declarations carry `casterState=1`; its meaning
is unproven. For 501765 the entire deficit is …6626 ID 1221 (five declared
at 27,270 ms). Neither observation identifies a miss or proves a death.
None of the first three skills repeats a positive target within K. By
contrast 7 of 42 declarations of 501555 (10 reports) have a repeated
slot **within one phase-2 row**. In …0520 ID 2045, caster 7 declares
[1,1,1] at 63,630 ms and hits [1,1,1] at 64,548 ms. The v4 weighted
draw removes the chosen slot. That cannot express this case.

The 151 action skill IDs are in the local skill dictionary (150 named);
140 have a direct skillModel entry. Of 49 phase-2 skill IDs, 46 have
one; the exceptions are 501965, 502305 and 501805. The local Ogxcoders
RE snapshot (1.0.328), `tables_json/lw_hero_skill_effect_pvp.json`
(blob `96c7ad24`),
covers all 153 distinct effectIds in 13,707 rows. In 776 rows,
`floor(effectId / 10) != skillId`. Use the recorded IDs, not this shortcut.
For 502715, matching within (report, caster, skill, time) gives 11 pairs
of distinct declaration IDs. Join each branch separately by K + effectId:

- 5027150 (target_type 6, pvp_actionType 2, pvp_buff_ID 502715, pvp_bullet 0):
  11 friendly declarations → 11 phase-3 rows, same 48 target entries in
  the same order, all carrying buff 502715. No phase 2.
- 5027151 (target_type 1, pvp_actionType 1, pvp_bullet 502705):
  11 enemy declarations → 11 phase-2 rows. Actual/declared entries:
  …0520 17/20, …6626 20/20, …8141 17/17. No phase 3 under those keys.

In …6626 the direct count is 20/4 = 5.00 per attack branch, or 20/8 =
2.50 per raw declaration. Neither reproduces the older 2.75. With §27.2
inputs, builtin seed 1397, one run and `trace:true`, v4 has one 502715
loadout entry (buff 502715, enemyCount 6) and one event per 9,090 ms:
[6,5,5,5] vs observed [6,5,5,4]. Do not halve the target count.

### 28.2 First impact is not the declaration time

Of 3,563 K with a direct hit, all first hits are later than phase 1
(treat absent opening times as 0 for this calculation). The delay is
200–2,287 ms; sorted floor-index p50 1,144, p90 1,397 ms. A subset of 105
of these groups have subsequent hits at later times. In 3,510 groups a
different phase-2 hit falls strictly between declaration and first hit;
in 2,737 it hits a slot also hit by this K at some point.

For pairs in one report let C be declaration time and H first impact.
4,979 satisfy Ci < Cj < Hj < Hi; 789 share a target at their first
impacts (552 distinct earlier groups). In …0520, target 2:

| ID | Caster / skill | C → H (ms) | shieldTotal | shieldChange |
| --- | --- | --- | ---: | ---: |
| 94 | 10 / 501645 | 1,350 → 1,550 | 1,240,000 | 235,195 |
| 82 | 6 / 502245 | 1,000 → 1,918 | 1,004,805 | 78,147 |

No intervening positive damage to slot 2; 1,240,000 − 235,195 = 1,004,805.
`src/sim4.js` resolves damage at the scheduled cast. A constant offset
cannot reverse the order. The first damaging (skill, time) differs in
11/11 single traces above: …0520 and …6626 begin with 501775 at 945
and 918 ms respectively, versus 501755 at 675 ms in both simulations.

Two clock issues are distinct. `scripts/skillmodel.mjs` and
`scripts/castinterval.mjs` omit null times before taking the minimum
per skill-bearing ID. Of 214 phase-1 rows without time, 123 thus acquire
a positive time (…0520 ID 53 → 945; …6626 ID 54 → 918). Zero is an
opening-time hypothesis based on order and generator comments. Separately,
recurring v4 skills start at `intervalMs`, not `firstCastMs`. For 501755
the table gives first 1,650 and interval 675; v4 steps by 1,350 starting
at 675. First declarations are 1,650/2,400/3,150/3,900 in …0520 and
1,650/2,325/3,000/3,675 in …6626.

### 28.3 Separate periodic damage, summons and accounting

- All 7,145 phase-4 targets carry DoT details (9,855 entries): 5,785
  targets have positive damage, 1,360 show shield change only. The
  detail sum equals damage + shieldChange (absent = 0) in 7,133 targets;
  the remaining 12 differ by at most 0.75. Do not add detail a second time.
- The 721 phase-3 rows with `dotDamageOnce` have no phase-1 join by K.
  For each phase-4 detail, search phase-3 target rows in the same report
  with the same caster, target and buffId, `dotDamageOnce == detail.damage`,
  `detail.startTime - phase3.time` a positive multiple of 1,000 ms and
  `detail.startTime <= Number(buffDuration)`. Count a target row once
  even if buffChanges repeats the buff. All 9,855 have candidates: 9,769
  with one candidate row, 86 ambiguous, all agreeing on skillId within each detail.
  This is a candidate link, not proof of the originating cast. On those
  794 phase-3 target rows, `buffDuration - time` is exactly 10,000 ms for
  buff 501520 (340 changes) or 30,000 for 501640 (499 changes).
  The generator uses time + buffDuration as expiry. Test absolute expiry
  on these two buffs before generalizing or attributing a model error.
- Swift's pinned 1.0.328 enhanced basic and tactic each request one Burn
  stack on a recipient; the localized Burn card says 10% physical ATK per
  second while its raw effect tuple contains 0.08. Neither this coefficient
  difference nor the 340 time observations resolves tick ownership, payout,
  stacking or refresh. See [the opt-in application-opportunity trace](V41-SWIFT-BURN-APPLICATIONS.md);
  its counter is neither active Burn stacks nor damage.
- In …6626, phase 8 at 18,180 ms, caster 6 / skill 501963 creates index
  23 (hero 450019, summonId 1). Its skill 501965 crit at 19,124 ms
  equals caster 6's `stat.summonDamage` (526,419). Phase 9 at 28,180 ms
  matches the recorded expiry. `read` retains those actions but omits
  top-level summonUnits; `sideOfIndex(23) === -1`. Keep ownership
  time-bounded and avoid adding the matching stat as a second hit. In RE
  `lw_summons.json`, IDs 1 and 2 use the same hero but different lifetimes
  (10,000 and 1,000 ms); hero ID alone cannot distinguish them.
- Only the 22 drones among 151 regular units carry `stat.skillDamageMap`;
  map sums match each drone's stat.damage within 1. Of 85 entries, 22
  have positive phase 2 by the same drone and skill (21 × 700105,
  1 × 700107); 63 have phase 3 but no phase 2 and total 89,417,996.60.
  No drone has phase 4. In …6626 drone 11 logs 1,855,258 on 700105 but
  its map credits 9,669,767 there, plus 4,221,241.5 / 564,184.375 /
  1,113,154.875 on 744026 / 724025 / 744126, against stat 15,568,347.
  Neither realDamage nor shieldDamage is populated on these 151 unit
  stats. The map is accounting, not evidence for extra independent hits.

### 28.4 Replay controls, not a live-site benchmark

At `429170e`, the no-parameter comparison preset in `src/ui.js` selected
…0520 S1 vs …6626 S1, not two sides of one report. The Simulator now
opens without preselected players; the mixed preset below is historical.
The bundled bytes match local copies. Run `simulate4Async` offline with
§27.2's restored records,
builtin seed 1397, 1,000 trials, `{taken:true, support:true}`:

| Inputs (S0 vs S1 unless specified) | Left / right / draw | Mean seconds |
| --- | --- | ---: |
| …0520 | 968 / 32 / 0 | 51.919520 |
| …6626 | 0 / 1,000 / 0 | 38.797415 |
| …0751 | 1,000 / 0 / 0 | 22.819440 |
| Mixed preset, S1 vs S1 | 0 / 1,000 / 0 | 38.554410 |

The UI randomizes seeds and may fetch a fitted `/model`. Current code
allows drone hits and compares remaining troops at the cap when both
sides survive (equal → draw); this does not establish the game's cap rule.
First compare effect branches, impact order and shield balances against
these fixtures. Keep outcome, duration and ledger checks separate. None
of the individual discrepancies above proves why the winner differs.

## 29. Reproducible offline first-impact diagnostic

Run `scripts/trace-pvp.mjs` with existing local replay paths. The script
uses only the checked-out parser and built-in v4, and writes nothing. It
rejects NPC/monster replays, truncated action streams and empty action
streams. `--json` adds the projected opening branches/impacts and unmatched
rows; no names, complete replay payloads or remote calls are needed.

```sh
node scripts/trace-pvp.mjs --seed 1397 \
  "$HOME/Downloads/1447880376000610520.bin" \
  "$HOME/Downloads/1447880387786606626.bin" \
  "$HOME/Downloads/1447880470762520751.bin"
```

The diagnostic reports the BIN and script SHA-256, Git HEAD/dirty source
flag, Node version, model/seed and the original slot order and input
coverage. Each comparison uses `restoreSimulationInputs(toPlayer(report,
side), report)` for both sides, with one `simulate4` trace and no lineup
edits. Actual effects are linked by exact `(id, casterIndex, skillId,
effectId)` only. Phase-6 `bulletIndex` is retained; it is not the static
effect table's projectile ID. Missing links, duplicate declarations,
effect mismatches and periodic/context events stay separate. Opening
counts cover `[0, 5000)` ms. Untimed rows sort as 0 but stay null, and
links from opening declarations can extend beyond 5 s. The first
ordinal mismatch is not a matched cast or a reconstructed live state.

Verified with Node 20.20.2 at `429170e`, `builtin-v4`, seed 1397:

| Replay | First positive direct: skill @ ms, recorded → model | Opening direct rows, recorded / model | Positive targets, recorded / model |
| --- | --- | ---: | ---: |
| …0520 | 501775 @ 945 → 501755 @ 675 | 34 / 37 | 36 / 39 |
| …6626 | 501775 @ 918 → 501755 @ 675 | 36 / 38 | 38 / 40 |
| …0751 (control) | 501645 @ 1,550 → 501345 @ 1,000 | 28 / 32 | 28 / 32 |

All three differ at ordinal 1. The control still picks the recorded winner
in this run. For 502715, the diagnostic recovers four friendly/enemy
pairs in each of …0520 and …6626, with 17/20 and 20/20 recorded direct
positive/declared opposing targets. In …0520, three single phase-2 rows
for 501555 repeat target indices (including ID 2045). The shield check
finds three strict declaration/impact inversions with consecutive shield
observations in …0520's opening, including target 2: ID 94 lands before
ID 82 and 1,240,000 − 235,195 = 1,004,805, the next reported shieldTotal.
The control has two such witnesses; an inversion alone does not predict
the duration or winner discrepancy.

Five synthetic tests in `tests/pvp-trace.test.js` cover branch separation,
missing/ambiguous links, repeated targets and untimed declarations, shield
inversions, and replay rejection. Two complete `--json` runs over the same
three BINs returned identical report results.

## 30. Murphy's temporary mitigation: expiry works; type and fitted reference remain open

The [published duration rule](V41-MURPHY-BARRIER-DURATION.md) is limited to
Murphy `500655 / 5006550 → 500615` with EW15/Lv35 or EW30/Lv40 and a matching
opened ordinary-PvP original. Two later reviews distinguish what the live
consumer does from what a physical-only change would need.

**WL-141 — native gross at the boundary (synthetic, `f8b83c5`).** After an
Alpha grant at 9,090 ms, authored `5006450` physical and `5016450` energy
packets hit the same original regular slot at 17,089 and 17,090 ms. In both
exact builds, both side orientations, and seeds 1397, 2137, 3929 and 7907,
each packet did `(1 − .311)^.098 ≈ .964152` times neutral gross at 17,089 ms
and exactly neutral gross at 17,090 ms. The control changed only the
`76051` magnitude to zero, retaining the grant, recipient draw, expiry and
fitted reference; trace timing, recipients and crit flags matched. This
verifies expiry in the damage consumer, not game damage, a new recipient
rule, or physical-only application. No probe hit consumed shield.

The checked-in scope regression is
`node --test tests/sim41-murphy-barrier-opened.node.mjs`. To extend its
fixture for this detached comparison, keep only the admitted Murphy tactic,
author one unshielded slot-1 direct packet per clock and class, and compare
`sim41-core.js` native Alpha traces with `taken: true` using those same seeds
and lineups. Leave the marker in the neutral arm, with only its value zeroed.

**WL-144 — source versus runtime, not a recovered typed fit.** The pinned
`5006550` buff action writes `500615` with `76051;0.2;0.003`. The
[effect dictionary](../src/dict/effects.js) labels `76051` physical and
`76052` energy; the buff action's zero damage-type field does not type an
incoming packet. Both engines pass the surviving flattened effects to an
[untyped reader](../src/buffmodel.js), separate from static gear resistance.

The [historical generator](../scripts/skillmodel.mjs) adds application
clock to `buffDuration`. **If** the documented absolute `500615` deadline
reached it unchanged, the EW15 first example would be reconstructed as
`9,090 + 17,090 = 26,180` ms rather than 17,090 ms. That is conditional
arithmetic, not proof this grant contributed to the shipped table or that
every marker encodes its end the same way. The pooled `buffState.taken` is
not a typed reference and does not identify its member packets. Before
changing the live reader, compare typed and incumbent features on the
same independently admitted, ordered packet set (including the measured
source or donor); if membership changes, recompute its fitted ratio and
reference together. See the [live mitigation audit](V41-TYPED-LIVE-MITIGATION-DEFECT.md)
and [ordered feature contract](V41-ORDERED-TRAINING-FEATURES.md).

### 30.2 Lucius pre-EW30 aid shield expires three seconds after application

The existing Lucius Lv.1 aid proxy `502180` (exclusive weapon 1–29) used a fitted lifetime of 21.200 s (the raw expiry stamp before the fitted-clock correction of 2026-12-31; the fit now stores the nominal 3 s). The exact `5021451 → 502121` grant evidence summarized in [the Aircraft skill audit](V41-AIRCRAFT-ALL-SKILL-TARGETS.md) supports a 3 s nominal window for this branch. This is separate from the EW30 `502190` aid and both tactical team shields.

In the V4.1 candidate, the existing simulated grant still arrives at the same time and gives the same amount to the same modeled recipient. One controlled trace ended Lucius after his first grant to prevent refreshing the shield: the ally still absorbed damage at 4.999 s, but not at 5.000 s (a 2.000 s grant). This does not establish the real trigger, recipient priority, or amount. V4 and fitted data are unchanged.

## 31. What a saved opening snapshot can prove about timing

**Scope:** Synthetic ordinary PvP v8 packets on the integration baseline
`39191d12bb8c3430bea84797f3d2895dcaf1f49c`. These checks do not read real
outcomes or prove an attack-speed effect's gameplay timing or completeness.

The current decoder and saved-player path lose information that a strict
Tesla/McGregor timing rule would need. Missing unit weapon (#18), summon
(#20), and awakening (#25) fields and explicitly encoded zero yield
identical normalized reports and saved/restored players. Contradictory
duplicate scalar tags yield the same result as a single final occurrence.
For attack-speed effect 75650, an omitted value (#2) remains missing,
but a float32 zero, a varint zero using the wrong wire type, and
conflicting duplicate values ending in float32 zero are indistinguishable
after decoding.

Restoring the original **parsed** report cannot recover distinctions already
lost during decoding. The existing McGregor join labels a matched original
as an opening-speed assumption; a missing original or reordered actor does
not qualify for that join. A future validator should obtain strictly typed
presence and duplicate status at decode time, bind it to the exact original
report side and actor, and keep it separate from a completeness claim.
An unobserved positive modifier is not evidence that no modifier existed.
No timer, target selection, model, or runtime behavior was changed here.

## 32. The regenerated expiry dictionary changes default V4 behavior

An offline contrast at `39191d12bb8c3430bea84797f3d2895dcaf1f49c`
applied only the generated `src/dict/skillmodel.js` hunk from the held
expiry patch (artifact SHA-256
`abfead4f89330211ae27d2c439e9a4576cdcea92b8bc3d00fbedc3a97e8dc381`)
to a scratch export. Generator, V4 engine, V4.1 consumers and test code
were unchanged between exports. At 16 runs per report with a common seed,
all six embedded PvP fixtures differed in compiled lineup data, and all six
differed in complete simulation output. The compiled-data comparison ignores
cross-module function identity while preserving scalar values, maps, sets and
array shape. An independent build of the same baseline gave 0/6 compiled-data
and 0/6 simulation differences, with identical offline Fit evaluation.
The dictionary-only evaluation differed. The five focused Vitest suites passed 57/57
on both exports; their success does not establish parity or accuracy.

This proves a runtime behavior change, not whether the candidate is closer
to real combat. It is not a full candidate regression, refit, or release
approval. Do not treat a dictionary regeneration as a metadata-only
change; keep the candidate outside default V4. Evaluate any narrower
correction with its own replay, training/holdout evidence, and regression.

A follow-up at `658ef2320fa80a217e459e3a7b66eaeaa31d8f1b` confirmed
that the held dictionary can be reconstructed from four exact field groups:
30 measured outgoing state multipliers, 33 incoming state multipliers,
27 shield durations, and 247 buff durations, spanning 199 skill entries.
A scratch-only paired replay tested all 16 combinations on two previously
exposed ordinary PvP fixtures, two seeds per fixture and 16 runs per seed.
Each group alone changed simulated per-hero damage and mean duration in
all four fixture/seed groups. Outgoing and incoming state changed simulated
win counts in two groups each; shield and buff duration each did so in one.
The combined candidate changed win counts in one group. No actual winners
were used for comparison, no sealed reports were opened, and there was no
additional Fit scoring or training. These are impacts on an existing engine
baseline, not evidence that any group improves accuracy or may ship in V4.

## 33. Original V8 opening evidence is available as an opt-in diagnostic

The opt-in decoder now exposes packet observations separately from normal
decoded data. A field can be absent, malformed, duplicated or present
(including explicit zero); a missing speed row is only unobserved, and
an ambiguous effect ID makes speed indeterminate. Evidence is queried from
the original in-memory v8 PvP report by exact report ID and original side,
slot and hero. It does not survive copying, JSON import or squad restoration.
The speed observation still explicitly does **not** certify completeness.
The simulator does not use this evidence yet.

## 34. Tesla and McGregor: opening declarations versus follow-up effects

In four ordinary PvP v8 reports already used for investigation (IDs ending
64544, 06626, 10520 and 94835), the original opening packet identifies ten
regular actors at raw rank 26. The five Tesla actors carried EW30 and
level-40 skills; four McGregor actors carried EW21 and level-37 skills,
and one carried EW30 and level-40 skills. The actor/slot, typed EW field,
exact carried skill and locally known level cap were checked together.
These are repeated builds, not ten independent builds.

In the first 25 seconds the exact phase-1 declaration timestamps were
1,350/2,700/4,050 ms for the first three normal attacks (Tesla 501645;
McGregor 501345 or 501375) and 9,090/18,180 ms for the first two tactics
(Tesla 501655; McGregor 501355). At 9,090 ms McGregor's tactic produced
three distinct declaration keys per actor. All fifteen 9,100 ms rows
were phase-3 effects joined to those declarations by original action ID,
caster index, skill ID and effect ID. They were not extra casts. Counting
same-ID records without checking phase also misstates normal cadence.

The typed opening attack-speed field was unobserved, not explicitly zero,
for all ten actors. The report does not certify complete opening effects.
This evidence supports the listed declaration times and the local
phase distinction only. It does not identify a causal speed modifier,
a lower-rank schedule, an EW transition, an impact-time rule, or a reason
to replace a simulator clock. No win/loss, damage amount or sealed cohort
was used.

## Tesla basic tactic: original actor and cooldown evidence

The [scope of the original-actor receipt](FINDINGS-TESLA-ORIGINAL-CAST-OWNER.md)
was documented in the reviewed proposal. The local integrated version
(`09d8121`) also binds current HP, effects and equipment to a frozen decode-time
projection to reject coherent edits in the parsed report and lineup. This
receipt has no runtime caller and does not attest an impact, repeat clock,
or complete effect export. The [separate direct-input Alpha estimate](V41-TESLA-BASE-TACTIC-CADENCE.md)
does not consume it and does not apply to saved or report-linked inputs.

## Adam base Counter Defense: source window versus starting-status proof

For three-star Adam (rank 16, no exclusive weapon), the Lv10 self marker from
`502213` has a source value of +0.080 generic mitigation for 7.600 s. A pair
of synthetic v8 originals produces identical opening receipts even when one
has an explicit time-zero grant of that same marker. Empty action deltas are
not proof that the marker was absent. [Evidence, controls and admission
requirements](FINDINGS-ADAM-BASE-COUNTER-DEFENSE-ADMISSION.md). No runtime
schedule or change to skill coverage.


### Adam: lower-star Counter Defense source matrix and opening ambiguity (WL-453)

Pinned 1.0.328 exact base `502210/11/12/14` actions have distinct numerical self markers `502220/21/22/24`, with respective intercepts .025/.040/.055/.085 plus .001 per level and lifetimes 5000/6000/6000/7000 ms plus 60 ms per level. All have a nominal 10,000 ms initial/repeat clock. Four stars also has a distinct type-8 ally state and a positional Missile clause sharing the numerical marker; the expanded PvP row requests three positional entries, not the compact row's two. Neither the opening passive with the same ID nor any EW writer establishes another cast. The supported v8 opening receipt is incomplete even with an exact legal carry, explicit zero or absent 76050, and zero cooldown speed. Authored counterexamples and a native RNG probe show that an extra zero-effect cast is not a neutral diagnostic. [Exact rank/level/clauses, offline executable sensitivity and admission gates](V41-ADAM-LOW-COUNTER-DEFENSE-DIAGNOSTIC.md). Source-only, not report-verified. No new runtime scheduling or V4/Fit changes.

### Marshall: base Command Strategy attack window (V4.1 estimate, WL-264)

Command Strategy without the exclusive weapon (50008 / 500815, raw rank 26, slot 2, skill level 30) already casts. Version 1.0.328's PvP effect 5008150 grants the attack marker 500815 and critical-hit marker 5008105. The buff source gives the former 8,000 ms and 0.12 + 0.0015 × 30 = 0.165 for attack stat 75151. The compiled attack magnitude matches; its stock lifetime is 16,971 ms. Version 1.0.328 Lua archive member SHA-256: hero skill `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; PvP effect `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`; buff `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`.

For an unchanged original, noncombined ordinary v8 PvP formation, V4.1 applies that estimate only when the matching base caster actually grants the attack marker to a living regular recipient. It retains the existing draw, magnitude, stock 8,571 ms opener and 12,000 ms repeats. The critical-hit marker retains its own draw, 10% value and 16,771 ms lifetime. No shield, exclusive-weapon, V4 or Fit change. A present tactic-speed row (including zero), malformed/duplicate evidence or an edited/ambiguous carry abstains: there is no verified common speed rule for both retained clocks. A genuinely unobserved speed is not an assumption that speed equals zero.

Synthetic grant and hit probes cover the first two expiry boundaries, both orientations, repeated grants and competing writers. These prove simulator behavior, **not** a real base-stage recipient selector, observed 8-second removal, or measured exact-stage timing. No battle outcome was used.

## Two targeting and damage gaps: Gorilla and Schuyler

- [Gorilla Riot Shot and defense](V41-GORILLA-RIOT-DENOMINATOR-GATE.md#what-the-simulator-does): both engines can record incoming hits on Gorilla but do not schedule its outgoing Riot Shot. Positive hits in the historical fit have no calibrated attack denominator. The two Gorilla defense fields tested did not change incoming hits in the controlled simulation.
- [Schuyler's three-star base Power Barrage](FINDINGS-SCHUYLER-BASE-POWER-BARRAGE.md#what-the-15-observations-can-and-cannot-show): both engines dispatch on time but hit no one in the regular-only controls. All 15 historical declarations selected Gorilla. The median damage-to-attack ratio (0.2239, 12 samples) does not identify which units took those hits or prove a target preference.

## Williams: five-star base Iron Will defense expiration

On the exact five-star base carry (hero 50007, skill 500715 in slot 2, raw rank 26, weapon and awakening explicitly zero, skill level 30), the fitted skill already grants +50% defense (75251). Its stock grant lasts 19,390 ms; no ordered removal was recorded in the fit. In the **1.0.328 source** the PvP effect 5007150 grants marker 500715: its defense parameter is `75251;0.35;0.005` (+0.50 at level 30) and its duration is `vExt[16] = [10000, 0]` ms. The raw action has a 10,000 ms opening and repeat field. Its PvP position code is zero and supplies no target count. This does **not** establish front-only targeting or prove any specific recipient.

- **V4.1 estimate:** use 10,000 ms from each already-issued matching regular ally grant, keeping the incumbent five-regular draw, modifier, 9,090 ms opener and 10,000 ms repeat. No bonus is added to opening defense; this is not a flat damage cut. Preserve the stock insertion order if another marker writes the same stat. Default V4, Fit, the lower-star and exclusive variants, and Gorilla behavior are unchanged.
- **Eligibility:** only an unchanged original, noncombined mode-8/v8 player-versus-player five-regular lineup with an exact skill carry, wire-proven zero awakening and genuinely unobserved opening tactic speed. A speed field explicitly holding zero (or any other value), missing its value, malformed or duplicated is not equivalent to an unobserved field. A cached lineup without the matching verified original keeps stock. Other PvP modes remain PvP but do not qualify for this provenance check.
- **Synthetic result:** when Williams casts at 9.090 s, dies at 12 s and a surviving ally is hit at 21 s, stock retains the bonus; the estimate does not. When Williams survives and refreshes the grant, ordinary hits strictly between successive refreshes match. An attack tied with the refresh still obeys the native event ordering. This does not establish a real five-star PvP removal, predict a specific matchup, or explain early deaths at the front. It corrects an existing grant, not the skill-coverage count.

Reproduction: `node --test tests/sim41-williams-top-window.node.mjs`. For the pinned archive, SHA-256 `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`; for `lw_hero_skill`, `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; for `lw_hero_skill_effect_pvp`, `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`; for `lw_buff`, `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`.

### WL-351: Adam’s base Counter Defense has two routes to the same numerical marker

In the 1.0.328 PvP table, 5022150 writes 502225 to positional Missile allies and separately to self without a troop restriction. An already-selected *other* regular Tank/Air satisfies neither route. For a proven saved base opening, V4.1 skips that numerical write only, without drawing a replacement or clearing any earlier grant. A synthetic downstream hit verifies the damage difference; no real-game frequency, recipient order, numerical magnitude, or new scheduled skill is claimed. [Pinned rows, scope and reproduction](V41-ADAM-BASE-SPIKE-ARMOR-AFFINITY.md).

## Gold Sarah: level scaling of Airspace Supremacy's allied attack grant

**What changes in V4.1 Alpha.** The five-star base tactic (50027 / 502715) already casts and grants its Aircraft allies attack for 10 seconds. Until now, the model used the fitted +15% ATK at every level. The 1.0.328 skill and buff tables specify a nominal `0.12 + 0.001 × skill level` for allied attack (5027150 → marker 502715, stat 75151). On an eligible original opening, the existing grant is now estimated at +12.1% at Lv1, +14% at Lv20 and +14.9% at Lv29. Lv30 already equals +15%: it does not enter the new path. This is a source-based estimate, not a new skill, a measured per-hit percentage, or an opening stat bonus.

**Scope and evidence.** Requires original, noncombined mode-8/v8 human PvP; five unchanged regular heroes on the selected side; Gold Sarah at raw rank 26, weapon and awakening explicitly zero; an unobserved (not zero/empty/invalid) tactic-speed field; and a unique legal submax 502715 in slot 2. Any other carried skills must be legal five-star base companions in their proper slots and level ranges. Mismatched/edited saved lineups, missing original evidence, unsupported modes and Purple Sarah abstain. No new report was consulted. The pinned Lua archive SHA-256 is `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`; the member hashes are listed in [the window source audit](V41-SARAH-AIRCRAFT-WINDOW.md). The skill entry's second numeric pair corroborates the exact buff parameter `75151;0.12;0.001`; the separate enemy branch 5027151 supplies no such grant.

**What stays unchanged.** Only the existing marker template's ATK amount changes. No change to the original 9,090 ms first/repeat clocks, eligible recipients, draws, the 10-second duration, refresh/priority, shield handling, enemy strike formula/ratio, Fit or default V4. A later strike may still be weaker because its attacker has a smaller buff. The local synthetic test at Lv1 reproduces the same first Sarah hit at 9.090 s; a subsequent 18.180 s hit is 1,107.32 versus 1,089.01 with the table amount. Separate probes before and after the grant confirm the change on DVA but not on non-Aircraft allies. This does not establish real match causality, explain early frontline deaths or validate target omissions in the game.

Reproduce with `node --test tests/sim41-sarah-submax-amount.node.mjs`.

### Williams: playable zero-/one-star base Iron Will estimates (WL-355)

Pinned 1.0.328 has separate exact base actions 500710/500711 and six-second front-pair markers. At their only legal skill level the raw defense tuples yield **+15.5% / +25.5%** under the property convention in §22.5, not a flat incoming-damage cut. Both previously absent schedules are now exercised by the public Alpha selector on matching original PvP openings with an explicit stable tactic speed; V4, Fit and other Williams variants are unchanged. The native action can keep a 9950-HP synthetic front hero alive through a 10000-point hit. Neither the low-rank amount nor the resulting fight outcome is report-verified. See [exact raw rows, historical discrepancy, scope and reproducible controls](V41-WILLIAMS-LOW-IRON-WILL.md).

## Adam: magnitude of the existing base Counter Defense mitigation grant

In the version 1.0.328 PvP table, base Counter Defense (502215 → 5022150) writes numerical marker 502225 both for its Missile-targeted clause and its separate self clause. The exact buff declares `76050;0.1;0.001`; the five-star passive 502225 also specifies this tuple. At skill level 30 the nominal damage-taken modifier is **0.13**, not the fitted **0.11**. This is a **skill-table estimate**, not a measured per-hit percentage. The value comes from the marker definition, not the action's unrelated description parameter. [Source anchors, expanded recipient clauses and archive hashes](V41-ADAM-BASE-SPIKE-ARMOR-AFFINITY.md#source-and-conflict-resolution).

This correction only changes an already-retained base grant to Adam or a verified regular Missile ally, in V4.1 Alpha. It requires the already-verified original ordinary v8 PvP lineup and the **two original skills at level 30**: base 502215 in slot 2 and passive 502225 in slot 3. Whichever supplies the marker's level, the value is the same. Absent or unequal levels do not establish which level controls that grant. Regression controls retain the original five-star rank, explicit zero exclusive weapon/awakening, unobserved tactic-speed and model-shape restrictions. No other marker with the same ID is rewritten; an absent grant, earlier opening resistance, a later owner's overwrite, or a disallowed recipient gets no extra modifier.

The first cast remains at 9.090 s, repeat at 10 s and fitted grant duration at 16.954 s (the pre-correction expiry stamp; the fit now stores the nominal 7.6 s). No new cast, recipient, RNG draw, stacking rule, opening resistance, change to default V4 or Fit. In synthetic before/after trials a 10,000 control hit on a selected Missile hero became 9,886.45 with the fitted value versus 9,864.45 with the table value; this uses the existing calibrated exponent, **not** a flat 13% cut. A later same-ID 0.40 grant retains its own amount and expiry. No raw battle report was opened. Which skill level controls the marker when the two differ and the actual per-level PvP observations remain unresolved. Reproduce with `node --test tests/sim41-adam-base-affinity.node.mjs`.


## Adam: base Counter Defense's existing numerical mitigation expires before the next cast

In the version 1.0.328 PvP tables, the self/Missile 502225 write from 5022150 declares **7,000 + 60 × level ms**. At the only newly admitted level (30 for both original source skills), that is **8,800 ms**. Base Adam still casts first at 9.090 s and repeats every 10 s; a grant at 9.090 s expires at **17.890 s** (the durations in this section are the pre-correction fits; after the 2026-12-31 fitted-clock correction the 502215 row's grants are 8,800 ms for 502215/502235 and 7,600 ms for 502225), leaving a **1.200 s gap** before the 19.090 s cast, even if Adam remains alive. That cast protects only its actual selected recipients. If Adam falls, the living ally gets no renewal. A 10,000 synthetic incoming hit on a previously selected living Missile changes from 9,864.45 just before expiry to 10,000 at expiry when no other reduction is present. The prior 16.954 s fit would still yield 9,864.45 at that instant.

This is an **estimated expiry of a previously implemented grant**, not a new skill, a flat damage cut, or a verified battle clock. No change to its 0.13 amount, the fitted .11 template, static resistance, other owners, cast schedule, RNG target draw, V4 or Fit. Unknown skill levels or other variants retain their previous behavior. [Exact source lines, gate and reproducible checks](V41-ADAM-BASE-SPIKE-ARMOR-AFFINITY.md#twin-level-30-numerical-grant-when-mitigation-ends).

### Marshall Command Strategy at zero/one star: 12s clock, 6/7s team attack

The two exact base Lv1 variants 500810/500811 have source-defined living-team attack grants: +6.15%, no direct damage or crit, under strict original ordinary-PvP and non-overlap gates. This is a V4.1 table estimate, not live-report validation. [Exact rows, timing, recipient evidence, exclusions and reproducible payout](V41-MARSHALL-LOW-COMMAND.md). Default V4 and Fit are unchanged.

## Murphy: a single Mitigation charge is classifiable only with its linked decrement

Type-20 500640 is the EW1–29 next-normal-hit charge, not the numerical 500615 physical reduction or a signed HP shield debit. An offline [synthetic ledger and capture contract](V41-MURPHY-SINGLE-CHARGE-LEDGER.md) now distinguishes an actual parent-triggered **0 → 1** application, the first eligible hostile direct normal packet, and its separately linked **1 → 0** consumption. Starting from a known empty state matters: a child timer, marker ID, lower damage or temporal proximity cannot establish that transition. Pre/post control rows are offered only when attacker, target, builds, live modifiers, source/ratio/Fit revisions and packet stratum also match.

This adds no modeled cast, stack or damage adjustment and validates no historical battle. Missing attribution, overlapping charges, ambiguous packet counts, or a gap in the capture abstain. The existing pooled fitted ratios may already include protected hits; calibration remains a separate blocked task.

### Gorilla troop capacity is not its deployed count (V4.1 input correction)

The pinned protobuf names unit field 13 `maxSoldierCount`. Its per-type field 24
`soldierBeforeStart` contains an entry key (soldier ID) and value with the same
ID and starting `total` (field 6). Regular heroes already use the latter;
the legacy Gorilla projection carries field 13 into troop-weighted combat.
In an authored fixture, five heroes carry 100 each, the Gorilla brings 50
of a capacity of 350, and side field 14 confirms 550 entered. The opponent
brings 600. With no damage before a one-second cap, the old 850:600 awards
the first side the timeout; the corrected 550:600 awards the opponent.
This is an input/tiebreak sensitivity control, not an observed win-rate claim.

V4.1 substitutes only the Gorilla's deployed count for a matching original
ordinary v8 PvP side. It requires unique typed per-unit entry rows for five
regulars and that Gorilla, explicit starting totals (including genuine zero),
capacity bounds, and a matching side total. Side entry rows, if present,
must also agree per type. The original deployed support lineup, including the drone's
carried skills and effective attack and any combat-relevant gear, must match.
A drone may carry no troops or explicitly zero. Conflicting support roles,
unassigned unit indices or positive/ambiguous drone troop rows abstain.
Missing or conflicting data, saves without original
bytes, and edited formations keep the old calculation. No counts are guessed
by subtraction. No forecast of survival, availability or injury classes is
added: the ending-HP-weighted troop number remains a simulator proxy. Neither
V4, Fit, the saved record nor the existing zero-troop fallback changes.

### WL-363: hero levels gate eight estimated support casts (V4.1 Alpha only)

- Source: `lw_hero.lua` in 1.0.328, SHA-256 `aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05`. Williams (50007) and promoted Gold Scarlett (50026) unlock their four standard skill slots at hero levels **1 / 5 / 21 / 31**. Hero level, skill level, and the rank that chooses a star variant are separate inputs.
- The synthetic opening previously produced Williams Iron Will (500710–500712) or Scarlett Flame Barrier (502610–502614) with a hero below level 5, including a display projection of missing or multiply encoded hero level. V4.1 now requires the original actor’s typed, single unit field 2 to agree with the selected, original-side and decoded-unit hero levels. Every carried standard skill must occupy its own unlocked slot; an uncarried later slot is not required. The check is actor-local and does not attest or reject unrelated support units. A missing original cannot be replaced with a manually edited level.
- Preserve the existing explicitly non-report two-star Williams input: a stated level must be legal; a genuinely omitted level remains unknown under that legacy path. Saved report-linked entries cannot use this exception. No target, clock, duration, amount, fitted cast, V4, Fit, or coverage count changed. The evidence is from the pinned client and synthetic checked openings, not fresh battle outcomes.

### A saved troop total and the simulator's selected inputs can disagree

For the synthetic Gorilla case above, both a saved-only side and an edited
formation can retain troop inputs totalling 850 against a saved entry total
of 550; a proved Alpha deployment uses 550 instead. That matters for
troop-weighted timeout decisions even when every unit is still alive.
The Simulator now flags this specific mismatch after a completed batch,
using only the side's known inputs. Each warning distinguishes the **selected
input total** from the **saved entry total**. It does not assign the whole
difference to the Gorilla or infer its count, survivors, casualties or the
troops ready for a later battle. With incomplete counts, a manual selection
without a report identity, or a separately proved correction, no discrepancy
is asserted. Living Gorilla inputs include legacy decimal HP and max-HP-only
saves already accepted by the engine; an explicit zero current HP does not
fall back to max HP. A zero saved entry total is not taken as proof of
defeat or a troop discrepancy. No battle, Fit, import or persistence logic changes.

### WL-364: valid hero slot, not mere presence, admits six optional Alpha corrections

The 1.0.328 `lw_hero.lua` records for Williams (50007), Marshall (50008), Lucius (50021), Adam (50022), Gold Scarlett (50026) and Gold Sarah (50027) all reference `skills_unlock_lv = vExt[78]`: **1 / 5 / 21 / 31**. The first combat tactic is skill slot 2, not hero formation slot 2. Source SHA-256: `aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05`.

A grade/rank-26 actor carrying a slot-2 tactic below hero level 5 previously received the same optional Alpha correction as a legal actor. The same issue occurred with an extra locked slot-3 or slot-4 carry. For these six original-backed entrances, reuse the single, typed original hero-level receipt and exact immutable model of the four carried slots. Mutable player/side/unit projections must agree. An unrelated support unit does not invalidate this actor-level proof.

- Williams 500715: shorten the existing defense window only when eligible. Marshall 500815: likewise for the existing attack window.
- Adam 502215: the 502225 same-cast Missile recipient restriction, amount, and expiry all require the same proof. Lucius 502115: its existing primary expiry and the 502119 secondary Aircraft-only recipient restriction share their proof.
- Gold Sarah 502715: gate only the source-estimated submaximal Aircraft attack amount. Gold Scarlett 502615: gate only her source-estimated **self** mitigation expiry. Their independent existing 10-second Aircraft buff and 9-second shield paths are unchanged.

Ineligible or unknown actors keep the fitted cast and its existing marker behavior; this is not a blanket test for dropping skills from a saved squad. Synthetic comparisons preserve the dispatch sequence and show actual HP differences on matched hits. In a separate controlled scenario where Williams dies after casting, the eligible 10-second window expires before a 21-second hit on the surviving ally; the locked-level control keeps the original marker instead. These are engine regressions and not observations from real reports. Default V4, Fit, the learned dictionaries, and the 117/718 bounded modeled/conditional count do not change.

### WL-367: Report-linked two-star Williams requires the original opening stage and clock

The V4.1 Iron Will estimate for **500712** now requires the original Williams to carry the same raw rank (11–15), zero exclusive-weapon and awakening levels, and one explicit tactic-speed value (0 or +10%). A regular actor may omit its summon ID or explicitly record zero. Optional awakening on the selected and original side records may be absent, but any displayed value must be an actual numeric zero. The decoded unit must retain its zero awakening, and all three views must retain zero weapon level. Missing required fields, duplicates, malformed values or contradictory edits cannot authorize a cast, even when the edited player, report side and unit agree with each other.

Synthetic checks exercise both sides and distinguish the original hero from his selected position. Legal position and gear changes preserve the 10.00/9.09-second clock, eight-second front-row defense effect, and original skill-level amount. Manual non-report lineups keep their existing explicit-zero-awakening contract. No newly modeled skill, observed PvP result, V4 change, or Fit adjustment is claimed.

### Champions Duel: count the Gorilla's deployed troops, not its capacity

For V4.1, an original, noncombined **Champions Duel** report (type 24, protocol
version 8) can now verify the Gorilla's troop count under the same accounting
checks as type 8. This compares opening fields, not battle statistics across
modes: each original unit's soldier map (#24) must be well formed, within its
known capacity, and add up to the side's reported entry count (#14); any
available per-type side totals must agree. The selected original and the
cached bytes must have the same immutable report ID, type and version. A
Duel root containing combined-player (#21) or round (#22) data is not a
single battle, even if its combined flag is omitted or zero. An
unmatched or edited lineup, a save alone, or a malformed source is not proof.

In a synthetic Duel, five heroes brought 100 troops each and the Gorilla
brought 50 of a possible 350. At a one-second timeout, counting 850 rather
than 550 against 600 reversed the outcome in both orientations; the damage
and hit traces did not change. This is an input correction, not a measured
win rate, a casualty formula or an assertion about Duel buffs. V4, Fit,
hero-skill admission and persisted player records are unchanged.

### WL-365: an original can contradict a projected basic without being required to estimate it

The 38 conditional Alpha basic-star definitions belong to Stetmann, McGregor, Morrison, Lucius, Adam (base and exclusive), Gold Scarlett and Gold Sarah. In 1.0.328 `lw_hero.lua` (SHA-256 `aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05`), rows at lines 10509, 10890, 11778, 11905, 12032, 12540 and 12667 share `skills_unlock_lv = vExt[78]`; lines 37160–37168 and 37406 encode 1/5/21/31. A typed hero level zero is below the basic-slot minimum; an absent level is not zero.

For these estimates alone, Alpha skips an extra basic when an ordinary v8 noncombined original identifies a unique regular actor at the original address, and the selected, side and unit views agree on that basic and hero level, **but** (a) the original hero-level field is explicitly zero or (b) the original slot-1 basic is a different, unambiguous same-family variant. A fitted cast is never removed or replaced. A selected-only skill or level change in an imported custom snapshot is not this contradiction. Same-side movement and gear changes do not change the original address; unrelated Gorilla participation does not invalidate it.

No original is required: old saves, manual squads and absent, ambiguous or unreadable proof retain the prior estimate. The browser only reuses an already opened original or its locally available bytes, via a private channel; it never fetches a report for this check. Evidence is synthetic, not a game damage or timing measurement. Across 38 definitions × two sides, 314 projected damaging casts in five seconds in total were suppressed for each proven-contradiction series (example: Sarah 502701 at 1/2/3/4/5 seconds). Matched valid cases, unknowns and deliberately different selections keep their traces, and the fitted donors keep all 304 native casts. The definition census, default V4, Fit and existing projected magnitudes and clocks do not change.

A separate reparse cannot overwrite the selected original's normalized identity: selected hero and original hero may omit type/summon, but if stated they must be own numeric regular/zero; the addressed decoded unit must own regular type and zero summon. A conflicting, inherited or malformed identity means no veto, even if the other view and source bytes look ordinary.

### Marshall: ordinary-only Command Strategy must not borrow a Duel opening

The V4.1 source-table estimates for Marshall’s base Lv1 Command Strategy
(500810/500811) are unchanged: a lawful ordinary opening casts at 12 and 24
seconds in a 25-second synthetic fight. The same genuine Champions Duel opening
does **not** license either schedule. Before this correction, pairing a
Duel-selected player with an otherwise identical ordinary packet bearing the
same report ID could incorrectly produce both casts. An already-certified
ordinary view could also mask contradictory cached bytes. These differences
were reproduced at both ranks, in both player positions, with synthetic packets
only; they are not evidence of a different in-game Duel clock.

The selected source, displayed report and any supplied cached packet must agree
on the private original report ID, mode and protocol. An explicit contradiction
on the opponent’s side cannot be replaced by the caster’s copy of the report.
A saved player has no persisted mode: its ID alone is not evidence, but an
otherwise matching, genuine ordinary opening still qualifies. No new Duel
support, damage effect, timer, Fit parameter, stored field or network request.
This includes the case where the opponent has no displayed report or cached
bytes: before borrowing the other view of the same original, the browser checks
the actual selected player's identity, side and any private original binding.
A saved player with no private binding is not treated as a known contradiction.

### Gold17: exclusive-weapon skill lists have replacements and supplemental effects

The [pinned Gold17 exclusive-weapon census](GOLD17-EW-CARRY-CENSUS.md) checks four base groups for each of 17 heroes, plus all 450 level rows for the 15 heroes with an exclusive-weapon track in client 1.0.328. The four base slots unlock at hero levels 1, 5, 21 and 31 (required ranks 1, 1, 1 and 21). That is **not** a cap on equipped passive, bonus or internal group counts. A listed or visually named group is not necessarily a scheduled attack.

For Swift, EW1 replaces the ordinary attack with Targeted Strike II; EW10 replaces the tactic with Weakness Targeting II and adds the Winning Pursuit self-state component 501562. EW20 adds Missile Specialist; EW30 retains the earlier component and adds the separate Winning Pursuit attack 501561. The final source list contains **seven IDs but six distinct English labels**, consistent with the user's six visible entries. The two pursuit rows share a name and a description, not a payload. Both point to parent group 501550; 5015610 specifies one Burn-dependent damage target while 5015620 specifies two self marker writes. No source receipt here establishes tie-breaking, no-Burn behavior, marker stacking or real proc order.

In a deterministic synthetic 25-second probe, both V4 and V4.1 dispatched these two EW30 components at 9.090 and 18.180 seconds; even omitting the parent skill did not suppress them. The current fitted timers therefore do not demonstrate the true trigger. Williams's raw list spells 507780 while its addition names 500780; no alias is authorized. Schuyler's “Missile Specialist” English label does not settle its troop filter. Owner/release/target/stacking follow-ups remain separate from this source census. Nothing was added to the battle engine, Fit, or coverage count.

## Gold17 supplemental EW carry and runtime audit (WL-374)

[The per-hero inventory and pinned offline reproduction](GOLD17-EW-RUNTIME-AUDIT.md) distinguish source-declared carries from real simulator effects. At `699f51c7`, 108/108 exact input records survived the synthetic 17-roster round-trip. Of 40 supplementary final-stage entries, four dealt positive synthetic damage; five had a modeled effect reader; two wrote without a matching reader; eight were inert timers; twenty compiled no timer; one ordered Williams group was unresolved. This includes three season-deferred theoretical EW rosters, not current-release coverage. Swift's EW30 seven raw entries correspond to six reported display labels. In 128/256 synthetic tied parent/child events the hostile Winning Pursuit component executed **before** its parent. This diagnoses the existing timing approximation, not the game's targeting, damage or outcome. No runtime, Fit or default V4 change.

## Marshall: Ultimate Reset does not unlock before EW30 (WL-390)

In the pinned 1.0.328 exclusive-weapon table, Marshall's EW30 row (`50008030`) adds **both** Ultimate Reset components (`500861` and `500862`); neither occurs in the EW0–29 carry sets. Yet the stock simulator scheduled both independently at 25,350 ms when presented with those two contradictory carries below EW30. This was reproduced using generated opening bytes, not a game replay.

V4.1 now omits only an explicitly carried, compiled component whose same original ordinary PvP Marshall is proved to be below EW30. The saved selection, displayed original, independently decoded opening, hero identity, stage and exact skill entries must agree. Unknown, edited, manual, nonqualifying or ambiguous sources keep the old behavior. This is a **stage correction**, not a new game effect. It does not change lawful EW30 timing, the existing three-second attack window, reset behavior, target selection, default V4 or Fit.

## WL-369 — Marshall: the attack component of two- to four-star Command Strategy

The 1.0.328 base rows 500812–500814 (hero skill lines 214625/214760/214895) each specify a 12,000 ms first and repeat clock. Their PvP effects 5008120–5008140 list **two** allied branches, not two casts: positions `6|6`, attack markers 500812–500814 and crit markers 5008102–5008104. In `lw_buff.lua`, attack property 75151 is 6% + 0.15 percentage point × level at two stars and 9% + 0.15 percentage point × level at three/four stars. Durations are 7/7/8 seconds. The legal tactic level ranges are 1–5, 1–10 and 1–20. Source archive SHA-256: `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`; hero, PvP effect and buff member hashes are recorded above.

**What Alpha applies:** the attack grant only, to living regular allies including Marshall, from an unchanged ordinary-PvP v8 opening with eligible base rank, unlocked slot 2, no exclusive weapon/awakening, original ten-regular topology and an explicit typed zero tactic speed. No Rapid Start, competing dynamic 75151/75750 writer, Gorilla, drone, second partial Command, or duplicate native cast is admitted. Previously eligible zero-/one-star casts retain priority. There is no direct damage, fitted donor or change to V4/Fit. On a synthetic 10,000-point normal hit, two-star Lv5 gives about 10,436 during the grant and 10,000 again at expiry; the corresponding three-/four-star cap examples are about 10,674 and 10,768. A fallen caster cannot refresh.

**What is not modeled:** the source siblings specify `50011;0.1;0` (+10% crit rate). The simulator currently samples crit from opening attacker/defender values, not from this live marker. This change neither writes an inert crit marker nor changes crit odds; resolving an incremental live crit rate without double counting remains separate. These are three **partially** supported exact variants: 69 modeled baseline plus 51 additional conditional synthetic Alpha casts (38 basic, 13 support), 120 distinct definitions, not 120 complete skills. No real reports or outcomes were used.

## Swift: Winning Pursuit waits for its own tactic (WL-375)

**Changed only in V4.1 Alpha:** on a tightly matched original, two already-compiled Winning Pursuit components no longer use independent 9,090-ms clocks. Their source rows `501561` and `501562` both specify trigger type 6 and parent group `501550`. The current five-star parent is `501555`. After this living Swift actually finishes a modeled parent action with at least one attempted target (no positive HP loss required), each eligible carried component becomes a candidate once at that timestamp. Other same-time actions can still intervene; caster death or combat end prevents later execution. No parent means no synthetic child event. No action, target or ratio is synthesized. See the [versioned source census](GOLD17-EW-CARRY-CENSUS.md) for individual rows and hashes.

EW10–29 can link the existing self-state `501562`; EW20's Missile Specialist is an opening branch, not another cast. Only EW30 can link the existing hostile shot `501561`. A genuinely incomplete but otherwise consistent carried roster can lack a parent; unrelated actors, including another Swift, cannot activate its components. Unknown or contradictory stage, mode, owner, raw eligibility/projection or compiled payload stays on the prior Alpha path; refusing a malformed EW29+shot report here does not fix that pre-existing compatibility fallback. Default V4, Fit, selected targeting policies, coefficients, absorption, state amounts and duration are unchanged.

**Admission:** original standalone ordinary player-vs-player report type 8/protocol 8 (no combined flag or round/player structure), one regular five-star Swift, explicit original EW10–30 and zero awakening, no summon, source-proven level at least 31, unchanged skill triples and caster inputs. Known canonical core slots and distinct supplemental slots 5–7 only, with the pinned per-EW core level cap (30 + floor(EW/3); e.g. EW10/33, EW20/36, EW29/39, EW30/40). Super Sensing and both pursuit entries remain single-level. Both the actual selected Swift and the restored simulator input must match the source. These are conservative Alpha conditions, not claims that all legal game reports must follow this form. Manual/save-only inputs without an admissible original, Champions Duel, ambiguous rows and edits keep the prior behavior; probing reuses already available bytes only.

**Isolated synthetic contrast, not game validation:** over two sides × 64 seeds × two tactic events, the old shot preceded its parent 128/256 times, and the state 106/256. With the new dependency both precede it 0/256. For seed 4 at 9.090 s, V4 resolves shot (2,138.69391), parent (three hits of 2,429.14896), state. Alpha resolves parent (same three hit amounts), state, shot (2,276.03039). The fitted child payload is unchanged; ordering affects its sampled combat state. Eligible same-seed results may therefore differ. A parentless side still issues old V4 events but none of these in Alpha even when the opposing Swift casts. Relative order *between* the two children is not asserted. Burn ownership, highest-Burn ties, zero-Burn targeting, actual stacking/lifetime and game calibration remain unverified. No new or sealed real battle report was read.

**Opening cross-check:** an enhanced displayed original and cached re-decode must independently support this actor, even if their mutable summaries have been made identical. Ordered carry rows must have their own entries and values, with no gaps. The decoder always writes its own awakening and summon zeros for an ordinary unit; the selected-player and side-summary formats normally omit these fields. A missing decoded field is not interchangeable with a lawful summary omission. This check is actor-local, not an assertion that the report exposes all combat modifiers.

### Swift: an observed exclusive-weapon stage can rule out a carried pursuit effect (1.0.328)

The source table adds Winning Pursuit's self-state (501562) at weapon level 10 and its bonus attack (501561) at level 30. A carried ID is not a second unlock. On an exact, ordinary, non-awakened rank-26 Swift opening, V4.1 omits both effects below 10 and only the bonus attack at levels 10–29, if the original actually lists the effect at level 1. Level 30 does not introduce any action through this rule. The observed supplemental slot need not be a fixed slot. Removing an impossible carry does not validate a separate parent-trigger rule on an otherwise mixed roster.

Evidence: source table and synthetic dual-engine checks on both sides, **not** a real report frequency, damage calibration or live deployment claim. Raw field 18 must be present, unique and in range. Missing, contradictory or unsupported evidence, a saved loadout alone and manual inputs stay on their existing behavior. V4 and Fit are unchanged.

### Swift: five-star Weakness Targeting II's post-cast ATK (WL-384)

An opened, ordinary PvP v8 Swift with proven rank 26, weapon Lv.10–30, the exact scheduled five-star tactic (501555) and its Lv.1 self-state (501562) can now gain another 10 percentage points of ATK on each linked self-grant in V4.1 Alpha. The first grant is identical to the former one-grant model. Later writes accumulate until this battle ends, replace the old 501515 write, use the existing calibrated outgoing-hit calculation, and never compound on each other. Incoming damage reduction (501521) does **not** stack. No independent clock, extra hit, default V4 change, or new low-star cast is implied.

**Evidence boundary:** the current in-game English tooltip says +5% at two stars, upgraded to +10% at four stars, with unlimited stacks. Pinned 1.0.328 buff rows 501512/3 and 501514/5 give effect 75151 at +0.05 and +0.10 respectively; all four have permanent duration (-1), additive_type=2 and max_level=4. Two historical controls record four adds each, not five-state damage or a measured cap. The Alpha model follows the tooltip beyond four; this is **not** verified real-game damage. Only the already-scheduled five-star parent is admitted. See [mechanic, controls and outstanding evidence](V41-SWIFT-ATTACK-STACK.md).

## V4.1: original participant evidence for selected exclusive-weapon rules

A synthetic same-report-ID pair with a player opponent in the cache and an NPC opponent in the displayed original could previously enable Swift’s parent/stack or stage veto, and Marshall’s stage veto, when the display was decoded without the optional opening-wire view. The inverse and the enhanced view already abstained. This is a reproduced input-consistency defect, **not** a count of real affected battles or a new combat mechanic.

For these rules, the ordinary and enhanced readers now keep an ephemeral two-side participant witness. The displayed original and the independent source must each identify two player records (no monster) at parse time, and their current displayed shape must still agree. When provided, raw player UIDs must agree for each side; if only one source provides an ID or the IDs differ, the rule abstains. When both omit it, this attests only to the player kind, not to account identity. Display names and servers are not account IDs. A fresh player is bound to the side from which it was read; relabelling that object before issuance or borrowing a conflicting original cannot authorize it; an unbound JSON selection still requires real original evidence. The browser pins the original report ID and source side at issuance, then rechecks the issuer, selection, consumer and originals at use. In a mirror formation, changing to the other side cannot preserve the old receipt even if both sides have the same eligible hero. A retrievable equivalent same-side clone retains its prior Swift positive behavior; a stage-only veto keeps its stricter object binding. No UID is added to a public report, saved selection, trace, log or browser storage. V4, the fitted dictionary and lawful combat behavior are not changed. Reproduce the synthetic controls with `node --test tests/sim41-participant-origin.node.mjs`.

### Swift: one post-tactic self mitigation (WL-387)

The pinned 501521 marker is 76050 +0.05, duration −1, maximum one; the bilingual tooltip says 5% less incoming damage. Two existing EW30 summaries have one addressed grant per owner, **not** a damage measurement. The generic historical reader yields 0.95^0.098 = 0.994986, not 0.95. The [bounded V4.1 tooltip estimate](V41-SWIFT-SELF-MITIGATION.md) replaces this one live contribution only after a source-matched five-star grant, with explicit original zeroes on both views and no competing writer. Synthetic direct-hit and shield controls establish the arithmetic, not production coverage.

### Carlie: Inferno Blaze II follow-up waits for her own tactic (WL-380)

Pinned 1.0.328 has generic and PvP trigger type 6 and shared parent group 501950 on EW10's supplement 501961. For a corroborated, five-star ordinary-PvP Carlie, Alpha lets her own targeted 501955 issue the already-modeled follow-up once. Without her corresponding parent, her carried shot no longer runs on an independent 9.09-second clock. Both sides and fully absorbed hits are covered by synthetic tests. The fitted one-target 1.7236 ratio is unchanged; neither a strict back-row selector nor the separate 501922 grant was added. This is a **skill-table scheduling estimate**, not measured game timing. See [eligibility and remaining evidence](V41-CARLIE-EW-FOLLOWUP.md).

### WL-391: DVA Overdrive is an opening cast, not an instantaneous damage payment

The player-provided EW30 description and pinned 1.0.328 family 501770–501775 support an opening declaration against the two regular front positions. Archive §81 links 38 declarations to impact packets with 75 regular-enemy and 33 Gorilla target records; those counts identify neither regular slot nor positive HP debit. Separately, §32.2 documents hits on both front heroes and Gorilla in two fights (945/918 ms). In corroborated ordinary PvP, Alpha counts the cast at model time 0 and preserves the existing 1,144 ms arrival and native damage. An early caster death does not create a posthumous hit. This is a timing-statistic correction for an already simulated skill, not new damage, Storm Surge, or a rear-target fallback. [Evidence, conditions and reproduction](V41-DVA-OVERDRIVE-OPENING.md).

WL-458 offline adapter hardening: require dense selected rosters and two complete modeled HP rows, nonnegative explicit fixture timestamps, and bind support casts to their actual compiled slot, identity and skill. The untargetable drone does not add a regular holder; nonexistent or unmodeled Gorilla casts and fabricated support writers cannot enter the diagnostic inventory. Rejected malformed traces remain unknown; actual 500641 delivery, layer owner, decrement, amount and Fit remain unresolved.

### Gold17: distinguish source definitions from active exclusive-weapon eligibility (WL461)

The [pinned-source eligibility census](V41-GOLD17-LEGAL-CARRY.md) retains all 718 exact definitions. The standalone English locale explicitly requires a five-star hero to activate an exclusive weapon and says a lower-star transferred weapon is locked/inactive in battle. The 1.0.328 table and exact EW stage deltas establish 200 rank-specific sub-five-star EW-only definitions under that contract; 17 additional definitions are deferred for the user-reported S4-to-S5 season, and 32 are special, auxiliary or unresolved. The 469 residual definitions are not an active-cast count or implementation coverage: they include 102 Super Sensing opening-stat definitions and 6 Gold Sarah monster-only definitions. Base variants replaced by an equipped weapon still belong to ordinary pre-weapon gameplay. This finding does not verify a newer server's unlock behavior, change the public engines or Fit, resolve uncertain carrier/marker ownership, or retire the 718-row source inventory. The separate historical ready-task mapping is a proposal for scope review, not a change to the live task board.

### WL-491: historical 526-based preparation (superseded by WL495)

Published 526bf607 withdrew Swift 501550–501554, Carlie 501900–501903, Williams 500740–500744 and Lucius 502140–502144 projections, their dedicated helpers/tests, public receipts and the low-star Swift divisor. Exact WL491 526→295f6ac3 preparation preserved that historical rollback and independently retained WL-392/398/453/458/461/463/464 with the WL-475 test/doc amendment. Canonical e0450f79 subsequently reintroduced these guarded families plus Murphy, retaining the linked divisor. WL495 reconciles the reviewed independent work with that newer canonical state: it does not restore the old withdrawal or override the upstream guarded estimates. New exact reconciliation review and owner release authorization remain separate.

### Murphy base Ironclad Barrier (WL401, source 1.0.328)

The six legal ordinary base variants 500610–500615 apply the
distinct timed 76051 physical-protection markers with nominal
five-to-eight-second windows, a 10-second source clock, and front
scope at 0–3 stars / whole-team scope at 4–5 stars. Base and EW
tactics share the primary marker families, not the EW supplemental
charge. Raw marker values differ at the two-star gain and use the
one-based level convention. This is pinned source evidence, not
matched real battle application or damage calibration. The bounded
Alpha estimate, recipient policy, explicit exclusions and audit are
documented in [V41-MURPHY-BASE-BARRIER.md](V41-MURPHY-BASE-BARRIER.md).

### WL517 DVA — Steel Barrage II EW20–29 exact Specialist admission

Pinned archive 1.0.328 (`f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`) confirms the only added carry family at EW20–29 is Aircraft Specialist. Both exact 501780/501785 source variants are Lv1 and their PvP rows 5017800/5017850 declare property-only HP/ATK/DEF (75050/75150/75250), cast_count 0, with no attack-speed writer; EW19–30 weapon attrs have no 75650. Preserve source/typed admission of the actual 501765 hit, five living Aircraft, no competing speed, conservative 4-second min of raw5/card4 and existing 1350→675ms owner-only repeat, separate grants only. Rank26 EW20–29 six complete families may be admitted with exact one Lv1 Specialist, own slots1–4 and verified supplemental slots5/6; all property/schedules otherwise unchanged. The source supports this narrow estimate, not actual observed game stacking or refresh, lower-star/mixed/dead or EW30. See [Steel Barrage II common window](V41-DVA-STEEL-BARRAGE-COMMON-WINDOW.md).

## Adam Counter Defense II: narrow numerical retained-grant source estimate

Pinned source rows for 502255/502265 and 502225 support the nominal 76050 modifier 0.10 + 0.001 per supported matching skill level and the 7000 + 60 ms per level expiry. The isolated Alpha estimate is scoped to the exact original ordinary PvP allied regular roster and one rank-26 unawakened Adam at the legal EW10–30 stage: matching slot-two/three levels 26/33/36/37/40 within the weapon cap. It adjusts only already retained front-row Missile ally grants of that owner with no competing writer, never introduces a cast or recipient or flat damage cut, and preserves the independent 502272 and counter logic. Lv. 37 is expiry-only; unsupported stages/carries, missing or conflicting source, and ambiguous ownership retain stock. The source-table arithmetic and synthetic execution are not empirical game verification. The completed-batch display bound uses at most two recipients per existing 9090 ms cast and actual cap/completed results, not a guessed duration or retained trace.
