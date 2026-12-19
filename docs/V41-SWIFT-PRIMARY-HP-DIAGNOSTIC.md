# Swift Targeted Strike II: HP denominator diagnostic

The local client description for exact Swift 50015 / 501545 names the lowest current HP percentage. It does not specify whether to divide by immutable opening HP or maximum HP. The shipped simulator instead uses a weighted draw, and this observer does not replace it.

Run `node --test tests/v41-swift-primary-hp.node.mjs`. In the synthetic native trace, one original enemy opens underfilled at 45,000 HP of 100,000 maximum. A fixture-only shot reduces a different, fully loaded enemy before Swift's stock 1,350 ms release. Current/max selects slot 1; current/opening selects slot 2. Changing only the denominator metadata to the fully loaded control makes both comparisons select slot 2 without changing the trace. Stock's target draw selects both slots across the four fixed seeds.

The observer receives separately certified opening/max HP and original typed eligibility. It uses only pre-release trace state, ignores depleted recipients, and abstains on missing denominators, ties, unknown order or unsupported targets such as Gorilla/summons. Missing max HP must not silently become opening HP. The fixture discriminates formulas, not the real-game denominator; certification still requires an authorized exact case where the two ratios predict different eligible recipients. No splash, fallback, timing, damage, RNG, or runtime changes.
