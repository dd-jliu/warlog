# Chip damage model: what the dictionary now holds, and what reads it

Added 2027-01-01 (Orca item 74, branch `wl/chip-damage-impl-20270101`, base `93e87ae`). Companion to
`docs/DRONE-CHIP-SKILL-ID-RULE.md` (id shape, receipt) and `docs/FIT-SKILL-501645-EXTRACTION.md`
(generator form, which this one copies).

**WL-CHIP-DAMAGE-FLIP (item 78, this commit): the switch now ships on.** `CHIP_DAMAGE_DEFAULT` was
flipped `false → true` at `src/chip-damage.js:20`, so every published number of both engines is now
the ON-arm figure; the off reading stays reachable through an explicit `{ chipDamage: false }` and its
anchor is what section 5 labels the explicit-off column. Section 10 is the checklist this flip ran.
The figures below are labelled by engine, arm, runs and denominator every time.

## 1. The fill

`scripts/chip-damage-snapshot.mjs` writes the `damageOverAttack` slot of the chip entries of
`src/dict/skillmodel.js` from one delivered input:

- input `WL-CHIP-RATIO` candidate table, 83 lines x 16 columns = **82 keys** (43 with `n>=5`, 23 with
  `n=2-4`, 16 with `n=1`), sha256 `0f056e7d9175663281a3350d2e51cc7182bcd74245bb0f4bfb40c19f81a6b52e`,
  5,287 bytes;
- dictionary before: 22 lines / 155,673 bytes / sha256 `1c559414b170c5721d3dda70eadfb8210da5ab378c4b346e4dbc3a9ddbc8efe8`;
- dictionary after: 35 lines / 158,516 bytes / sha256 `03c0b041fbf3ec797ace6bceea93ad8feb1a46ea6151d0bd7c322f74fd662b81`.

Of the 82 measured keys, **64 are entries of the dictionary and were filled**; 18 are not entries
(`744048 744148 744168 744068 744169 724069 744069 724030 744030 724068 724027 744042 744142 744049 744050 744150`
and duplicates of the last shape) and creating an entry is the dictionary writer's job, not this script's.
The remaining **69 of the 133 chip entries were never measured** and stay empty.

Every filled slot is exactly `{"n":<obs>,"p25":null,"median":<ratio>,"p75":null,"extrapolated":<bool>}`:

- `n` is the candidate table's observation count, not a cast count;
- `p25`/`p75` stay `null` on purpose: the table measured a median and a relative IQR, and a band rebuilt
  from an IQR would read as a fitted quartile;
- `extrapolated` is `true` for every id with `n<=4` — 23 of the 64 (14 with 2-4 samples, 9 with one).
  They are carry-overs, not fits, and a consumer must not present them as fits. The display line says so.

The script refuses rather than guesses: the table header and sha must match exactly, a slot that is neither
the empty slot nor the exact text this script wrote is `dict-slot-foreign`, and after any rewrite it proves
that blanking every slot it knows leaves the assignment line byte-identical (`undo-proof`) plus a JSON-level
compare that no non-chip entry and no `7001xx` kit entry moved. `--mode check` is that proof re-run, and it
is idempotent: write, write, check all give the same sha. Measured run: `filled:64, already:0, outside:18,
unmeasured:69, measured:41, thin:14, single:9` (`buckets`), and a re-run reports `filled:0, already:64`.

The generator never imports `scripts/skillmodel.mjs` (the dictionary writer, `:598` and `:571-577`), which is
what keeps the published kit rows and the writer's own invariants out of reach of this change. Kit rows
`700105` (n=1669, median 0.8771), `700106` (n=11, 1.6403) and `700107` (n=2, 5.8766) are byte-identical to
the base — asserted in `tests/chip-damage.node.mjs` and by the fill's own `kit-entry-moved` check.

## 2. Which caliber, and why

The table carries three candidate columns per key. All three were measured over the same rows.

| column | what it is | written to the dictionary |
|---|---|---|
| `med_ratio_over_50099` | median of hit damage over the drone's **bonus-included** attack (effect 50099, the value the panel shows) | **yes** — this is the slot's `median` |
| `med_ratio_over_50082` | same median over the **pre-bonus** attack (effect 50082), the caliber the engine historically measured a drone hit against | no, disclosed here |
| `med_amount_per_row` | median hit amount, not divided by attack at all | no, disclosed here |

