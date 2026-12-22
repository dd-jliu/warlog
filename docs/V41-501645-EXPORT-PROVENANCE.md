# What a normalized historical Fit export can prove about Tesla's direct hit

**Result: the export can identify candidate hits, but cannot prove Murphy's
marker state at those hits.** This is an offline audit tool tested with synthetic
rows. No historical counts have been measured. No engine, Fit, dictionary,
default extractor or deployment behavior changes.

Use `--audit-501645-projection` in place of `--extract-501645` on
`scripts/skill-501645-snapshot.mjs`, with the same independently pinned manifest,
exact CSV bytes and complete allow/deny set. Neither a hash nor this option grants
permission to open any original or historical corpus. Output contains totals only.

## Reading the counts

1. Start **inside** the existing collector after the damage/positive attack ratio
   was accepted. Do not select one trace and then reuse the denominator (or median)
   of a different population.
2. Keep actual boolean false or numeric zero on the target, not omitted/null flags
   that the historical fit treated as falsy. A positive integer P2 payout must
   join a unique, earlier ordered P1 for the carried exact Tesla skill and direct
   effect, with the same actor and one declared/paid opposing regular target
   address. Reject contradictory identities, ambiguous clocks, indirect or
   reflected hits, and unresolved summons/despawns. The ordinary two-player
   unit and side roster must agree on lineup address, identity, rank, EW level
   and carried ID/level/slot tuples (no duplicate slot or skill). For all three
   roles, an explicitly nonzero summon ID contradicts the regular role; a
   missing unit summon ID is unresolved. Both are excluded from the respective
   projected count. Normalized zero can be a decoder default, **not** proof
   of an unsummoned original. The Tesla EW normal cannot coexist with the
   base normal or exceed its carried EW-level cap. These deliberately strict exclusions do not assert a game miss.
3. The [pinned 1.0.328 source mapping](V41-TYPED-LIVE-MITIGATION-DEFECT.md)
   labels that exact effect 5016450 action 1/type 1 (energy); the classification
   is not an observed per-hit damage-type field and does not apply to a status.
4. An additional count reports whether an earlier ordered P1/P3 **projection**
   of allied regular Murphy 500655/5006550 wrote marker 500615/76051 at that
   target address. It requires displayed rank 26, EW15/L35 or EW30/L40 (carry
   slot 2 for the latter), only legal rank-26 stage companions, float32 .305/.320 and absolute expiry = P3 time +
   8,000 ms. This is an **ever-before** observation, not an interval: it may
   remain true after expiration, reapplication, displacement or removal.
   A separate breakdown records earlier marker/property deltas, simultaneous or
   unclocked deltas (including time/order inversions or equal orders), or
   no earlier delta observed. These counts do not prove
   the identity or absence of a live writer.

## Why the paired contribution is null

In `src/schema.js`, FightAction retains action ID, order, time, caster, skill,
effect and phase; TargetHit retains its own damage, crit and buff/effect changes.
UnitBuffChange supplies marker ID, removal and absolute expiry, not a globally
unique writer incarnation or an attestation of complete history. In
`src/read.js`, only an actual opening-wire decode can attest the noncombined
envelope; that and the per-slot wire receipts checked by
`openedMurphyBarrierAmount` do not survive JSON serialization. An exported
unit's aggregate opening effects do not establish which individual grant wrote
them. Missing deltas cannot certify a negative control. Even plausible exact
grants in this schema must stay **unknown**; zero active/inactive are proof
counts, not estimates of prevalence.

To unblock: separately authorize the exact input scope, bind original bytes to
the exported report and the specific cast/recipient/impact, verify the original
v8 mode-8 noncombined PvP lineup and raw opening + carried levels for that
Murphy. Establish complete opening and ordered writer history on that target:
application, same-ID overwrite/reapplication, removal, absolute expiry,
incarnation changes and competing owners of 76051 (including direct writes).
Do not resolve an unordered tie by array position. Distinguish the old Fit
reader's time-plus-duration interpretation from the wire's absolute expiry.
Only on identical, explicitly noncritical qualified hit keys with complete
ownership may old and marker-excluded contributions be paired offline. Preserve
other surviving writers. Do not mix a new numerator with an untyped historical
reference or change the Fit/model from this diagnostic.
