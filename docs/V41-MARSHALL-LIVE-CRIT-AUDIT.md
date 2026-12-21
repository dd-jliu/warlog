# Marshall's live critical-rate markers

This is a read-only diagnosis of the Tank-heavy calibration case, not an engine
or Fit change. The three exact carried offense rows compiled by the Simulator
are Murphy `500645`, Williams `500745`, and Marshall `500845`. Their other
listed compiled rows do not pay direct damage: Murphy `500662/500663` write
mitigation and `500655` is defense; Williams `500755` has defense/control
branches and `500780` projects a zero-direct-damage status; Marshall `500855`
and `500862` are allied support, `500861` is a reset action, and `500825` is
protection. A zero direct ratio on those rows is not evidence that a
non-normal hit is missing. This note focuses on an **offensive support gap**
on the exact Marshall EW30 carry; it does not explain an entire simulated
matchup percentage.

## Distinct source writes and timing evidence

| Exact Marshall branch | Outgoing crit marker | Separate attack marker | Evidence boundary |
| --- | --- | --- | --- |
| `500855 → 5008550` Full Assault | `5008105 → 50011 +0.10` | `500815 → 75151` | Extracted 1.0.328 defines an 8,000 ms crit window. The checked-in compiler treats its learned number 25,164 as a duration. This audit did not measure the actual ordered grant/expiry for this branch. Leave the two siblings and recipients separate. |
| `500862 → 5008620` EW30 support | `5008320 → 50011 +0.10` | `500832 → 75151 +0.10` | An already-exposed typed audit has six strict nonself allied regular-hero `5008320` receipts and six separate `500832` receipts. Each of the two kinds has an encoded nominal +3,000 ms from its own grant (+264/+400 ms from declaration). The compiler instead gives **each** marker 28,614 ms from its synthetic dispatch. The observed target type and separate writes do not establish the model's target selection, reset trigger, or exact removal/consumption order. |

Both crit markers are source type 1, `para=50011;0.1;0`, `additive_type=1`,
`max_level=1`, with different marker IDs and groups. This establishes a
positive crit-property write, not whether effective chance rises by ten
percentage points or ten percent of its opening value. For example, from
0.26 those hypotheses give 0.36 versus 0.286 before target resistance.
No matching active-window chance, overlap, or near-cap evidence here selects
either rule, proves cross-ID stacking, or says whether to cap before or
after the target's modifier. `5008610` does not become a crit or direct
damage writer merely because a linked base record names a buff.

## Native synthetic reference

Run `node --test tests/v41-marshall-live-offense-audit.node.mjs`. A
prepared-lineup fixture keeps the real compiled clocks, writes, property
keys, draws and damage pipeline. It explicitly fixes one synthetic living,
nonself regular recipient with the highest opening attack; that control
does **not** assert all live cases have that recipient. It uses no battle
record, win label or Fit and never changes gameplay code.

- Forty fixed-seed comparisons changed each crit write's value to zero
  separately and then together, while retaining the write. The native
  live-state map was read for both markers, but the projected hits and
  damage were identical in every arm. Both V4 and V4.1 roll from the
  pre-battle `50011` value and subtract target `50153`; the caster's live
  `50011` is not used. Neither separate support action pays direct damage.
- The positive controls do change hits: a synthetic opening crit
  value of 0.26 versus 0.36 produced 186 versus 248 crits in the same 704
  eligible synthetic target-hit opportunities; target crit resistance 0.5
  removed those crits in the fixture. The active `75151` attack siblings
  also change damage. None of the observed numeric counts is a game
  calibration. Stock synchronous and asynchronous traces agree when the
  audit setup is selected, and the disabled fixture path agrees exactly
  with both shipped engine selectors.
- Shortening **only** `5008320` to 3,000 ms changes how long that crit-only
  map is present but leaves all simulated hits unchanged across 40 seeds.
  A dead hypothetical recipient receives no synthetic grant. This is
  trajectory-neutral **while crit is unread**; it does not correct the
  dormant trigger or actual P3 grant time. Shortening `500832` as well is
  a different change: once expired, measured attack damage goes down in
  the isolated case, but can go up in an overlap where it reveals the
  stronger `500815` attack value. Same-ID regrant replaces the simulator's
  old marker. Separate IDs with a shared effect key can overwrite one
  another in the live map instead of summing; that is compiler behavior,
  not proof of game stacking. Do not copy the behavior from investigation
  to a crit formula.

## What would justify a candidate reader

Do not turn on generic live crit, a 3-second child receiver rule, a
duration change to both markers, or a longer attack buff on the basis of
this audit. The older data explicitly did not isolate a dynamic crit uplift
from its base numbers. The player import preserves the opening effect array
but does not carry per-effect provenance; adding a live buff to that value
without a control could count it twice.

The narrow next test is a single exact `5008620 → 5008320` nonself original
ally, on a fixed eligible attack skill and the same original enemy with
unchanged target crit resistance. First establish its opening `50011`
without the grant, an ordered +0.10 grant and expiry, and one non-overlapping
control window. A directly observed effective crit stat before/during/after
can distinguish points from proportional change; otherwise require
comparable **explicitly eligible** crit and noncrit rolls, not omitted
flags treated as negatives. Before any overlap or high-base rollout, add a
separate matched overlap/regrant case and a near-cap case with and without
target resistance. The team `5008105` branch needs its own timed receipt
and recipient check, not the EW child timeline. Keep a proposed consumer
off unless those facts are independently established.

## Follow-up: Full Assault team crit marker

At `37839be8713518d3ea43a0df9864e45cbd3cd6f6`, the pinned previously
exposed historical cohort contained 15 ordinary v8 PvP reports (52
outside this scope). Four reports each contained one qualifying Marshall
carrying `500855`. The scanner paired unique, ordered declarations and
resolve packets by original caster and action ID. Of 50 exact marker
rows, eight nonregular recipients were excluded. The 42 qualifying
regular-ally `5008105` grants across ten packets and four actors all encoded
expiry 8,000 ms after the grant: 33 at skill level 36 and nine at level 40.
None encoded the learned 25,164 ms value. The grant could occur 0–400 ms
after the declaration; use grant time for the nominal expiry.

This confirms the nominal interval, not actual removal, effective chance,
stacking, targeting for other lineups, or the `500815` attack sibling's
duration. Results exclude other PvP modes and do not use actual outcomes.
A fixed-seed synthetic contrast pins the first Full Assault cast and
exercises both marker clocks without activating a runtime rule. The current critical roll still does not read
the live 50011 write. Do not copy this duration onto the attack marker,
change the crit formula, or replace the default V4 dictionary.
