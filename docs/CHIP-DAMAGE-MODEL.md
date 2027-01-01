# Chip damage model: what the dictionary now holds, and what reads it

Added 2027-01-01 (Orca item 74, branch `wl/chip-damage-impl-20270101`, base `93e87ae`). Companion to
`docs/DRONE-CHIP-SKILL-ID-RULE.md` (id shape, receipt) and `docs/FIT-SKILL-501645-EXTRACTION.md`
(generator form, which this one copies).

Nothing in this document describes the arm that ships. The switch ships **off**, so every published number
of both engines is unchanged; the figures below are what the *other* arm measures, and they are labelled by
engine, arm, runs and denominator every time.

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
export const CHIP_DAMAGE_DEFAULT = false
export const chipDamageOn = opts => (opts?.chipDamage ?? CHIP_DAMAGE_DEFAULT) ? true : false
export const damageSlotOf = (id, slot, opts) =>
  slot && (isChipSkillId(id) ? chipDamageOn(opts) : true) ? slot : CHIP_DAMAGE_EMPTY_SLOT
```

`?? ` is what lets an explicit `false` mean no; `isChipSkillId` (`src/chip-skills.js:12`
`/^7[1-4]4\d\d\d$/`) is what keeps the kit family unreadable to the switch, so a kit's published ratio is
never gated in either direction. There is **no environment variable in the repo for this switch** — not in
`src/`, not in `scripts/` — and no second module restates the default; a test pins both. A caller that wants
the arm on passes `{ chipDamage: true }` in its own opts, which is the item 56 shape and the opposite of the
item 67 scatter.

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
one gate covers v4 and v4.1 and `src/sim41-core.js` is untouched — its sha256 is still
`50ec6c996b605ee3315f84c8b16746cfd55a8a5c3e6da9078baaf5094785b465`.

**One known asymmetry, disclosed rather than fixed:** `src/sim41-core.js:158` calls `chipReceipt` with three
arguments, so in the ON arm the v4.1 receipt line reports the off reading (`withDamage: 0`). The fight is
gated; only the sentence about it is not. Editing the core module is forbidden on this ticket, so this stays.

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

## 5. What the ON arm measures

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
| off-arm digest | `9006338d29799a27b6859af2bd19437e` | — | (same chain) | — |

`n/a` because `src/sim41-core.js` owns v4.1's accumulation and does not export the split; v4.1 contributes
only the scalar coverage column. The off arm of the instrument reproduces the published anchor exactly, which
is A1: the 294 per-file keys and `sum 1,410,918,064` are byte-identical to `/tmp/wl-ledger/side-support-new.log`.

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
`294,615` is 0.022 % of the chip ledger.

**Caliber of the flip itself:** the joint is a single global boolean read inside the fight, so every number
above is **both sides switched on, per engine** (两侧同切 / v4 / v4.1). A one-side-only figure (本侧切) is not
reachable through the shipped joint: `supportOf` receives one `opts` for both sides, and making the switch
per-side would be an engine-level opt reshaping that item 74 does not authorize. The per-side columns above
are the closest honest substitute and they are labelled as such.

## 6. Overshoot gate

No reading in the ON arm exceeds its own ledger: chip 35.79 % of `1,320,406,556.582`, kit 44.44 % of
`1,539,076,030.289`, total 40.45 % of `2,859,482,569.422`. The predecessor that did overshoot was the
kit-burst switch (`x2.68`, 22.6 % survival, kit bucket 122.86 %), which *added damage actions per cycle*; this
fill adds no action and no cadence, it only lets an existing cast book a number.

**Conclusion on cadence: chips do not need a cadence constraint added in this ticket.** The split of the ON
arm's chip bucket, by whether the paying id declares a fitted interval (`/tmp/wl-chipimpl/cadence.mjs`,
runs 20, same instrument, `cadence.json`): of `472,257,441` chip damage over **26 distinct paying ids**,
**97.62 % comes from ids that repeat at their dictionary `intervalMs`** — a value the dictionary already
published, measured from the reports, not invented here — 1.84 % from the 28 filled ids that declare no
interval and therefore fire once at their fitted `firstCastMs`, and 0.54 % from the same-group fallback for
ids absent from the dictionary. The kept-cast count moves from 1,668 to 1,682 per engine (+14 of 1,737), which
is the filter site letting 14 no-interval casts through, not a multiplier. Top repeat payers `724045`
(117,828,715), `724025` (63,448,795), `724066` (49,127,224); top single-cast payers `724070` (5,043,243),
`724042` (3,002,715).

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
  **71 %** (leave-one-report-out, `loo.json`), worst single key median abs(log) `1.034` (`724067`, n=5);
- **whole-match factor** — "how far off is this fight overall": +/-20 % about **47 %**, +/-50 % about **83 %**.

Two caliber lessons from the same line, recorded so they are not repeated:

- splitting observations **by observation index** produced `groupsUsable = 0`, a broken field: the split has
  to be by report, and a `0` there means the split was wrong, not that the data is thin;
- the `chipsSig` eta-squared of `0.5155` was a **false value**: it is `159 / 277`, a ratio of two row counts
  that were never an effect size.

## 8. Reproduction

```
node scripts/chip-damage-snapshot.mjs --mode check --csv <table.csv> \
  --csv-sha256 0f056e7d9175663281a3350d2e51cc7182bcd74245bb0f4bfb40c19f81a6b52e --dict src/dict/skillmodel.js
node --test tests/chip-damage.node.mjs                                  # 7 tests, both arms, bundle parity
node /tmp/wl-qcov/side-support.mjs <clean archive of HEAD> 200          # A1, off arm
node /tmp/wl-chipimpl/onarm.mjs /tmp/wl-chipimpl/work/inst 200 rows.jsonl   # A2/A3, both arms
node /tmp/wl-chipimpl/aggregate.mjs rows.jsonl
node /tmp/wl-chipimpl/cadence.mjs <inst-tree> 20
node /tmp/wl-chipimpl/receipt.mjs <inst-tree>
```

The corpus directory is an internal artifact held outside the repository, so these commands are not runnable
from a clone; the measurements they produced are stated above with their inputs.