The leave-one-report-out generalization step measured all three and found the 50099 and 50082 columns agree
and the amount column carries the same spread, so choosing 50099 is a **pipeline-reuse decision** — it is the
caliber the alpha-17 and gold-17 sets are fitted on, and `50099 == 50007` held on 292/292 sides while
`50082 == 50099` on only 268/292 — and not a claim that the other two disagree. Dividing by attack does not
collapse the spread either: the per-key relative IQR goes 0.5125 to 0.4719 (minus 7.9 %) and only 3 of 43
keys reach 0.15.

**Amounts are built per cast, never read off an action row.** The deliverable that this fill consumes
settled that `phase2 / (sum of that cast's row amounts)` is exactly 1.0 over all 983 amount-bearing casts,
so the ledger (`skillDamageMap`, `stat.damage` per drone unit) is the source and row amounts are disclosure
only. See `docs/DRONE-CHIP-SKILL-ID-RULE.md`, 2027-01-01 section, correction 5.

## 3. The gate

`src/chip-damage.js` is the whole switch:

```js
export const CHIP_DAMAGE_DEFAULT = true
export const chipDamageOn = opts => (opts?.chipDamage ?? CHIP_DAMAGE_DEFAULT) ? true : false
export const damageSlotOf = (id, slot, opts) =>
  slot && (isChipSkillId(id) ? chipDamageOn(opts) : true) ? slot : CHIP_DAMAGE_EMPTY_SLOT
```

`?? ` is what lets an explicit `false` mean no; `isChipSkillId` (`src/chip-skills.js:12`
`/^7[1-4]4\d\d\d$/`) is what keeps the kit family unreadable to the switch, so a kit's published ratio is
never gated in either direction. There is **no environment variable in the repo for this switch** — not in
`src/`, not in `scripts/` — and no second module restates the default; a test pins both. A caller that wants
the arm off passes `{ chipDamage: false }` in its own opts, which is the item 56 shape and the opposite of the
item 67 scatter. (Before item 78 the sentence ran the other way: a caller that wanted the arm on passed
`{ chipDamage: true }`; the flip moved the no-preference answer, not the joint.)

The gate wraps the **slot read**, not the ratio, because the same slot answers three questions:

| site | question the slot answers | gated read |
|---|---|---|
| `src/sim4.js:182` (`sourceIdOf`) | may an id the dictionary lacks borrow a same-group sibling's row? | `damageSlotOf(otherId, ...)` |
| `src/sim4.js:243` (`loadoutOf` filter) | is a cast with no fitted interval kept at all? | `damageSlotOf(source, ...)` |
| `src/sim4.js:267` (`loadoutOf` ratio) | what does a kept cast book? | `damageSlotOf(source, ...)` |
| `src/sim-chip-receipt.js` `withDamage` | how many kept casts pay damage, i.e. what the note is allowed to claim? | `damageSlotOf(id, ...)` |

`sourceCache` is keyed `id + ':' + unitId` plus a `:chipDamage` suffix, because the gate changes the answer:
one process that runs both arms has to get both, not whichever was asked first.

Both engines read their drone rows out of `supportOf` in `src/sim4.js` (`src/sim41-core.js:132` calls it), so
one gate covers v4 and v4.1.

**The receipt asymmetry is closed** (WL-CHIP-FLIP-PRECOND, item 76, on top of `b22db4f`). The v4.1 core used to
call `chipReceipt` with three arguments where `src/sim4.js:496` passes the fight's `opts` as a fourth, so on the
ON arm its receipt line reported the off reading: `receipt.json` over the 147-report corpus reads `v4.1:on`
`withDamage: 0` against `v4:on` `832`. It now forwards `opts`, at `src/sim41-core.js:160`. The fight was always
gated; the sentence about it is now gated too. `tests/chip-damage.node.mjs` pins the reading per engine and per
arm — v4.1 on books both chip ratios (`withDamage: 2`, `extrapolated: 1`), the flipped default books the same
reading, and an explicit false still reports the same carried and kept counts with zero damage, so an empty
note fails the assertion as loudly as an unforwarded one. The routing proof is part of the pin now, not an
assumption under it: the same test asserts `result.engineExperiment?.effective ?? 'v4'` equals the engine each
call asked for, so a router at `src/sim41.js:1011` that deafened itself (always v4.1 or always v4) reddens
this file first, and `tests/sim41-fiona-tactic-selected-engine.node.mjs:96` reddens on the same mutations
independently. `chipReceipt` is display-only and returns null unless `opts.chipInputNote === true`, so when
item 76 landed nothing in the then-published off arm moved; after the item 78 flip the published arm is the
on reading and the sentence it books says so: the core is now
`9b690503ada5ec06d51f76f3e829bb4590125cb43790c242e939f9274b6e2e2a` (re-pinned in
`tests/v41-swift-interval-order.node.mjs`, which is the only pin this moves) and the explicit-off anchor of
section 5 reproduces byte for byte.

