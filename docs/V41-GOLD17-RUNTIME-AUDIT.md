# Gold17: measure scheduled paths, not “fully implemented skills”

**Reading historical numbers:** the snapshot below predates the [five-star source contract and exact Adam generic gate](V41-EXCLUSIVE-LOW-STAR-LOCK.md). This measured generic-candidate command returns 46 Alpha-only variants (33 basic + 13 support), 115 distinct native-modeled-or-extra variants, and 65 families in its own cohort. Five Adam EW estimates stay in the historical 38-candidate source inventory but no longer cast in ordinary Alpha. The canonical five separately guarded low-star projection families are not enumerated by this generic audit; do not interpret these counts as exhaustive current engine coverage or add 24 unmeasured variants.


From the checkout, run `node scripts/gold17-runtime-audit.mjs` with Node
24.24.0. It prints a JSON receipt to stdout; no install, network, player
reports, database model, or credentials are required. The receipt includes
the current Git HEAD and whether tracked changes were present (null for a
source archive), the compact hero table and frozen manifest hashes, the
real Node version, fixed model options and per-owner/ID engine traces
summarized as counts. No report or fit job is run. Execute from a clean
checkout for a reproducible engine revision.

The [planning manifest](v41-alpha17/skill-gaps.json) remains frozen. Its
718 definitions have been classified; that does not make them playable.
For the same 17 owners the audit independently compiles each current
definition at Lv1 in isolation using V4's loadout compiler. “Modeled”
means the compiled row has a direct attack with a positive ratio and
target count, a shield, or a marker effect with a recognized reader; it
does **not** prove that an actual battle invoked the effect.

| Counting unit | Reference including Marshall attack-only Command Strategy at two to four stars |
| --- | ---: |
| Current source definitions / families / heroes | 718 / 168 / 17 |
| Native modeled / inert timers / marker writes with no modeled reader / not scheduled | 69 / 13 / 5 / 631 |
| Additional observed Alpha-only basics / partial support tactics | 38 / 13 |
| Native modeled or observed extra, distinct owner/IDs | 120 (65 families) |
| Any native timer or observed extra, including inert/unread entries | 138 (80 families) |

At b2aab9c these counts were 113 distinct modeled-or-extra IDs and 131 with any timer. At 92f8b7a the Williams update took that to 115 and 133. Zero-/one-star Marshall then increased the two counts to 117 and 135. The next three distinct IDs (500812–500814) extend an already counted family to 120 and 138. Only their team attack branch is simulated, **not** their +10% crit-rate branch.

**What the runtime probe does.** For each registered Alpha basic projection
it runs the public simulator once per engine, for one opponent and then
five. It carries that exact variant at Lv1 with the selected rank and
weapon listed in the receipt. Five additional base Scarlett variants,
three base Williams variants, and five base Marshall variants use separately specified original-opening gates:
the packet is assembled in memory, decoded, and passed through normal player
projection. The probe counts exact side-A actor/skill casts; it does not
count every effect on any unit present. One battle per case with builtin
model, seed 777, 19 s cap, buffs on, spread/counter/defScale/scale zero.
A basic is called “extra” only when both rosters cast in Alpha and neither
does in V4; the thirteen support IDs have one five-a-side opening fixture each.

**A cast is not a hit.** Of the 38 extra basics, 34 had a positive hit
on the one-opponent fixture; all 38 had one with five opponents. Four
McGregor variants (501300–501303) still issued casts in the one-opponent
case. That is a synthetic distinction, not an observed game retarget law.
Support rows report casts, not positive damage, and do not certify every
part of the tactic or its recipients. Neither 120 nor 138 measures all
passives, trigger timing, target correctness, or full skill coverage.
Fixing the duration or recipient of an existing variant need not change
either count. New conditional Alpha paths outside the basic registry and
thirteen support cases need a separately documented fixture to be counted.

For regression, run `node --test tests/gold17-runtime-audit.node.mjs`.
When intended engine changes move the numbers, inspect the owner/ID rows
before revising assertions. Do not edit the frozen manifest to match.
