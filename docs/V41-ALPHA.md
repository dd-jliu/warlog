# V4.1 Alpha

V4 remains the default. Simulator uses the selected engine for any accepted lineup. Model parameters are shared between the two engines, and the result identifies the engine and model separately. This release does not refit or activate a new model.

## What changes in Alpha

- Exact DVA and McGregor first basic attacks can use adjusted opening timings. The Simulator labels the opening-speed assumption when the saved report does not attest a complete list of opening effects. An explicit attack-speed entry, an ambiguous carry, or missing required inputs leaves those timings unchanged.
- Adam's exact exclusive-weapon protection branch rejects ineligible recipients without changing teamwide defense.
- Sarah's exact allied buff branch is restricted to regular aircraft without changing her enemy-damage branch.
- Scarlett's two exact non-self allied writes no longer target the caster. Her independent self buff and shield are unchanged.
- The model remains an estimate. Historical checks support a narrower first-attack timing improvement but do not establish an overall PvP accuracy improvement. DVA opening HP and McGregor fight duration did not consistently improve in the existing-report checks.

## Coverage in progress

The Alpha tracks 17 gold configurations (15 regular gold heroes plus golden Sarah and Scarlett); this is coverage scope, not a completion claim. The current compact catalog contains 718 skill variants for these heroes, including star levels and weapon variants. Some rows are passive or conditional rather than casts. Run `node scripts/check-v41-gold-skill-inventory.mjs --json` for the wider 20-configuration inventory and V4's isolated-carry probe.

| Workstream | Heroes | Next checks |
|---|---|---|
| First attack and other exact skills | DVA, McGregor | Remaining release and impact branches; compare whole-fight direction and opening HP with fixed parameters and seeds. |
| Targets and arrivals | Kimberly, Swift, Tesla, Schuyler, Carlie, Morrison | Verify the actual target and timing for each supported branch, keeping observed replay separate from prediction. |
| Buffs, shields, and state | Murphy, Williams, Marshall, Lucius, Fiona, Stetmann | Verify recipient, duration and lifecycle separately. Do not treat a known duration as proof of the trigger or the amount. |
| Ally-scope and remaining skills | Adam, Sarah, Scarlett | Verify supported scope restrictions and remaining skill variants, including stacked effects. |

Add or revise one observed rule at a time and compare against existing PvP reports. Do not tune against a single fight or treat repeated runs of one fight as independent evidence. Default-on is a separate release decision.

### Marshall Rapid Start

V4.1 targets the unique highest opening attack for the existing Rapid Start marker only when the original ordinary-PvP squad matches an already available local report. Active modeled buffs, ties, missing inputs, or equipment/position edits preserve the old target. The original draw, timing and value are unchanged. V4 and Fit are untouched.

The compiled buff has no wire effect ID. The 1.0.328 PvP table has exactly one row that writes marker 500825 (effect 5008250, sourced from the 500825 skill family entry). The Alpha guard verifies the actual native 50008/500825/500825 marker and its sole 76050 effect, not a synthetic runtime effect ID. Cached players without a matching already opened report stay on the original target logic; the rule does not fetch reports.