## 4. Display copy

`src/simulator-rule-notes.js` gained `chipsDamage(n, m)` in all three locales, and the note now branches on
what the receipt booked:

- booked (zh): `芯片技能伤害已按实测每击比率计入：${n} 枚在册，其中 ${m} 枚样本不超过 4 次，是外推值。`
- booked (en): `Chip skill damage is counted at the measured per-hit ratio: ${n} skills carry one, ${m} of
  them on four hits or fewer, so they are carried over rather than fitted.`
- booked (de): `Der Schaden von Chip-Fähigkeiten zählt mit dem gemessenen Verhältnis pro Treffer: ${n}
  Fähigkeiten tragen eines, davon ${m} auf vier oder weniger Treffern (hochgerechnet, nicht gefittet).`
- nothing booked: the published sentence is unchanged, character for character, in all three locales.

`n` is the number of kept chip casts that pay damage, `m` how many of them are carry-overs; both are read
from the receipt, and the extrapolated flag is read from the dictionary rather than recomputed from `n`.

## 5. What the ON arm measures — the shipped default since the item 78 flip

Corpus: 147 decoded reports, 294 drone sides, `seed 1397`, **runs 200**, two engines, two arms. Instrument:
`/tmp/wl-chipimpl/onarm.mjs` over `/tmp/wl-chipimpl/work/inst` (= this branch `ccc68ea` + the ledger split of
`d67f213` cherry-applied), rows in `/tmp/wl-chipimpl/runs200.jsonl` (588 lines), aggregation
`/tmp/wl-chipimpl/aggregate.mjs` -> `agg200.json`. Denominators are the report-side ledger anchors, re-summed
by the same script and equal to them exactly: kit `1,539,076,030.289`, chip `1,320,406,556.582`, all drone
`2,859,482,569.422`.

| reading | v4 off | v4 on | v4.1 off | v4.1 on |
|---|---|---|---|---|
| support sum / all-drone ledger (**coverage**) | **24.63 %** | **40.45 %** | 24.71 % | 40.61 % |
| kit bucket / kit ledger | 45.76 % | 44.44 % | n/a | n/a |
| chip bucket / chip ledger | **0.0000 %** | **35.79 %** | n/a | n/a |
| other bucket | 0 | 0 | n/a | n/a |
| explicit-off digest (the pre-flip published anchor) | `9006338d29799a27b6859af2bd19437e` | — | (same chain) | — |

`n/a` because `src/sim41-core.js` owns v4.1's accumulation and does not export the split; v4.1 contributes
only the scalar coverage column. The explicit-off arm of the instrument reproduces the anchor that was
published before the flip, which is A1: the 294 per-file keys and `sum 1,410,918,064` are byte-identical to
`/tmp/wl-ledger/side-support-new.log`.

**Coverage moved from 24.63 % to 40.45 %** (v4, runs 200) and the chip channel from 0.0000 % to 35.79 % of
its own ledger. Kit did not inflate: it went *down*, 45.76 % to 44.44 %, because the extra chip damage ends
some fights sooner and the kit lands fewer casts — a real effect, and the reason per-side support can fall.

Winner rows: **22 of 147 reports change their win row in v4 and 21 in v4.1** (of 200 runs each); the shifts
are small (e.g. `185/15/0` to `179/21/0`, `197/3/0` to `200/0/0`) and no report flips from a clear majority
to a clear minority. Largest per-side support displacement: v4 `+4,722,539` side 0 and `+5,987,474` side 1;
v4.1 `+4,807,448` / `+5,428,055`.

