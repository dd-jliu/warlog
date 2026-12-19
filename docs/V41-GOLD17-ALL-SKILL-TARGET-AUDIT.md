# Gold 17: full skill-target recheck

Baseline: Warlog `642ed5d`; pinned extracted PvP client tables: 1.0.328 where explicitly cited. This is a targeting inventory and validation queue, not a feature release or a Fit run.

| Lane | Heroes | Skill families | Exact definitions |
| --- | ---: | ---: | ---: |
| [Tank](v41-gold-targets/tanks.md) | 5 | 53 | 213 |
| [Aircraft](V41-AIRCRAFT-ALL-SKILL-TARGETS.md) | 5 | 55 | 225 |
| [Missile](v41-gold-targets/missiles.md) | 5 | 52 | 232 |
| [Promoted gold](V41-PROMOTED-ALL-SKILL-TARGETS.md) | 2 | 8 | 48 |
| Total | 17 | 168 | 718 |

The [independent source census](V41-GOLD17-TARGET-SOURCE-COVERAGE.md) reconciles 742 links to 653 distinct PvP effect IDs. The [runtime census](V41-GOLD17-TARGET-RUNTIME-CENSUS.md) distinguishes 48 exact definitions with possible native direct damage from 21 with numeric support only, 18 inert/unused scheduled definitions, and 631 without native schedules. The 33 separately gated Alpha basic estimates are not observed server rules.

Every source definition appears under its exact family, including passive, triggered, replacement, exclusive-weapon, and non-selecting definitions. An effect-only ID is not a new equipable skill definition; internal summon or seasonal entries must not be relabeled as regular heroes' new attacks. A row is audited, not necessarily independently verified, implemented, or usable by a specific active loadout. Keep Gold Sarah and Gold Scarlett distinct from the purple definitions.

## How to read the evidence

- **Source:** localized skill intent or an exact linked PvP branch. A raw selector or count is not a decoded server algorithm. Separate effect membership from skill name and display code.
- **Observed:** use prior approved evidence only. A declared recipient, landed damage, allied marker, prospective counter and summoned child are distinct observations. Do not copy behavior across siblings or assume all stars share semantics.
- **Simulator:** distinguish currently reachable native effects, conditional V4.1 behavior, approximations and absent or inert paths. Synthetic outputs validate the modeled behavior, not the game itself.
- **Unknown:** distinguish primary target from splashes, live-eligible sets from dead-slot fallback, and membership from target order. Do not extend an intact-line proof to late battle, one owner's target to another, or an observed application to all triggers.
- Use the existing [17-hero schedule and skills queue](V41-ALPHA17-ALL-SKILLS-PLAN.md), [basic-target matrix](V41-GOLD17-BASIC-TARGET-MAP.md), and [targeting admission plan](V41-TARGETING-AUDIT-PLAN.md) alongside this audit.

## Candidate gates

1. **Tesla three intact rear slots:** [detached experiment](V41-TESLA-INTACT-REARS-SHADOW.md) is strongest for membership. Require authorized independent ordinary-PvP evidence of original eligible recipients at release. Do not conflate this with order, damage calibration or fallback when a rear is gone.
2. **Swift lowest HP percentage:** [detached comparison](V41-SWIFT-PRIMARY-HP-DIAGNOSTIC.md) distinguishes opening HP from full HP using the same trace. Match a source-visible game release that separates the two; keep splashes, ties and Gorilla eligibility distinct.
3. **Support and missing target fallbacks:** start with narrow source and runtime contradictions: Scarlett adjacent co-recipient, Murphy Gorilla shield eligibility, Williams frontline omission, Marshall formation symmetry and same-recipient enhancements, then under-supported pooled basic attacks. Require a positive witness and a negative control rather than guessing a global rule.
4. [Murphy/Williams target-only comparison](V41-PROTECTION-RECIPIENT-SHADOW.md), [Scarlett co-recipient comparison](V41-SCARLETT-FLAME-BARRIER-SHADOW.md), and [Adam rank/roster comparison](V41-ADAM-EW-RECIPIENT-RANKS.md) provide small offline controls. They do not alter the previous evidence gates.
5. No fit change or release rule follows merely from audit coverage. Preserve V4 and V4.1 default behavior until an exact, separately gated change is validated.

## Coverage check

`node --test tests/v41-gold-all-skill-target-coverage.node.mjs` fails if a lane drops, duplicates, or silently generalizes a group or exact skill definition. This test is intentionally a catalog coverage gate, not a claim about the live game or an engine rollout.
