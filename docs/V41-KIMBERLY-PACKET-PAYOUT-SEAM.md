# Kimberly Barrage Strike II: detached payout seam

**Result: settlement can be tested independently; the launch producer remains blocked.** Scope: regular Kimberly `50009 / 500955 / 5009550` against Warlog `767428a`. This supplement does not extend the [opening audit](V41-KIMBERLY-OPENING-PACKET-AUDIT.md) or the [source-only candidate envelope](V41-KIMBERLY-CANDIDATE-ENVELOPE.md) to predict another game cast. No battle report or outcome is opened.

## Keep the three stages separate

1. **Declaration versus selection.** The already accepted two PvP openings each declare one typed original recipient and later contain 16/20 positive, unmarked singleton arrivals to 6/5 distinct opponents. This contradicts a hard primary lock even before considering the marked branch. Nominal 16×100 ms and visual 16×125 ms are not observed per-rocket launch or impact clocks. The old +20 ms link concerns a previously observed downstream branch, not a way to schedule or target new packets.
2. **Independently authored arrivals.** A synthetic fixture declares slot 1 and deliberately supplies three distinct packet IDs and launch clocks; their payout clocks are 421, 694 and 1141 ms for original slots 1, 2 and 2. Source carry admission is reused. At the 101 ms declaration nothing is paid, and the fixture does not look at the declaration or future state to pick those recipients. Repeated recipients are accepted only as distinct authored occurrences. Duplicated packet keys, replaced identities, unproved launch state, missing gross, replay provenance and same-clock collisions abstain. These numbers and restrictions are fixture design, not game evidence.
3. **Native payout test.** A test-only adapter passes those arrivals as one-shot rows to the existing Alpha payout loop. Each settlement uses its own authored gross and the recipient's then-current HP and shield. This exercises the real model's conservation and no-substitution behavior, not a proposed normalized Kimberly packet ratio.

| Authored event | Original slot | Gross | Shield debit | HP after |
| --- | ---: | ---: | ---: | ---: |
| 421 ms | 1 | 30 | 0 | 170 |
| 694 ms | 2 | 70 | 0 | 60 |
| 1141 ms, after a synthetic 60 shield at 773 ms | 2 | 90 | 60 | 30 |

Without the middle shield, the same later packet keeps 90 gross at the same clock, absorbs zero and leaves zero HP; 90 gross does not imply 90 live HP removed. If original slot 2 instead dies on the previous payout, the later row pays no hit and does not fall back to still-living slot 1. Both orientations obey the same fixture contract. These are native handling checks for held values, not the game's cancellation, recipient selection or shield order.

## Existing queue and next gate

A separate internal check reuses the detached generic queue for the same three authored identities. It returns two eligible opportunities and, with the original second recipient dead at the third arrival, one non-applicable opportunity. It has no damage result. The existing native planner does **not** profile this precise Kimberly branch, and the existing model-commit adapter requires a single packet matching the release locks. Neither can be used as evidence for a new independently selected rocket. This document and its portable test do not depend on those detached local queue files.

The test-only payout adapter uses the Alpha prepared-lineup seam, so the current scheduler still counts those rows as artificial casts and can consume extra dispatch/selection draws. It is not seeded parity, packet integration, or a proposed update to V4 or Alpha. Before a runtime trial, require a **model-owned launch record for each rocket** with a distinct ID, independently known original candidate mask at its launch clock, declared parent and exact carry, and separate arrival ordering and damage-roll authority. Preserve the locked original through arrival without forced retargeting. The two synthetic off-declaration payments do not supply a game launch algorithm, a real P6 trigger, a packet count, or a rule about when to sample modifiers.

Run `node --test tests/v41-kimberly-payout-seam.node.mjs tests/v41-kimberly-opening-packets.node.mjs tests/v41-kimberly-candidate-envelope.node.mjs`. This adds an offline test only, with no production, Fit, publication or raw data step.

## 2026-12-30 note: base tactic table projection

The base tactic `500910`–`500914` now compiles a V4.1 table estimate
(`src/sim41-kimberly-base-barrage-low-star.js`). It does **not** satisfy the
`PET_PACKET_PAYOUT` launch-record gate described above: there is no
model-owned per-rocket launch record, no independently known candidate mask at
a launch clock and no separate arrival ordering or damage-roll authority. Every
packet settles at the 10000 ms dispatch against the dispatch-time live roster,
and the nominal 200 ms offsets are disclosed metadata only. The exact base
launch/arrival model therefore stays blocked; only the numeric table estimate
advanced.