Per-side on/off support ratio (v4, only columns finite on both arms and non-zero off, **286 of 294**;
the 8 excluded columns are 5 reports — `1447880358892044350` side 1, `1447880402030460991` side 1,
`1447880423249444901` both sides, `1447880431080210622`, `1447880630605141147` — where the drone books no
support damage on either arm, so no ratio exists; none was excluded for being non-finite):
p10 `1.242`, median `1.659`, p90 `2.369`, min `0.276`, max `42.969`. **6 of 286 sides go below 1.0** — chip
damage shortening a fight costs more kit damage than it adds. The `42.969` is a small-denominator artifact,
not an overshoot: report `1447880430568505503` side 0 reads off `7,020` and on `301,647`, and its chip bucket
`294,615` is 0.022 % of the chip ledger. v4.1 on the same 286 columns reads p10 `1.241`, median `1.661`,
p90 `2.372`, min `0.431`, max `42.221`, `belowOne: 6`.

**Quantile caliber of those medians:** they are the **floor-index** quantile of `aggregate.mjs:56`,
`ratios[Math.min(len - 1, Math.floor(p * len))]`, which at `n = 286` takes sorted index `143`
(`Math.floor(0.5 * 286) = 143`). A nearest-rank read of the same sorted array — index `Math.ceil(p * n) - 1`,
i.e. `142` — gives v4 `1.645` and v4.1 `1.655`. The two calibers differ on **this one statistic only**: p10
(`1.242` / `1.241`), p90 (`2.369` / `2.372`), min and max are identical under both, because at `n = 286` the
floor and nearest-rank indices coincide for `p = 0.1` and `p = 0.9` and straddle only the middle pair, which
happens to hold two distinct values. Quote the caliber with the number whenever either median is repeated.

**Caliber of the flip itself:** the joint is a single global boolean read inside the fight, so every number
above is **both sides switched on, per engine** (两侧同切 / v4 / v4.1). A one-side-only figure (本侧切) is not
reachable through the shipped joint: `supportOf` receives one `opts` for both sides, and making the switch
per-side would be an engine-level opt reshaping that item 74 does not authorize. The per-side columns above
are the closest honest substitute and they are labelled as such.

## 6. Overshoot gate

No reading in the ON arm exceeds its own ledger — and since the item 78 flip these ON-arm figures are the
published ones: chip 35.79 % of `1,320,406,556.582`, kit 44.44 % of `1,539,076,030.289`, total 40.45 % of
`2,859,482,569.422`. The predecessor that did overshoot was the
kit-burst switch (`x2.68`, 22.6 % survival, kit bucket 122.86 %), which *added damage actions per cycle*; this
fill adds no action and no cadence, it only lets an existing cast book a number.

**Conclusion on cadence: chips do not need a cadence constraint added, and the conclusion now rests on the
runs-200 per-id ledger.** The split of the ON arm's chip bucket, by whether the paying id declares a fitted
interval, was first taken at runs 20 (`/tmp/wl-chipimpl/cadence.mjs`, same instrument, `cadence.json`): of
`472,257,441` chip damage over **26 distinct paying ids**, **97.62 % comes from ids that repeat at their
dictionary `intervalMs`** — a value the dictionary already published, measured from the reports, not invented
here — 1.84 % from filled ids that declare no interval and therefore fire once at their fitted `firstCastMs`,
and 0.54 % from the same-group fallback for ids absent from the dictionary. That runs-20 line first read
"1.84 % from the 28 filled ids that declare no interval"; **28 is the count of filled chip ids that declare
no `intervalMs` in the dictionary, and only 5 of them actually pay on the ON arm**, so the once bucket's id
count is 5, not 28 — the runs-20 line quoted the dictionary count, which was the wrong caliber and is
superseded here by the runs-200 table below.

