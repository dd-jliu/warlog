# Morrison (50020) skill descriptions, ranks and known issues

Scope: the twelve Morrison skill families recorded in `docs/V41-AIRCRAFT-ALL-SKILL-TARGETS.md`.
This note records (a) what the pinned source tables say about each rank, (b) what third-party
guides say about the same skills, and (c) what cannot be verified on the current server.
It changes no engine behaviour. Implementing behaviour from a description still needs the
Dot and MiniMax agreement required by the workflow.

Revision 4, 2026-12-21: corrects the factual error found in revision 3. The pinned `502060`
entry does carry a raw interval field, so the earlier phrase "no cast interval" was wrong. The raw
fields are now stated exactly, and the raw 90,000 ms interval is explicitly recorded as not being
evidence of a scheduled cast for this static opening property. No engine, table or game-logic
change.

Revision 3, 2026-12-21: corrects the earlier WL-292 review items. The Super Sensing ids are now
stated exactly, `502060` is recorded as a static opening property, the measured 9090 ms carrier
model is separated from the 10000 ms source parent and the nominal 100 ms child repetition, the
unsupported cross-pool marker count is removed, and one legal carry is stated not to certify all
ranks of a family.

## 1. Family map

| IDs | Name (en / zh / de) | Role in the source tables |
| --- | --- | --- |
| `502000–502005` | Full-Auto Machine Gun / 全自动机枪 / Vollauto. MG | Base normal attack; replaced at exclusive-weapon level 1 |
| `502010–502015` | Armor-Piercing Shot / 穿甲射击 / Panzerbrechender Schuss | Base tactic, kept through exclusive-weapon level 9, replaced at level 10 |
| `502020–502025` | Full Firepower / 火力全开 / Volle Feuerkraft | Self passive, no cast |
| `502030–502035` | Super Sensing / 超级感应 / Supersinn | Pre-battle self property |
| `502040–502045` | Annihilation Shots / 湮灭点射 / Vernichtungsschüsse | Exclusive-weapon level 1–30 replacement normal |
| `502050–502055` | Devastation Barrage / 毁灭扫射 / Verwüstungssperrfeuer | Exclusive-weapon level 10–30 replacement tactic |
| `502060` | [Troop Type Boost] Aircraft Specialist / 【军种强化】飞机专家 / [Truppentyp-Boost] Flugzeug-Experte | Exclusive-weapon level 20+ allied opening property |
| `502080` | (no localized name; registry `#502080`) | Exclusive-weapon level 1–29 normal Shell child |
| `502081` | Explosive AP Rounds / 高爆破甲弹 / Hochexplosive AP-Munition | Exclusive-weapon level 30 normal Shell child, source row links marker `502081` / `75300` |
| `502090` | (no localized name; registry `#502090`) | Exclusive-weapon level 10–29 tactic Shell child |
| `502091` | (no localized name; registry `#502091`) | Exclusive-weapon level 30 tactic Shell child |
| `502099` | Blazing Cover / 火力覆盖 / Feuerregen | Catalog-only child of `502010` |

**Correction of a common misreading.** `502010–502014` are not exclusive-weapon skills. They are the
lower star ranks of the base tactic Armor-Piercing Shot; `502015` is its five-star rank. The
exclusive-weapon families are `502040–502045`, `502050–502055`, `502060`, `502080`, `502081`,
`502090` and `502091`.

**Exact ids inside Super Sensing.** In the compact dictionary `src/dict/heroskills.js` the entry
`502030` carries no star field, `nr` 1.0 and `ml` 1, while `502035` carries `s` 5. `502030` is
therefore the no-star entry of the family and `502035` is its five-star entry; the two must not be
interchanged.

