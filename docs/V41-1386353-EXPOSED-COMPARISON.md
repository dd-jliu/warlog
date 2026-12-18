# V4 vs V4.1 Alpha 1386353: two exposed controls

**Conclusion:** the new batches preserve the earlier Alpha's opening behavior
on these saved-only lineups. They make one duration slightly closer to the
known lower bound and the other farther away; this does not establish an
overall gain. The already-shipped DVA first-normal fix is visible separately
from the still-early payout. The two familiar controls are not a blind test
and cannot validate a win rate.

## Comparable simulator paths

Same frozen fit-202612172339 parameter bytes, same 1397/2137/3929/7907 seeds,
starting lineups in their original positions. "Saved" means the actual Alpha
option when the original report is not open in the cache. "Cached" uses the
actual Alpha option when the matching original prebattle report is open.
Only the two prior-authorized prebattle projections were parsed, with replay
details, account/user identities, game outcomes and terminal HP excluded.
The reference values are from the team's archived opening scorecard and
working findings §§32.2 and 251.66–75. Those working notes are not
included in this repository. The values used here are provided below and
in the [anonymous receipt](./V41-1386353-EXPOSED-RECEIPT.json). No new
evidence fields or schema changes were used.

| Report suffix / comparison | Existing recorded reference | V4 | Current Alpha, saved | Current Alpha, cached |
|---|---:|---:|---:|---:|
| 964544: mean positive hit entries, 5–10 s | 38 | 55.50 | 57.25 | 57.25 |
| 964544: gross damage in same window | 7.812M | 23.276M | 24.575M | 23.103M |
| 964544: modeled duration | Fresh action through 81.810 s | 52.283 s | 53.225 s | 53.166 s |
| 606626: mean positive hit entries, 5–10 s | 37 | 64.75 | 63.75 | 64.25 |
| 606626: gross damage in same window | 8.714M | 26.319M | 28.340M | 26.807M |
| 606626: modeled duration | Fresh action through 63.171 s | 39.483 s | 38.713 s | 38.532 s |

Opening counts use a first-run native trace per seed: original regular hero
to original opposing regular hero, positive gross before shields, interval
[5.000, 10.000). Game reports place that gross at impact; the simulator
currently books it at dispatch, even if the corresponding impact belongs
after the window. More/less gross in this window is not a calibrated
damage multiplier or net HP. Duration uses 24 simulated runs per seed and
arm. Fresh action is a known lower bound, not a game-end time. Last
recorded actions (82.728 / 64.548 s) are not known exact ends either.

In 606626 the existing damage-derived *pooled* HP lower reference puts
normalized modeled HP at 10 s short by 11.57 pp (V4), 12.35 pp
(saved Alpha), or 10.93 pp (cached Alpha). This reconstructs a pooled
lower bound from the previously published V4 reference, not measured
frame-by-frame HP or ten new per-unit comparisons.

## Actual marginal difference

- Saved-only c26f15a Alpha vs 1386353, before 10.000 s:
  4/4 full traces identical for each report. Recorded later-duration
  changes move modeled means **52.884→53.225 s** on 964544 and
  **39.069→38.713 s** on 606626. New timers activate in qualifying
  compositions (Lucius, Sarah, Adam), but these observations do not
  identify an individual timer's effect or a consistent overall gain.
- In both exposed cases McGregor 501345 starts at 1.350 s in Alpha with
  the saved opening assumption, but 1.000 s when an original is open
  in cache. Keeping every other input fixed and turning off exactly the
  saved assumption without opening a report reproduces the cached
  Alpha's entire native trace for 4/4 seeds and the four 24-run duration
  means in each case. No extra cache-only rule was admitted here. The
  change in early amounts and Carlie order/target counts cannot be
  credited to the new duration corrections. Keep the two paths distinct.

## Issue, paying damage, and ordered witnesses

In 606626 exact DVA 501755 first issue is recorded at 1.650 s; V4 matches
0/4, each Alpha path 4/4. This is the prior first-normal improvement,
not a new result from 1386353's duration changes.

Known DVA, Schuyler, Swift, Sarah's damage branch and (where present)
the Carlie parent/child openings issue at 9.090 s; exact nominations
still match 4/4 per arm. The engine first pays eligible damage at that
dispatch, **896–1440 ms before** the corresponding known arrival clocks.
For Sarah, this is separately observed enemy damage, not the allied
buff's application time. Tesla's independently witnessed empty 501655
opening is still emitted with positive damage in both cases in all arms.
In 606626, the joint event "Carlie parent before child **and** child
matches regular rear slot 5" is 0/4 V4, 0/4 saved Alpha, 2/4 cached
Alpha. Same seed after an earlier clock diverges is not a paired target
draw, and those counts do not validate a new selector/order.

## One verified model precondition for a later impact experiment

DVA 501765 provides a detached, model-owned recipient-lock probe without
inventing targets. In both reports, for all four seeds and the three main
arms, the 9.090 s default dispatch naturally selects five original
regular opponents, all five still have positive HP on the **incumbent
immediate-payout** trace to the left of the known arrival anchor, and the
native trace brackets that anchor without an event exactly on it.

- 964544 anchor 9.986 s: deterministic eligibility **for a detached
  witness only**, with no known nominated overlapping branch. This does
  not prove there are no other game effects at that time. A future hold
  can freeze the native packets and compare post-arrival results at one
  common checkpoint before considering a runtime inference.
- 606626 anchor 10.268 s: the known same-target Sarah strike is an
  observed tie in the report. The absence of a *native* modeled event
  exactly there does not solve ownership of that tie. A stand-alone
  delayed DVA settlement must not treat it as a clean negative or invent
  an order. Queue/order and shield debit proof remain separate.

These checks do not infer a travel time, verified forecast eligibility
under a different damage path, or a release promotion. Keep V4 default
and do not retune from these controls.
