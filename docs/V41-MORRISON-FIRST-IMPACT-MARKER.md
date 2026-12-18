# Morrison base tactic: first impact and marker attribution

**Keep the current forecast unchanged.** The exact `50020 / 502015 / 5020150` evidence separates the first recorded recipient, later impacts, and the `502015` status marker. It does not provide a predictive target selector, marker writer, or twenty-impact forecast.

## Confirmed source and archived observations

The pinned 1.0.328 tables identify `5020150` as a physical attack with position code 9, nominal position count 3, condition 4, projectile 502021, and 20 repetitions at 100 ms. They also list a separate `502015` buff link with raw condition 1. The linked status uses `75300;0.05;0`, a nominal 9,000 ms lifetime, and a cap of 5. The source fields do not establish how many positive hits settle, which original recipient a pulse reaches, or how the marker changes final defense.

- The already-exposed ordinary mode 8 summary (report suffix `6207253`) has a 9090 ms declaration to regular slot 2. The first strict positive impact is at 10268 ms on slot 2. The next is at 10334 ms on slot 1, outside the declaration. This establishes that first-recipient continuity and a later off-declaration impact can coexist in one cast. It does not establish that the selector always starts at the declared target or that positive impacts are 100 ms apart.
- The separate exposed mode 9 summary (suffix `8316969`) retains an ordered return to the original target within the same cast. That is replay evidence, not a directional selector or an 11-packet schedule for ordinary PvP.
- The sanitized, two-report marker receipt has 36 typed writes: two regular recipients in mode 8 and 26 regular plus eight Gorilla recipients in mode 9. Every write has a unique earlier same-clock positive P2 for the same recipient, but the action IDs are different and none of the marker action IDs joins an exact parent P1. This establishes observed order, not causal ownership: a P2 is not itself a P3, and an adjacent write cannot be assigned to that pulse by clock alone. All 36 omit stack level; 29 overlap an earlier observed unexpired marker. Neither overlap nor the source cap proves actual stacks.

## What the real scheduler can and cannot do

The public V4 and V4.1 paths schedule one weighted immediate direct hit for this skill and no measured `502015` write. The generic enemy buff code draws its own regular-slot pool after the cast's damage. Attaching the marker to the current cast would put that write at the release clock, would not bind it to the paid packet's original recipient, and cannot grant it to Gorilla. The current live damage readers do not consume `75300`.

The synthetic test supplies only test-owned weights and a generic write to the real Alpha core. With a deliberately readable control attribute, a first hit can pay slot 3 while the write affects only subsequent hits to slot 1. A separate control assigns both to slot 3 and verifies that the first hit is paid before the write. A test-only slot 6 write does not affect Gorilla even when the direct packet hits it. With `75300`, the result is identical to an inert attribute. These tests describe the existing engine, not the game's targeting, timing, or effect direction.

**Next evidence:** Establish a model-owned launch and first recipient with verified arrival order. Require independently verified ownership of a later write before connecting it to a packet, and determine its numeric reader and refresh behavior separately. Do not copy future recipients, use the config count as a payout count, or route `75300` through an unrelated mitigation effect.

The sanitized marker receipt digest is `c878d4610fb60a3ac1ba2815e5debc69887cf4c34ccea42f36d966e0102591a3`. This check used only the already-approved summaries and pinned source, not raw reports, and changes no runtime or Fit.
