import { removesOf, REMOVABLE_BUFF_IDS } from './skillremoves.js'

// The hand-written gate for buff removal (dispel).
//
// src/dict/skillremoves.js is generated evidence: it says which buff ids each wire effect row was
// seen removing in the corpus. This module is the switch: it lists the clauses that are actually
// enabled. The engine acts only on an id that is declared here AND present in the evidence for
// the same relation, so a clause whose evidence disappears stops working instead of guessing.
//
// Increment one enabled exactly one clause: DVA's 501755 consuming one 501740 and one 501741 from
// itself per cast. Increment two (2026-12-31) widens the gate to the whole `enableCandidates` list
// of the independent replay: its 61 (skill, buff, side) entries on 51 casting skills, one declared
// id each. The engine switch `dispelInstances` is on by default and only an explicit `false`
// turns it off, so a caller that passes nothing performs the declared removals; the switch
// `dispelObservation` stays off unless it is asked for.
//
// Source of every clause below: the `enableCandidates` section of `node scripts/removal-replay.mjs`
// run over the frozen 147-report corpus, as committed on main at aaeecc3, read on 2026-12-31.
// `source` names it per clause. `evidence` is the replay's own entry, one line per entry: `id`,
// `side` and `purpose` as the replay prints them, `level` (strong = 10 rows or more across 3
// reports or more; moderate = 3 rows or more), `rows`, `reports`, `singleSideEvidence` and
// `casterSides` ([rows cast by report side 0, rows cast by report side 1]).
//
// What is declared: exactly the replay's 61 entries, each for the side its entry names (`self` to
// `self`, `ally` to `own`):
//  - own-side purification: 501820 / 501821 / 501921 removed from the caster (`self`) or from
//    another unit of the caster's side (`own`);
//  - DVA's own stack consumption: 501740 / 501741 removed from the caster.
// What is not declared:
//  - The other own-side relation of a pair. The replay lists one entry per (skill, buff), with
//    `side` the majority relation, and its cross-tab has rows on the other own-side relation for
//    32 of the 61 pairs (500645 / 501921: 8 ally rows and 2 self rows, for one). Those rows are
//    not declared: the whitelist entry names one side.
//  - `singleSideEvidence` entries (25 of the 61) are declared like the rest, and flagged: every row
//    was cast by one report side only. The relation is relative to the caster, so this is not
//    "one team's ability"; it says the corpus never showed the other side fielding that skill.
//  - The enemy side (500640 / 500641 removed from a unit of the other side, the replay's
//    `assumptionOnly` zone, 48 pairs) is NOT declared. ASSUMPTION: those rows would be a dispel of
//    the target's charge by the casting skill. The alternative reading is that the charge is
//    consumed by the hit itself (1,721 of 1,721 corpus rows coincide with a same-millisecond, same
//    attacker to same target hit carrying defense=true), which would make it a trigger of Murphy's
//    type-20 charge and not a property of the 87 skills. Increment one declared DVA's enemy half
//    as inert; it is withdrawn here, so that no pair of the ASSUMPTION zone is declared at all.
//  - `insufficientEvidence` (41 pairs, 1-2 rows) and the blacklist (724045 removing 501820 from
//    the other side, 1 row, cause unknown) are NOT declared.
//
// ASSUMPTION (ally sweep): an `own` id is taken from every other living unit of the caster's side
// that carries it. The replay counts the relation, not which ally was chosen. The audit in
// scripts/dispel-own-target-audit.mjs measures the difference on the same corpus, with the expiry
// encodings applied: of the 2,567 own-side casts, 387 had two or more hero carriers, 242 of those
// cleansed every hero carrier and 145 left at least one. A full sweep therefore matches the wire
// on 2,422 of the 2,567 casts (2,567 - 145) and would over-clear on 117, the casts that left a
// carrier still live. The 145 are 28 false residue (every instance of the left carrier had
// already expired), 93 casts that cleansed the caster and nothing else (36 declared self, 57
// declared ally) and 24 partial purifications; 3 further casts had exactly one hero carrier and
// left it, and belong to neither count. An earlier reading of the same audit said 2,419 and 148:
// it counted those 3 and applied no expiry. The split is skill-specific: 500655:501821 cleared
// every live hero carrier on 43 of 43 casts, 501765:501821 on 2 of 30 and 501562:501821 on 1 of
// 9. What a cast takes from each carrier is settled: one layer per carrier on every cast (641 of
// 641 purify casts and 1,930 of 1,930 DVA casts), and the removal row names the newest live layer
// on 3,090 of 3,090 rows. The wire's `buffDuration` has three encodings and must be read per buff
// id; 501921 and Murphy's charges carry a value that says nothing about expiry. A per-skill target
// rule would need a change in src/sim41-core.js, which this increment does not touch.

