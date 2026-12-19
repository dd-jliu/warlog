# Gold 17: which target branches can actually run?

**Compiler snapshot: `642ed5d`.** The roster contains 15 regular gold heroes and promoted gold Scarlett and Sarah, with **168 skill groups and 718 exact skill IDs**. The denominator includes ranks, passive properties, auxiliary definitions, and exclusive-weapon replacements. It is not a count of 718 active attacks.

## Source membership versus a schedulable payload

Each family is counted once. “Base” means it is listed on the hero without an exclusive weapon, even if an equipped weapon retains the skill. “Weapon-only” means an explicit weapon roster, addition, or replacement names the group, not that every weapon level grants it. “Other source” means neither list names it: linked helpers and summons can still matter. The middle five columns are mutually exclusive **exact-ID** results of V4's single-carry probe.

| Source family | Groups | Exact IDs | Can deal direct damage | Shield / consumed buff only | Inert timer | Unconsumed marker only | No exact native schedule | Of those, V4.1 conditional basics |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Base | 68 | 408 | 26 | 7 | 0 | 2 | 373 | 28 |
| Weapon-only | 81 | 291 | 22 | 14 | 13 | 3 | 239 | 5 |
| Other source | 19 | 19 | 0 | 0 | 0 | 0 | 19 | 0 |
| **Total** | **168** | **718** | **48** | **21** | **13** | **5** | **631** | **33** |

The 87 scheduled exact IDs come from 80 groups. Of those 87, **48** can emit a positive damage packet; **21** can supply a shield or a buff that the engine reads, but no direct damage. The 33 V4.1 estimates are **inside** the 631 without an exact native schedule, across seven groups and six heroes. With suitable synthetic inputs the helper adds a positive one-target basic in all 33 cases, and adds none when that carry is removed. This is not a measured list of 81 accurate target rules. An unscheduled passive can be reflected in supplied opening stats; conversely, a timed skill or an emitted buff marker is not proof of an effect or of the correct recipients.

**Why a real battle can differ.** The V4 check supplies just one exact skill at level 1 in slot 1 to `loadoutOf`. It establishes what the compiler can create, not whether a real hero carries it, whether its trigger occurs, which living opponent wins the selector, or whether the recipient survives until impact. The V4.1 estimate must pass the real actor/HP/attack, carry, slot, skill-level and weapon-branch guards and find a compatible same-hero/group measured donor. An exact native schedule is never overwritten by that estimate. No new or sealed battle, player record, outcome, Fit, or production run is required for this census.

**Frozen versus current.** Rebuilding at `642ed5d` reproduces the frozen `1386353` ledger's complete `v4` and `alphaBasicEstimate` records for all 718 IDs, not merely its totals. This comparison does **not** freeze the whole Alpha: later Marshall cadence, Lucius team-shield duration and Fiona eligibility changes affect existing branches. The [Alpha release inventory](V41-ALPHA-COVERAGE.md) reports 16 targeted change groups / 17 acceptance checks across ten heroes; together with the conditional basics, twelve heroes have some Alpha change. Presence on the list does not certify target choice, all ranks, or every skill of any hero.

### Source check

In the v1.0.328 tables, take the four explicit `lw_hero.skills` group IDs per audited owner. For weapon groups take the union of `lw_hero_unique_weapon.skillist`, the **targets** in `skill_change`, and the **keys** in `skill_add` across all 30 levels of each of the 15 regular heroes (450 rows); intersect by owner and exact compact group, then remove base groups. Promoted Scarlett and Sarah have no weapon rows in this source. For Williams, `skillist` spells one entry `507780`, absent from this inventory, while explicit `skill_add` names `500780`. Retain the explicit addition rather than silently correcting the string. The 19 remaining source groups do not become 19 missing active attacks. Lua input SHA-256: `lw_hero` `aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05`; `lw_hero_unique_weapon` `edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc`.

### Reproduce from the repository root

This check uses the resolved source classification below and calls the existing compiler and Alpha helper without generating files or fetching any inputs.

```bash
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildAlpha17Plan } from './scripts/alpha17-skill-gap-manifest.mjs'
import { applyV41BasicStar, v41BasicStarCandidates } from './src/sim41-basic-star-rules.js'

const {groups} = buildAlpha17Plan()
const frozen = JSON.parse(readFileSync('docs/v41-alpha17/skill-gaps.json')).groups
const project = gs => gs.flatMap(g => g.variants.map(v =>
  [g.heroId,g.groupId,v.skillId,v.v4,v.alphaBasicEstimate]))
assert.deepEqual(project(groups),project(frozen))

// Resolved weapon-only owner/group IDs from all 450 rows of the source class map.
const weapon = new Set(`
500640 500650 500660 500661 500662 500663 500664 500740 500750 500760 500770 500780
500840 500850 500860 500861 500862 500940 500950 500960 500970 501040 501050 501060 501070 501080 501090
501340 501350 501360 501361 501362 501370 501440 501450 501460 501470 501540 501550 501560 501561 501562
501640 501650 501660 501670 501680 501740 501750 501760 501770 501780 501840 501850 501860 501861
501940 501950 501960 501961 501962 501963 502040 502050 502060 502080 502081 502090 502091
502140 502150 502160 502170 502180 502190 502240 502250 502260 502270 502280 502290
`.trim().split(/\s+/).map(Number))
const rows = Array.from({length:3}, () => Array(8).fill(0))
for(const g of groups) {
  // These are the four actual lw_hero.skills entries for each of the 17 audited owners.
  const base = (g.heroId-45000)*100
  const i = [base,base+10,base+20,base+30].includes(g.groupId) ? 0 : weapon.has(g.groupId) ? 1 : 2
  const c = rows[i]; c[0]++; c[1]+=g.variants.length
  for(const v of g.variants) {
    const n=v.v4
    if(!n.payload)c[6]++
    else if(n.hit)c[2]++
    else if(n.payload==='modeled')c[3]++
    else if(n.payload==='inert-timer')c[4]++
    else {assert.equal(n.payload,'writes-unconsumed-markers'); c[5]++}
    if(v.alphaBasicEstimate){assert.ok(!n.payload); c[7]++}
  }
}
assert.deepEqual(rows,[[68,408,26,7,0,2,373,28],[81,291,22,14,13,3,239,5],[19,19,0,0,0,0,19,0]])
assert.equal(weapon.size,81)
const estimates=v41BasicStarCandidates()
assert.equal(estimates.length,33)
for(const e of estimates) {
  const skill={skillId:e.skillId,skillLv:1,slot:1}
  const actor={id:e.heroId,unitType:1,hp:100,weapon:e.native?0:e.weaponLevels[0],skills:[skill]}
  const unit={id:e.heroId,hp:100,attack:100,slot:1,skills:[]}
  const result=applyV41BasicStar(actor,unit)
  assert.equal(result.applied?.skillId,e.skillId)
  assert.ok(result.unit.skills[0].ratio>0 && result.unit.skills[0].enemyCount===1)
  assert.equal(applyV41BasicStar({...actor,skills:[]},unit).applied,null)
}
console.log(rows, '33 conditional positive and 33 missing-carry negative controls passed')
JS
```
