# Kimberly Barrage Strike II: opening packet audit

Scope: existing V4 and V4.1 engine at `61d867b`; regular gold Kimberly
`50009`, exact carried Barrage Strike II `500955`, PvP action `5009550`.
This is an explanatory audit, not a simulator change or a validation of an
individual matchup. It uses checked-in generated statistics, extracted
1.0.328 definitions, and already exposed anonymous opening summaries. No battle
binaries, saved lineups, new reports, settlement totals or outcomes are read.

## What the simulator actually estimates

The historical `skillModel` inputs are a 65-report export plus 18 entries
merged from a separate 16-report export. Kimberly's three pre-existing rows
belong to the original table. They are training summaries, not a new,
independent sample. The generator groups by bare action ID within a report,
takes the enemy count and slot weights from the P1 declaration, but takes
the per-entry damage ratio from positive target entries on linked actions
whose crit flag is not truthy. That latter condition includes unmarked entries;
it is not proof of an explicit non-critical result. These rows do not use
the strict, typed, ordered P2 filter in the later evidence archive.

| Skill | Checked-in learned evidence | Native compiled behavior |
| --- | --- | --- |
| `500945` Energy Assault II | 1,167 declarations; 1,027 damaging casts and 1,027 positive target entries; median 1.0887 from 615 ratio entries | One hit at each 1,550 ms dispatch |
| `500955` Barrage Strike II | 152 declarations (150 name one enemy); 141 damaging casts and 6,570 positive target entries; median individual entry / final ATK `0.0887` from 5,487 entries (IQR `0.0460–0.5351`) | One immediate hit at each 9,090 ms dispatch; no per-rank damage fit for this ID |
| `500960` Lethal Fireworks | 40 declarations; zero direct damage; only an unread self marker `500941` | Inert 3,100 ms → 90,000 ms timer, removable by the narrowly scoped Alpha guard; no replacement barrage or damage |

On a ready cast the incumbent engine draws up to `enemyCount` distinct
targets and pays one amount each immediately. Multiplying an individual-entry
median by the declared count therefore omits repeated arrivals. Substituting
the average 6,570 / 141 count, multiplying the median by any observed count,
or widening the one-time target set would erase arrival ordering and the
receiver's then-current HP, shield and buff state. The learned 0.331 target
rule accuracy is a fit on singleton declarations, not an arrival selector.
The magnitude distribution mixes packet kinds and contexts. Gorilla
receiver addresses must be counted separately from hero addresses.

## Two already exposed normal-PvP openings

These are the exact same `50009 → 500955 → 5009550` branch. In each, the
strict P1 declaration names one typed opponent at 9,090 ms and the qualifying
hits are later positive, ordered P2s on the same actor/cast key and the
original opposing recipients. Each P2 here is singleton and unmarked. This
rules out the +20 ms secondary branch as the explanation for the missing
**first** wave. It does not claim either receiver lineup matches a new
Simulator selection.

| Opening | Original actor | Release | Positive-arrival clock range (offset) | P2 rows / distinct recipients | Off-declared / off-declared repeats | Quantified first-cast damage |
| --- | --- | ---: | --- | ---: | ---: | --- |
| Ordinary A | Attack-side slot 2; exact skill Lv40 / skill slot 2; explicit EW level not in the accepted opening excerpt | 9,090 ms | 10,268–11,534 ms (+1,178–2,444) | 16 / 6 | 12 / 7 | ~4.697M recorded gross, *not* reconciled net HP |
| Ordinary B | Defense-side original address 6 (relative slot 1); skill level and explicit EW level not in this excerpt | 9,090 ms | 10,234–12,257 ms (+1,144–3,167) | 20 / 5 | 16 / 12 | Not quantified in this excerpt |

These are anonymous slices of the accepted opening receipts (typed anchor
inventory, first-wave cardinality and clock checks), not two independent new
holdouts. Only 2/15 and 1/19 adjacent arrival gaps are exactly 100 ms. A
same-clock release and damage, a fixed 16×100 ms landing queue, and repeatedly
hitting the first declared recipient each fail at least one of the openings.
The later same-cast unmarked/P6/param-3 sequence, and the extra late
Marshall-associated release, have separate evidence and are excluded here.
No exact matched HP, shield and crit inputs or packet amount breakdown for
both first waves is available in this accepted projection, so there is no
per-impact percentage error or multiplier to claim.

## Weapon and level boundaries

In 1.0.328, Kimberly EW1 replaces the base normal family `500900` with
`500940`. EW1–9 retain base tactic `500910` (`5009150` at its high rank is a
distinct nominal 16×200 ms branch). EW10+ replaces this family with `500950`;
exact high-rank `5009550` config declares one target, 16 entries at 100 ms and
bullet `500935`, but does not establish a realized pulse grid or a damage
formula. EW20 adds static `500970`; EW30 adds the conditional `500960`
self-marker and the row's skill-level limit becomes 40. The rank siblings
(e.g. `5009540`) are not trained just because they share a source tooltip.
The explicit level of a historical actor is not established by that source
limit alone. The older base variants, near-star variants, energy passive and
static weapon upgrade cannot be used to increase `500955` damage. This audit
does not assign a reported target matchup's entire percentage to Kimberly.

## Detached native negative control and next gate

`node scripts/audit-v41-kimberly-opening-packets.mjs` runs controlled
synthetic prefixes ending at 12,300 ms. It holds final ATK at 100,000,
disables spread, crit, live buffs, shield and fitted target scaling, and uses
the reported hero rosters only as a **synthetic** target set. It reproduces
one positive attack immediately at the common 9,090 ms release and none in
either observed arrival interval. Changing the acting side/position, seed,
including a sixth Gorilla target, or removing the inert timer does not widen
the schedule. The fixture payout is not directly comparable with the old
4.697M cast aggregate. Both engines have the same structural limitation and
retain the tank→air disadvantage. No counter direction, Fit or runtime
behavior is changed.

The next gate is a detached, time-ordered opening model, beginning with
explicit EW10–30 and the exact `500955` carry, final `50015`, level,
opening speed and visible regular/Gorilla recipient candidates. Before
predicting damage, it must generate its own packet times and eligible
recipients without reading the corresponding P1/P2/P6 target rows. Compare
against the two existing first-wave controls, separately recording first
impact, positive packet count, typed recipients/repeats, and intervening
native effects. Its own generated clocks must survive with/without an
intervening shield/death and same-clock precedence; if the next target or
arrival cannot be determined, keep this lane diagnostic-only. For amount
checks, match the exact original cast and typed recipient first and separate
explicit crit, unmarked status, known shield debit/HP, and gross/settlement.
Check with a control that does not make the same retarget choice. An
independent qualifying lineup is required before treating the model as a
replacement, not merely fitting these observed counts.

## 2026-12-30 note: base tactic table projection

The base rows `500910`–`500914` are now projected as a bounded V4.1 table
estimate (`src/sim41-kimberly-base-barrage-low-star.js`, task
`WL-LOWSTAR-BATCH-B-20261230`). This audit's EW `500955` evidence is unchanged
and is not extended to the base rows: the base projection uses the declared
10000 ms source clock, the configured `8/8/12/12/16` packets and the nominal
200 ms metadata, not the EW 9090 ms clock, not the 16-entry EW count and not
the observed 16/20 arrival spreads. Arrival stagger, per-projectile order and
re-targeting remain unmodeled; the projection is not report-verified. The
fitted EW `500955` path and its report-verified volley rule are untouched.