**Exact raw fields of `502060`.** At the pinned base `39191d12` the compact dictionary entry reads
`{"id":502060,"g":502060,"ml":1,"nr":1.0,"tt":2,"at":3,"apt":1,"iv":90000.0,"dr":1,"pr":1.0,
"fc":1.0,"tc":"3","pp":[[75050.0,0.075,0.0],[75150.0,0.075,0.0],[75250.0,0.075,0.0]],"dp":[[0.075,0.0]]}`.
The entry therefore carries `tt` 2, `at` 3, `apt` 1, a raw `iv` of 90000.0 ms, `dr` 1, `pr` 1.0,
`fc` 1.0, `tc` "3", the three `pp` grants at 0.075 and `dp` `[[0.075,0.0]]`; it carries no `cd`
field and no star field. Revision 3 of this note said the entry has no cast interval. That was
wrong: the raw `iv` 90000.0 ms field is present. The raw interval is not evidence of a scheduled
cast for this static opening property, and its presence is not evidence of one either; the entry is
recorded here as a static opening property and no cast is required to verify it.

## 2. Rank data from the pinned 1.0.328 tables

Source: `lw_hero_skill_B.json` in the reverse-engineering corpus (game version 1.0.328, the same
pin the manifest uses). `need_rank` is the hero rank that unlocks the star rank, `maxLevel` the
skill-level cap, `damage_ratio` the star multiplier, and the two-number field the per-level
base and step of the damage rate.

### Full-Auto Machine Gun `502000–502005`

| Skill | Star | need_rank | maxLevel | damage_ratio | per-level rate |
| --- | --- | --- | --- | --- | --- |
| 502000 | 0 | 1 | 1 | 1 | 0.416 + 0.014 × Lv |
| 502001 | 1 | 6 | 1 | 1.3 | 0.416 + 0.014 × Lv |
| 502002 | 2 | 11 | 5 | 1.7 | 0.416 + 0.014 × Lv |
| 502003 | 3 | 16 | 10 | 2.2 | 0.416 + 0.014 × Lv |
| 502004 | 4 | 21 | 20 | 2.85 | 0.416 + 0.014 × Lv |
| 502005 | 5 | 26 | 30 | 3.7 | 0.416 + 0.014 × Lv |

Interval 1000 ms, one packet, physical damage.

### Armor-Piercing Shot `502010–502015`

| Skill | Star | need_rank | maxLevel | damage_ratio | per-level rate | Configured repetitions (source C) |
| --- | --- | --- | --- | --- | --- | --- |
| 502010 | 0 | 1 | 1 | 1 | 0.44 + 0.017 × Lv | 10 |
| 502011 | 1 | 6 | 1 | 1.3 | 0.44 + 0.017 × Lv | 10 |
| 502012 | 2 | 11 | 5 | 1.3 | 0.429 + 0.017 × Lv | 15 |
| 502013 | 3 | 16 | 10 | 1.7 | 0.429 + 0.017 × Lv | 15 |
| 502014 | 4 | 21 | 20 | 1.7 | 0.369 + 0.017 × Lv | 20 |
| 502015 | 5 | 26 | 30 | 2.2 | 0.369 + 0.017 × Lv | 20 |

The pinned source parent interval is 10000 ms. The repository carrier model is a separate,
measured quantity: `src/dict/castinterval.js` gives `502015` 9090 ms with source `log`, and
`src/dict/skillmodel.js` gives `502015` `intervalMs` 9090 and `firstCastMs` 9090. The 9090 ms
carrier model, the 10000 ms source parent and the nominal 100 ms child repetition are three
different quantities and must not be merged. No measured carrier entry exists for `502010`–`502014`.

The pinned source configures 10/10/15/15/20/20 repetitions at a nominal 100 ms per star, and each
rank row links its own defense-down marker through the `bf` field (`502010`…`502015`). A source
link is not a proven per-hit write: configured counts do not establish settled hits, stack count,
or which original recipient a pulse reaches. No pinned source supports a 50 ms spacing.

### How the two columns combine

Damage per hit as a share of attack = (per-level base + step × skill level) × damage_ratio.

* `502005` at level 30: (0.416 + 0.014 × 30) × 3.7 = 3.0932 → **309.32 %**, which is the value the
  guides publish for the five-star maximum.
* `502015` at level 30: (0.369 + 0.017 × 30) × 2.2 = 1.9338 → **193.38 %**, again the published value.

Both maxima reproduce the published figures. This is an arithmetic reproduction of a guide
maximum, not an independent calibration, and it does not confirm the form at intermediate
levels.

