# Kimberly Barrage Strike II: candidate receiver and clock boundary

This is a detached negative-control contract for the exact ordinary-PvP
`50009 / 500955 / 5009550` branch. It does not enqueue a projectile, select a
recipient, estimate a count or damage, or affect either engine. It follows
the [opening packet audit](V41-KIMBERLY-OPENING-PACKET-AUDIT.md).

## What the shipped 1.0.328 definitions establish

- The localized Barrage Strike II description says rockets attack **random
  enemy units**, with one extra nominal rocket for each Energy Amplification
  stack. This rules out calling a primary-only lock the intended general
  mechanic. It does not state the sampling distribution, replacement policy,
  candidate radius/eligibility, when recipients are reevaluated, or when
  stack count is read.
- The EW30 description separately says that **at four stacks** each rocket
  additionally damages three nearby enemies for 5% of its attack. This is
  source text, not proof of the runtime threshold edge, primary exclusion,
  nearby ordering, independently chosen targets, or that a log's param-3
  effect is this branch. It is not a permission to apply that amount.
- The exact PvP action has enemy enum `0`, position code `4`/count `1`,
  nominal `16×100 ms`, `damage_delay=0`, `horizontal_speed=20` and projectile
  `500935`. The latter is a guided visual (curve parameter `0.7`, flight
  speed `10`, `16×125 ms` visual waves, only one replay wave), with child
  templates `500936` and `500944`. The two child templates have the same raw
  target-code string `0|2` and negative collision-limit setting. Even the
  parent/child fields expose no gameplay clock consumer or recipient mapping.
  A visual lifetime or horizontal speed is not an authoritative impact bound.
- Configured EW10–30 carries have skill-level caps 33 (10–11), 34 (12–14),
  35 (15–17), 36 (18–20), 37 (21–23), 38 (24–26), 39 (27–29) and 40 (30).
  The detached checker restricts to that source-supported scope. Higher
  skill levels with unverified rules should abstain, not be called impossible.
  Close ranks and base `5009150` are different branches.

## Executable boundary, not a predicted volley

`scripts/audit-v41-kimberly-candidate-envelope.mjs` generates only an
**at-release comparison universe** of already identified, targetable, typed
original opponents from its supplied lineup. It distinguishes ordinary slots
from the Gorilla and checks death and identity. The caller must supply
targetability; this is a deliberately narrow audit, not a claim that the
game can only target these unit types. A live unit with an active or unknown
shield remains a possible target in that universe, rather than being
silently treated as disallowed or unshielded.

Both the original primary and alternate possibilities remain unresolved by
source. A separate helper takes an explicitly **hypothetical** primary and
an independently supplied **synthetic** flight window. It can certify which
original and alternate typed addresses have an unshielded quiet checkpoint
over that fixture's asserted interval. It requires known next clocks on
the two sides, independent arrival queue and expiry queue. A scheduled
transition before the window, inside it, or exactly on either boundary
blocks certification. A known empty queue is distinct from a missing clock. A dead, unsupported or shielded primary is not automatically
replaced with an alternate. These restrictions are conservative test
eligibility, not a description of game death/retargeting behavior.

Even success leaves forecast recipient, impact bounds, positive packet count
and damage all null. “Quiet window” in the receipt is fixture metadata only.
No lookup of already observed packet recipients is used to form candidates.
The tests deliberately place source release and travel at invented times
unrelated to the two old openings.

## What the existing openings reject, after generation

The two accepted anonymous pure-unmarked opening summaries retain the same
positive counts and clocks: 16 across six original recipients and 20 across
five; many positive rows are off the initial declaration. A primary-only
model cannot describe either, and an exact 100 ms landing grid fails both
(2/15 and 1/19 adjacent gaps exactly 100 ms). One count being numerically
equal to configured 16 is not evidence that wire P2 rows are emitted rockets;
20 is not evidence that four stacks existed. No similarity or overlap score
for generated recipients is reported because the envelope deliberately makes
no such prediction.

The smallest next useful evidence is an **indexed launch and impact pair**:
observe a regular Kimberly's exact carry and explicitly recorded launch
stack state, then at least two unmarked rockets from one cast with their
individual launch clock/index, intended typed recipients at the launch
frame, and ordered receipt clock. This would connect the clock fields to
a real producer rather than fit the observed P2 arrivals. To separate
fixed launch selection from target reevaluation, use one sequence in which
the hypothetical original becomes ineligible **between** two independently
identified launches, plus a no-transition control; collect candidate masks
or the actual selector path at those frames. No battle outcome, hidden
holdout or additional damage input is needed for either check. Keep amount,
shield, crit and EW30 splash separate until this first-wave contract is
independently established.

Run `node --test tests/v41-kimberly-candidate-envelope.node.mjs` for the
source, actor identity, no-lookahead, quiet-window and falsification checks.

## 2026-12-30 note: base tactic table projection

The base tactic `500910`–`500914` is projected as a bounded V4.1 table
estimate (`src/sim41-kimberly-base-barrage-low-star.js`). Its target weights
`{1:24,2:31,3:21,4:29,5:25,gorilla:20}` are inherited from the fitted EW donor
`500955` and are disclosed as such; they are not a base candidate envelope, not
an adjacency or radius rule and not a front-priority claim. The unresolved
sampling/replacement/radius/eligibility/re-evaluation questions listed above
remain open for the base rows.
