# V4.1 Alpha Coverage for 17 Heroes (Internal)

**Runtime coverage audited at `ae8dd68`.** The simulation and Progress source are unchanged since `e7b8d9e`, which includes the Marshall `500855` cooldown, the stricter Fiona carry guard, and the Lucius team shield duration change. These prediction rules are available in the released code, but they do not activate in every fight or establish that a hero's skills or real battles are fully validated. V4 remains the default, and both engines share the same fitted parameters. Independent whole-battle validation is tracked separately.

| Coverage measure | Count |
|---|---:|
| Review scope | 17 gold configurations, 718 compact variants (including passives, star tiers, and exclusive weapons) |
| At least one targeted correction | 10 heroes, 16 change groups, 17 acceptance checks |
| New table-derived basic attacks | 6 heroes, 7 skill groups, 33 variants; 4 of these heroes also have targeted corrections |
| Heroes with at least one Alpha change | **12/17**: 10 with targeted corrections and 2 with table-derived basic attacks only |
| No Alpha-specific change to the hero's own skills | **5/17**, with neither a targeted correction nor any of the 33 basic-attack estimates |

## Released Targeted Corrections

Each row is a separately testable mechanism or exact branch. Scarlett's two non-self restrictions share one guard, so they count as one change group with two checks. For each of Lucius's duration rules, the two exclusive-weapon carries share the same rule and are not counted separately by skill or marker.

| Hero ID | Hero | Acceptance check | Released scope and limits |
|---:|---|---|---|
| 50007 | Williams | `williams-front` | `500755/5007100→500710`: retains only selected regular front-row heroes (slots 1/2), without redrawing. The base branch and other exclusive-weapon level 30 branches are unchanged. |
| 50008 | Marshall | `marshall-rapid-start` | For the 264 ms opening buff from `500825/5008250→500825`, targets the unique highest opening attack only if the original ordinary-PvP lineup matches. Equipment edits, position changes, ties, a missing original record, or an active buff preserve the original selection. No reset is implemented. |
| 50008 | Marshall | `marshall-observed-tactic-clock` | Only `500855/5008550`: the first cast and repeat interval are both 8498 ms for an explicit opening `75750` value of +41.2%, or both 8450 ms for +42%. The original ordinary-PvP lineup must match, and there must be no simulated dynamic cooldown write. Known incompatible rank/weapon/level/slot states retain the incumbent clock. For the matching ordinary saved-report actor with exact carried `500855`, a typed explicit original EW0 also retains the incumbent clock; omitted/unknown weapon is not proof of zero. `500815`, targeting, effects and default V4 are unchanged. |
| 50009 | Kimberly | `kimberly-ew30-inert-timer` | Removes the inert periodic timer for `5009600` only when the original ordinary-PvP record confirms exclusive weapon level 30, exact carry `500945`, and Lv.1 `500960`. This scheduling guard implements no real trigger, self-effect, or barrage, and changes no damage formula. Removing the inert event can change subsequent RNG and individual hit outcomes. |
| 50013 | McGregor | `mcgregor-first-normal` | For `501345` with an exclusive weapon at level 1–29, the first basic attack moves from 1000 to 1350 ms; repeats remain 1350 ms apart. Requires a supplied opening-effect list without `75650`. In the standard Simulator, the labeled saved-lineup assumption is eligible only when no original is supplied for that side. The original-report hypothesis requires a separate opt-in and a matching record. The built-in demo does not count separately. |
| 50013 | McGregor | `mcgregor-ew30-self-window` | With exclusive weapon level 30 and Lv.1 `501362/5013620→501334`, the existing self-damage-reduction marker lasts 8000 ms. Cast timing, taunt, and counterattacks are unchanged. |
| 50014 | Fiona | `fiona-tactic-repeat` | For the exact compatible base `501415/5014150` carry with a unique explicit +10% opening `75750`, the repeat interval moves from 10000 to 9090 ms. The first cast stays at 9090 ms. Contradictory carries, known weapon levels 10 and above, and the weapon dispel are excluded. |
| 50017 | DVA | `dva-first-normal` | For exact `501755`, the first basic attack moves from 675 to 1650 ms; repeats remain 1350 ms apart. Requires a supplied opening-effect list without `75650`. Ordinary Simulator use labels this as an assumption, since absence from the supplied list does not certify complete opening effects. Tactical hits and attack speed are unchanged. |
| 50021 | Lucius | `lucius-team-window` | Team damage reduction (`502115/502119`) lasts 8000 ms for `502155/5021550` at exclusive-weapon levels 10–29 and `502165/5021650` at level 30. Shields, targets, amounts, and the separate 3-second Shield Breaker are unchanged. |
| 50021 | Lucius | `lucius-team-shield-window` | For `5021550→502120` at exclusive-weapon levels 10–29 or `5021650→502122` at level 30, only the existing team shield's duration changes to 8000 ms. Shield amounts, targets, team damage reduction, and the separate aid effect are unchanged. |
| 50022 | Adam | `adam-ew-missile-front` | The existing extra damage reduction from `502255/5022550→502225` retains only selected regular front-row Missile heroes, without redrawing. This is separate from the teamwide defense below. This rule does not model actual counterattacks. |
| 50022 | Adam | `adam-team-defense-window` | The existing teamwide defense buff from `502255/5022550→502272` lasts 8.56–9.40 seconds for exclusive-weapon levels 10–30 at verified skill levels 26/33/36/37/40. Amounts, targeting, Spike Armor, and actual counterattacks are unchanged. |
| 50026 | Scarlett | `scarlett-nonself-625` | `502625/5026250→502625`: drops a buff if the selected recipient is the caster. Does not change the original weights, redraw targets, or implement adjacent-slot priority. |
| 50026 | Scarlett | `scarlett-nonself-635` | `502615/5026150→502635` applies the same non-self restriction to a distinct branch. The separate `502615` self-damage-reduction marker is unchanged. |
| 50026 | Scarlett | `scarlett-shield-window` | The existing shield from `502615/5026150→502600` lasts 9000 ms. The shield amount, targets, both damage-reduction markers, and other shields are unchanged. |
| 50027 | Sarah | `sarah-aircraft-only` | `502715/5027150→502715`: retains only selected regular Aircraft allies, without redrawing. The `5027151` enemy-damage branch is unchanged. |
| 50027 | Sarah | `sarah-aircraft-window` | The same applied Aircraft ally buff lasts 10000 ms. Existing simulated cast timing, values, and grant conditions are unchanged. |

