# V4.1 opened-admission comparison (offline)

Before attributing a simulation difference to equipment or positions, compare
the opening admission gates on both arms. This runner does not run battles or
read battle reports. It accepts only an explicit, authored JSON pair on stdin.
Do not pass game `.bin` files, raw report exports, or sealed samples.

```sh
node scripts/compare-v41-opened-admissions.mjs --stdin < authored-pair.json
```

The top-level object must contain `schema: "warlog.v41.authored-admission-pair/v1"`,
`before`, and `after`. Each arm has two ordered `sides`, each with five
working `heroes` in current formation order. The optional `openedReports`
and `marshallOpenedReports` arrays are in the same selected-side order, with
two typed original objects or `null` entries. Omit an array when the arm has
no such context. Inputs are limited to 1 MiB.

For a positive gate, author the same opening-only inputs the existing guards
expect: a working side's `reportId`, source `side` (0 or 1), and hero rows
with ID, rank, HP, weapon, skills, effects and gear. An authored original
has `id`, ordinary `type: 8`, `version: 8`, both human source sides and
their ordered regular opening `units`. Use `unitIndex` for opening hero
rows and `index`, `heroId`, `unitType` and `summonId` for original unit
rows. See the authored fixture in
`tests/sim41-opened-roster-edit-scopes.node.mjs` for matching rows. The
runner does not infer context from a saved ID, fill a missing original,
or reuse `openedReports` for Marshall.

This runnable minimal pair intentionally provides no original context:

```sh
node --input-type=module -e '
  const sides = [0, 1].map(side => ({
    side, reportId: "authored-example",
    heroes: [50006, 50007, 50008, 50009, 50021].map(id => ({ id }))
  }))
  const arm = { sides }
  console.log(JSON.stringify({ schema: "warlog.v41.authored-admission-pair/v1", before: arm, after: arm }))
' | node scripts/compare-v41-opened-admissions.mjs --stdin
```

The runner prints one JSON object. A valid comparison has `before` and
`after` side arrays and a `changes` list. Each side gives three
`admitted` values: `true` for admitted, `false` for a provided context the
gate did not admit, and `null` for unevaluated. The `unevaluated` object
labels a missing context array separately from a missing side entry.
Changes identify side, rule, both values and whether evaluation availability,
admission, or an exact admitted scope changed. An availability change is
not evidence that the game or the gate would pass or fail without that
missing context.

| Exit | JSON status | Interpretation |
| --- | --- | --- |
| 0 | `same-checked-admissions` | All three gates were evaluated on both sides and their checked scopes agree. This alone does not establish an isolated edit. |
| 2 | `invalid-input` | Invocation, input shape or JSON failed; do not compare. |
| 3 | `refused-admission-change` | At least one gate's evaluation availability, admission, or admitted scope changed; refuse a standalone gear or position interpretation. |
| 4 | `incomplete-admission-context` | No change was established, but one or more gates were unevaluated; do not treat this as equal evaluated admissions. |

Checks are limited to native Murphy and Lucius opened-original scopes and
Marshall's separate compiled-roster **side** gate. Actual effect writes,
other rules, models, seeds, and whether the arms differ on only one input
remain outside this protocol. The pure comparison function is still
exported for local callers who already hold both arms.