// Where the clauses come from, repeated by every clause's `source`.
export const REMOVAL_CLAUSE_SOURCE = 'scripts/removal-replay.mjs enableCandidates @ aaeecc3, 2026-12-31'

// Relations, as the corpus shows them: `self` is the caster, `own` is another unit of the
// caster's side, `enemy` is a unit of the other side.
export const REMOVAL_CLAUSES = [
  {
    effectId: 5006450,
    skillId: 500645,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":10,"reports":2,"singleSideEvidence":true,"casterSides":[10,0]}
    ]
  },
  {
    effectId: 5006550,
    skillId: 500655,
    enabled: true,
    self: [],
    own: [501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501821,"side":"ally","purpose":"own-purify","level":"strong","rows":101,"reports":26,"singleSideEvidence":false,"casterSides":[42,59]}
    ]
  },
  {
    effectId: 5006600,
    skillId: 500660,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"strong","rows":12,"reports":9,"singleSideEvidence":false,"casterSides":[1,11]}
    ]
  },
  {
    effectId: 5006620,
    skillId: 500662,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"moderate","rows":6,"reports":3,"singleSideEvidence":false,"casterSides":[3,3]}
    ]
  },
  {
    effectId: 5007100,
    skillId: 500755,
    enabled: true,
    self: [],
    own: [501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    note: "The 13 rows of 501821 are split over two exclusive-weapon effect rows: 5007150 (9 ally rows) and 5007100 (1 ally row and 3 self rows). The entry side is ally; the clause names 5007100, and the accessor merges both rows for this skill.",
    evidence: [
      {"id":501821,"side":"ally","purpose":"own-purify","level":"strong","rows":13,"reports":5,"singleSideEvidence":false,"casterSides":[1,12]}
    ]
  },
  {
    effectId: 5008450,
    skillId: 500845,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":10,"reports":2,"singleSideEvidence":false,"casterSides":[5,5]}
    ]
  },
  {
    effectId: 5008550,
    skillId: 500855,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"strong","rows":36,"reports":21,"singleSideEvidence":false,"casterSides":[19,17]}
    ]
  },
  {
    effectId: 5009450,
    skillId: 500945,
    enabled: true,
    self: [501820],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"self","purpose":"own-purify","level":"strong","rows":21,"reports":14,"singleSideEvidence":false,"casterSides":[6,15]},
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":9,"reports":2,"singleSideEvidence":false,"casterSides":[5,4]}
    ]
  },
  {
    effectId: 5009550,
    skillId: 500955,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"strong","rows":16,"reports":3,"singleSideEvidence":true,"casterSides":[16,0]}
    ]
  },
  {
    effectId: 5010050,
    skillId: 501005,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":5,"reports":1,"singleSideEvidence":true,"casterSides":[5,0]}
    ]
  },
  {
    effectId: 5013750,
    skillId: 501375,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":6,"reports":1,"singleSideEvidence":true,"casterSides":[6,0]}
    ]
  },
  {
    effectId: 5014150,
    skillId: 501415,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":6,"reports":1,"singleSideEvidence":true,"casterSides":[6,0]}
    ]
  },
  {
    effectId: 5015450,
    skillId: 501545,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"strong","rows":31,"reports":6,"singleSideEvidence":false,"casterSides":[10,21]}
    ]
  },
  {
    effectId: 5015620,
    skillId: 501562,
    enabled: true,
    self: [501821],
    own: [],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501821,"side":"self","purpose":"own-purify","level":"moderate","rows":9,"reports":7,"singleSideEvidence":false,"casterSides":[1,8]}
    ]
  },
  {
    effectId: 5016450,
    skillId: 501645,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":12,"reports":2,"singleSideEvidence":true,"casterSides":[12,0]}
    ]
  },
  {
    effectId: 5017550,
    skillId: 501755,
    enabled: true,
    self: [501740, 501741],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    note: "DVA 501755. The self half: the wire shows one 501740 and one 501741 removed from the caster on 965 of 1,021 casts, always together (docs/V41-REMOVAL-CENSUS.md). The 501921 cleanse is declared for `own`, the side the replay entry names (ally, 15 rows). The enemy half (500640/500641, 59 and 30 rows) is NOT declared: see the ASSUMPTION note above.",
    evidence: [
      {"id":501740,"side":"self","purpose":"dva-consume","level":"strong","rows":965,"reports":87,"singleSideEvidence":false,"casterSides":[534,431]},
      {"id":501741,"side":"self","purpose":"dva-consume","level":"strong","rows":965,"reports":87,"singleSideEvidence":false,"casterSides":[534,431]},
      {"id":501921,"side":"ally","purpose":"own-purify","level":"strong","rows":15,"reports":3,"singleSideEvidence":true,"casterSides":[0,15]}
    ]
  },
  {
    effectId: 5017650,
    skillId: 501765,
    enabled: true,
    self: [501820, 501821],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"self","purpose":"own-purify","level":"moderate","rows":3,"reports":3,"singleSideEvidence":false,"casterSides":[2,1]},
      {"id":501821,"side":"self","purpose":"own-purify","level":"strong","rows":30,"reports":12,"singleSideEvidence":false,"casterSides":[18,12]},
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":6,"reports":1,"singleSideEvidence":true,"casterSides":[6,0]}
    ]
  },
  {
    effectId: 5018450,
    skillId: 501845,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"strong","rows":14,"reports":3,"singleSideEvidence":false,"casterSides":[5,9]}
    ]
  },
  {
    effectId: 5018550,
    skillId: 501855,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":5,"reports":1,"singleSideEvidence":true,"casterSides":[5,0]}
    ]
  },
  {
    effectId: 5019050,
    skillId: 501905,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":5,"reports":1,"singleSideEvidence":true,"casterSides":[0,5]}
    ]
  },
  {
    effectId: 5020050,
    skillId: 502005,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":11,"reports":2,"singleSideEvidence":true,"casterSides":[11,0]}
    ]
  },
  {
    effectId: 5020150,
    skillId: 502015,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":10,"reports":2,"singleSideEvidence":false,"casterSides":[5,5]}
    ]
  },
  {
    effectId: 5021450,
    skillId: 502145,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":11,"reports":2,"singleSideEvidence":true,"casterSides":[11,0]}
    ]
  },
  {
    effectId: 5021550,
    skillId: 502155,
    enabled: true,
    self: [],
    own: [501820, 501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"strong","rows":10,"reports":8,"singleSideEvidence":false,"casterSides":[6,4]},
      {"id":501821,"side":"ally","purpose":"own-purify","level":"strong","rows":322,"reports":43,"singleSideEvidence":false,"casterSides":[137,185]}
    ]
  },
  {
    effectId: 5021650,
    skillId: 502165,
    enabled: true,
    self: [501820],
    own: [501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"self","purpose":"own-purify","level":"moderate","rows":3,"reports":3,"singleSideEvidence":false,"casterSides":[2,1]},
      {"id":501821,"side":"ally","purpose":"own-purify","level":"strong","rows":33,"reports":8,"singleSideEvidence":false,"casterSides":[27,6]}
    ]
  },
  {
    effectId: 5021452,
    skillId: 502190,
    enabled: true,
    self: [501820],
    own: [],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    note: "The 5 rows of 501820 are logged under the exclusive-weapon effect row 5021452; 502190 x 10 has no removal row of its own.",
    evidence: [
      {"id":501820,"side":"self","purpose":"own-purify","level":"moderate","rows":5,"reports":2,"singleSideEvidence":false,"casterSides":[4,1]}
    ]
  },
  {
    effectId: 5022450,
    skillId: 502245,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":6,"reports":1,"singleSideEvidence":true,"casterSides":[6,0]}
    ]
  },
  {
    effectId: 5022550,
    skillId: 502255,
    enabled: true,
    self: [],
    own: [501820, 501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"moderate","rows":8,"reports":6,"singleSideEvidence":true,"casterSides":[0,8]},
      {"id":501821,"side":"ally","purpose":"own-purify","level":"strong","rows":103,"reports":29,"singleSideEvidence":false,"casterSides":[30,73]}
    ]
  },
  {
    effectId: 5026050,
    skillId: 502605,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"strong","rows":21,"reports":4,"singleSideEvidence":true,"casterSides":[0,21]}
    ]
  },
  {
    effectId: 5026150,
    skillId: 502615,
    enabled: true,
    self: [],
    own: [501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501821,"side":"ally","purpose":"own-purify","level":"strong","rows":10,"reports":7,"singleSideEvidence":false,"casterSides":[1,9]}
    ]
  },
  {
    effectId: 5027050,
    skillId: 502705,
    enabled: true,
    self: [],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":12,"reports":2,"singleSideEvidence":true,"casterSides":[12,0]}
    ]
  },
  {
    effectId: 5027150,
    skillId: 502715,
    enabled: true,
    self: [501821],
    own: [],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501821,"side":"self","purpose":"own-purify","level":"strong","rows":24,"reports":8,"singleSideEvidence":false,"casterSides":[15,9]}
    ]
  },
  {
    effectId: 7141260,
    skillId: 714126,
    enabled: true,
    self: [],
    own: [501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501821,"side":"ally","purpose":"own-purify","level":"moderate","rows":5,"reports":2,"singleSideEvidence":true,"casterSides":[0,5]}
    ]
  },
  {
    effectId: 7141290,
    skillId: 714129,
    enabled: true,
    self: [],
    own: [501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501821,"side":"ally","purpose":"own-purify","level":"moderate","rows":5,"reports":2,"singleSideEvidence":false,"casterSides":[3,2]}
    ]
  },
  {
    effectId: 7141440,
    skillId: 714144,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"moderate","rows":3,"reports":3,"singleSideEvidence":false,"casterSides":[2,1]}
    ]
  },
  {
    effectId: 7141470,
    skillId: 714147,
    enabled: true,
    self: [],
    own: [501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501821,"side":"ally","purpose":"own-purify","level":"moderate","rows":3,"reports":1,"singleSideEvidence":true,"casterSides":[0,3]}
    ]
  },
  {
    effectId: 7141640,
    skillId: 714164,
    enabled: true,
    self: [],
    own: [501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501821,"side":"ally","purpose":"own-purify","level":"moderate","rows":3,"reports":1,"singleSideEvidence":true,"casterSides":[0,3]}
    ]
  },
  {
    effectId: 7141660,
    skillId: 714166,
    enabled: true,
    self: [],
    own: [501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501821,"side":"ally","purpose":"own-purify","level":"moderate","rows":6,"reports":2,"singleSideEvidence":false,"casterSides":[3,3]}
    ]
  },
  {
    effectId: 7440240,
    skillId: 744024,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"moderate","rows":5,"reports":2,"singleSideEvidence":false,"casterSides":[2,3]}
    ]
  },
  {
    effectId: 7440260,
    skillId: 744026,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"strong","rows":23,"reports":12,"singleSideEvidence":false,"casterSides":[7,16]}
    ]
  },
  {
    effectId: 7440440,
    skillId: 744044,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"strong","rows":10,"reports":6,"singleSideEvidence":false,"casterSides":[2,8]}
    ]
  },
  {
    effectId: 7440450,
    skillId: 744045,
    enabled: true,
    self: [],
    own: [501820, 501821],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"strong","rows":21,"reports":9,"singleSideEvidence":false,"casterSides":[10,11]},
      {"id":501821,"side":"ally","purpose":"own-purify","level":"moderate","rows":5,"reports":4,"singleSideEvidence":false,"casterSides":[2,3]}
    ]
  },
  {
    effectId: 7440460,
    skillId: 744046,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"moderate","rows":3,"reports":2,"singleSideEvidence":true,"casterSides":[3,0]}
    ]
  },
  {
    effectId: 7440470,
    skillId: 744047,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"moderate","rows":4,"reports":1,"singleSideEvidence":true,"casterSides":[0,4]}
    ]
  },
  {
    effectId: 7440640,
    skillId: 744064,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"moderate","rows":3,"reports":3,"singleSideEvidence":false,"casterSides":[1,2]}
    ]
  },
  {
    effectId: 7440650,
    skillId: 744065,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"moderate","rows":3,"reports":2,"singleSideEvidence":true,"casterSides":[3,0]}
    ]
  },
  {
    effectId: 7440660,
    skillId: 744066,
    enabled: true,
    self: [],
    own: [501820],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"ally","purpose":"own-purify","level":"moderate","rows":3,"reports":2,"singleSideEvidence":false,"casterSides":[2,1]}
    ]
  },
  {
    effectId: 8000040,
    skillId: 800004,
    enabled: true,
    self: [501820],
    own: [],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"self","purpose":"own-purify","level":"strong","rows":17,"reports":12,"singleSideEvidence":false,"casterSides":[9,8]}
    ]
  },
  {
    effectId: 8000050,
    skillId: 800005,
    enabled: true,
    self: [501820],
    own: [501921],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"self","purpose":"own-purify","level":"moderate","rows":5,"reports":4,"singleSideEvidence":false,"casterSides":[1,4]},
      {"id":501921,"side":"ally","purpose":"own-purify","level":"moderate","rows":6,"reports":1,"singleSideEvidence":true,"casterSides":[0,6]}
    ]
  },
  {
    effectId: 8000060,
    skillId: 800006,
    enabled: true,
    self: [501820],
    own: [],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"self","purpose":"own-purify","level":"moderate","rows":4,"reports":3,"singleSideEvidence":true,"casterSides":[4,0]}
    ]
  },
  {
    effectId: 8000240,
    skillId: 800024,
    enabled: true,
    self: [501820],
    own: [],
    enemy: [],
    source: REMOVAL_CLAUSE_SOURCE,
    evidence: [
      {"id":501820,"side":"self","purpose":"own-purify","level":"moderate","rows":7,"reports":5,"singleSideEvidence":true,"casterSides":[7,0]}
    ]
  }
]

