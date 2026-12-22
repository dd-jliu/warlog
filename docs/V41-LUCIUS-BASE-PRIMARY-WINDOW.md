# Lucius base Knight's Spirit: a nominal primary window estimate

V4.1 Alpha only. At five stars, the pinned 1.0.328 base/EW1–9 tactic
`50021 / 502115 / 5021150` references the two exact ally markers
`502115|502119`, with position/count fields `0|0` / `1|1` and the
Aircraft restriction on the second lane only. See [the PvP source
join](V41-AIRCRAFT-ALL-SKILL-TARGETS.md) and its pinned Lua hashes.
[FINDINGS §22.6](FINDINGS.md#226-the-buff-chain) records the first
marker’s shared `lw_buff` row, `76052;0.1;0.0033`, with time pool
index 14 resolving to `[8000,0]`. The row is shared with the EW tactics;
its base link is explicit, but the EW observations do not establish an
ordered base grant or actual removal.

The incumbent base fit used ten releases. It stores 24 primary marker
rows with fitted 0.1561 and a nominal learned window of 17,490 ms, plus
16 separate extra-marker rows with 0.15 and 17,477 ms. These are aggregate
rows, not matched base cast, grant and expiry records. Do not infer the
owner’s skill level from the pooled 0.1561. Do not change the fitted
amount, the source growth rule or the untyped damage reader.

This estimate is admitted only for a separately typed, original,
noncombined human PvP v8 report with five regular originals per side,
an unchanged original selected roster, and a unique regular Gold Lucius
with raw rank 26, **explicitly encoded EW level 0**, and exact Lv.30
tactic in carry slot 2. The exact stock primary and secondary effect,
recipient maps and 9,090 / 10,000 ms cast clocks must still match.
No report is requested. An already opened compatible cached report may
be read for its original input fields only; an invalid, missing, edited
or mismatched report leaves stock behavior.

Only successful existing primary applications receive the 8,000 ms
modeled window; no recipient is substituted and no new cast is scheduled.
The primary-window rule does not alter the 0.15 secondary marker or its 17,477 ms window. Shields, Gorilla,
EW and other skill paths, default V4, model and Fit stay unchanged.
With overlapping writes, the expired primary is excluded from effective
state at once but keeps its original order only until stock would
lazily delete it. This prevents a regrant from overriding the
secondary merely because the expiry changed. An ordinary overwrite
retains no special cleanup metadata. This preserves current simulator
precedence; it is not evidence that the game applies this priority.

The note is emitted only after actual modeled applications, and says
the duration is an estimate rather than report-confirmed removal.
Synthetic controls compare the same seeded recipients before/after
17,090 ms, just before/after the stock 19,090 ms regrant, the next
27,090 ms expiry, and old cleanup at 26,580 ms without a regrant.
They retain the independent shield amount and Gorilla intake while
allowing shield absorption to follow the amount of incoming damage.
These controls do not assert identical complete battle histories after
HP, target eligibility or event ordering diverges. No new or sealed
battle report was opened.

## Secondary recipient estimate

Separately, on the same narrowly admitted Alpha carry, the second source lane
has troop condition 3 (Aircraft). If its existing weighted draw selects an
original regular Tank or Missile hero with verified slot, ID, and troop type,
skip just that secondary write. No extra draw, target substitution, change to
the stock secondary value/window, or guarantee that any Aircraft gets the
buff. Missing/unknown identity or troop type keeps stock behavior. The result
note counts actual exclusions only. This is a conservative simulator choice
based on the source restriction, **not** a report-confirmed selection or
redraw algorithm. The two exclusive-weapon variants have their own rule.