## 33 Table-Derived Basic Attack Estimates

Estimates are separate from targeted corrections. Each row represents a skill group. An estimate requires an observed template from the same hero and group and matching conditions such as the active skill, weapon branch, and interval. The older reports did not cover these 33 exact variants, and the estimates do not replace that evidence.

| Hero ID | Hero | Skill group | Newly scheduled skills (inclusive) | Template | Hero coverage category |
|---:|---|---:|---|---:|---|
| 50010 | Stetmann | 501000 | 501000–501004 | 501005 | Table-derived only; 5 |
| 50013 | McGregor | 501300 | 501300–501303 | 501304 | Targeted correction + table-derived; 4 |
| 50020 | Morrison | 502000 | 502000–502004 | 502005 | Table-derived only; 5 |
| 50021 | Lucius | 502100 | 502100–502103 | 502104 | Targeted correction + table-derived; 4 |
| 50022 | Adam | 502200 | 502200–502204 | 502205 | Targeted correction + table-derived; 5 |
| 50022 | Adam | 502240 | 502240–502244 | 502245 | Same-group estimate for exclusive-weapon levels 1–30; 5 |
| 50027 | Sarah | 502700 | 502700–502704 | 502705 | Targeted correction + table-derived; 5 |

### Later local update: Gold Scarlett Inferno Strike

The 33 variants above belong to the historical release audit, not the current
local total. Local V4.1 Alpha commit `6046271` adds five Inferno Strike basic
attacks (`502600–502604`), bringing this basic-attack estimate set to **38 variants
across 8 families**. The addition uses the existing five-star donor `502605`,
requires a legal Gold Scarlett base carry at slot 1 and explicit EW0, and is
not report-confirmed. See [the scoped finding](FINDINGS-SCARLETT-INFERNO-STRIKE.md).
This later local update does not revise the historical released counts.

The following inherited-only table describes the original audit, not the
current local branch.

## Five Heroes That Only Inherit V4 Behavior

| Hero ID | Hero |
|---:|---|
| 50006 | Murphy |
| 50015 | Swift |
| 50016 | Tesla |
| 50018 | Schuyler |
| 50019 | Carlie |