// Buff ids whose carried entry may hold an instance list, and whose live instances are summed
// (additive) by the engine's live-effects reader. An id outside this set keeps the stock entry
// shape and the stock reader, whatever it carries.
export const REMOVAL_STACKING_IDS = new Set([501740, 501741])

// Grants that hand out instances under `dispelInstances`. `count` is the compiled buff's own
// count (501745 compiles 501740 with count 10); `cap` is the live ceiling.
// ASSUMPTION (cap): 10 live instances per id, from lw_buff max_level 10 on 501740/501741 and the
// corpus maximum of 10 live instances; a grant at the cap adds nothing (the alternative reading
// is a refresh). ASSUMPTION (pair): 501741 is granted and removed together with 501740, as the
// wire shows; 501741 has no effect the engine reads, so its instances carry an empty effect map.
export const REMOVAL_INSTANCE_GRANTS = [
  { skillId: 501745, ids: [501740, 501741], cap: 10 }
]

const clauseCache = new Map()

// The enabled clause for a casting skill, or null. Fails closed: the clause is returned only when
// the generated evidence has the clause's effect row, the effect row belongs to that skill, and
// every declared id is in the evidence for the same relation.
export function declaredRemovalClauseOf (skillId) {
  if (!Number.isSafeInteger(skillId)) return null
  if (clauseCache.has(skillId)) return clauseCache.get(skillId)
  const clause = REMOVAL_CLAUSES.find(c => c.enabled && c.skillId === skillId) ?? null
  let out = null
  if (clause) {
    const evidence = removesOf(skillId)
    const relationOk = relation => clause[relation].every(id => REMOVABLE_BUFF_IDS.has(id) && evidence?.[relation].includes(id))
    if (evidence && evidence.effectIds.includes(clause.effectId) && relationOk('self') && relationOk('own') && relationOk('enemy')) {
      out = Object.freeze({
        effectId: clause.effectId,
        skillId: clause.skillId,
        self: Object.freeze([...clause.self]),
        own: Object.freeze([...clause.own]),
        enemy: Object.freeze([...clause.enemy])
      })
    }
  }
  clauseCache.set(skillId, out)
  return out
}

const grantCache = new Map()

// The instance grant a casting skill makes, or null.
export function removalInstanceGrantOf (skillId) {
  if (!Number.isSafeInteger(skillId)) return null
  if (grantCache.has(skillId)) return grantCache.get(skillId)
  const grant = REMOVAL_INSTANCE_GRANTS.find(g => g.skillId === skillId) ?? null
  const out = grant && grant.ids.every(id => REMOVAL_STACKING_IDS.has(id)) ? grant : null
  grantCache.set(skillId, out)
  return out
}
