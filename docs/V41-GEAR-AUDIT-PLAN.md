# In-game gear mechanics audit and simulator admission plan

This plan is for Last War game equipment. Start from equipped red armor (claimed 40% physical damage resistance and 15 percentage points of incoming crit-chance reduction), red radar (claimed 40% energy damage resistance and 30 percentage points of incoming crit-chance reduction), and red chip (claimed 8% all-damage resistance and an unidentified second effect). Treat the stated magnitudes, interpretation, tier and source as claims until verified. A reduction in crit chance is not a reduction in crit damage.

## Parallel work

Each owner delivers one independent source-and-evidence sheet, no shared code. One row per exact item ID and upgrade boundary rather than a single red-item row. Include rarity/tier, item level, promotion/star, awakening if present, exact effect ID, raw/display value and unit, recipient, time/state gate, source revision/path, and confidence: source-only, observed, implemented, missing, or conflicting. Preserve explicit zero vs missing. A row is not a fallback for adjacent variants.

| Lane | Owns | Priority checks |
|---|---|---|
| Gun | In-game gun IDs and their item-local attack, crit chance/damage, type or damage boosts, and any proc | Identify whether bonuses are already in the bearer’s final Attack and crit fields; distinguish damage-type-specific, general and situational bonuses. |
| Armor | Armor IDs and armor-local reductions/attributes only | Verify exact red promotion/tier for physical −40% and incoming crit-chance −15%; test energy as a negative control and check whether HP/DEF are final-panel values. |
| Chip | Chip IDs and chip-local attributes/reductions only | Verify red −8% all-damage claim and identify the second exact effect; distinguish all resistance from a generic taken multiplier, and hero equipment from drone chips. |
| Radar | Radar IDs and radar-local reductions/attributes only | Verify exact red promotion/tier for energy −40% and incoming crit-chance −30%; test physical as a negative control. |

Rarity, game tier, level, promotion, and awakening are separate columns. A lane should mark any unsupported dimension N/A with source, not infer one from another. Test a boundary immediately below and above each unlock. Common fields, overlap and cross-lane arithmetic are adjudicated once after all four sheets.

## Common contract

1. Pin exact repository, game table revision, item dictionaries, normalization and V4/V4.1 engine paths. Use trusted existing game source and previously approved aggregate evidence; no new, raw or sealed reports and no outcome reads, training, or Fit.
2. Work from source item/effect tables to parser/wire fields to installed saved snapshot to actual simulator reader. Explicitly identify whether a field belongs to caster or recipient, absolute points vs relative percent, physical/energy/unknown damage, static vs applied state, and additive vs multiplicative vs unknown. Candidate IDs to trace independently include physical 76058, energy 76059, incoming crit chance 50153 and incoming crit damage 50154. These IDs do not identify an item or prove the game applies its displayed magnitude directly.
3. For each validated row establish gear identity, item-only contribution, and relationship to already-aggregated opening stats. Do not add any item contribution on top of final Attack/DEF/HP/crit/resistance already present in an unchanged snapshot. For a swap, reuse authoritative final stats only if they describe the new gear state; otherwise require trustworthy item decomposition for old→new delta, holding donor equipment, hero buffs and other context separate. Do not guess missing base stats or declare “recalculated” for a visual swap alone. Inventory generic fitted gear terms and static resistance effects before proposing any change; avoid duplicating them.
4. Unknown type, unknown recipient, unsupported gear level, absent final stat, combined sources, or conflicting effects must yield an explicit hold. Tooltip text and generic gear-level coefficients are evidence of different things. Do not guess a global multiplier or stack law from a single red item.

## Controlled verification matrix

- **Unchanged:** exact prebattle profile and identical seed with the same gear; ensure current predicted fields/hit behavior survive byte-for-byte, unless an independently proved scoped omission was deliberately changed.
- **Swap:** same slot/type and controlled exact old/new levels, first identical-item no-op, then a proven isolated upgrade, then swap back. Assert only the chosen bearer changes; nonmatching level, unsupported gear, missing old contribution and cross-slot swaps are negatives. Position-only swap must not move effects with the old slot or change immutable saved power.
- **Hit type:** same synthetic controlled cast/target/ATK/DEF/timing and fixed draw; ordinary noncrit physical and energy in both directions plus unknown type. Compare pre-shield gross separately from shield debit and HP debit. Never infer a cap from clamped final HP.
- **Crit:** explicit equal RNG probes shortly below/at/above chance boundary; test attacker bonus, incoming chance reduction, crit damage reduction, and plain noncrit as four separate controls. Check 0 and 1 bounds; no change to crit multiplier unless its own effect is proven.
- **Stacking:** armor alone, radar alone, chip alone, armor+radar, all three. Test item/local duplicate and independent incoming chance sources, repeats, and high-end caps. Compare additive points and multiplicative alternatives with observations; where neither is identified, expose unknown rather than adopting it.
- **Regression:** V4 baseline unchanged unless separately approved, V4.1 experiment is explicit and bounded. Existing skill schedules, current engine selection, report settings and active fit must be unchanged. Compare scope across zh/en/de if any UI documentation is added.

## Gates and order of work

1. Run the four source lanes together; merge only exact owner/item rows. Triage red armor, radar and chip first, then broaden all lanes to other rarities and ranks.
2. Engineer records reproducible narrow synthetic checks only for source-backed lookup and currently modeled readers. A synthetic match to a proposed formula verifies software, not the underlying game rule.
3. Admit an isolated candidate only where identity, upgrade boundary, observable effect, application direction and old/new stat provenance are established. Require one positive fixture and matched no-op/negative that would fail on wrong type, double application or wrong recipient. Refuse eligibility if proof does not distinguish an item effect from the existing derived stat/fitted adjustment.
4. Before release, require reproducible source-to-runtime traces, scope-safe data/engine regression, and independent authorized gameplay evidence if claiming accuracy, interaction, or win-rate improvement. No production changes, build publication, Fit or deployment in the audit phase; report incomplete grids and exact blockers rather than upgrading inferred status.

## Source audit results

- [Gun](V41-GEAR-GUN-AUDIT.md), [Armor](v41-gear-audit/armor.md), [Chip](V41-GEAR-CHIP-AUDIT.md), and [Radar](v41-gear-audit/radar.md) each inventory 21 exact item IDs.
- The red radar P25 effect is incoming critical **damage** reduction, not incoming critical chance. The red chip P25 mitigation is conditional on the wearer countering the attacker.
- [Typed-resistance controls](v41-gear-audit/typed-resistance.md) distinguish fitted static resistance from the tooltip magnitude. [Saved loadout diagnostics](V41-TANK-FRONTLINE-GEAR-DIAGNOSTIC.md) establish that cosmetic gear swaps do not rebuild final combat attributes.

See the [all-levels verification](V41-GEAR-ALL-LEVELS.md) for all 84 item ladders, an executable boundary inventory, and release gates for actual loadout reconstruction.
