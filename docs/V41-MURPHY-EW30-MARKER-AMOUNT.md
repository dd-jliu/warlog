# Murphy: Ironclad Barrier II, EW30 / skill level 40

**V4.1 Alpha only.** An eligible Murphy's existing 8-second marker now uses
its level-40 nominal value of **0.320**, instead of the pooled 0.311.
This corrects the amount of an existing grant. It is not a new cast, not a
flat 32% final damage cut, and not a change to which attacks the reader handles.

## Amount evidence (separate from the duration review)

* Client 1.0.328: skill 500655, PvP effect 5006550, marker 500615,
  property 76051. The pinned buff row is `76051;0.2;0.003`
  ([source and file hashes](V41-MURPHY-BARRIER-DURATION.md)).
  `0.2 + 0.003 × 40 = 0.320`. Do not interpolate a new runtime gate from this formula.
* The previously opened ordinary v8 first-cast, same-owner/self observation
  links phase 1 at 9,090 ms (wire order 578) to phase 3 at 9,354 ms
  (order 642), marker 500615 / property 76051. Its float32 **0.3199999928474426**
  equals the float32 encoding of 0.320. The actor carried 500655, Lv40, in
  slot 2, with raw rank 26 and EW30. The action and marker did not themselves
  encode the skill level. No new report, winner or sealed sample was read.
* The unchanged local observation receipt, `murphy-ew30-duration-self-wire8.json`,
  has SHA-256 `4954716e85c32a164a48160bc4d30b4eed27633e66781e241211e4f5fc3e1120`.
  Its prior local attestation (`78eb5565ab8881a1602e475997f39f6f6e44823478be0bd4216e4a77887bdbaa`)
  covered duration only. This separate amount finding compares the source row
  against the already recorded nominal value; it does not extend that attestation.
  One self grant is not an independent fit or evidence for every recipient.

## Reproducing the simulation delta

A positive requires the intact, opened noncombined ordinary v8 origin, five
matching regular originals, raw rank 26, EW30, unique level-40 carry in skill
slot 2, legal supplied companions and the unmodified stock effect/clock.
Optional companion rows are not required. Other carry slots can retain an
eligible duration override but not the new amount. Copied, edited or ambiguous
openings cannot authorize it. The reviewed EW15/Lv35 behavior remains separate.

Run `node --test tests/sim41-murphy-barrier-opened.node.mjs`: mirrored selected
sides and same seeds compare the previous 8-second pooled marker with the exact
one. During both live windows the synthetic matched-hit ratio is
`((1−.320)/(1−.311))^.098`; hits before, between and after match exactly.
The simulation retains its original grant clock, recipients, child skills,
shield behavior, Gorilla handling and generic damage reader; the first observed
264 ms grant delay is **not** modeled. Default V4, Fit and the shared dictionary
are unchanged.
