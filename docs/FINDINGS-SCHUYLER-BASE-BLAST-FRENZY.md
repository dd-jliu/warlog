# Schuyler base Blast Frenzy (501810–501814): low-star table projection (WL-412)

Base Blast Frenzy is the second base family of regular Schuyler `50018`
(`501800` normal, `501810` tactic, `501820` passive, `501830` Super Sensing).
At the audited main only the fitted five-star `501815` compiled in either
engine; the lower tiers `501810–501814` had no measured skill-model row and
were never scheduled. This change adds a V4.1-only table projection for the
five lower tiers, using the pinned 1.0.328 source rows and the fitted
five-star `501815` as donor. V4, Fit and the five-star row are unchanged.

## Source rows (pinned 1.0.328 archive, cross-checked)

`lw_hero_skill` rows `501810–501815` (group `501810`, star 0–5) declare
`need_rank` 1/6/11/16/21/26, `maxLevel` 1/1/5/10/20/30, `damage_ratio`
1/1.3/1.3/1.7/1.7/2.2, `attack_interval` = `pre_cd` = 10000, `priority` 3,
`actionType` 1, `attack_range` 40, `other_condition` 1, `buff_condition` 2,
`buff_param` 20 and `buff` = the row's own id. The repository dictionary
(`src/dict/heroskills.js`) carries the same values as `dr`/`ml`/`nr`/`iv`/`cd`/
`bf`/`bc`/`bp`.

`lw_hero_skill_effect_pvp` rows `5018100–5018150` declare position code 10,
position count **1/1/2/2/3/3**, one configured cast, and a PvP buff id equal to
the row's own skill id (`pvp_buff_condition` 6, `pvp_buff_param` 2). This is
the same 1/1/2/2/3/3 sequence already pinned in
[V41-SCHUYLER-BLAST-FRENZY-TARGET-SOURCE.json](V41-SCHUYLER-BLAST-FRENZY-TARGET-SOURCE.json),
which also pins the display milestones (one base target, +1 at two stars, +1 at
four stars).

## The declared marker is a control effect and is not projected

`lw_buff` rows `501810–501815` are debuffs (`is_debuff` 1, `type` 4) whose
obtain effect is `stunned_effect`. Every base row of the family therefore
declares a stun-type control marker through `bf`/`bc`/`bp`, and the exact PvP
rows name the same id as their buff. What is **not** established is the
condition (`buff_condition` 2 / PvP `6`, `buff_param` 20 / PvP `2`), the
duration, the actual write, or whether the base tiers apply it at all; the
fitted five-star `501815` model applies no buff, and the queue entry for this
family explicitly warns against importing the EW10 `501855` or EMP `501860`
crowd control into the base rows.

The projection therefore adds **no** buff, stun, EMP, interruption or marker
writer. The source-declared marker fields are required to match in the
fail-closed source guard, so a future source change that alters them stops the
projection instead of silently dropping or inventing an effect. The catalog-only
`501899` child (trigger group `501810`) is not projected either.

## Weapon replacement and mutual exclusion

[Gold17 EW carry census](GOLD17-EW-CARRY-CENSUS.md): Schuyler replaces
`501800→501840` at EW1 and `501810→501850` at **EW10**, adds `501861` at EW20
and `501860` at EW30. Carrying a base Blast Frenzy tier therefore implies
exclusive weapon **0–9**. The projection abstains on a missing, non-integer or
out-of-range weapon value, and on any carry that also lists a `501850`-family
row, `501861` or `501860`. It also abstains on a second parent in the family, on
the donor `501815` carried alongside, on a parent outside its canonical source
slot 2, on a star rank outside the tier's five-rank band, on a skill level above
the tier cap and when the parent is already scheduled.

## What the projection computes, and its limits

- **Damage ratio:** fitted five-star `501815` `damageOverAttack` median
  `2.9592` × (declared `dr` / 2.2). The scaling is linear in `dr` and no fitted
  data supports that linearity. Because the source declares `dr` 1.3 for both
  `501811` and `501812` and 1.7 for both `501813` and `501814`, those pairs
  share a ratio. The ratio is per hit; the source declares no other modelled
  per-tier rate.
- **Clock:** the declared source clock, 10000 ms first cast and every repeat.
  The donor's fitted 9090 ms first cast stays scoped to the five-star `501815`
  and is not extended to lower tiers.
- **Target count:** the declared exact PvP position count of each tier
  (1/1/2/2/3), not the donor's three.
- **Target selection:** inherited from the fitted `501815` sample (slots
  2/3/4/5 with weights 1/6/6/4 and Gorilla weight 1, rule null) and **not
  validated for lower stars**. No rear-row-only rule, front fallback or Gorilla
  fallback is projected; [the targeting audit](V41-SCHUYLER-BLAST-FRENZY-TARGETS.md)
  shows the current weights are not a hard rear filter, and that audit is not a
  basis for copying them as a game rule.
- **State:** the donor's fitted buff state is inherited unchanged.

These limits are disclosed to the user in the simulator rule notes in English,
German and Chinese. The result is a skill-table estimate, not report-confirmed.

## Reproduce

```bash
node --test tests/v41-schuyler-blast-frenzy-low-star.node.mjs
```

The test covers real scheduling on the declared clock, real per-hit damage
against the donor times `dr`/2.2 on the same target, the declared target counts
including a target shortage and an unweighted slot, the absence of any
projected control effect, the untouched five-star donor in both engines, the
weapon boundary, the mutual-exclusion guards, receipt validation and the
trilingual disclosure reaching the rendered rule lists.