Two limits on the `per-level rate` column: its base and step pairs come from the
reverse-engineering corpus `lw_hero_skill_B.json`, which is not present in this repository and
could not be re-checked here, and the compact dictionary `src/dict/heroskills.js` uses the
convention value at level L = base + growth × (L − 1). Under that convention the same pairs give
304.14 % for `502005` and 189.64 % for `502015` at level 30, so the level convention must be
stated wherever these rates are used.

## 3. Third-party descriptions (unverified against the client)

Retrieved 2026-12-20. These are fan guides, not game data; they are recorded as claims.

* **Full-Auto Machine Gun** — "Attack with a Minigun, dealing Physical Damage equal to 309.32% of
  the Attack." Auto attack, cooldown 1.00 s. Star effects: +30 % extra damage, then 70 %, 120 %,
  185 %, 270 %. Source: https://lastwarguide.org/morrison
* **Armor-Piercing Shot** — "Use a Minigun to strike random enemy units 10 times, each hit dealing
  Physical Damage equal to 193.38% of the Attack, and each attack reduces the Defense of the enemy
  unit by 5% (up to 25% for the same target), lasting 9 seconds." Tactics, cooldown 10.00 s. Star
  effects: +30 % extra damage, +5 attack count, 70 % extra damage, +5 attack count, 120 % extra
  damage. Sources: https://lastwarguide.org/morrison , https://theriagames.com/?p=17319
* **Full Firepower** — passive, "Boost this hero's Physical Damage by +30.00% in battle", +3 % per
  star. Source: https://lastwarguide.org/morrison
* **Super Sensing** — expertise, "Self HP, Attack, and Defense +20% respectively. Skill cooldown
  rate +10%." Source: https://lastwarguide.org/morrison

The star effects agree with the source table: `damage_ratio` 1 / 1.3 / 1.7 / 2.2 / 2.85 / 3.7 is
exactly +0 / 30 / 70 / 120 / 185 / 270 %, and the hit counts 10 / 10 / 15 / 15 / 20 / 20 are the
published +5 at the second and fourth star.

### Exclusive weapon (third-party claim: Season 5, week 6; no in-repository source)

Source: https://cpt-hedge.com/guides/season-5-morrison-exclusive-weapon and
https://heaven-guardian.com/?p=241176 . Activation needs Morrison at five stars and 50
Morrison-specific exclusive-weapon shards.

* **Annihilation Shots** (weapon level 1) — attacks one enemy; every five auto attacks fires a
  Devastation Shell at the enemy with the highest current HP for 3 % of that HP.
* **Devastation Barrage** (weapon level 10) — attacks random enemies 20 times, each hit reducing
  the target's Defense, stacking up to five times for 9 s; after the tactic is released it fires a
  Devastation Shell at the highest-current-HP enemy for 10 % of that HP.
* **Aircraft Specialist** (weapon level 20) — all Aircraft heroes +7.5 % Attack, Defense and HP.
* **Explosive AP Rounds** (weapon level 30) — after a Devastation Shell hits, the target's Defense
  is reduced by 10 % for 5 s.
* HP% damage ignores Defense, damage-taken reduction and resistance; one hit is capped at 150 % of
  Attack from the auto attack and 450 % from the tactic.

The source tables agree on the shape: the `502050–502055` rows link marker `502015` through `bf`
and configure 20 repetitions at 100 ms; `502060` grants 0.075 to `75050/75150/75250`; the `502081`
row carries `dp` `[[0.1,0],[5,0]]`, a 0.10 value with a 5 s nominal window. These are source
links and configured counts, not proven per-hit writes.

## 4. Local evidence

80 distinct reports in `reports_given.csv`, `reports_new.csv` and `reports_refetch.csv` contain 16
Morrison units. All 16 have `weapon` 0, `rankLv` 26, `awakenLv` 0 and carry exactly
`502005`, `502015`, `502025`, `502030` (fifteen at skill level 30, one at level 10). `502030` here
is the no-star Super Sensing entry, not the five-star `502035`; no local unit carries `502035`. No
unit carries or casts `502000–502004`, `502010–502014`, `502040–502045`, `502050–502055`, `502060`,
`502080`, `502081`, `502090` or `502091`.

