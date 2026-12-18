# Exposed opening damage: separate clock, empty casts, targets and amount

**Finding:** On case A, most of the excess is not a too-large number
on every hit, and none of these simulated traces shows a repeated
ordinary target inside one dispatch. Ledger differences are not changes
to the engine. A real-prediction Tesla control gate is not yet runnable.

## Read-only comparison

The [earlier exposed comparison](./V41-1386353-EXPOSED-COMPARISON.md)
provides the previously observed window and exact event witnesses.
The observer used only case A's already authorized starting projection,
never its original action payloads, result, terminal HP, or a new
report. The reference totals and exact named releases below are
also recorded in the team's archived opening scorecard and working
findings §§251.66, 251.68, 251.70, 251.72, 251.74–76. Those working
notes are not included in this repository patch. The named clocks,
target order, measured totals and limitations used here are copied
into this document and its anonymous receipt; no validation depends
on readers opening a report. No attempt was made to shift any timestamp.

Compare [5.000, 10.000) seconds, ordinary hero→opposing ordinary hero
positive gross damage before shields; one native first-run trace per
seed (1397/2137/3929/7907), fixed fit-202612172339 bytes. Game events
are timed at damage arrival; the simulator pays at release. The
read-only copies stop before any terminal decision. Each Alpha input
path from e7b8d9e matches its 1386353 trace byte-for-byte before 10s
(4/4 per path); these are controls, not blind tests or win rates.

Observed: **38 positives, 7.812M gross**. V4: **55.50, 23.276M**.
Alpha saved-only: **57.25, 24.575M**. Alpha with original report
cache: **57.25, 23.103M**. Two Alpha input paths have different
opening assumptions; treat them separately.

## Account for each difference once

| Disjoint component, model minus recorded | V4 hits / gross M | Alpha saved hits / gross M | Alpha cached hits / gross M |
|---|---:|---:|---:|
| Exact Swift, Schuyler and Sarah enemy opening paid on the wrong side of 10s | +10.25 / +7.767 | +10.25 / +8.828 | +10.50 / +8.371 |
| Tesla 501655 opening: recorded explicit empty and no linked positive | +3 / +3.583 | +3 / +4.728 | +3 / +3.834 |
| DVA 501765 first arrival: same five ordinary recipients and five positives, amount only | 0 / +2.714 | 0 / +2.043 | 0 / +2.143 |
| All other gross and hit traffic, not attributed | +4.25 / +1.400 | +6 / +1.164 | +5.75 / +0.943 |
| **Total excess (rounded independently)** | **+17.50 / +15.464** | **+19.25 / +16.763** | **+19.25 / +15.291** |

- Timing classification is by same named 9.090 s opening; Swift's
  linked first positive was 10.234 s and Schuyler's 10.487 s.
  Sarah's separately identified enemy branch arrived at 10.530 s;
  the ally grant is not direct gross. These are positive packets booked
  too early, **not fictitious or redundant damage claims**. Relative to
  the two Alpha paths the three gross amounts are respectively
  3.714/3.351M, 3.882/3.825M, and 1.232/1.196M. The observed anchors
  are not usable as predictive delays.
- Tesla's 9.090 s declaration is the episode with zero declared addresses
  and no linked positive P2. A much later positive under another action
  ID must not be used to call this early packet merely delayed. This
  isolates one explicitly empty cast; it does not license suppressing
  other attempts or in-flight packets.
- DVA keeps five distinct common original slots and five positives; raw
  recorded 2.144M, V4 paid 4.858M, Alpha 4.187M / 4.287M. Its first
  arrival at 9.986 was inside the interval. Neither target replacement
  nor additional positives account for this difference. Missing raw
  crit is not non-crit. Prior explicit-crit comparisons in this case
  disagree by target (0.94–1.27× on one ordinary target versus
  3.38–3.71× on another); a universal damage cut is not supported.
  Gorilla is excluded from all these regular-to-regular totals.
- Target selection/order is separately measurable. Schuyler's observed
  first ordered ordinary targets were [3,4,5]. V4 matches 3/4 sets
  and 0/4 orders (11/12 overlapping slots). Alpha saved is 3/4 and
  0/4 (11/12; one draw selects Gorilla in place of one ordinary
  target); Alpha cached is 4/4 and 1/4 (12/12). The latter still books
  about 3.825M too early. These draws do not establish an eligible
  recipient rule. The earlier stock Swift witness has just 3/9 modeled
  ordinary entries overlapping its first witnessed recipient; the
  full recipient/event multiplicity of this case is not recovered by
  this pass. Earlier reports do contain repeated Swift same-target
  hits; the stock draw uses no replacement per dispatch. Do not
  de-duplicate report rows solely by clock, skill or target, and do
  not call the extra in-window count a replay duplicate.

## Strong future Tesla gate, missing producer today

Earlier authorized evidence had five exact ordinary PvP Tesla attempts
with an independently observed, same-Tesla, strictly earlier and
nominally active Schuyler 501810 mark: all five had state=1, no declared
addresses and no linked positive. This supports checking an **already
predictively generated** status at the exact targeted attempt. It
does not teach the simulator where the status lands or whether every
apparently uncontrolled event is a negative.

Read-only e7b8d9e runtime audit looked beyond the 5018550 three
damage slots:

1. 5018600 is the distinct singleton EMP branch in observed data,
   not the three damage recipients or proof of a fixed slot or rank
   rule. In the exposed starting roster Schuyler does carry 501860.
   The learned row has four historical singleton declarations and
   first-cast statistic 9089ms, but no usable ratio, buff, shield or
   interval; it compiles no schedule. 501855's runtime row writes
   no 501810 either.
2. Across all **252 executable-source learned entries**, neither a
   learned buff key nor a learned nested effect key is 501810; source
   scan found no dedicated runtime marker producer/consumer. The
   fixture has no loaded hero or support 501810 writer. Each run's
   timed carried map starts empty, and its sole write uses compiled
   skills' buff descriptors. Starting observed effects, a dictionary
   name/icon, or a historical slot-count histogram are not runtime
   status writes.
3. To enable a testable prediction, require an authoritative
   build/variant-specific producer with the correct original Tesla
   recipient, effective application before its scheduling opportunity,
   duration/removal and same-time order known. First prove that the
   producer can hit and can **miss** that Tesla, then test refusal at
   equality/expiry, normal scheduling after the empty cast and
   preservation of shots already in flight. Unknown recipient/order
   means keep existing behavior. Do not copy the recorded target, infer
   control from the damage cohort, add a fixed offset, or fit this case.

The [anonymous receipt](./V41-OPENING-EXCESS-RECEIPT.json) contains aggregate
amounts, hit counts, slot comparisons, release parity and the producer
audit. The unassigned remainder combines unresolved clock, selection,
amount and availability; it is not a fitted coefficient.
