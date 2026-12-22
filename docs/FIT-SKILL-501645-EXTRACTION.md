# Skill 501645: read-only historical measurement contract (WL-340)

**Status:** implementation and arithmetic verified with invented data only. No historical input was opened or validated. This is neither proof of historical numbers nor a new simulated skill. It does not change V4, V4.1, the global Fit or the dictionary. Historical input authorization, exact trusted manifest provenance and historical writer revision are separate gates.

## How to run on an explicitly authorized export

Use Node 24.24.0. There are no defaults, file discovery, network, CLI writes, model regeneration, training, or pass-through of report IDs/outcomes. Do not construct an allowlist from the candidate itself. See [the metadata gate](FIT-SNAPSHOT-PREFLIGHT.md) for the exact manifest format and independent digest. Supplying the opt-in flag is not an authorization decision.

    node scripts/skill-501645-snapshot.mjs --extract-501645 \
      --manifest <separately-approved-manifest> --manifest-sha256 <trusted-pin> \
      --csv <approved-input>

Every invocation rechecks the manifest, exact unique allow/deny membership, UTF-8/CSV framing and the entire CSV byte digest. Neither a prior metadata receipt nor a path that previously passed is accepted as evidence. Captured chunks are private copies of the bytes the shared preflight actually hashed. Only after admission are they converted to immutable text; extraction never reopens the input. The metadata-only default remains streaming. The extraction path intentionally buffers the approved content in memory (256 MiB input ceiling, not a process memory limit).

After admission, the embedded report ID must be the exact same decimal **string** as its CSV identity; numeric IDs, including unsafe JSON numbers, are not coerced. CSV version must be exactly the text `8`; the payload must carry the numeric value `8`. Neither is coerced. This is intentionally limited to the v8 export contract. Non-null caster identities must agree across **all** phases even if the first omitted the caster. A later owner does not retroactively repair a missing first caster. Duplicate object keys (including escaped aliases), invalid JSON, conflicting caster/skill ownership of a cast, duplicate unit indexes, truncated action logs, malformed measured collections and unsupported scalar shapes reject the entire run. No partial aggregate is printed; CLI exit 1 shows a category only. This stricter admission can reject data the legacy writer would have ignored. Passing is not a full game-format or provenance validation.

## What the aggregate means

The calculation matches the corresponding filter in the baseline `scripts/skillmodel.mjs`, not a new inference about combat. The writer is not executed.

- Group actions with a skill ID by action ID **within one report**. Count target-skill groups only if phase 1 exists and the first action's caster exists and has a recognized side.
- Count positive resolved target rows, not damage in declarations or the number of unique targets. The legacy writer used JavaScript truthiness. This extractor admits explicit booleans and the binary numeric values 0/1 (the wire schema uses int32), plus an absent or null flag; it rejects other representations, including strings and containers, rather than silently promoting them to criticals. On both positive hits and accepted ratio rows we separately report explicit true, explicit false, absent, null, other truthy (numeric 1) and other falsy (numeric 0) fields. **Do not call every accepted row explicitly noncritical.**
- For a falsy critical field, accept a ratio only if the legacy attack denominator is positive: hero effect 50015, drone effect 50082 with the legacy truthy fallback to 50099, no Gorilla denominator. Divide gross positive damage by that attack. No subtraction for shields, no fitted multiplier and no extra damage/target eligibility rule.
- Quartiles take sorted index `floor(p * n)` at p = .25/.50/.75, without interpolation. The empty set yields null. Values are rounded to four decimal places, as in the writer.
- For those same accepted rows use resolution time, falling back to the earliest action time of that cast or zero. Include buff applications from **all** actions. At the hit, choose the newest *currently live* application per buff ID (later equal-time entries win); an earlier application may become visible after a newer one expires. Merge effects in original map order. Average the shared dealt and taken modifiers separately per accepted hit, without state exponents. The output contains aggregate record/row counts, not a per-hit ledger.

Synthetic tests include known quartiles and state means, a denied late row with malformed earlier JSON, swapped files after initial admission, quoted multiline CSV, ambiguous identities, test-only numeric shapes, and failure output redaction. Matching synthetic arithmetic is not an independent provenance link to the original typed historical writer.