The `wp` field is present on 15 of the 16 units with values 50 to 5505 and equals effect `100006`;
its meaning is not established here, and it is not the exclusive-weapon level, which is `weapon`.

The 269 `502015` / `75300` marker writes in this pool all carry value 0.05000000074505806 and an
expiry exactly 9000 ms after the writing action: a marker value of 0.05 with a 9000 ms nominal
expiry. The effect on final defense is not measured. No receipt for a second marker-write pool was
found in this repository, so this note makes no cross-pool reconciliation claim.

## 5. Known issues

### KI-1 Exclusive-weapon branches cannot be verified on this server

* **Scope** — `502040–502045`, `502050–502055`, `502060`, `502080`, `502081`, `502090`, `502091`.
* **Missing evidence** — the user confirmed on 2026-12-20 that Morrison's exclusive weapon is not
  unlocked on their server; all 16 local Morrison units have `weapon` 0 and never carry or cast
  these ids. That is an account and server observation, not a stage verification.
* **Owner** — task owner, with Dot and MiniMax review before any implementation.
* **Unlock condition, by weapon stage** — an export containing a Morrison that carries the ids of
  the stage in question, and casts them where the family casts: exclusive-weapon level 1 covers
  `502040–502045` and the `502080` child; level 10 covers `502050–502055` and `502090`; level 20
  covers `502060`, which is a static opening property and is not required to cast, and whose raw
  `iv` 90000 ms field is not evidence of a scheduled cast; level 30 covers
  `502081` and `502091`. A lower stage does not verify a higher one.
* **Per-rank limit** — one legal carry does not certify all ranks of a family. An export showing a
  single rank instance of `502040–502045` or `502050–502055` does not verify the other star ranks
  of that family, and each rank needs its own evidence.
* **Revisit** — when the weapon unlocks on this server, and separately when the season changes. A
  season change does not bypass the evidence gate.
* **Not blocked** — the base families `502000–502035` continue.
* **Not implied** — an unlocked confirmation is not a stage verification, and a stage
  verification is not authorization to implement runtime behaviour.

### KI-2 Lower star ranks have no same-instance evidence

* **Scope** — `502000–502004` and `502010–502014`.
* **Missing evidence** — every local Morrison carries only the five-star rank of each family, so
  no report shows a lower rank carried, cast or timed.
* **Current Alpha status, normal attack** — `502000–502004` are already admitted in V4.1 Alpha as a
  table estimate: donor `502005`, rank factor = source damage ratio / 3.7, first and repeat
  1000 ms, recorded as `skill-table-estimate` with `reportVerified: false`. No report verifies
  this estimate. See `docs/V41-MORRISON-BASE-CARRY-AUDIT.md`.
* **Current Alpha status, tactic** — `502010–502014` are not scheduled and not projected; they must
  not borrow the `502015` approximation.
* **Owner** — task owner.
* **Unlock condition** — an export with a Morrison below the top star rank, for example one
  carrying `502013`.
* **Revisit** — when such an export exists.
* **Not blocked** — `502005` and `502015` remain scheduled as they are.

### KI-3 The 75300 defense-down effect has no usable damage control

* **Scope** — the Armor-Piercing defense-down marker `75300`.
* **Missing evidence** — a strict paired control (same report, caster, skill and target, identical
  non-marker buff state, at least two non-critical hits on each side) has zero usable pairs in the
  local pool.
* **Owner** — task owner.
* **Unlock condition** — a report with the same original target hit inside and outside a marker
  window under an identical buff signature.
* **Revisit** — when a new export contains such a pair.
* **Not blocked** — the current live damage readers do not consume `75300`.

## 6. Not found

* The localized description sentences behind the table keys (`1502000`, `1502010`, `2502010`,
  `hero_skil_equip_desc_502050_new` and the `skill_levelup_effect*` keys) are not in the local
  corpus; the reverse-engineering repository keeps them in `locale/`, which was not fetched.
* No source gives a per-skill-level sentence for levels 1 to 30; only the numeric rate above.
