# Ordered damage-state training features: detached synthetic prototype

**Result:** today's upload/storage path can preserve both a wire event's
explicit order and the three critical-field states. The current skill
table generator does not use either distinction fully. The prototype
demonstrates a narrowly admissible feature record, not a way to certify
older inputs, rebuild a table, fit a model, or change the application.

## Evidence available at the storage boundary

At source `a7daf4a`, artificial protobuf bytes went through the actual
decoder, de-identification and JSON payload representation used by the
worker, and the actual CSV parsing function extracted from the existing
trainer. The input fixture was built in memory; no upload or trainer main
function ran.

| Optional wire field | Artificial values | Persisted values |
|---|---|---|
| `FightAction.order` (field 2, int32) | 1, 3, 4, 8, absent | 1, 3, 4, 8, absent, with array positions retained |
| `TargetHit.crit` (field 3, int32) | absent, explicit 0, explicit 1 | absent, explicit 0, explicit 1 |
| `UnitBuffChange.remove` / `buffDuration` | false / 1800, true / 1800 | false / "1800", true / "1800" |

This proves representation, not field coverage or causal reliability
in existing data. The decoder preserves action-array positions subject
to its action cap and reports a dropped count. A protobuf version is
not an attestation of parser generation, field coverage, stable actor
identity or completeness of an old payload. The FIT fetcher checks
stable report-row order and payload bytes, not enough to certify
per-hit game resolution order. For this prototype the explicit order
and the stored positions must agree; the latter cannot fill a missing
order. A cast/action ID groups rows and is not the event order.

## Narrow feature contract

Only a synthetic authority is wired. It agrees to all of the following
before labeling a particular impact:

1. One exact original attacking instance and recipient, a unique
   composite P1→positive P2 branch, typed packet damage class, and
   explicit `(time, order, sourceIndex)` consistent across that
   pair and all relevant writes. No ambiguous repeat on the same
   target within one frame. Separate targets at the same clock are
   not deduplicated.
2. Known initial state and complete observation for the selected
   marker scope up to that impact. Every applicable grant/removal
   has an exact writer, original recipient, independently known
   marker instance and operation. An add must have an independently
   interpreted absolute end; it is active only before that end.
   A raw field name is not enough to choose a duration encoding.
3. Retain the caster and recipient writers separately and by
   identity/branch, including multiple writers of the same effect
   ID. Record additions after the impact, and removals or expiry
   before it, as separate exclusions. Do not select a stacking
   rule, multiply features, compute damage, or choose a model.
4. Keep critical observation separate: explicit zero, explicit one,
   omitted, or invalid/unsupported. Only explicit zero can make the
   synthetic noncritical **feature** eligible, and only with certified
   state. Omitted or low-information values are never recoded as zero.
   A real row is not authorized by this fixture status.

### Synthetic discrimination

At `(1000, 7)` an exact positive P2 sees two distinct prior 75251
writers **.28 and .60**. The .60 was applied at `(1000, 5)`; the
.10 write at `(1000, 9)` is after and not included. The old
milliseconds-only extractor sees .10 when both later and earlier
writes are present. Even with the later event filtered out, the old
flattening would keep only .60; the prototype retains both source
records and marks stacking unknown. Ties, missing order, and explicit
order conflicting with stored position all refuse, even for an
explicit critical-field value.

A removal of the exact source/target instance before P2 drops only
that writer; a removal after P2 does not. A grant whose certified
absolute end equals impact is expired. In a separate fixture with
application at 1000 and certified absolute end 1800, the existing
`time + buffDuration` projection would get 2800 and keep the writer
at 2100. The ordered fixture leaves neither expired target writer
active at that point. This counterexample is **conditional on the
independently proven absolute encoding**; it does not assert that every
wire marker uses the same convention.

## Stop point

No real row admission, proportion of explicit labels, writer
prevalence, mitigation coefficient or forecast result was measured.
Do not wire to ingestion, regenerate tables, run Fit or schedule a
live probe from this receipt. A later proposal first needs a versioned,
read-only qualification receipt for the exact phase/variant, with
unambiguous order/presence and removal/expiry for enough independently
scoped labels. If that evidence is absent, leave the feature unresolved
rather than defaulting to array order, zero crit, or a guessed end.

[Detached synthetic receipt](./V41-ORDERED-TRAINING-FEATURES-RECEIPT.json).
