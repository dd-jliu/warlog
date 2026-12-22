# Historical Fit input: metadata preflight only (WL-339)

Before investigating a historical Fit, identify the exact authorized export. A matching row count or a handful of matching totals does not establish provenance. Never use a new report, holdout, backup or folder scan to fill a missing member.

This offline command is read-only. There is no default path, network request, training invocation, payload decoder or model output. Use only a specifically authorized input. The tests generate all example files from invented data. No historic input was opened or validated in implementing this gate.

## Inputs and outputs

Supply the CSV path, a separate manifest, and **the independently confirmed SHA-256 of that manifest**. Hashing an unknown export yourself is not proof of authorization. Do not construct the allowlist by enumerating the candidate export. Supply the pre-approved complete list of eligible IDs and an explicit denylist of sealed or otherwise excluded IDs. Missing/overlapping/duplicated list entries, unknown members, wrong hashes, duplicate rows and malformed CSV are fatal. Both sets must be nonempty.

    node scripts/fit-snapshot-preflight.mjs --csv <approved-file> --manifest <manifest> --manifest-sha256 <approved-64-lowercase-hex>

Manifest format (illustrative, not a usable pin):

    warlog-fit-preflight-v1
    csv-sha256 <SHA-256 of the entire approved CSV byte stream>
    allow 101
    allow 102
    deny 103

The mandatory CSV header, in order, is `id,version,payload,created_at`, per `scripts/skillmodel.mjs`. Its third field may include escaped quotes, commas and newlines. Preflight validates UTF-8 across chunks (including a truncated final sequence) and checks CSV framing, nonblank version and creation metadata, decimal string IDs, an object-shaped payload envelope and both SHA-256 pins. It does **not** validate dates, field meanings, interior JSON, payload identity, version semantics, game mode or the correctness of the independently supplied lists. A malformed JSON object interior can pass this outer gate. The stream is bounded at 256 MiB; the manifest is bounded at 1 MiB. No payload field is retained or parsed. Decoded text used by the bounded streaming UTF-8 validator is discarded immediately.

Exit 0 prints only the metadata-preflight status, row count and zero payloads parsed. Failure exits 1 with a category only; the CLI prints no IDs, input paths, outcomes or partial success. An extraction step added later must re-check the preflight against **the same bytes it will decode**; a previous successful run cannot authorize reopening a path that may have changed.

## What this does not establish

This is not a reconstruction of skill 501645. It does not report any observed hit statistics or change V4/V4.1. A separate extraction change must validate report identity and schema, then reproduce the legacy filter before interpreting results: declared casts with a valid caster/side, positive resolved damage, truthy criticals counted separately and a positive eligible attack denominator. The old falsy-critical branch is not synonymous with explicit noncritical: distinguish explicit false, absent/null and unsupported representations. Compute ratios, the upper-middle quantile convention, and the per-hit mean taken modifier from live target buffs at resolution time. Arithmetic must first be tested on synthetic reports with known expected results. Historic verification requires separately confirmed exact input membership and approval; no counts or medians from earlier runs are substitutes for those inputs.