These heroes' own skills still use the inherited V4 paths. Other heroes' active Alpha rules in the same fight can still affect them. Open research, offline helpers, and known events that can be replayed do not establish prediction support. This review excludes Mason 50023, Violet 50025, Venom 50028, same-name purple configurations, and hidden candidates.

## Release Changes and Maintenance

The `1386353` baseline added Adam's teamwide defense duration rule relative to `4fbbf3a`. The Marshall and Lucius rules listed above are later additions. The same 10 heroes have targeted corrections, and overall coverage remains 12/17. See the [focused Adam validation](V41-ADAM-TEAM-DEFENSE-WINDOW.md) for the evidence behind that change.

Recent review evidence does not increment the release counts. Adam base Spike Armor
(`502220–502225`) and Sarah Super Sensing (`502730–502735`) verify the use of
supplied opening stats in both engines, without a new cast, an extra stat grant,
or proof of new position or cooldown behavior. Schuyler Antimatter Armor
(`501820–501825`) similarly verifies use of supplied opening attack and does not
implement the separate exclusive-weapon Disruption marker. Sarah Falcon Strike's verified
PvP exclusion is likewise not an active mechanic. The [frozen skill plan](V41-ALPHA17-ALL-SKILLS-PLAN.md)
keeps those findings separate from its `released-scope` entries. The counts
describe scoped changes, not percentages of completed heroes or skills.

For the next update, pin the deployed commit first, then check which rules are reachable in `src/sim41.js` (lineup compilation) and `src/sim41-core.js` (runtime). Code found only in files, tests, or notes does not count as released. Keep each rule's exact skill, eligibility conditions, and unchanged branches. Run the following check from the repository root to verify the three categories; it does not read battle reports. See the [Alpha overview](V41-ALPHA.md) for the broader research scope.

```bash
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { heroSkills } from './src/dict/heroskills.js'
import { v41BasicStarCandidates } from './src/sim41-basic-star-rules.js'
const doc=readFileSync('docs/V41-ALPHA-COVERAGE.md','utf8')
const rows=heading=>doc.split('## '+heading)[1].split('\n## ')[0].split('\n')
  .filter(s=>/^\| \d{5} \|/.test(s)).map(s=>s.split('|').slice(1,-1).map(x=>x.trim()))
const special=rows('Released Targeted Corrections'), table=rows('33 Table-Derived Basic Attack Estimates'), inherited=rows('Five Heroes That Only Inherit V4 Behavior')
assert.ok(special.every(r=>r.length===4)&&table.every(r=>r.length===6)&&inherited.every(r=>r.length===2))
const exact=table.flatMap(([hero,,group,range,peer])=>{
  const [lo,hi]=range.split('–').map(Number)
  return Array.from({length:hi-lo+1},(_,i)=>[+hero,+group,lo+i,+peer].join(':'))
}).sort()
const candidates=v41BasicStarCandidates()
const tuple=x=>[x.heroId,x.groupId,x.skillId,x.donorSkillId].join(':')
const isLaterScarlett=x=>x.heroId===50026&&x.groupId===502600
assert.deepEqual(exact,candidates.filter(x=>!isLaterScarlett(x)).map(tuple).sort())
assert.deepEqual(candidates.filter(isLaterScarlett).map(tuple).sort(),
  [502600,502601,502602,502603,502604].map(skill=>[50026,502600,skill,502605].join(':')))
assert.equal(candidates.length,38)
const expected=[50006,50007,50008,50009,50010,50013,50014,50015,50016,50017,50018,50019,50020,50021,50022,50026,50027]
const newer=new Set([...special,...table].map(([hero])=>+hero))
const old=inherited.map(([hero])=>+hero)
assert.deepEqual([...newer,...old].sort((a,b)=>a-b),expected)
const groups=new Set(special.map(([, ,key])=>key.replace(/^\x60scarlett-nonself-\d+\x60$/,'scarlett-nonself')))
assert.deepEqual([groups.size,special.length,new Set(special.map(([hero])=>hero)).size,table.length,exact.length,newer.size,old.length,
  expected.reduce((sum,id)=>sum+heroSkills[id].skills.length,0)],[16,17,10,7,33,12,5,718])
JS
```
