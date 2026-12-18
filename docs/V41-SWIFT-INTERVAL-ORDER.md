# Swift opening: an interval-safe shield order contrast

Scope: the existing ordinary-PvP first `50015 / 501555 / 5015550` direct
packet. This is a detached, synthetic causal comparison of shield spending
and HP, not a timing predictor, fit, correction to the released engine,
or reading of battle outcomes. The accepted historical facts below are
existing anonymous summaries; the executable test reads **no** battle reports.

## What is and is not known at release

Extracted 1.0.328 maps `5015550` to one enemy action, raw position code `14`,
count `3`, projectile `501532`, and separate Burn marker `501520`. The PvP
damage-delay field is zero. The distinct projectile uses three visual and
replay waves at 400 ms, with a different speed and motion profile from
Swift's normal projectile `501531`. These settings are not a clock for
ordered P2 reception, a proof of the server's target mask, or an instruction
to schedule three separate rounds of damage. The checked-in compiler uses
9,090/9,090 ms, three weighted distinct targets and a 3.2037 median damage
ratio, with no modeled buff or shield inside this direct packet. It pays
the direct damage immediately; the distinct Burn path is outside this audit.

In the already exposed controls, 69 strict ordered direct pairs arrive
later than their releases. The old 48 span +896–1,178 ms; three known cases
extend that observation to +1,235 ms. The same caster slot and ordered
targets can differ by 339 ms. The observed range is **not a hard bound**
for a future release. The +918 ms shortcut inverts at least one same-target
positive action in 18 observed casts, six with an explicit shield debit.
One old counterexample crosses an exact other debit at 19,144 ms after a
shared 18,180 ms Swift release: +918 would pay at 19,098 ms, before it, but
the recorded Swift arrival at 19,415 ms is after it. Another old case at
the same release clock has +918 and the recorded arrival on the same side
of two earlier debits. Neither case establishes a general impact rule or
an effective damage adjustment.

## Ordered synthetic comparison

The detached contract takes an already model-owned, original three-target
direct packet and a separately provided **synthetic** flight interval. It
requires one identified native shield-only write strictly after release
and strictly before the **whole** interval, lasting strictly beyond it.
It rejects missing or stale event inventory, ambiguous producer/recipient
identity, dying/depleted recipients or actor, competing native/pending
actions or consumptions, an expiry at/before the end, same-clock order
or cutoff ambiguity, preexisting or unknown shield, and any extra effect
on the synthetic grant. A typed shield or death candidate is not resolved
by picking a different timestamp or target. The two sides' native rails,
independent arrivals and expiries must all cover the interval.

The runnable test uses an in-memory copy of the exact native scheduler,
pinned to SHA-256 `df59bb5d6b15c5a2a183a1a2cfc1a44623994d173a15f60f2d091bb32cbf0090`.
It refuses a changed core. This is not a copy of the game or a modification
to the repository engine. It freezes
the three ordered native targets, crit flags, and gross amounts at the
original 9,090 ms issue, removes those three payments from that issue, and
posts the same atomic payment once, without an RNG draw, at a requested
synthetic endpoint. The fixture's 9,461 ms shield-only grant retains native
Lucius shield allocation **with the other Lucius effects explicitly
removed for this synthetic case**. The two invented flight endpoints are
10,031 and 10,209 ms. Neither is borrowed from a real battle. Simply
moving the entire Swift dispatch across the grant fails: even a single
ready native action consumes a priority-selection RNG draw, and the same
seed can now select different recipients.

Across both sides and four seeds, the 16 endpoint comparisons agree with
the ledger exactly (to floating-point precision). Within one fixture the
deferred payment retains 15,884.620 HP and consumes that same amount of
shield across the three recipients, with no change in gross. Unabsorbed
damage plus absorption equals gross, and HP plus surviving shield is
conserved between the two orders. The test also runs the next native
Tesla action at 10,340 ms after either endpoint: original target, crit
and gross match the immediate baseline, and changed shield debits on
shared recipients reconcile with the prior balance. Separate recipients
remain identical. The end RNG state and synchronous/asynchronous receipts
agree; with the fixture hold switched off the audited behavior matches the
unmodified core. This tests one controlled later action, not whole-fight
invariance. Visible HP and shields change, not merely a trace timestamp.

## Next admissible evidence

This is **not applicable to a saved lineup**: the pinned source provides no
independently predicted Swift arrival interval. To move beyond the
synthetic contract, identify the actual launch/impact calculation or an
independent model-owned flight state (typed target at issue, location and
travel/settlement rule) that places its entire uncertainty window strictly
on one side of the known relevant native events. Validate one exact
multi-recipient opening with explicit shield/grant/debit states and a
crossing or same-clock negative control. If a candidate interval straddles
a hit, expiry, death, shield grant/consumption, or unknown arbitration
point, keep the direct-payment comparison offline. Keep Burn, gross
calibration, original eligibility and any subsequent battle result
separate. No Fit or release change follows from this fixture.

Run `node --test tests/v41-swift-interval-order.node.mjs`.
