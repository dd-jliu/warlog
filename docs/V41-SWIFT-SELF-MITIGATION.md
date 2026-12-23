# Swift: Weakness Targeting II's one self damage-reduction grant

**V4.1 Alpha estimate, not a measured real-game damage formula.** A verified five-star Swift can reduce a qualifying **incoming direct hit before shields** by 5% after his own tactic grants the self marker. The first grant is sufficient. The second through eighth grants in the synthetic tests do not reduce it further. V4, the shared fit, the target selector, and Swift's separate ATK stacking and Burn diagnostic do not change.

## What the sources establish

- Pinned 1.0.328 game table: `lw_hero_skill[501555]` is the five-star variant of group `501550`. `501562` uses type 6 and that parent. `lw_hero_skill_effect_pvp[5015620]` has the two self-targeted writes `501515|501521`. Do not mistake the separate ATK marker, a projectile hit, or every hero casting a skill for this grant.
- `lw_buff[501521]`: `para=76050;0.05;0`, `buff_time={-1,0}`, `max_level=1`. The two English/Chinese entries `hero_equip_desc_501550` and `hero_equip_skill_desc_501550` describe Swift taking 5% less damage from all sources. The wording does **not** say to deduct HP directly or bypass shields.
- The [two previously opened EW30 controls](V41-SWIFT-501562-MARKER-REFRESH.md) show one addressed self grant per owner with a long nominal end. They do **not** isolate the damage amount, demonstrate a repeated mitigation stack, prove that all hits in those reports passed the opening qualifier, or supply a player-population coverage rate. No raw reports were needed for this change.

## When the estimate is allowed

Only the existing source-proven Swift parent dispatch may qualify: ordinary mode 8/version 8 player-versus-player, unawakened regular Swift, rank 26, weapon Lv.10–30, the actually carried and scheduled five-star tactic `501555` and Lv.1 component `501562`. A genuinely selected target and an actual grant to the surviving owner are required. No new clock, strike, recipient, RNG draw, status stack or grant occurs on opening. An accepted setup is not a promise that a grant occurs before death.

In the browser, the independently decoded cached original and the displayed original must **both** show one explicitly encoded, canonical, positive-zero `76050` for the selected slot. If cached bytes are missing, reusing one enhanced view is not two sources. Separately, a direct call with an enhanced original may use that single original only when the executing player is privately bound to that very original. A different original with the same report ID and displayed stats is not that binding. If the issuing, selected, or consuming player comes from another known original, that original must corroborate the same slot too: equal projected values are not proof of equal wire values. The check runs at issuance and consumption. App-created copies retain known restrictions; a JSON restore has no private original of its own. The compiled opening resistance must also be exactly zero. Missing is not zero. Unknown, contradictory, malformed, duplicated or nonzero opening values abstain. A bare restored/manual selection cannot activate this correction; a restored user selection still needs a validated browser origin. A reachable competing writer of the same marker/property on either team or a support unit also abstains. A pure self-writer on a different actor is not a competitor. Different mitigation properties keep their existing behavior.

The incoming direct-damage skill must have its **own** finite, positive measured received-state denominator. A compiled fallback or a borrowed variant does not qualify. Only the receiver and incoming hits that meet these conditions change. There is no new rule for a damage-over-time tick, damage lacking an attributed direct hit, or shield generation.

## Why this is not double counting

With the generic historical taken-state exponent `e=0.098`, the earlier isolated grant already contributed `0.95^e = 0.9949858700790264`. Applying another unconditional `0.95` would count part of the grant twice. For an identified active grant, replace just that marginal factor with `0.95`: multiply the existing scale by `0.95 / 0.95^e = 0.9547874282119669`. The incoming skill's fitted denominator, all other live effects, target defense, critical damage, static gear, and final shield consumption remain untouched.

In paired synthetic fights, the relevant comparison is against **the same incoming hit with this one marker's strength set to zero**. A fully shielded example has a lower gross hit and less shield consumed; it may still cost exactly zero HP in both arms. This is not a claim that the complete forecast, or the damage of every unit, falls by 5%.

## Reproduction and limits

- `python3 scripts/audit-swift-self-mitigation.py /path/to/1.0.328.zip /path/to/en.json /path/to/zh_CN.json`: read-only fixed archive and bilingual locale hash/row verification. No battle records are read.
- `node --test tests/sim41-swift-self-mitigation.node.mjs`: two sides, EW10/20/29/30, critical and noncritical physical/energy hits, independently sourced 76052, shields absorbing none/some/all, a missing empirical denominator, valid restores, malformed or conflicting openings, competing hero and support writers, and real no-parent/death controls. Fixtures are synthetic.
- `node tests/sim41-browser.smoke.mjs --swift-pursuit` and `--swift-mitigation-controls`: real browser selection, EN/ZH/DE, with/without an explicit matched zero and on both engine versions where applicable.
- **Unresolved:** how often existing real PvP originals explicitly record `76050=+0`, as distinct from simply not exporting it; matched, non-overlapping physical and energy hits from the same real attacker/target before/after an addressed grant; which incoming indirect events the game applies this to. Absence, frequency estimates from unrelated openings, and merely repeated cast declarations are not unlock evidence.