**The same split at the runs-200 per-id caliber (WL-CHIP-FLIP-PRECOND, item 76).** `runs200.jsonl` carries the
two-arm support totals but no per-id ledger, so the split was recomputed at the caliber every other figure in
this section quotes. Instrument `/tmp/wl-precond/cadence200.mjs` over an instrument copy (`b22db4f` + this branch
+ the `d67f213` per-channel split, which is what exposes `damageSupportLedger`; the delivered tree does not
carry it), **`seed 1397`, runs 200, 147 reports, both sides switched together, engine `v4`** — v4.1 is absent
because `src/sim41-core.js` owns that engine's accumulation and exports no per-id split (hence the `n/a` in
section 5), and the runs-20 reading was taken through the same `engineVersion: 'v4'` call, so the two are one
caliber. Ledger rows `/tmp/wl-precond/cadence200-rows.jsonl` (sha `41655fcc83e8d6de26604dd2afd7dd75705575ffe483b955e5b46d95385933a0`,
278 rows over **143 of 147 reports** — 4 reports pay no chip damage on either side), fold `/tmp/wl-precond/fold200.mjs`,
result `/tmp/wl-precond/cadence200.json` (sha `715544ce3ba776efd216769c563baf66319a35de5d4228e552d620ce0a61a730`,
regenerated at the WL-CHIP-DAMAGE-FLIP (item 78): the LOW-1/3/4 fixes to the two scripts re-folded the same
ledger rows, the shares and every amount below are unchanged, and only the artifact's derived fields changed —
the `files` count is read from the corpus directory instead of a literal, and the three id lists in it are real
sorted arrays instead of the words `('repeat')`/`('once')`/`('outside')`).
The fold keeps every id's amount and its source bucket, and reports the id tables as sorted arrays: an object
keyed by skill id enumerates numeric keys in ascending index order, which silently inverts a "top 5".
The runs-20 check artifact was re-folded the same way (`/tmp/wl-precond/cadence20-check.json`, sha
`257354eca4e46b4d2feff416daf88a4c9155e93cef2f03c52052728c77ffff58`), rows byte-equal to the shipped file.

Of `472,600,854` chip damage over **the same 26 distinct paying ids**:

| bucket | runs 200 amount | share | ids | runs 20 share | Δ |
|---|---|---|---|---|---|
| repeats at dictionary `intervalMs` | 461,834,381 | **97.72 %** | 19 | 97.62 % | +0.10 pp |
| no fitted interval, one cast at `firstCastMs` | 8,185,217 | **1.73 %** | 5 | 1.84 % | −0.11 pp |
| absent from the dictionary, same-group fallback | 2,581,256 | **0.55 %** | 2 | 0.54 % | +0.01 pp |

All three are within ±5 pp, so the conclusion is restated at runs 200 and unchanged. The fallback ids are
`724049` (1,525,429) and `724050` (1,055,827). Largest repeat payers `724045` 118,169,171, `724025` 63,411,346,
`724066` 49,250,274, `724046` 44,020,433, `724028` 35,361,071; largest single-cast payers `724070` 4,520,085,
`724042` 3,035,264, `724062` 430,585. Carry-over amounts at this caliber: `5,091,355` of the repeat bucket is
`extrapolated` (1.1 % of it, 1.08 % of the total) and all `8,185,217` of the single-cast bucket is (1.73 % of the
total). The kept-cast count moves from 1,668 to 1,682 per engine (+14 of 1,737), which is the filter site
letting 14 no-interval casts through, not a multiplier.

**Disclosure for the flipped default (item 78).** All five single-cast ids above — `724070`, `724042`, `724062`,
`724023`, `724022`, together `8,185,217` = the whole `1.73 %` — are extrapolated dictionary rows: each pays its
fitted median from a sample of `n <= 4`, and after the flip that amount sits in the shipped totals. Three of the
five are at `n = 1` (`724022`, `724023`, `724062`; the other two are at `n = 2`), i.e. a single observation each.

Two carry-over classes must travel with any published ON-arm figure: 59 of the 832 chip ids kept with damage
per engine are `extrapolated` (n<=4), and an id absent from the dictionary borrows a sibling's median (the
fallback, e.g. `724050` reaching a fight at `1.1168`).

## 7. Residual scatter, and what is deliberately not modelled

The per-id ratio is a median over the corpus, so a single fight deviates from it. That deviation is
**attributed, by name**: **enemy strength** (`foePower`, Spearman rho `-0.5135` against the residual) while
own-side scalars measure rho about `0` — which is the expected signature of a caliber that divides by own
attack, i.e. own-side scale is orthogonal to it by construction. The suggested mechanism shape, as a
**hypothesis to test and not a conclusion**, is

```
per-id ratio x own attack x target-side mitigation term
```

with the mitigation candidate `foeMitig` at rho `-0.4289`. That term is **out of scope for item 74** (it
changes precision, not coverage, and needs a new input pipeline; the coordinator opened a separate item for
it).

Two precision bands belong to different questions and must never be substituted for one another:

- **per unit** — "how much does this key deal on this drone": +/-20 % about **29 %** of cases, +/-50 % about
  **71 %** (leave-one-report-out, `loo.json`, median abs(log) **0.3336**), worst single key median abs(log)
  `1.034` (`724067`, n=5);
- **whole-match factor** — "how far off is this fight overall": +/-20 % about **47 %**, +/-50 % about **83 %**
  (report-level LOO with the fitted side factor, `/tmp/wl-repfactor/repfactor2.json`, median abs(log)
  **0.2359** against **0.2768** unfitted).

Two caliber lessons from the same line, recorded so they are not repeated:

- splitting observations **by observation index** produced `groupsUsable = 0`, a broken field: the split has
  to be by report, and a `0` there means the split was wrong, not that the data is thin;
- the `chipsSig` eta-squared of `0.5155` was a **false value**: it is `159 / 277`, a ratio of two row counts
  that were never an effect size.

## 8. Reproduction

```
node scripts/chip-damage-snapshot.mjs --mode check --csv <table.csv> \
  --csv-sha256 0f056e7d9175663281a3350d2e51cc7182bcd74245bb0f4bfb40c19f81a6b52e --dict src/dict/skillmodel.js
node --test tests/chip-damage.node.mjs                                  # 8 tests, both arms, both engines' receipts, bundle parity
node /tmp/wl-qcov/side-support.mjs <clean archive of HEAD> 200          # A1, explicit-off arm (chipDamage: false)
node /tmp/wl-chipimpl/onarm.mjs /tmp/wl-chipimpl/work/inst 200 rows.jsonl   # A2/A3, both arms
node /tmp/wl-chipimpl/aggregate.mjs rows.jsonl
node /tmp/wl-chipimpl/cadence.mjs <inst-tree> 20
node /tmp/wl-precond/cadence200.mjs <inst-tree> 200 /tmp/wl-precond/cadence200-rows.jsonl   # section 6, runs 200 per id
node /tmp/wl-chipimpl/receipt.mjs <inst-tree>
```

The corpus directory is an internal artifact held outside the repository, so these commands are not runnable
from a clone; the measurements they produced are stated above with their inputs.

## 9. The dictionary has two writers, and one of them erases this fill

`src/dict/skillmodel.js` is written by two independent generators, and they do not know about each other.
Nothing in `scripts/skillmodel.mjs` imports `scripts/chip-damage-snapshot.mjs`, and nothing in the fit chain
carries the `damageOverAttack` slot of a chip entry from a base to an output. A refit that does not know this
silently deletes section 1's fill, and the ON arm then measures nothing while the published arm is unchanged —
the failure is invisible on the shipped side.

Which run of the other writer is safe:

- `node scripts/skillmodel.mjs <reports.csv> --base src/dict/skillmodel.js ...` is safe. With `--base` the
  script merges only the named columns into the base table (`scripts/skillmodel.mjs:585`, whose default is
  `SEMANTIC_COLUMNS = ['durationMs','buffState']` at `:463`), and `damageOverAttack` is not in that default.
  It sits in `CAST_COLUMNS` (`:465`), so a `--base` merge that does not name it leaves every chip slot exactly
  as the fill wrote it.
- A full rewrite with no `--base` — the form `docs/operations.md:211` names,
  `node scripts/skillmodel.mjs <reports.csv>` — is what erases it: the output table comes from the pool alone,
  and a self-produced `damageOverAttack` has no `extrapolated` key.
- Naming `damageOverAttack` in `--columns` on a `--base` run erases it just as hard, for the same reason. The
  fitter's own slot is `{n, p25, median, p75}`; the fill's is `{n, p25, median, p75, extrapolated}`. The shape
  assertions at `tests/chip-damage.node.mjs:93-95`, with the fourth one (`extrapolated === n <= 4`) at `:98`
  (`deepEqual` on the key list, then `p25 === null`) fail
  first, so the break is loud there — which is the only reason the rewrite is survivable.

**Checklist line:** *after any full rewrite of `src/dict/skillmodel.js` — any `scripts/skillmodel.mjs` run
without `--base`, and any run whose `--columns` names `damageOverAttack` — re-run
`node scripts/chip-damage-snapshot.mjs --mode write` on the same candidate table, and prove it with
`--mode check`.* `--mode check` is the whole proof: it recomputes the fill from the table and reports
`matches` against the dictionary as it stands, so a dictionary that lost the fill cannot pass it. It is a
command on a corpus artifact, not a pin: the four shape assertions in `tests/chip-damage.node.mjs` already
cover the same bytes offline, so this is deliberately left out of `tests/`.

Expected reading, taken on this branch and correct verbatim at `114dd29` and `b22db4f` too because
`src/dict/skillmodel.js` is byte-identical across all three (`03c0b041…`), with the delivered table pinned by
sha:

```
node scripts/chip-damage-snapshot.mjs --mode check \
  --csv /tmp/wl-chipratio/CHIP-CANDIDATE-TABLE.csv \
  --csv-sha256 0f056e7d9175663281a3350d2e51cc7182bcd74245bb0f4bfb40c19f81a6b52e \
  --dict src/dict/skillmodel.js
```

`rc=0`, one JSON line: `matches:true`, `rows:64`, `buckets {measured:41, thin:14, single:9}`, `outside:18`,
`unmeasured:69`, `already:64`, `filled:0`, `csvBytes:5287`, `csvLines:83`, `dictBytes 158516` before and after,
`dictShaBefore == dictShaAfter ==
03c0b041fbf3ec797ace6bceea93ad8feb1a46ea6151d0bd7c322f74fd662b81`, and `git status --short` leaves
`src/dict/` out. Any other `matches` or any bucket count that moves says the dictionary changed under the fill,
and the fix is the `--mode write` re-run above — never an edit of the dictionary by hand.

The rewrite site is one line, `scripts/skillmodel.mjs:598`, and it runs whether or not `--base` was given: with
a base, `out` is the merged table; without one, it is the fresh fit. `scripts/chip-damage-snapshot.mjs:274` is
the only other writer of `src/dict/skillmodel.js` on this branch, so those two lines are the whole surface the
checklist above covers — and it is why re-running the fill, never hand-editing the dictionary, is the fix. To
tell what a checkout actually holds rather than what its working file says, read the index bytes with
`git ls-tree HEAD src/dict/skillmodel.js`.

## 10. Before flipping CHIP_DAMAGE_DEFAULT (the item 78 checklist, executed 2027-01-02)

The flip itself is one character on one line. Everything below is what had to be true around it, written as
action plus evidence so each step is checkable after the fact rather than trusted.

1. **Build first, then assert anything about the tree.** `npm run build` runs before the first gate pass,
   because the bundle assertions in `tests/chip-damage.node.mjs` start at `:274` with
   `if (!existsSync(bundle)) return` — with a missing or stale `dist/` they pass vacuously (INFO-1 of the solo
   review), so a "green" without a fresh build proves nothing about the shipped bundle. Log
   `/tmp/atlas-78/baseline-build.log`.
2. **Full recount, not a delta.** Every gate is run in full on the flipped tree and its counts recorded as
   counted there; the pre-flip baseline (no-arg `2276/2155/0/121`, the 7-env corpus gate `2276/0/0`, v41
   interval order `7/7`, vitest 63 files / 601 tests, gold17 51 cases) is the **before** column only. A test
   count carried across the flip without a rerun is a claim, not evidence.
3. **The caches are already safe; do not touch them.** `src/sim4.js:164`'s `sourceCache` keys the gate into
   the key (`src/sim4.js:170`, the `:chipDamage` suffix from `chipDamageOn(opts)`, stored at `:190`), so one
   process can run both arms and the fallback lookup follows the switch. `src/sim-chip-receipt.js` caches
   nothing at all. The only other module-level caches in `src/` — `src/sim41-core.js:74`,
   `src/sim41-removal-declarations.js:713` and `:740`, `src/skillremoves.js:37` — sit in files that never
   import `src/chip-damage.js` (its only two importers are `src/sim4.js:47` and
   `src/sim-chip-receipt.js:5`), so they cannot freeze a pre-flip reading.
4. **Explicit-off must byte-reproduce the old anchor.** After the flip, the harness run with explicit
   `{ chipDamage: false }` (`/tmp/atlas-78/side-support-off.mjs`, output `/tmp/atlas-78/offarm-flipped.log`)
   must print the pre-flip anchor first line `DIGEST 9006338d29799a27b6859af2bd19437e SUPPORT 1410918064
   FILES 147` and `diff` to zero rows against `/tmp/wl-ledger/side-support-new.log` (294 rows). It does
   (`/tmp/atlas-78/offarm-flipped.diff`, 0 lines). A red here is an implementation problem, not a pin to move.
   The flipped default arm reads `DIGEST 2cd0bec33c565bfb9b78b13c709b3d56 SUPPORT 2317840414 FILES 147`
   (`/tmp/atlas-78/defarm-flipped.log`).
5. **Rerun the §9 write+check on the final tree.** `scripts/chip-damage-snapshot.mjs --mode check` must still
   read `matches:true, rows:64, buckets {41,14,9}, outside:18, unmeasured:69, csvLines:83`, with
   `dictBytes 158516` and dict sha `03c0b041…` before and after; any drift is fixed by `--mode write` then a
   second `--mode check`, never by hand. `src/dict/` is verified with `git ls-tree HEAD src/dict/skillmodel.js`
   (index bytes), not just `git status`, because a dirty file can still hide an unchanged index entry.
6. **The cadence figures are instrument-copy readings; say so before re-quoting them.** Section 6's
   `97.72 / 1.73 / 0.55` were produced on an instrument copy (`b22db4f` + the ledger branch + the `d67f213`
   per-channel split) — the delivered tree does not carry the split, so the same script cannot be re-run
   against it. After the flip, re-publishing per-id cadence means re-instrumenting a copy of the flipped
   tree; inheriting the runs-200 bucket shares is only honest because the flipped default arm's 294 support
   rows are byte-identical to item 74's instrument on-arm rows, which is what section 6's re-fold
   (LOW-1/3/4, sha `715544ce…`) re-derived without any sim re-run of the 200.
7. **The two precision bands travel with the flip.** Both the commit message and section 7 carry them in
   full — per unit ±20 % ≈ 29 %, ±50 % ≈ 71 %, median abs(log) 0.3336; whole-match factor ±20 % ≈ 47 %,
   ±50 % ≈ 83 %, median abs(log) 0.2359 — and they are never substituted for one another, because the flipped
   default puts chip damage into every published total and the reader must be able to ask which question the
   error bar answers.

Two more invariants the flip must not break, checked the same way: no environment variable may derive the
switch (the scan assertion at `tests/chip-damage.node.mjs:62` fails the gate on `WARLOG_CHIP_DAMAGE` in any
engine or harness file), and the winner-shift stays inside its agreed bound at 147 reports — 22 of 147 v4
rows and 21 of 147 v4.1 rows change winner (threshold: 40 per engine), with two individual matches crossing
the 50 % line, which is an escalation before a commit, not a number to re-pin.

### Discrimination of the two 50 %-line crossings (50 % 跨线两枚的判别)

At runs 200 the flipped default moves exactly one report across the 50 % winner line per engine —
`1447880418585378877` on v4 (`100/100/0 → 80/120/0`) and `1447880402592506329` on v4.1
(`104/96/0 → 96/104/0`). The sd of a 200-run winner count is 3.54 pp, so neither crossing can be read as a
model verdict from that sample. The paired discriminator (coordinator ruling, msg_dc0be1c76c00): both
reports, both engines, both seeds `1397` and `4242`, explicit `{ chipDamage: false }` against the flipped
default, runs 1000, winners paired by run index and tested by McNemar. Harness `/tmp/atlas-78/runwin.mjs`,
per-run sequences `/tmp/atlas-78/runwin-1000.json` (sha `3ba38d754af6354a143f4d3f19c47c44d77743405a6b29ca87d566b4366de6eb`),
run on a copy tree (`/tmp/atlas-78/m10-runwinner`) whose only difference from the delivered tree is one
wins-snapshot logging line per engine file (diff-verified; the delivered `src/sim41-core.js` was not touched).
The runs-200 sanity pass of the same harness reproduces all eight side-support cells (two reports × two
engines × two arms) verbatim.

At n=1000 the crossings do not behave like verdicts: `1447880418585378877` v4 flips majority on seed 1397
(`522/478 → 472/528`, p 0.034) but **not** on seed 4242 (`539/461 → 528/472`, p 0.66) — the direction changes
with the seed; `1447880402592506329` v4.1 does not flip on seed 1397 at all (`544/456 → 506/494`, p 0.093)
and only reaches 499/501 on seed 4242 (p 0.13) — both p ≥ 0.05. Either arm of the agreed criterion (p ≥ 0.05
or seed-dependent direction) is met, so both lines are judged sampling-boundary noise: under 200-run sampling
each engine shows one crossing; at n=1000 across two seeds it does not reproduce. It is a change of which
side a coin lands on, not of the model's verdict, and no test pin is added for either report id.
