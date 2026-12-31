// Adam base Counter Defense, zero- to four-star (502210-502214): a V4.1-only
// table projection under the 2026-12-29 fixed-formula ruling. Wired on
// 2026-12-30: src/sim41.js calls the projection inside its single
// `if (!isDemo && useBuffs)` block and src/sim41-core.js is the only reader of
// the counterMarkers field. The module exports the projection, its gate, its
// receipt validator, its trilingual notes and the counter-arm scope helper,
// which is a superset for the gate and the notes and is never the engine's
// responder set.
//
//   Two markers per cast, clause for clause, mirroring the authoritative PvP
//   effect rows (lw_hero_skill_effect_pvp, archive 1.0.328):
//     0-3*  pvp_buff_ID "50221x|50222x", pvp_pos_condition "1|1",
//           pvp_pos_num "1|1", pvp_troop_condition "0|2", target_type {4,4}
//       clause 1: the type-8 Counter Defense STATE marker 50221x on the caster
//       clause 2: the Spike Armor marker 50222x on the caster, troop filter 2
//     4*    pvp_buff_ID "502234|502224|502214|502224",
//           pvp_pos_condition "7|7|1|1", pvp_pos_num "3|3|1|1",
//           pvp_troop_condition "0|2|0|0", target_type {4,4,4,4}
//       clause 1: the separate type-8 ally state marker 502234, front row, 3
//       clause 2: Spike Armor 502224, front row, 3, troop filter 2
//       clause 3: the state marker 502214 on the caster
//       clause 4: Spike Armor 502224 on the caster, no troop filter
//   The compact bf/pn of 502214 ("502214|502224|502214|502224", "2|2|1|1") is
//   STALE and is pinned as stale; the fitted five-star buff-id set
//   {502215, 502225, 502235} adjudicates in favour of the PvP row.
//   "0|2" on the lower tiers is the TROOP condition, not a position code.
//
//   Where each marker sits in the compiled row. The donor's compiled shape
//   (loadoutOf of the fitted top 502215) keeps one buff per marker that changes
//   something the engine reads and drops the two type-8 markers, which carry no
//   effect at all (src/sim4.js header). This projection mirrors that policy:
//     buffs          the Spike Armor clauses, each a compiled buff writing
//                    76050 "Reduce Damage Taken"
//     counterMarkers the Counter Defense state clauses in the same compiled
//                    buff shape with an EMPTY effects map. They are deliberately
//                    NOT in buffs: the stock recipient loop draws one random
//                    number per recipient (src/sim41-core.js:445-451) and a
//                    marker that changes nothing would only shift every later
//                    hit. The counter design study (A16) keeps the state in
//                    module-owned per-run state for the same reason.
//   The counter hit itself is not modelled here. The engine mechanism in
//   src/sim41-core.js reads counterMarkers and nothing else arms a counter: a
//   unit is a responder exactly when it carries one of this family's type-8
//   markers. The field name and its shape are exported
//   (ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD,
//   adamCounterDefenseLowStarCounterMarkers,
//   adamCounterDefenseLowStarCounterMarkersOf): each entry is a compiled buff
//   {id, every, count, onEnemy, slots, selfWeight, effects} whose effects Map
//   is empty.
//
//   Duration (ASSUMPTION). dp[0] is [seconds, 0.06]: the marker duration in
//   seconds plus 60 ms per carried skill level, equal to lw_buff buff_time of
//   50221x, 50222x and 502234 with zero residual. Alternative readings: the
//   fitted five-star observed medians (7600 / 8800 / 8800 ms) and the
//   description's constant 5 seconds.
//
//   Spike Armor value (ASSUMPTION). The passive row 50222x carries
//   pp[0] = [76050, base, 0.001]; the projected amount is base + 0.001 per
//   carried TACTIC level (0.11 = 0.10 + 0.001 x 10 at the fitted top).
//   Alternative reading: the carried passive's own level. The description's
//   "effects doubled for missile vehicle heroes in Counter Defense state" has
//   no source field, so no doubling is applied to any amount.
//
//   Recipients (DERIVED). Position code 1 = the caster, code 7 = the front row
//   of the target side (regular slots 1 and 2 plus that side's Gorilla),
//   pos_num caps recipients under codes 1/7/9/10, and the side comes from
//   target_type 4 (ally). No code meaning is verified: the decompiled client
//   has no reader of these fields. The compiled slot map addresses regular
//   hero slots only, so the Gorilla is never a projected Spike Armor
//   recipient while the source width 3 stays in count; the counter-arm scope
//   helper does return the Gorilla and any summon (see below). The 4*
//   front-row Spike Armor clause carries troop filter 2 (missile), which the
//   compiled shape cannot express, so the gate abstains when a front-row hero
//   of the caster's side is not a missile unit, and it applies the same rule
//   to the Gorilla and any summon on that side. That guard is an ADDITION
//   beyond the listed guard set, with its own
//   named reason (unverified-adam-counter-defense-low-star-front-row-filter):
//   it filters the front-row Spike Armor clause's troop condition 2 (missile),
//   which comes from pvp_troop_condition "0|2|0|0" on the authoritative PvP row
//   5022140 (the compact row's tc "0|2|0|0").
//
//   Clock. The source row's own 10000 ms first cast and 10000 ms repeat
//   (iv = cd = 10000, pre_cd = attack_interval = 10000) are authoritative; the
//   fitted top donor's 9090 ms first cast is the alternative reading and is
//   pinned, not adopted.
//
//   Weapon rule. docs/GOLD17-EW-CARRY-CENSUS.md:27 replaces 502210 with 502250
//   at exclusive weapon 10, so a carried base row is admitted at weapon 0-9
//   only and the projection abstains at weapon 10+ or on any 502250 / 502270
//   carry. The census columns are EW1 | EW10 | EW20 | EW30 and row 27 puts the
//   replacement in the EW10 column. The counter design study's "weapon 0" was
//   an error and was corrected to this rule on 2026-12-30.
//
//   Collider gate. 76050 is written by several families (Adam, Marshall,
//   McGregor, Scarlett, Swift - the fitted writers are 500825, 501362, 501562,
//   502215, 502255 and 502615) and the engine merges the buffs ONE UNIT carries
//   into one map per unit keyed by effect id (src/sim41-core.js:221-236,
//   src/sim4.js:496-504), so two 76050 writers on the same unit do not
//   multiply and the one read last in the buff list of that unit wins. The gate
//   therefore abstains when an already compiled 76050 writer can reach a unit
//   this projection can reach.
//
//   Owner's rulings (2026-12-30), recorded as rulings and not as facts: the
//   counter responders are the two front-row heroes before exclusive weapon 10
//   and the whole team at 10+; the counter targets the attacker whose hit
//   triggered it; "up to once per second" is a one-second window from the
//   moment of the hit; 76050 is a state added after battle starts, so a unit
//   may be assumed to enter battle with no active dynamic 76050 marker.
//   Counter responders, source against ruling. lw_buff types 50221x (every
//   tier), 502234 (4*) and 502235 (5*) as type 8: the counter-state marker is
//   type 8 at every tier. The PvP rows put 50221x on the caster only at 0-3*,
//   and add a second type-8 clause on the front row (capped at 3) at 4* and
//   5*. The source rows take precedence for the 0-3* tiers, so the scope
//   helper returns the caster alone there; the divergence from the ruling is
//   an ASSUMPTION that would change if game-side says otherwise.
//   EVIDENCE (coordinator, 2026-12-30, 147-report corpus), not a ruling: the
//   Gorilla casts attackBack hits in the real game (631 in the per-hero counter
//   list) and at 5* the wire shows the type-8 marker landing on a summon
//   (Adam#8 -> #6 #7 #14(1000000) buff 502235). The scope helper therefore
//   returns the Gorilla and any summon on the caster's side as front-row
//   candidates, each with its unit kind and a hasNormalAttack flag.
//   Skill-table estimate, not report-confirmed.
import {heroSkills} from './dict/heroskills.js'
import {heroes} from './dict/heroes.js'
import {effects} from './dict/effects.js'
import {skillName} from './dict/skillnames.js'
import {skillOf,durationFamilyFits,durationFamilyHas,durationFamilyHolds} from './skillmodel.js'
import {skillLevels} from './dict/skilllevels.js'
import {castIntervalOf} from './castinterval.js'
import {heroArmy} from './lookup.js'
import {loadoutOf,GORILLA_SLOT} from './sim4.js'
import {TAKEN_EFFECTS} from './buffmodel.js'
import {own,lowStarActorOK,lowStarCarryRows,lowStarParentRow} from './sim41-low-star-guards.js'

const HERO=50022,KIND='adam-counter-defense-low-star-tactic',BASIS='table-projected-adam-counter-defense'
const STAR_GROUP=502210,FIVE=502215,DONOR=502215,STAT=76050
const SPIKE_GROUP=502220,SENSING_GROUP=502230,ALLY_STATE_MARKER=502234
const PARENT_SLOT=2,CLOCK_MS=10000,MAX_WEAPON=30,WEAPON_REPLACED_FROM=10
const DURATION_PER_LEVEL_MS=60,SPIKE_PER_LEVEL=0.001,COUNTER_WINDOW_MS=1000
// The engine's own target rule and window (src/sim41-core.js). The source
// tuple above IS scheduled: its first element multiplies every counter hit in
// src/sim41-core.js, and its second element, the RULING's 1000 ms window, is
// not applied as a cooldown gate. The counter's own trailing target window is
// 1500 ms and is a target-selection window, not a rate limit.
const COUNTER_TARGET_WINDOW_MS=1500,COUNTER_TARGET_RULE='earliest-attacker-in-window-then-own-last-target-then-any-attacker' 
// The fitted top donor this projection was reviewed against. Its first cast
// offset and marker lifetimes are pinned so a refit abstains; none of them is
// adopted as a projected value.
const DONOR_LEVEL=30,DONOR_FIRST_MS=9090,DONOR_SPIKE_AMOUNT=0.11
// The fitted donor rows are the 7000 + 60 x level family. The state and ally-state rows have
// the level-30 lifetime 8800 ms as their median; the Spike Armor row's median is 7600 ms, the
// level-10 value its fitted 11% names (0.10 + 0.001 x 10), so that is the level it is pinned at.
const DONOR_SPIKE_LEVEL=Math.round((DONOR_SPIKE_AMOUNT-0.1)/0.001)
const DONOR_SPIKE_DURATION_MS=7000+60*DONOR_SPIKE_LEVEL,DONOR_STATE_DURATION_MS=7000+60*DONOR_LEVEL,
 DONOR_ALLY_STATE_DURATION_MS=7000+60*DONOR_LEVEL
const DONOR_SPIKE_SLOTS=[[1,2],[2,4]]
// The compiled slot weights of a front-row clause: regular hero slots 1 and 2
// with equal weight. The Gorilla is not addressable by the engine's buff pool.
const FRONT_ROW_SLOTS=[[1,1],[2,1]]
const FRONT_ROW_SLOT_LABEL='1:1,2:1'
// The exclusive-weapon families that replace or extend this one (census :27).
const REPLACED_ROWS=[[502250,502250],[502251,502250],[502252,502250],[502253,502250],[502254,502250],
  [502255,502250],[502270,502270]]
const REPLACED_GROUPS=[502250,502270]
// star, raw rank floor, skill-level cap, marker window in seconds, Spike Armor
// base, the compact (stale at 4*/5*) bf/pc/pn/tc/oc strings, the archive
// counter tuple factor. All six rows share at:2, iv:10000, cd:10000, dr:1,
// rg:40, pr:2, dt:5 and dp:[[window,0.06]].
const LOW_STARS={
  502210:{star:0,nr:1,ml:1,window:5,spikeBase:0.025,counterFactor:0.7,bf:'502210|502220',pc:'1|1',pn:'1|1',tc:'0|2',oc:'0|0'},
  502211:{star:1,nr:6,ml:1,window:6,spikeBase:0.04,counterFactor:0.7,bf:'502211|502221',pc:'1|1',pn:'1|1',tc:'0|2',oc:'0|0'},
  502212:{star:2,nr:11,ml:5,window:6,spikeBase:0.055,counterFactor:0.85,bf:'502212|502222',pc:'1|1',pn:'1|1',tc:'0|2',oc:'0|0'},
  502213:{star:3,nr:16,ml:10,window:7,spikeBase:0.07,counterFactor:0.85,bf:'502213|502223',pc:'1|1',pn:'1|1',tc:'0|2',oc:'0|0'},
  502214:{star:4,nr:21,ml:20,window:7,spikeBase:0.085,counterFactor:0.85,bf:'502214|502224|502214|502224',pc:'7|7|1|1',pn:'2|2|1|1',tc:'0|2|0|0',oc:'0|0|0|0'},
}
const TOP={star:5,nr:26,ml:30,window:7,spikeBase:0.1,counterFactor:1,bf:'502215|502225|502214|502224',pc:'7|7|1|1',pn:'2|2|1|1',tc:'0|2|0|0',oc:'0|0|0|0'}
// The authoritative PvP effect rows, archive 1.0.328
// (lw_hero_skill_effect_pvp 5022100-5022150; pvp_other_condition all zero, no
// pvp_buff_condition, actionType 2, cast count 0, no damage, no bullet). The
// repository carries no PvP table, so these are pinned literals.
const PVP={
  502210:{targetType:[4,4],posCondition:'1|1',posNum:'1|1',troopCondition:'0|2',buffIds:[502210,502220]},
  502211:{targetType:[4,4],posCondition:'1|1',posNum:'1|1',troopCondition:'0|2',buffIds:[502211,502221]},
  502212:{targetType:[4,4],posCondition:'1|1',posNum:'1|1',troopCondition:'0|2',buffIds:[502212,502222]},
  502213:{targetType:[4,4],posCondition:'1|1',posNum:'1|1',troopCondition:'0|2',buffIds:[502213,502223]},
  502214:{targetType:[4,4,4,4],posCondition:'7|7|1|1',posNum:'3|3|1|1',troopCondition:'0|2|0|0',buffIds:[502234,502224,502214,502224]},
  502215:{targetType:[4,4,4,4],posCondition:'7|7|1|1',posNum:'3|3|1|1',troopCondition:'0|2|0|0',buffIds:[502235,502225,502215,502225]},
}
const LOW_STAR_IDS=Object.freeze(Object.keys(LOW_STARS).map(Number))
const DURATION_SOURCE='dp[0][0] seconds + 60 ms per carried tactic level (lw_buff buff_time)'
const SPIKE_VALUE_SOURCE='passive row 50222x pp[0] base + 0.001 per carried tactic level'
const SOURCE_NOTE='V4.1 table projection of the Adam base Counter Defense rows 502210-502214, with no opened report required. It is wired: src/sim41.js calls the projection and src/sim41-core.js reads counterMarkers. Two markers per cast, clause for clause from the authoritative PvP effect rows: at 0-3 stars the type-8 Counter Defense state marker 50221x and the Spike Armor marker 50222x, both on the caster (pvp_pos_condition "1|1", pvp_pos_num "1|1", target_type 4); at 4 stars pvp_buff_ID "502234|502224|502214|502224" with pvp_pos_condition "7|7|1|1", pvp_pos_num "3|3|1|1" and pvp_troop_condition "0|2|0|0", so clause 1 is the separate type-8 ally state marker 502234 on the front row (3), clause 2 is Spike Armor 502224 on the front row (3, troop filter 2), clause 3 is the state marker 502214 on the caster and clause 4 is Spike Armor 502224 on the caster. The compact bf/pn of 502214 ("502214|502224|502214|502224", "2|2|1|1") is stale and is pinned as stale; the fitted five-star buff-id set {502215, 502225, 502235} adjudicates in favour of the PvP row. The compact bf of 502215 is stale in clauses 3-4 as well ("502215|502225|502214|502224" where the authoritative row says "502235|502225|502215|502225") and is never read. "0|2" on the lower tiers is the troop condition (0 none, 2 missile), not a position code. DERIVED position readings: code 1 is the caster, code 7 is the front row of the target side (regular slots 1 and 2 plus that side\'s Gorilla), pos_num caps recipients under codes 1/7/9/10 and the side comes from target_type 4 (ally); no code meaning is verified, because the decompiled client has no reader of these fields, and the alternative reading is the compact / lw_hero_skill_B width 2 with the caster\'s own id in clause 1. The compiled row mirrors the donor\'s compiled shape: buffs holds the Spike Armor clauses, each writing 76050 "Reduce Damage Taken", and counterMarkers holds the state clauses in the same shape with an empty effects map, deliberately outside buffs because the stock recipient loop draws one random number per recipient and a marker that changes nothing would only shift every later hit. The counter is armed by src/sim41-core.js, which reads counterMarkers through the exported field name and shape (ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD, adamCounterDefenseLowStarCounterMarkers, adamCounterDefenseLowStarCounterMarkersOf): a unit is a responder exactly when it carries one of this family\'s type-8 markers, and the marker recipients are drawn from the counter\'s own random stream. ASSUMPTION duration: both markers last dp[0][0] seconds plus 60 ms per carried skill level, which is the lw_buff buff_time of 50221x, 50222x and 502234 with zero residual; the alternative readings are the fitted five-star observed medians 7600 / 8800 / 8800 ms and the description\'s constant 5 seconds. ASSUMPTION Spike Armor value, derived from the source rows and not carried as an unknown: the passive row 50222x carries pp[0] = [76050, base, 0.001] with the per-star base 0.025 / 0.04 / 0.055 / 0.07 / 0.085 (0.1 at 5 stars) and the projected amount is base + 0.001 per carried tactic level (0.11 = 0.10 + 0.001 x 10 at the fitted top); the alternative reading is the carried passive\'s own level, and the description\'s doubling for missile vehicle heroes in Counter Defense state has no source field, so no doubling is applied. The source clock 10000 ms first cast and 10000 ms repeat is authoritative; the fitted top donor\'s 9090 ms first cast is the alternative reading and is pinned, not adopted. The source counter tuple is per star, not three states of one tier: \"0.7;1000\" at 0 and 1 stars, \"0.85;1000\" at 2, 3 and 4 stars, \"1;1000\" at 5 stars; its first element is applied - it multiplies every counter hit in src/sim41-core.js - and is uncalibrated, and its second element, the 1000 ms window, is not applied as a cooldown gate. The census (docs/GOLD17-EW-CARRY-CENSUS.md, columns EW1 | EW10 | EW20 | EW30, row 27, EW10 column) replaces 502210 with 502250 at exclusive weapon 10, so a carried base row is admitted at weapon 0-9 only and the responder set is the front two for weapon < 10; the counter design study\'s weapon 0 was an error and was corrected to this rule on 2026-12-30. RULING (owner, 2026-12-30): the counter responders are the two front-row heroes before exclusive weapon 10 and the whole team at 10+. Source rows against ruling: lw_buff types 50221x at every tier and 502234 / 502235 at 4 and 5 stars as type 8, so the counter-state marker is type 8 at every tier; the PvP rows put 50221x on the caster only at 0-3 stars and add a second type-8 clause on the front row (capped at 3) at 4 and 5 stars. The source rows take precedence for the 0-3 star tiers, where the scope helper returns the caster alone; the divergence from the ruling is an ASSUMPTION that would change if game-side says otherwise, and the alternative reading is the ruling applied unchanged at 0-3 stars. Below weapon 10 there is no team-wide scope. EVIDENCE (coordinator, 2026-12-30, 147-report corpus), not a ruling: the Gorilla casts attackBack hits in the real game (631 in the per-hero counter list) and at 5 stars the wire shows the type-8 marker landing on a summon (Adam#8 -> #6(50026) #7(50009) #14(1000000) buff 502235); with the DERIVED code-7 reading the scope helper returns the Gorilla and any summon on the caster\'s side as front-row candidates, each with its unit kind and a hasNormalAttack flag, and a responder with no na === 1 normal-attack row must be skipped with the named reason adam-counter-defense-responder-without-normal-attack or use that unit\'s own attack model, never dropped silently and never crashing the counter. RULING (owner, 2026-12-30): "up to once per second" is a one-second window from the moment of the hit, per responder; the alternative readings are a per-team window or a window counted from the counter. ASSUMPTION, the divergence from that ruling: the engine schedules no window at all (777 of 5,052 trigger-to-counter gaps exceed 1000 ms, 610 of 5,052 rolling per-responder 1000 ms windows hold more than one counter, the smallest same-unit gap is 1 ms, a side reaches 7 counters in one second); the alternative reading is the ruling\'s 1000 ms gate. RULING (owner, 2026-12-30): 76050 is a state added after battle starts, so a unit may be assumed to enter battle with no active dynamic 76050 marker; that inventory cannot be read from a battle report, and the alternative is an opening inventory showing a marker this projection would double-count. The counter-attack mechanism is wired in src/sim41-core.js: a marker carrier that takes damage counters with its own na === 1 normal-attack row, times the per-tier tuple factor, on a dedicated random stream, with no cooldown gate, and with the target chosen as the earliest attacker inside a trailing 1500 ms window, else the responder\'s own last target, else any attacker. The projection abstains when any 502210-group row, including the fitted top 502215, or any 502250 / 502270 row is already compiled, when another compiled skill writes 76050 and can reach a unit on the side of the caster that this projection can reach (the caster, plus the front-row hero slots 1 and 2 at 4 stars), when the targeting shape of that writer cannot be read, when the side of the caster cannot be determined, when more than one actor carries a 502210-group row, or at 4 stars when a front-row hero of the caster\'s side is not a missile unit, because the compiled slot map cannot express troop filter 2. That 4-star front-row filter is an addition beyond the listed guard set with its own named reason (unverified-adam-counter-defense-low-star-front-row-filter); what it filters is the front-row Spike Armor clause\'s troop condition 2 (missile), which comes from pvp_troop_condition "0|2|0|0" on the authoritative PvP row 5022140 (the compact row\'s tc "0|2|0|0"). The same guard covers the non-hero front-row candidates on the caster\'s side (that side\'s Gorilla and any summon after its heroes): it abstains with the same named reason when the troop rule cannot be applied to such a unit, when the unit is a missile unit the compiled slot map cannot reach, or when the unit cannot be read, and proceeds only when such a unit is readable and not a missile unit. The Gorilla is part of the derived front row but is not addressable by the compiled slot map, so it is never a projected recipient while count stays at the source width 3. The engine merges the buffs one unit carries into one map per unit keyed by effect id, so two 76050 writers on the same unit do not multiply and the one read last in the buff list of that unit wins. The fitted top 502215, the EW rows and V4 / Fit are unchanged. Skill-table estimate, not report-confirmed.'
const source=()=>heroSkills[HERO]?.skills??[]
const def=id=>source().find(s=>s.id===id)
const tuple=(v,a)=>Array.isArray(v)&&v.length===a.length&&a.every((x,k)=>v[k]===x)
// Everything outside the declared compact shape must stay absent.
const ABSENT_TACTIC=['na','tt','tp','tg','pv','pp','ob','ap','apt','cc','ci','op','fc','bc','bp','ty']
const ABSENT_PASSIVE=['cd','na','bf','tp','tg','pv','dt','tc','oc','ob','dp','ap','cc','ci','op','fc','bc','bp','ty']
function declaredTacticRow(r,id,spec){
 return !!r&&typeof r==='object'&&r.id===id&&r.g===STAR_GROUP&&(r.s??0)===spec.star&&
  r.ml===spec.ml&&r.nr===spec.nr&&r.dr===1&&r.at===2&&r.iv===CLOCK_MS&&r.cd===CLOCK_MS&&
  r.rg===40&&r.pr===2&&r.dt===5&&r.bf===spec.bf&&r.pc===spec.pc&&r.pn===spec.pn&&r.tc===spec.tc&&
  r.oc===spec.oc&&ABSENT_TACTIC.every(k=>r[k]===undefined)&&Array.isArray(r.dp)&&r.dp.length===1&&
  tuple(r.dp[0],[spec.window,DURATION_PER_LEVEL_MS/1000])
}
// The Spike Armor passive row the value is read from: its pp tuple is the
// amount source, so it is pinned as narrowly as the tactic row itself.
function declaredPassiveRow(r,id,spec){
 return !!r&&typeof r==='object'&&r.id===id&&r.g===SPIKE_GROUP&&(r.s??0)===spec.star&&
  r.ml===spec.ml&&r.nr===spec.nr&&r.dr===1&&r.tt===3&&r.at===3&&r.apt===1&&r.iv===90000&&
  r.rg===40&&r.pr===1&&r.pc==='7'&&r.pn==='2'&&ABSENT_PASSIVE.every(k=>r[k]===undefined)&&
  Array.isArray(r.pp)&&r.pp.length===1&&tuple(r.pp[0],[STAT,spec.spikeBase,SPIKE_PER_LEVEL])
}
// The fit must still be exactly the narrow donor row this projection was
// reviewed against; a changed fit fails closed. None of these values is
// projected - they are the reviewed-against donor and the adjudication of the
// PvP row over the stale compact row.
const donorFitAgrees=()=>{
 const m=skillOf(DONOR)
 if(!m||typeof m!=='object')return false
 const state=m.buffs?.[DONOR],spike=m.buffs?.[DONOR+10],ally=m.buffs?.[DONOR+20]
 return Array.isArray(m.heroes)&&m.heroes.length===1&&m.heroes[0]===HERO&&
  m.casts===20&&m.casters===4&&m.castsWithDamage===0&&
  m.intervalMs===DONOR_FIRST_MS&&m.firstCastMs===DONOR_FIRST_MS&&m.burst===4&&m.zeroGapShare===0.938&&
  m.hits===0&&m.critHits===0&&
  tuple(Object.keys(m.enemyTargets??{}).map(Number),[0])&&m.enemyTargets?.[0]===20&&
  tuple(Object.keys(m.allyTargets??{}).map(Number),[0,1,2,3])&&m.allyTargets?.[0]===8&&
  m.allyTargets?.[1]===4&&m.allyTargets?.[2]===6&&m.allyTargets?.[3]===2&&
  Object.keys(m.enemySlots??{}).length===0&&m.targetRule===null&&
  m.damageOverAttack?.n===0&&m.damageOverAttack?.median===null&&
  m.buffState?.n===0&&m.buffState?.taken===null&&
  !!m.buffs&&typeof m.buffs==='object'&&
  tuple(Object.keys(m.buffs).map(Number),[DONOR,DONOR+10,DONOR+20])&&
  state?.n===4&&state.removes===0&&durationFamilyHolds(state,7000,60,DONOR_LEVEL)&&
  state.durationMs===DONOR_STATE_DURATION_MS&&state.perCast===1&&
  state.on?.self===4&&state.on?.ally===0&&state.on?.enemy===0&&state.on?.other===0&&
  Object.keys(state.allySlots??{}).length===0&&Object.keys(state.enemySlots??{}).length===0&&
  Object.keys(state.effects??{}).length===0&&
  spike?.n===8&&spike.removes===0&&durationFamilyFits(spike,7000,60)&&
  durationFamilyHas(spike,DONOR_SPIKE_DURATION_MS)&&spike.durationMs===DONOR_SPIKE_DURATION_MS&&spike.perCast===2&&
  spike.on?.self===2&&spike.on?.ally===6&&spike.on?.enemy===0&&spike.on?.other===0&&
  tuple(Object.keys(spike.allySlots??{}).map(Number),[1,2])&&spike.allySlots?.[1]===2&&spike.allySlots?.[2]===4&&
  Object.keys(spike.enemySlots??{}).length===0&&
  tuple(Object.keys(spike.effects??{}).map(Number),[STAT])&&spike.effects?.[STAT]?.n===8&&
  spike.effects[STAT].value===DONOR_SPIKE_AMOUNT&&
  ally?.n===10&&ally.removes===0&&durationFamilyHolds(ally,7000,60,DONOR_LEVEL)&&
  ally.durationMs===DONOR_ALLY_STATE_DURATION_MS&&ally.perCast===3&&
  ally.on?.self===1&&ally.on?.ally===7&&ally.on?.enemy===0&&ally.on?.other===2&&
  tuple(Object.keys(ally.allySlots??{}).map(Number),[1,2])&&ally.allySlots?.[1]===3&&ally.allySlots?.[2]===4&&
  Object.keys(ally.enemySlots??{}).length===0&&Object.keys(ally.effects??{}).length===0
}
const sourceAgrees=()=>
 Object.entries(LOW_STARS).every(([id,spec])=>declaredTacticRow(def(Number(id)),Number(id),spec))&&
 declaredTacticRow(def(FIVE),FIVE,TOP)&&
 Object.entries(LOW_STARS).every(([id,spec])=>declaredPassiveRow(def(Number(id)+10),Number(id)+10,spec))&&
 declaredPassiveRow(def(FIVE+10),FIVE+10,TOP)&&
 def(STAR_GROUP)?.g===STAR_GROUP&&def(SPIKE_GROUP)?.g===SPIKE_GROUP&&
 def(ALLY_STATE_MARKER)?.id===ALLY_STATE_MARKER&&def(ALLY_STATE_MARKER)?.g===SENSING_GROUP&&
 REPLACED_ROWS.every(([id,g])=>def(id)?.id===id&&def(id)?.g===g)&&
 // The five projected rows and every passive row have no fit and no level
 // entry at all, so neither a fitted lower row nor a level table can stand in.
 LOW_STAR_IDS.every(id=>skillOf(id)===null&&skillLevels[id]===undefined&&castIntervalOf(id)===null)&&
 [SPIKE_GROUP,SPIKE_GROUP+1,SPIKE_GROUP+2,SPIKE_GROUP+3,SPIKE_GROUP+4,SPIKE_GROUP+5].every(id=>
  skillOf(id)===null&&skillLevels[id]===undefined)&&
 skillLevels[DONOR]===undefined&&
 castIntervalOf(DONOR)?.ms===CLOCK_MS&&castIntervalOf(DONOR)?.from==='table'&&
 donorFitAgrees()&&
 // The hero and effect table constants the projection names.
 heroSkills[HERO]?.quality===5&&heroSkills[HERO]?.army===2&&heroSkills[HERO]?.weapon===5015&&
 heroes[HERO]?.quality===5&&heroes[HERO]?.army===2&&heroes[HERO]?.weapon===5015&&
 heroArmy(HERO)==='missile'&&
 effects[STAT]?.name==='Reduce Damage Taken'&&effects[STAT]?.zh==='受到伤害降低'&&
 effects[STAT]?.de==='Reduzierung des erlittenen Schadens'&&TAKEN_EFFECTS.has(STAT)&&
 // The pinned PvP literals must stay in step with the compact rows they
 // adjudicate: same clause count, same position and troop strings, and - on the
 // five projected rows, the only ones whose compact bf is not stale - the same
 // number of Spike Armor and state clauses. The 5-star compact bf mixes the
 // 4-star ids ("502215|502225|502214|502224"), which is exactly why it is never
 // read.
 Object.entries(PVP).every(([id,pvp])=>{
  const spec=LOW_STARS[id]??TOP,n=Number(id)
  const base=pvp.buffIds.length===pvp.targetType.length&&
   pvp.posCondition.split('|').length===pvp.buffIds.length&&
   pvp.posNum.split('|').length===pvp.buffIds.length&&
   pvp.troopCondition.split('|').length===pvp.buffIds.length&&
   pvp.troopCondition===spec.tc&&pvp.posCondition===spec.pc&&
   pvp.buffIds.every(b=>b===n||b===n+10||b===n+20)&&pvp.targetType.every(t=>t===4)
  if(!base||!Object.hasOwn(LOW_STARS,id))return base
  return pvp.buffIds.filter(b=>b===n+10).length===spec.bf.split('|').filter(b=>Number(b)===n+10).length&&
   pvp.buffIds.filter(b=>b===n||b===n+20).length===spec.bf.split('|').filter(b=>Number(b)===n).length
 })
const unchangedAdamCounterDefense=(unit,reason)=>({unit,receipt:null,reason})
export function adamCounterDefenseLowStarDurationMs(skillId,skillLv){
 const spec=LOW_STARS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 return spec.window*1000+DURATION_PER_LEVEL_MS*skillLv
}
export function adamCounterDefenseLowStarSpikeArmorAmount(skillId,skillLv){
 const spec=LOW_STARS[skillId]
 if(!spec||!Number.isSafeInteger(skillLv)||skillLv<1||skillLv>spec.ml)return null
 return spec.spikeBase+SPIKE_PER_LEVEL*skillLv
}
// The source counter tuple per star, from lw_buff para: "0.7;1000" at 0 and 1
// stars, "0.85;1000" at 2, 3 and 4 stars, "1;1000" at 5 stars. It is a
// per-star tuple, not three states of one tier. The five-star value is the
// reference row, which this module never projects; null for anything else.
export function adamCounterDefenseLowStarCounterTuple(skillId){
 const spec=LOW_STARS[skillId]??(skillId===FIVE?TOP:null)
 return spec?[spec.counterFactor,COUNTER_WINDOW_MS]:null
}
export const ADAM_COUNTER_DEFENSE_LOW_STAR_COUNTER_TUPLES=Object.freeze(Object.fromEntries(
 [...LOW_STAR_IDS,FIVE].map(id=>[id,Object.freeze([(LOW_STARS[id]??TOP).counterFactor,COUNTER_WINDOW_MS])])))
const code=v=>{const n=Number(v);return Number.isSafeInteger(n)&&n>=0?n:null}
// The clause list of one cast, derived from the pinned PvP row and nothing
// else. Null on any shape this module cannot read: an unknown position code,
// an unknown troop code, a marker that is neither the state marker (own id or
// the 4* ally marker) nor the Spike Armor marker, or a non-ally target type.
export function adamCounterDefenseLowStarClauses(skillId,skillLv){
 const spec=LOW_STARS[skillId],pvp=PVP[skillId]
 const durationMs=adamCounterDefenseLowStarDurationMs(skillId,skillLv)
 const amount=adamCounterDefenseLowStarSpikeArmorAmount(skillId,skillLv)
 if(!spec||!pvp||durationMs===null||amount===null)return null
 const positions=pvp.posCondition.split('|'),counts=pvp.posNum.split('|'),troops=pvp.troopCondition.split('|')
 if(positions.length!==pvp.buffIds.length||counts.length!==pvp.buffIds.length||
    troops.length!==pvp.buffIds.length||pvp.targetType.length!==pvp.buffIds.length)return null
 const out=[]
 for(let i=0;i<pvp.buffIds.length;i++){
  const markerId=pvp.buffIds[i],position=code(positions[i]),count=code(counts[i]),troopFilter=code(troops[i])
  if(!Number.isSafeInteger(markerId)||position===null||count===null||troopFilter===null)return null
  if(position!==1&&position!==7)return null
  if(troopFilter!==0&&troopFilter!==2)return null
  if(pvp.targetType[i]!==4||count<1)return null
  const isState=markerId===skillId||markerId===ALLY_STATE_MARKER
  const isSpike=markerId===skillId+10
  if(isState===isSpike)return null
  out.push({clause:i+1,markerId,kind:isState?'counter-state':'spike-armor',markerType:isState?8:1,
   targetType:4,position,count,troopFilter,durationMs,
   effects:isSpike?[[STAT,amount]]:[],
   counterTuple:isState?[spec.counterFactor,COUNTER_WINDOW_MS]:null})
 }
 if(!out.some(c=>c.kind==='spike-armor')||!out.some(c=>c.kind==='counter-state'))return null
 return out
}
// One clause as the engine reads a buff. A caster clause is a self weight of 1
// with no slot weights; a front-row clause is slot weights 1:1 and 2:1 with no
// self weight (the caster is reached only when it stands in a front slot).
function compiledBuff(c){
 const self=c.position===1
 return {id:c.markerId,every:c.durationMs,count:c.count,onEnemy:false,
  slots:self?new Map():new Map(FRONT_ROW_SLOTS),selfWeight:self?1:0,effects:new Map(c.effects)}
}
// The field the later engine work reads on a projected compiled row, and the
// shape of its entries: a compiled buff {id, every, count, onEnemy, slots,
// selfWeight, effects} whose effects Map is EMPTY, because a state marker
// changes nothing the engine reads. The engine mechanism added by the wiring
// task now reads this field; the counter is still not armed by this module.
export const ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD='counterMarkers'
export function adamCounterDefenseLowStarCounterMarkers(skillId,skillLv){
 const clauses=adamCounterDefenseLowStarClauses(skillId,skillLv)
 return clauses===null?null:clauses.filter(c=>c.kind==='counter-state').map(compiledBuff)
}
// The state markers of a compiled row, or null when the field is absent or is
// not exactly that shape. A stock compiled skill has no such field.
export function adamCounterDefenseLowStarCounterMarkersOf(skill){
 const list=own(skill,ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD)
 if(!Array.isArray(list))return null
 const readable=list.every(b=>b&&typeof b==='object'&&!Array.isArray(b)&&Number.isSafeInteger(b.id)&&
  Number.isSafeInteger(b.every)&&Number.isSafeInteger(b.count)&&typeof b.onEnemy==='boolean'&&
  b.slots instanceof Map&&Number.isFinite(b.selfWeight)&&b.effects instanceof Map&&b.effects.size===0)
 return readable?list:null
}
// The compiled donor template, exactly as the fitted top row schedules it.
function donorTemplate(){
 const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:DONOR_LEVEL}]})[0]
 const buff=donor?.buffs?.[0]
 if(donor?.id!==DONOR||donor.at!==DONOR_FIRST_MS||donor.every!==CLOCK_MS||
    donor.ratio!==0||donor.enemyCount!==0||donor.rule!==null||donor.shield!==null||
    donor.gorilla!==0||Object.keys(donor.slots??{}).length!==0||
    donor.state?.dealt!==1||donor.state?.taken!==1||donor.state?.staticDealt!==1||
    donor.state?.countered!==0||donor.buffs?.length!==1||buff?.id!==DONOR+10||
    buff.every!==DONOR_SPIKE_DURATION_MS||buff.count!==2||buff.onEnemy!==false||buff.selfWeight!==2||
    !(buff.slots instanceof Map)||buff.slots.size!==DONOR_SPIKE_SLOTS.length||
    !DONOR_SPIKE_SLOTS.every(([k,v])=>buff.slots.get(k)===v)||
    !(buff.effects instanceof Map)||buff.effects.size!==1||buff.effects.get(STAT)!==DONOR_SPIKE_AMOUNT)
   return null
 return donor
}
const scheduledRow=(id,known)=>{
 if(!Number.isSafeInteger(id))return false
 if(id===FIVE)return true
 const g=known.get(id)?.g
 return g===STAR_GROUP||REPLACED_GROUPS.includes(g)
}
export function projectV41AdamCounterDefenseLowStar(rawHero,unit,index){
 if(!sourceAgrees())return unchangedAdamCounterDefense(unit,'unverified-adam-counter-defense-low-star-source')
 if(!lowStarActorOK(rawHero,unit,index,{heroId:HERO,army:'missile',requireAttack:false}))
  return unchangedAdamCounterDefense(unit,'unverified-adam-counter-defense-low-star-actor')
 // The census replaces 502210 with 502250 at exclusive weapon 10, so a carried
 // base row exists only at weapon 0-9. Unknown, negative or out-of-range values
 // abstain as well.
 const weapon=own(rawHero,'weapon')
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>=WEAPON_REPLACED_FROM)
  return unchangedAdamCounterDefense(unit,'unverified-adam-counter-defense-low-star-weapon')
 const known=new Map(source().map(s=>[s.id,s]))
 const carry=lowStarCarryRows(rawHero,known,'adam-counter-defense')
 if(!carry.ok)return unchangedAdamCounterDefense(unit,carry.reason)
 const parent=lowStarParentRow(carry.rows,known,{name:'adam-counter-defense',starGroup:STAR_GROUP,five:FIVE,
  parentSlot:PARENT_SLOT,replacedGroups:REPLACED_GROUPS,accept:id=>Object.hasOwn(LOW_STARS,id)})
 if(!parent.ok)return unchangedAdamCounterDefense(unit,parent.reason)
 const parentRow=parent.parentRow,spec=LOW_STARS[parentRow.skillId]
 if(parentRow.skillLv>spec.ml)return unchangedAdamCounterDefense(unit,'unverified-adam-counter-defense-low-star-skill-level')
 const star=own(rawHero,'star')
 if(!Number.isSafeInteger(star)||star<spec.nr||star>=spec.nr+5)
  return unchangedAdamCounterDefense(unit,'unverified-adam-counter-defense-low-star-rank')
 if(!Array.isArray(unit.skills)||!unit.skills.every(s=>s&&typeof s==='object'&&!Array.isArray(s)))
  return unchangedAdamCounterDefense(unit,'unverified-adam-counter-defense-low-star-unit-shape')
 // Never a fitted lower row, and never a second cast when any 502210-group row
 // (including the fitted top 502215) or any replacement-family row is compiled.
 // Re-projecting the unit this function returned lands here as well.
 if(skillOf(parentRow.skillId)||unit.skills.some(s=>scheduledRow(own(s,'id'),known)))
  return unchangedAdamCounterDefense(unit,'adam-counter-defense-low-star-parent-already-scheduled')
 const donor=donorTemplate()
 if(!donor)return unchangedAdamCounterDefense(unit,'unverified-adam-counter-defense-low-star-donor')
 const clauses=adamCounterDefenseLowStarClauses(parentRow.skillId,parentRow.skillLv)
 const spikeArmorAmount=adamCounterDefenseLowStarSpikeArmorAmount(parentRow.skillId,parentRow.skillLv)
 const durationMs=adamCounterDefenseLowStarDurationMs(parentRow.skillId,parentRow.skillLv)
 if(clauses===null||spikeArmorAmount===null||durationMs===null)
  return unchangedAdamCounterDefense(unit,'invalid-adam-counter-defense-low-star-amount')
 const pvp=PVP[parentRow.skillId],four=parentRow.skillId===502214
 // The donor template is copied, never mutated. The clock is the source row's
 // own 10000 / 10000; the donor's fitted first cast is not adopted.
 const parentSkill={...donor,id:parentRow.skillId,at:CLOCK_MS,every:CLOCK_MS,slots:{...donor.slots},
  state:{...donor.state},
  buffs:clauses.filter(c=>c.kind==='spike-armor').map(compiledBuff),
  counterMarkers:clauses.filter(c=>c.kind==='counter-state').map(compiledBuff)}
 return {unit:{...unit,skills:[...unit.skills,parentSkill]},receipt:{kind:KIND,basis:BASIS,slot:unit.slot,
  heroId:HERO,skillId:parentRow.skillId,star:spec.star,skillLv:parentRow.skillLv,weapon,parentScheduled:true,
  effectId:parentRow.skillId*10,
  stateMarkerIds:clauses.filter(c=>c.kind==='counter-state').map(c=>c.markerId),
  spikeMarkerIds:clauses.filter(c=>c.kind==='spike-armor').map(c=>c.markerId),
  counterClauseCount:clauses.filter(c=>c.kind==='counter-state').length,
  spikeClauseCount:clauses.filter(c=>c.kind==='spike-armor').length,
  clauseShape:four?'four-clause':'two-clause',
  compactBf:spec.bf,pvpBuffIds:pvp.buffIds.join('|'),pvpPosCondition:pvp.posCondition,pvpPosNum:pvp.posNum,
  pvpTroopCondition:pvp.troopCondition,pvpTargetType:pvp.targetType.join('|'),
  buffStat:STAT,spikeArmorAmount,spikeValueSource:SPIKE_VALUE_SOURCE,durationMs,durationSource:DURATION_SOURCE,
  sourceCounterTuple:[spec.counterFactor,COUNTER_WINDOW_MS],counterMarkersInBuffs:false,
  selfWeight:1,frontRowSlotWeights:four?FRONT_ROW_SLOT_LABEL:'',frontRowFilterGuard:four,
  donorSkillId:DONOR,donorSpikeAmount:DONOR_SPIKE_AMOUNT,donorLevel:DONOR_LEVEL,donorFirstMs:DONOR_FIRST_MS,
  donorSpikeDurationMs:DONOR_SPIKE_DURATION_MS,
  firstMs:CLOCK_MS,repeatMs:CLOCK_MS,compactIvMs:CLOCK_MS,
  positionReading:'DERIVED',responderRule:'owner-ruling-2026-12-30',
  sourceResponderScope:spec.star<4?'caster':'caster-plus-front-row',responderScopeDivergence:spec.star<4,
  counterWindowMs:COUNTER_WINDOW_MS,
  counterWindowFrom:'hit',initialMarkerAbsentAssumed:true,counterWired:true,
  counterScheduled:true,counterCooldownGate:false,counterTargetRule:COUNTER_TARGET_RULE,
  counterTargetWindowMs:COUNTER_TARGET_WINDOW_MS,counterRandomStream:'dedicated',
  evidence:'skill-table-estimate',reportVerified:false,sourceVersion:'1.0.328',sourceNote:SOURCE_NOTE},reason:null}
}
const sameList=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,k)=>x===b[k])
export const isAdamCounterDefenseLowStarReceipt=x=>{
 if(x?.kind!==KIND||x.basis!==BASIS||x.heroId!==HERO)return false
 if(!(x.side===undefined||x.side===0||x.side===1))return false
 if(!Number.isInteger(x.slot)||x.slot<1||x.slot>5)return false
 const spec=LOW_STARS[x.skillId]
 if(!Object.hasOwn(LOW_STARS,x.skillId)||spec.star!==x.star)return false
 if(!Number.isInteger(x.skillLv)||x.skillLv<1||x.skillLv>spec.ml)return false
 if(!Number.isInteger(x.weapon)||x.weapon<0||x.weapon>=WEAPON_REPLACED_FROM)return false
 const pvp=PVP[x.skillId],four=x.skillId===502214
 const clauses=adamCounterDefenseLowStarClauses(x.skillId,x.skillLv)
 if(clauses===null)return false
 return x.parentScheduled===true&&x.effectId===x.skillId*10&&
  sameList(x.stateMarkerIds,clauses.filter(c=>c.kind==='counter-state').map(c=>c.markerId))&&
  sameList(x.spikeMarkerIds,clauses.filter(c=>c.kind==='spike-armor').map(c=>c.markerId))&&
  x.counterClauseCount===clauses.filter(c=>c.kind==='counter-state').length&&
  x.spikeClauseCount===clauses.filter(c=>c.kind==='spike-armor').length&&
  x.clauseShape===(four?'four-clause':'two-clause')&&
  x.compactBf===spec.bf&&x.pvpBuffIds===pvp.buffIds.join('|')&&x.pvpPosCondition===pvp.posCondition&&
  x.pvpPosNum===pvp.posNum&&x.pvpTroopCondition===pvp.troopCondition&&
  x.pvpTargetType===pvp.targetType.join('|')&&
  x.buffStat===STAT&&
  x.spikeArmorAmount===spec.spikeBase+SPIKE_PER_LEVEL*x.skillLv&&
  x.spikeValueSource===SPIKE_VALUE_SOURCE&&
  x.durationMs===spec.window*1000+DURATION_PER_LEVEL_MS*x.skillLv&&x.durationSource===DURATION_SOURCE&&
  sameList(x.sourceCounterTuple,[spec.counterFactor,COUNTER_WINDOW_MS])&&
  x.counterScheduled===true&&x.counterMarkersInBuffs===false&&
  x.selfWeight===1&&x.frontRowSlotWeights===(four?FRONT_ROW_SLOT_LABEL:'')&&x.frontRowFilterGuard===four&&
  x.donorSkillId===DONOR&&x.donorSpikeAmount===DONOR_SPIKE_AMOUNT&&x.donorLevel===DONOR_LEVEL&&
  x.donorFirstMs===DONOR_FIRST_MS&&x.donorSpikeDurationMs===DONOR_SPIKE_DURATION_MS&&
  x.firstMs===CLOCK_MS&&x.repeatMs===CLOCK_MS&&x.compactIvMs===CLOCK_MS&&
  x.positionReading==='DERIVED'&&x.responderRule==='owner-ruling-2026-12-30'&&
  x.sourceResponderScope===(spec.star<4?'caster':'caster-plus-front-row')&&
  x.responderScopeDivergence===(spec.star<4)&&
  x.counterWindowMs===COUNTER_WINDOW_MS&&x.counterWindowFrom==='hit'&&
  x.initialMarkerAbsentAssumed===true&&x.counterWired===true&&
  x.counterCooldownGate===false&&x.counterTargetRule===COUNTER_TARGET_RULE&&
  x.counterTargetWindowMs===COUNTER_TARGET_WINDOW_MS&&x.counterRandomStream==='dedicated'&&
  x.evidence==='skill-table-estimate'&&x.reportVerified===false&&x.sourceVersion==='1.0.328'&&
  x.sourceNote===SOURCE_NOTE
}
// The disclosures, one entry per assumption, in the three note languages. Every
// entry names its label (DERIVED / ASSUMPTION / RULING) and its alternative.
const DISCLOSURES=[
 {en:x=>' DERIVED position readings: code 1 is the caster, code 7 is the front row of the target side (regular slots 1 and 2 plus that side\'s Gorilla), pos_num caps recipients under codes 1/7/9/10, and the side comes from target_type 4 (ally), not from the position code. No code meaning is verified, because the decompiled client has no reader of these fields. Alternative reading: the compact row and lw_hero_skill_B give the two position-7 clauses width 2, and codes 5 and 7 may differ.',
  de:x=>' DERIVED Positionslesarten: Code 1 ist der Wirkende, Code 7 ist die vordere Reihe der Zielseite (reguläre Plätze 1 und 2 plus Gorilla dieser Seite), pos_num begrenzt die Empfänger unter den Codes 1/7/9/10, und die Seite stammt aus target_type 4 (Verbündete), nicht aus dem Positionscode. Keine Codebedeutung ist verifiziert, weil der dekompilierte Client keinen Leser dieser Felder hat. Alternative Lesart: die kompakte Zeile und lw_hero_skill_B geben den beiden Position-7-Klauseln Breite 2, und die Codes 5 und 7 können sich unterscheiden.',
  zh:x=>' DERIVED 位置读法：代码 1 为施放者，代码 7 为目标方前排（常规位置 1、2 加该方 Gorilla），pos_num 在代码 1/7/9/10 下限制受体数，阵营来自 target_type 4（友方）而非位置代码。由于反编译客户端没有这些字段的读取方，任何代码含义均未经验证。替代读法：紧凑行与 lw_hero_skill_B 给两个位置 7 子句的宽度为 2，且代码 5 与 7 可能不同。'},
 {en:x=>' The compact bf/pn of row 502214 ("502214|502224|502214|502224", "2|2|1|1") is stale: the authoritative PvP effect row 5022140 gives pvp_buff_ID "502234|502224|502214|502224" with pvp_pos_num "3|3|1|1", so clause 1 is the separate type-8 ally state marker 502234. The fitted five-star buff-id set {502215, 502225, 502235} adjudicates in favour of the PvP row. The compact bf of 502215 is stale in clauses 3-4 as well ("502215|502225|502214|502224" where the authoritative row says "502235|502225|502215|502225") and is never read. ASSUMPTION: the client loads lw_hero_skill_effect_pvp; the alternative reading is that it loads lw_hero_skill_B, which would give the caster\'s own id in clause 1 and width 2. On the lower tiers the compact rows agree with the PvP rows, and "0|2" is the troop condition (0 none, 2 missile), not a position code.',
  de:x=>' Das kompakte bf/pn der Zeile 502214 ("502214|502224|502214|502224", "2|2|1|1") ist veraltet: die maßgebliche PvP-Effektzeile 5022140 nennt pvp_buff_ID "502234|502224|502214|502224" mit pvp_pos_num "3|3|1|1", sodass Klausel 1 der separate Typ-8-Verbündeten-Zustandsmarker 502234 ist. Die angepasste Fünf-Sterne-Buff-ID-Menge {502215, 502225, 502235} entscheidet zugunsten der PvP-Zeile. Das kompakte bf von 502215 ist ebenfalls in den Klauseln 3-4 veraltet ("502215|502225|502214|502224", während die maßgebliche Zeile "502235|502225|502215|502225" nennt) und wird nie gelesen. ASSUMPTION: der Client lädt lw_hero_skill_effect_pvp; die alternative Lesart ist, dass er lw_hero_skill_B lädt, was in Klausel 1 die eigene ID des Wirkenden und Breite 2 ergäbe. Auf den niedrigeren Stufen stimmen die kompakten Zeilen mit den PvP-Zeilen überein, und "0|2" ist die Truppenbedingung (0 keine, 2 Rakete), kein Positionscode.',
  zh:x=>' 502214 行的紧凑 bf/pn（"502214|502224|502214|502224"、"2|2|1|1"）已过时：权威 PvP 效果行 5022140 给出 pvp_buff_ID "502234|502224|502214|502224" 与 pvp_pos_num "3|3|1|1"，因此第 1 子句是独立的 type-8 友方状态标记 502234。拟合五星的 buff id 集合 {502215, 502225, 502235} 裁定以 PvP 行为准。502215 的紧凑 bf 在第 3–4 子句同样过时（"502215|502225|502214|502224"，而权威行为 "502235|502225|502215|502225"），且永不被读取。ASSUMPTION：客户端加载 lw_hero_skill_effect_pvp；替代读法是客户端加载 lw_hero_skill_B，那样第 1 子句将是施放者自身 id 且宽度为 2。在较低星级上，紧凑行与 PvP 行一致，且 "0|2" 是兵种条件（0 无、2 导弹）而非位置代码。'},
 {en:x=>' ASSUMPTION duration: both markers last dp[0][0] seconds plus 60 ms per carried skill level ('+x.durationMs+' ms here), which is the lw_buff buff_time of 50221x, 50222x and 502234 with zero residual. Alternative readings: the fitted five-star observed medians of 7600 ms (502225), 8800 ms (502215) and 8800 ms (502235), and the description\'s constant 5 seconds as the state duration.',
  de:x=>' ASSUMPTION Dauer: beide Marker dauern dp[0][0] Sekunden plus 60 ms je getragener Skill-Stufe (hier '+x.durationMs+' ms), exakt die lw_buff buff_time von 50221x, 50222x und 502234. Alternative Lesarten: die angepassten Fünf-Sterne-Mediane 7600 ms (502225), 8800 ms (502215) und 8800 ms (502235) sowie die konstanten 5 Sekunden der Beschreibung als Zustandsdauer.',
  zh:x=>' ASSUMPTION 持续时间：两个标记均持续 dp[0][0] 秒加每级 60 ms（此处为 '+x.durationMs+' ms），与 50221x、50222x、502234 的 lw_buff buff_time 完全一致。替代读法：拟合五星观测中位数 7600 ms（502225）、8800 ms（502215）、8800 ms（502235），以及以说明文本中的常量 5 秒作为状态持续时间。'},
 {en:x=>' ASSUMPTION Spike Armor value, derived from the source rows and not carried as an unknown: the passive row 50222x carries pp[0] = [76050, base, 0.001] with the per-star base 0.025 / 0.04 / 0.055 / 0.07 / 0.085 (0.1 at 5 stars), and the projected amount is base + 0.001 per carried tactic level (0.11 = 0.10 + 0.001 x 10 at the fitted five-star top). Alternative reading: the level is the carried passive\'s own level. The description\'s doubling for missile vehicle heroes in Counter Defense state has no source field, so no doubling is applied.',
  de:x=>' ASSUMPTION Spike-Armor-Wert, aus den Quellzeilen abgeleitet und nicht als Unbekannte geführt: die Passivzeile 50222x trägt pp[0] = [76050, Basis, 0.001] mit der Sternbasis 0.025 / 0.04 / 0.055 / 0.07 / 0.085 (0.1 bei 5 Sternen), und der projizierte Wert ist Basis + 0.001 je getragener Taktik-Stufe (0.11 = 0.10 + 0.001 x 10 am angepassten Fünf-Sterne-Top). Alternative Lesart: die Stufe ist die des getragenen Passivs. Die Verdopplung der Beschreibung für Raketenfahrzeug-Helden im Gegenangriffszustand hat kein Quellfeld, daher wird keine Verdopplung angewendet.',
  zh:x=>' ASSUMPTION Spike Armor 数值，由源表推导而来，不作为未知量：被动行 50222x 携带 pp[0] = [76050, 基数, 0.001]，星级基数为 0.025 / 0.04 / 0.055 / 0.07 / 0.085（5 星为 0.1），投影数值为基数加每级携带战技等级 0.001（拟合五星顶端 0.11 = 0.10 + 0.001 x 10）。替代读法：等级取所携带被动自身的等级。说明文本中"处于防守反击状态的导弹车英雄效果翻倍"在源表中没有字段，因此不应用任何翻倍。'},
 {en:x=>' Counter responders. Source rows: lw_buff types 50221x at every tier and 502234 / 502235 at 4 and 5 stars as type 8, so the counter-state marker is type 8 at every tier; the PvP rows put 50221x on the caster only at 0-3 stars and add a second type-8 clause on the front row, capped at 3, at 4 and 5 stars. RULING (owner, 2026-12-30): before exclusive weapon 10 only the two front-row heroes (slots 1 and 2) have the counter; at exclusive weapon 10+ the whole team does. ASSUMPTION, the divergence: at 0-3 stars the source rows narrow the counter to the caster, which diverges from the ruling; the source rows take precedence for the 0-3 star tiers, so the scope helper returns the caster alone there, and this would change if game-side says otherwise. At 4 and 5 stars the ruling is consistent with the source front-row clause, whose candidate set is regular slots 1 and 2 plus that side\'s Gorilla and any summon (see the evidence entry). Below weapon 10 there is no team-wide scope. Alternative reading: the ruling applied unchanged at 0-3 stars (the front two), which is what the engine design study assumed.',
  de:x=>' Gegenangriffs-Antworter. Quellzeilen: lw_buff typisiert 50221x auf jeder Stufe und 502234 / 502235 bei 4 und 5 Sternen als Typ 8, der Gegenangriffszustandsmarker ist also auf jeder Stufe Typ 8; die PvP-Zeilen legen 50221x bei 0-3 Sternen nur auf den Wirkenden und fügen bei 4 und 5 Sternen eine zweite Typ-8-Klausel auf die vordere Reihe hinzu, begrenzt auf 3. RULING (Eigentümer, 2026-12-30): vor Spezialwaffe 10 haben nur die beiden vorderen Helden (Plätze 1 und 2) den Gegenangriff; ab Spezialwaffe 10+ das ganze Team. ASSUMPTION, die Abweichung: bei 0-3 Sternen beschränken die Quellzeilen den Gegenangriff auf den Wirkenden, was vom Ruling abweicht; die Quellzeilen haben für die Stufen 0-3 Vorrang, sodass der Scope-Helfer dort nur den Wirkenden zurückgibt, und dies würde sich ändern, wenn die Spielseite es anders sagt. Bei 4 und 5 Sternen stimmt das Ruling mit der vorderen Quellklausel überein, deren Kandidatenmenge die regulären Plätze 1 und 2 plus Gorilla dieser Seite und jeder Beschwörte ist (siehe den Evidenzeintrag). Unter Waffe 10 gibt es keinen teamweiten Scope. Alternative Lesart: das Ruling unverändert bei 0-3 Sternen (die vorderen zwei), wie die Engine-Designstudie annahm.',
  zh:x=>' 反击应答者。源表：lw_buff 将每一星级的 50221x 以及 4 星、5 星的 502234 / 502235 标记为 type 8，因此反击状态标记在每个星级都是 type 8；PvP 行在 0–3 星只把 50221x 放在施放者身上，在 4 星与 5 星增加第二个位于前排、上限为 3 的 type-8 子句。RULING（所有者，2026-12-30）：专武 10 级之前只有两名前排英雄（位置 1、2）拥有反击；专武 10 级及以上全队拥有。ASSUMPTION（分歧）：0–3 星时源表把反击收窄到施放者，与该裁定分歧；源表在 0–3 星层级优先，因此范围辅助函数在该层级只返回施放者，若游戏侧另有说明则此结论会改变。4 星与 5 星时该裁定与源表的前排子句一致，其候选集合为常规位置 1、2 加该方 Gorilla 与任何召唤物（见证据条目）。专武 10 级以下不存在全队范围。替代读法：在 0–3 星原样适用该裁定（前排两名），即引擎设计研究的假设。'},
 {en:x=>' EVIDENCE (coordinator, 2026-12-30, 147-report corpus), not a ruling: the Gorilla casts attackBack hits in the real game (631 in the per-hero counter list, alongside McGregor 1166 and Adam 915), and at 5 stars the wire shows the type-8 marker landing on a summon (Adam#8 -> #6(50026) #7(50009) #14(1000000) buff 502235; index 14 is the summon 1000000). With the DERIVED code-7 reading (front row = regular slots 1 and 2 plus that side\'s Gorilla) the scope helper therefore returns the Gorilla and any summon on the caster\'s side as front-row candidates, each with its unit kind and a hasNormalAttack flag; a responder with no na === 1 normal-attack row must be skipped with the named reason adam-counter-defense-responder-without-normal-attack or use that unit\'s own attack model, and must never be dropped silently or crash the counter. Alternative reading: the front-row candidate set is the two front-row heroes only.',
  de:x=>' EVIDENCE (Koordinator, 2026-12-30, Korpus aus 147 Berichten), kein Ruling: der Gorilla führt im echten Spiel attackBack-Treffer aus (631 in der Gegenangriffsliste je Held, neben McGregor 1166 und Adam 915), und bei 5 Sternen zeigt die Leitung den Typ-8-Marker auf einem Beschwörten (Adam#8 -> #6(50026) #7(50009) #14(1000000) buff 502235; Index 14 ist der Beschwörte 1000000). Mit der DERIVED Code-7-Lesart (vordere Reihe = reguläre Plätze 1 und 2 plus Gorilla dieser Seite) gibt der Scope-Helfer daher den Gorilla und jeden Beschwörten auf der Seite des Wirkenden als vordere Kandidaten zurück, jeweils mit Einheitenart und hasNormalAttack-Flag; ein Antworter ohne na === 1 Normalangriffszeile muss mit dem benannten Grund adam-counter-defense-responder-without-normal-attack übersprungen werden oder das eigene Angriffsmodell der Einheit verwenden und darf nie stillschweigend fallen gelassen werden oder den Gegenangriff zum Absturz bringen. Alternative Lesart: die Kandidatenmenge der vorderen Reihe besteht nur aus den beiden vorderen Helden.',
  zh:x=>' EVIDENCE（协调者，2026-12-30，147 份战报语料），非裁定：Gorilla 在真实游戏中会打出 attackBack 命中（按英雄统计的反击列表中为 631 次，另有 McGregor 1166 次、Adam 915 次），且 5 星时线路显示 type-8 标记落在召唤物上（Adam#8 -> #6(50026) #7(50009) #14(1000000) buff 502235；索引 14 为召唤物 1000000）。结合 DERIVED 的代码 7 读法（前排 = 常规位置 1、2 加该方 Gorilla），范围辅助函数因此把施放者一方的 Gorilla 与任何召唤物作为前排候选返回，每项带有单位类型与 hasNormalAttack 标志；没有 na === 1 普攻行的应答者必须以具名原因 adam-counter-defense-responder-without-normal-attack 跳过，或使用该单位自身的攻击模型，绝不能被静默丢弃或使反击崩溃。替代读法：前排候选集合仅包含两名前排英雄。'},
 {en:x=>' RULING (owner, 2026-12-30): "up to once per second" is a one-second window counted from the moment of the hit, per responder, and the counter targets the attacker whose hit triggered it. Alternative readings: a per-team window, or a window counted from the counter. ASSUMPTION, the divergence from the ruling, on the evidence of the 147-report corpus (5,052 counters): no window is scheduled at all, because 777 of 5,052 trigger-to-counter gaps exceed 1000 ms, 610 of 5,052 rolling per-responder 1000 ms windows hold more than one counter, the smallest same-unit gap is 1 ms and a side reaches 7 counters in one second. The engine gives one counter per triggering cast per responder and no time gate; the alternative reading is the ruling\'s 1000 ms gate. The counter target is the earliest attacker of the responder inside a trailing 1500 ms window, else the responder\'s own last target, else any attacker: that rule reproduces 81.2% of the 915 Adam counters (77.6% corpus-wide), the most recent attacker 48.0% and the responder\'s own last target 24.6%; the alternative reading is the most recent attacker. The counter hit is the responder\'s own na === 1 row times the per-tier tuple factor, on a dedicated random stream; the alternative reading is the shared engine stream, which would shift every later hit.',
  de:x=>' RULING (Eigentümer, 2026-12-30): "höchstens einmal pro Sekunde" ist ein Ein-Sekunden-Fenster ab dem Moment des Treffers, je Antworter, und der Gegenangriff zielt auf den Angreifer, dessen Treffer ihn ausgelöst hat. Alternative Lesarten: ein Fenster pro Team oder ein ab dem Gegenangriff gezähltes Fenster. ASSUMPTION, die Abweichung vom Ruling, nach der Evidenz des Korpus aus 147 Berichten (5.052 Gegenangriffe): es wird überhaupt kein Fenster eingeplant, denn 777 von 5.052 Auslöser-zu-Gegenangriff-Abständen überschreiten 1000 ms, 610 von 5.052 gleitenden 1000-ms-Fenstern je Antworter enthalten mehr als einen Gegenangriff, der kleinste Abstand derselben Einheit beträgt 1 ms und eine Seite erreicht 7 Gegenangriffe in einer Sekunde. Die Engine gibt einen Gegenangriff je auslösendem Einsatz je Antworter und keine Zeitschranke; die alternative Lesart ist die 1000-ms-Schranke des Rulings. Das Ziel des Gegenangriffs ist der früheste Angreifer des Antworts innerhalb eines nachlaufenden 1500-ms-Fensters, sonst das eigene letzte Ziel des Antworts, sonst ein beliebiger Angreifer: diese Regel reproduziert 81,2 % der 915 Adam-Gegenangriffe (77,6 % im gesamten Korpus), der letzte Angreifer 48,0 % und das eigene letzte Ziel 24,6 %; die alternative Lesart ist der letzte Angreifer. Der Gegenangriff ist die eigene na === 1 Zeile des Antworts mal dem Tupelfaktor der Stufe, auf einem eigenen Zufallsstrom; die alternative Lesart ist der gemeinsame Engine-Strom, der jeden späteren Treffer verschieben würde.',
  zh:x=>' RULING（所有者，2026-12-30）："每秒至多一次"是自受击时刻起算的一秒窗口，按应答者分别计，且反击目标为触发它的那次命中的攻击者。替代读法：按全队计的窗口，或自反击时刻起算的窗口。ASSUMPTION（与该裁定的分歧），依据 147 份战报语料（5,052 次反击）的证据：完全不安排任何窗口，因为 5,052 个触发到反击间隔中有 777 个超过 1000 ms，5,052 个按应答者滚动的 1000 ms 窗口中有 610 个包含多于一次反击，同单位最小间隔为 1 ms，且一方一秒内可达 7 次反击。引擎按每次触发施放、每个应答者给出一次反击，不设时间门控；替代读法是该裁定的 1000 ms 门控。反击目标为应答者在后向 1500 ms 窗口内最早的攻击者，其次为应答者自身上一个目标，再次为任意攻击者：该规则复现 915 次 Adam 反击中的 81.2%（全语料 77.6%），最近攻击者为 48.0%，应答者自身上一目标为 24.6%；替代读法是最近攻击者。反击命中使用应答者自身 na === 1 的行乘以该星级元组系数，并使用独立随机流；替代读法是引擎共享随机流，那会移动之后每一次命中。'},
 {en:x=>' RULING (owner, 2026-12-30): 76050 is a state added after battle starts, so a unit may be assumed to enter battle with no active dynamic 76050 marker. ASSUMPTION: that inventory cannot be read from a battle report; the alternative is an opening inventory showing a marker this projection would double-count.',
  de:x=>' RULING (Eigentümer, 2026-12-30): 76050 ist ein nach Kampfbeginn hinzugefügter Zustand, sodass eine Einheit ohne aktiven dynamischen 76050-Marker in den Kampf eintreten darf. ASSUMPTION: dieses Inventar ist aus einem Kampfbericht nicht lesbar; die Alternative ist ein Anfangsinventar, das einen Marker zeigt, den diese Projektion doppelt zählen würde.',
  zh:x=>' RULING（所有者，2026-12-30）：76050 是战斗开始后才添加的状态，因此可假定单位进入战斗时没有生效中的动态 76050 标记。ASSUMPTION：该清单无法从战报读取；替代情形是开场清单中存在本投影会重复计数的标记。'},
 {en:x=>' The counter-attack mechanism is wired in src/sim41-core.js: the type-8 counter-state markers ('+x.stateMarkerIds.join(', ')+') carry no effect the engine reads and are kept in the counterMarkers field beside the compiled row rather than in buffs; the engine reads counterMarkers through the exported field name and shape (ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD, adamCounterDefenseLowStarCounterMarkers, adamCounterDefenseLowStarCounterMarkersOf) and arms a counter for exactly the units that carry one of this family\'s markers, never from the scope helper\'s enumeration. A cast grants its markers after its own hits, so the cast that first arms a responder cannot itself trigger that responder\'s counter. If they were put in buffs, the stock recipient loop would draw random numbers for a marker that changes nothing. ASSUMPTION: the starting-marker inventory is empty, because the owner ruled 76050 is added after battle starts; the alternative reading is an opening inventory this projection would double-count.',
  de:x=>' Der Gegenangriffsmechanismus ist in src/sim41-core.js verdrahtet: die Typ-8-Gegenangriffszustandsmarker ('+x.stateMarkerIds.join(', ')+') tragen keinen Effekt, den die Engine liest, und stehen im Feld counterMarkers neben der kompilierten Zeile statt in buffs; die Engine liest counterMarkers über den exportierten Feldnamen und die exportierte Form (ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD, adamCounterDefenseLowStarCounterMarkers, adamCounterDefenseLowStarCounterMarkersOf) und aktiviert einen Gegenangriff genau für die Einheiten, die einen Marker dieser Familie tragen, nie aus der Aufzählung des Scope-Helfers. Ein Einsatz gewährt seine Marker nach seinen eigenen Treffern, daher kann der Einsatz, der einen Antworter erstmals aktiviert, nicht selbst dessen Gegenangriff auslösen. Läge sie in buffs, zöge die reguläre Empfängerschleife Zufallszahlen für einen Marker, der nichts ändert. ASSUMPTION: das Anfangsinventar der Marker ist leer, weil der Eigentümer entschieden hat, dass 76050 nach Kampfbeginn hinzugefügt wird; die alternative Lesart ist ein Anfangsinventar, das diese Projektion doppelt zählen würde.',
  zh:x=>' 反击机制已在 src/sim41-core.js 中接线：type-8 反击状态标记（'+x.stateMarkerIds.join('、')+'）不携带引擎可读的效果，保存在已编译行旁的 counterMarkers 字段而非 buffs 中；引擎通过导出的字段名与形态（ADAM_COUNTER_DEFENSE_COUNTER_MARKERS_FIELD、adamCounterDefenseLowStarCounterMarkers、adamCounterDefenseLowStarCounterMarkersOf）读取 counterMarkers，并且只为本系列标记的携带者激活反击，绝不取自范围辅助函数的枚举。一次施放在其自身命中之后才授予标记，因此首次激活某应答者的那次施放本身不能触发该应答者的反击。若放入 buffs，常规受体循环会为不改变任何东西的标记消耗随机数。ASSUMPTION：开场标记清单为空，因为所有者裁定 76050 在战斗开始后才添加；替代读法是开场清单中存在本投影会重复计数的标记。'},
 {en:x=>' Weapon rule: the census (docs/GOLD17-EW-CARRY-CENSUS.md, columns EW1 | EW10 | EW20 | EW30, row 27) replaces 502210 with 502250 at exclusive weapon 10, so a carried base row is admitted at weapon 0-9 only (weapon '+x.weapon+' here) and the responder set is the front two for weapon < 10. Alternative reading, ruled out on 2026-12-30: weapon 0 only (the counter design study; corrected to the census rule).',
  de:x=>' Waffenregel: der Zensus (docs/GOLD17-EW-CARRY-CENSUS.md, Spalten EW1 | EW10 | EW20 | EW30, Zeile 27) ersetzt 502210 ab Spezialwaffe 10 durch 502250, daher wird eine getragene Basiszeile nur bei Waffe 0-9 zugelassen (hier Waffe '+x.weapon+') und die Antwortermenge ist die vordere Reihe bei Waffe < 10. Alternative Lesart, am 2026-12-30 verworfen: nur Waffe 0 (die Gegenangriffs-Designstudie; auf die Zensusregel korrigiert).',
  zh:x=>' 专武规则：普查表（docs/GOLD17-EW-CARRY-CENSUS.md，列 EW1 | EW10 | EW20 | EW30，第 27 行）在专武 10 级将 502210 替换为 502250，因此携带基础行仅在专武 0–9 级被接纳（此处为 '+x.weapon+' 级），且专武 < 10 时应答者集合为前排两名。替代读法（已于 2026-12-30 排除）：仅专武 0 级（反击设计研究；已按普查规则更正）。'},
 {en:x=>' The projection abstains when another compiled skill writes 76050 and can reach a unit this projection can reach; the engine merges the buffs one unit carries into one map per unit keyed by effect id, so two 76050 writers on the same unit do not multiply and the one read last in the buff list of that unit wins. 76050 is written by several families (Adam, Marshall, McGregor, Scarlett, Swift).',
  de:x=>' Die Projektion verzichtet, wenn eine andere kompilierte Fähigkeit 76050 schreibt und eine Einheit erreichen kann, die auch diese Projektion erreichen kann; die Engine fasst die Buffs, die eine Einheit trägt, in einer Karte pro Einheit mit der Effekt-ID als Schlüssel zusammen, sodass sich zwei 76050-Schreiber auf derselben Einheit nicht multiplizieren und der zuletzt in der Buff-Liste dieser Einheit gelesene gewinnt. 76050 wird von mehreren Familien geschrieben (Adam, Marshall, McGregor, Scarlett, Swift).',
  zh:x=>' 当其他已编译技能写入 76050 且能到达本投影可到达的单位时，本投影弃权；引擎将单个单位携带的 buff 按效果 id 合并为每单位一张映射，因此同一单位上的两个 76050 写入不会相乘，以该单位 buff 列表中最后读取者为准。76050 由多个系列写入（Adam、Marshall、McGregor、Scarlett、Swift）。'},
 {fourOnly:true,en:x=>' GUARD ADDITION beyond the listed guard set, with its own named reason unverified-adam-counter-defense-low-star-front-row-filter: at 4 stars the gate abstains when a front-row hero of the caster\'s side is not a missile unit, is a Gorilla, is untargetable or cannot be read. What it filters is the front-row Spike Armor clause\'s troop condition 2 (missile), which the compiled slot map cannot express; the rule comes from pvp_troop_condition "0|2|0|0" on the authoritative PvP row 5022140 (the compact row\'s tc "0|2|0|0"). The Gorilla is part of the derived front row but is not addressable by the compiled slot map, so it is never a projected recipient while count stays at the source width 3. The same guard covers the non-hero front-row candidates on the caster\'s side (that side\'s Gorilla and any summon after its heroes): it abstains with the same named reason when the troop rule cannot be applied to such a unit (the engine\'s Gorilla carries no army), when the unit is a missile unit the compiled slot map cannot reach, or when the unit cannot be read; it proceeds only when such a unit is readable and not a missile unit, which the rule excludes. An untargetable support unit is not a front-row candidate. Alternative reading: an engine-side exclusion in the wiring task, after which this guard can be relaxed.',
  de:x=>' GUARD ADDITION über die aufgeführten Guards hinaus, mit eigenem benannten Grund unverified-adam-counter-defense-low-star-front-row-filter: bei 4 Sternen verzichtet das Gate, wenn ein vorderer Held auf der Seite des Wirkenden keine Raketeneinheit ist, ein Gorilla ist, nicht zielbar ist oder nicht gelesen werden kann. Gefiltert wird die Truppenbedingung 2 (Rakete) der vorderen Spike-Armor-Klausel, die die kompilierte Platzkarte nicht ausdrücken kann; die Regel stammt aus pvp_troop_condition "0|2|0|0" der maßgeblichen PvP-Zeile 5022140 (tc "0|2|0|0" der kompakten Zeile). Der Gorilla gehört zur abgeleiteten vorderen Reihe, ist aber über die kompilierte Platzkarte nicht adressierbar und daher nie ein projizierter Empfänger, während count auf der Quellbreite 3 bleibt. Derselbe Guard deckt auch die vorderen Nicht-Helden-Kandidaten auf der Seite des Wirkenden ab (den Gorilla dieser Seite und jeden Beschwörten nach ihren Helden): er verzichtet mit demselben benannten Grund, wenn die Truppenregel auf eine solche Einheit nicht angewendet werden kann (der Gorilla der Engine trägt keine Truppengattung), wenn die Einheit eine Raketeneinheit ist, die die kompilierte Platzkarte nicht erreichen kann, oder wenn die Einheit nicht gelesen werden kann; er fährt nur fort, wenn eine solche Einheit lesbar und keine Raketeneinheit ist, was die Regel ausschließt. Eine nicht zielbare Unterstützungseinheit ist kein vorderer Kandidat. Alternative Lesart: ein Engine-seitiger Ausschluss in der Verdrahtungsaufgabe, nach dem dieser Guard gelockert werden kann.',
  zh:x=>' GUARD ADDITION（超出所列守卫之外的新增），具名原因 unverified-adam-counter-defense-low-star-front-row-filter：4 星时，若施放者一方的前排英雄不是导弹单位、是 Gorilla、不可被选中或无法读取，门控弃权。它过滤的是前排 Spike Armor 子句的兵种条件 2（导弹），已编译位置映射无法表达；该规则来自权威 PvP 行 5022140 的 pvp_troop_condition "0|2|0|0"（紧凑行的 tc "0|2|0|0"）。Gorilla 属于推导出的前排，但无法通过已编译位置映射寻址，因此永不成为投影受体，而 count 保持源表宽度 3。同一守卫也覆盖施放者一方的非英雄前排候选（该方英雄之后的 Gorilla 与任何召唤物）：当兵种规则无法应用于此类单位（引擎的 Gorilla 不携带兵种）、该单位是已编译位置映射无法到达的导弹单位、或该单位无法读取时，以同一具名原因弃权；仅当此类单位可读且不是导弹单位（规则将其排除）时才继续。不可被选中的支援单位不属于前排候选。替代读法：在接线任务中改为引擎侧排除，之后可放宽本守卫。'},
 {en:x=>' The cast clock is the source row\'s 10000 ms first cast and 10000 ms repeat; the fitted five-star donor\'s 9090 ms first cast is the alternative reading. The source counter tuple ('+x.sourceCounterTuple.join('; ')+') is scheduled in src/sim41-core.js: its first element multiplies every counter hit and is uncalibrated, and its second element, the 1000 ms window, is not applied as a cooldown gate. It is a per-star tuple, not three states of one tier: "0.7;1000" at 0 and 1 stars, "0.85;1000" at 2, 3 and 4 stars, "1;1000" at 5 stars.',
  de:x=>' Der Einsatz-Takt ist der Quellzeile eigener Erst-Einsatz von 10000 ms und Wiederholung von 10000 ms; der angepasste Fünf-Sterne-Donor mit 9090 ms Erst-Einsatz ist die alternative Lesart. Das Quell-Gegenangriffstupel ('+x.sourceCounterTuple.join('; ')+') wird in src/sim41-core.js eingeplant: sein erstes Element multipliziert jeden Gegenangriff und ist nicht kalibriert, und sein zweites Element, das 1000-ms-Fenster, wird nicht als Abklingzeit-Schranke angewendet. Es ist ein Tupel pro Stern, nicht drei Zustände einer Stufe: "0.7;1000" bei 0 und 1 Sternen, "0.85;1000" bei 2, 3 und 4 Sternen, "1;1000" bei 5 Sternen.',
  zh:x=>' 施放时钟取源表自身的首次 10000 ms 与重复 10000 ms；拟合五星 donor 的 9090 ms 首次施放是替代读法。源表反击元组（'+x.sourceCounterTuple.join('; ')+'）在 src/sim41-core.js 中被安排：其首个元素乘以每一次反击命中，尚未标定；其第二个元素（1000 ms 窗口）不作为冷却门控应用。它是按星级区分的元组，而非同一星级的三种状态：0 星与 1 星为 "0.7;1000"，2、3、4 星为 "0.85;1000"，5 星为 "1;1000"。'},
 {en:x=>' EVIDENCE (independent review, 2026-12-30), measured in 5v5 with natural clocks and this projection, not a ruling: at 0-3 stars a carrier in the back row counters 1-3 times per 20 s (0.05-0.15 per second, at most 1 in a rolling second) and adds 0.9-2.0% to its side\'s damage, with outcomes unchanged; at 4 stars the same lineup counters 23-24 times per 20 s (1.15-1.2 per second, 5 in a rolling second, 50 ms smallest gap), adds 16.8-18.1% to its side\'s damage and 20.2% against the no-counter arm, turned 22 of 200 draws into wins, and 20 of the 23 counters came from the front-row allies rather than from the caster. The 4-star tier is therefore an order of magnitude larger than the 0-3 star tiers, and most of it is the front row\'s, not the caster\'s. Alternative reading: the 4-star clause is a team-wide state marker rather than a front-row clause, which would move the responders but not the rate.',
  de:x=>' EVIDENCE (unabhängige Prüfung, 2026-12-30), gemessen in 5v5 mit natürlichen Takten und dieser Projektion, kein Ruling: bei 0-3 Sternen kontert ein Träger in der hinteren Reihe 1-3 Mal pro 20 s (0,05-0,15 pro Sekunde, höchstens 1 in einer gleitenden Sekunde) und fügt 0,9-2,0 % zum Schaden seiner Seite hinzu, ohne die Ausgänge zu ändern; bei 4 Sternen kontert dieselbe Aufstellung 23-24 Mal pro 20 s (1,15-1,2 pro Sekunde, 5 in einer gleitenden Sekunde, 50 ms kleinster Abstand), fügt 16,8-18,1 % zum Schaden ihrer Seite hinzu und 20,2 % gegenüber dem Arm ohne Gegenangriff, machte aus 22 von 200 Unentschieden Siege, und 20 der 23 Gegenangriffe kamen von den Verbündeten der vorderen Reihe statt vom Wirkenden. Die 4-Sterne-Stufe ist damit eine Größenordnung stärker als die Stufen 0-3, und der Großteil davon ist der der vorderen Reihe, nicht der des Wirkenden. Alternative Lesart: die 4-Sterne-Klausel ist ein teamweiter Zustandsmarker statt einer Klausel der vorderen Reihe, was die Antworter verschiebt, aber nicht die Rate.',
  zh:x=>' EVIDENCE（独立评审，2026-12-30），在 5v5、自然时钟与本投影下测得，非裁定：0–3 星时位于后排的携带者每 20 秒反击 1–3 次（每秒 0.05–0.15 次，滚动一秒内至多 1 次），使己方伤害增加 0.9–2.0%，胜负不变；4 星时同一阵容每 20 秒反击 23–24 次（每秒 1.15–1.2 次，滚动一秒内 5 次，最小间隔 50 ms），使己方伤害增加 16.8–18.1%，相对无反击臂增加 20.2%，200 次平局中有 22 次转为胜利，且 23 次反击中有 20 次来自前排友军而非施放者。因此 4 星层级比 0–3 星层级大一个数量级，且其中大部分属于前排而非施放者。替代读法：4 星子句是全队状态标记而非前排子句，这会移动应答者但不会改变频率。'},
]
export function adamCounterDefenseLowStarNotes(xs,lang){
 const l=['en','de','zh'].includes(lang)?lang:'en'
 const percent=new Intl.NumberFormat(l,{style:'percent',maximumFractionDigits:2})
 return (xs??[]).filter(isAdamCounterDefenseLowStarReceipt).map(x=>{
  const label=skillName(x.skillId,l).replace(/<[^>]*>/g,'').replace(/^(?:\[[^\]]*\]|【[^】]*】)\s*/,'')
  const pct=percent.format(x.spikeArmorAmount),seconds=new Intl.NumberFormat(l,{maximumFractionDigits:2}).format(x.durationMs/1000)
  const head={
   en:'Star '+x.star+' tactic (skill Lv.'+x.skillLv+'): one cast every 10 s writes '+x.spikeClauseCount+' Spike Armor clause'+(x.spikeClauseCount>1?'s':'')+' at -'+pct+' damage taken (effect 76050) and '+x.counterClauseCount+' Counter Defense state clause'+(x.counterClauseCount>1?'s':'')+', each marker for '+seconds+' s (skill-table estimate). A unit carrying a state marker counters with its own normal attack when it takes damage, at the tier factor '+x.sourceCounterTuple[0]+' of its normal-attack damage: no cooldown gate, earliest attacker within 1500 ms, dedicated random stream.'+(x.star===4?' At 4 stars the front-row allies carry most of the counters, not the caster.':''),
   de:'Taktik mit '+x.star+' Sternen (Skill-Stufe '+x.skillLv+'): ein Einsatz alle 10 s schreibt '+x.spikeClauseCount+' Spike-Armor-Klausel'+(x.spikeClauseCount>1?'n':'')+' mit -'+pct+' erlittenem Schaden (Effekt 76050) und '+x.counterClauseCount+' Gegenangriffszustands-Klausel'+(x.counterClauseCount>1?'n':'')+', jeder Marker für '+seconds+' s (Schätzung aus der Skilltabelle). Eine Einheit mit einem Zustandsmarker kontert mit ihrem eigenen Normalangriff, wenn sie Schaden erleidet, mit dem Stufenfaktor '+x.sourceCounterTuple[0]+' ihres Normalangriffsschadens: keine Abklingzeit-Schranke, frühester Angreifer innerhalb von 1500 ms, eigener Zufallsstrom.'+(x.star===4?' Bei 4 Sternen tragen die Verbündeten der vorderen Reihe den Großteil der Gegenangriffe, nicht der Wirkende.':''),
   zh:x.star+'星战技（技能等级'+x.skillLv+'）：每 10 秒施放一次，写入 '+x.spikeClauseCount+' 个 Spike Armor 子句（受到伤害 -'+pct+'，效果 76050）与 '+x.counterClauseCount+' 个防守反击状态子句，每个标记持续 '+seconds+' 秒（技能表估算）。携带状态标记的单位在受到伤害时以自身普攻反击，伤害为其普攻伤害乘以星级系数 '+x.sourceCounterTuple[0]+'：无冷却门控、1500 ms 内最早的攻击者、独立随机流。'+(x.star===4?' 4 星时绝大多数反击来自前排友军，而非施放者。':'')}[l]
  const limits=DISCLOSURES.filter(d=>typeof d[l]==='function'&&(!d.fourOnly||x.frontRowFilterGuard)).map(d=>d[l](x)).join('')
  const closing={en:' No opened report is required. Not report-confirmed.',
   de:' Kein geöffneter Bericht erforderlich. Nicht durch Kampfberichte bestätigt.',
   zh:' 无需已打开战报。未经战报确认。'}[l]
  return (x.side===1?'B':'A')+' '+(heroes[HERO][l]??heroes[HERO].name)+' · '+label+': '+head+limits+closing
 })
}
// Code-state safety, not a report gate. The engine merges the buffs ONE UNIT
// carries into one map keyed by effect id (src/sim41-core.js:221-236 and
// src/sim4.js:496-504 read carried[j][k] and set out.set(effectId, value) over
// that unit's live buffs only), so a second 76050 writer on a unit this
// projection can reach would silently overwrite instead of multiplying.
// 76050 is written by several families: the fitted writers are Marshall 500825,
// McGregor 501362, Swift 501562, Adam 502215 / 502255 and Scarlett 502615.
// The engine's recipient pool for one buff (src/sim41-core.js:445-449,
// src/sim4.js:631-635) is every index k in 0..n-1 (n = the longer side's hero
// count) that is alive and whose weight buff.slots.get(k+1) plus, for an
// own-side buff, buff.selfWeight on the caster's own index, is positive. The
// draw is a runtime weighted draw, so the candidate set is the whole pool; the
// gate ignores hit points and reads n from the side arrays it is given, which
// are at least as long as the hero counts the engine uses, so both sets below
// are supersets of the engine's.
const carriesFamilyRow=rawHero=>{
 const carried=own(rawHero,'skills')
 if(!Array.isArray(carried))return false
 const known=new Map(source().map(s=>[s.id,s]))
 return carried.some(s=>{const k=known.get(own(s,'skillId'));return !!k&&k.g===STAR_GROUP})
}
const familyRowIds=rawHero=>{
 const carried=own(rawHero,'skills')
 if(!Array.isArray(carried))return []
 const known=new Map(source().map(s=>[s.id,s]))
 return carried.map(s=>own(s,'skillId')).filter(id=>known.get(id)?.g===STAR_GROUP)
}
// Every index a compiled 76050-writing buff can reach, or null when its
// targeting shape is not exactly what the engine reads. Unknown shape is never
// "allow": the caller abstains.
const writerReach=(buff,casterIndex,n)=>{
 if(typeof buff.onEnemy!=='boolean'||!(buff.slots instanceof Map)||
    typeof buff.selfWeight!=='number'||!Number.isFinite(buff.selfWeight))return null
 const indices=new Set()
 for(const [slot,w] of buff.slots){
  if(!Number.isSafeInteger(slot)||typeof w!=='number'||!Number.isFinite(w)||w<0)return null
  const k=slot-1
  if(w>0&&k>=0&&k<n)indices.add(k)
 }
 if(!buff.onEnemy&&buff.selfWeight>0&&casterIndex>=0&&casterIndex<n)indices.add(casterIndex)
 return {foe:buff.onEnemy,indices}
}
// teams: one array per side, in engine order (heroes first, then that side's
// support units), exactly as src/sim41-core.js:85 builds units[j]. rawHeroes:
// the flat raw hero list, unchanged. rawSides: the same raw heroes split per
// side. A side's support units are the units after that side's raw heroes.
// All three are required: unlike the Marshall gate there is no whole-battle
// fallback, because the 4-star front-row filter guard needs the caster's side
// and the caster's index. Returns the named abstention reason, or null when
// the projection may apply.
export function adamCounterDefenseLowStarSafeReason(teams,rawHeroes,rawSides){
 const shapeOK=Array.isArray(teams)&&teams.length===2&&teams.every(team=>Array.isArray(team)&&team.length>0&&
  team.every(u=>Array.isArray(u?.skills)&&u.skills.every(s=>Array.isArray(s?.buffs)&&
   s.buffs.every(b=>b?.effects instanceof Map))))
 if(!shapeOK)return 'unverified-adam-counter-defense-low-star-team-shape'
 if(!Array.isArray(rawHeroes)||!Array.isArray(rawSides)||rawSides.length!==2||!rawSides.every(Array.isArray))
  return 'unverified-adam-counter-defense-low-star-raw-sides'
 const flat=rawSides.flat()
 if(flat.length!==rawHeroes.length||!flat.every((h,i)=>h===rawHeroes[i]))
  return 'unverified-adam-counter-defense-low-star-raw-sides'
 if(rawHeroes.filter(carriesFamilyRow).length>1)
  return 'unverified-adam-counter-defense-low-star-multiple-carriers'
 const casterSides=[0,1].filter(j=>rawSides[j].some(carriesFamilyRow))
 if(casterSides.length!==1)return 'unverified-adam-counter-defense-low-star-caster-side'
 const j=casterSides[0],side=teams[j],casterIndex=rawSides[j].findIndex(carriesFamilyRow)
 if(!(casterIndex>=0&&casterIndex<side.length))return 'unverified-adam-counter-defense-low-star-caster-side'
 // An unreadable carried tier is treated as the widest reach (the 4-star
 // front-row clause), never as the narrowest.
 const ids=familyRowIds(rawSides[j][casterIndex])
 const four=!ids.every(id=>Object.hasOwn(LOW_STARS,id)&&LOW_STARS[id].star<4)
 const n=Math.max(teams[0].length,teams[1].length)
 const candidates=new Set()
 if(casterIndex<n)candidates.add(casterIndex)
 if(four)for(const k of [0,1])if(k<n&&k<side.length)candidates.add(k)
 if(four){
  // The front-row Spike Armor clause carries troop filter 2 (missile). The
  // compiled slot map cannot express it, so a front-row hero of the caster's
  // side that is not a missile unit would be over-reached: abstain.
  for(const k of [0,1]){
   const u=side[k]
   if(!u||u.slot!==k+1||u.gorilla!==false||u.target===false||u.army!=='missile')
    return 'unverified-adam-counter-defense-low-star-front-row-filter'
  }
  // The same rule for the non-hero front-row candidates on the caster's side:
  // that side's Gorilla and any summon after its heroes. An untargetable
  // support unit is not a candidate. The compiled slot map cannot reach a
  // non-hero unit at all, so a unit the rule would include is a recipient the
  // projection would miss, and a unit the rule cannot be applied to (the
  // engine's Gorilla carries no army) is never guessed: both abstain.
  for(let k=rawSides[j].length;k<side.length;k++){
   const u=side[k]
   if(u.target===false)continue
   if(typeof u.army!=='string'||u.army==='missile')
    return 'unverified-adam-counter-defense-low-star-front-row-filter'
  }
 }
 const writers=[]
 teams.forEach((team,s)=>team.forEach((u,c)=>u.skills.forEach(sk=>sk.buffs.forEach(b=>{
  if(b.effects.has(STAT))writers.push({side:s,index:c,buff:b})
 }))))
 for(const w of writers){
  const reach=writerReach(w.buff,w.index,n)
  if(reach===null)return 'unverified-adam-counter-defense-low-star-writer-shape'
  const target=reach.foe?1-w.side:w.side
  if(target!==j)continue
  for(const k of reach.indices)if(candidates.has(k))return 'adam-counter-defense-low-star-76050-collider'
 }
 return null
}
export const adamCounterDefenseLowStarSafe=(teams,rawHeroes,rawSides)=>
 adamCounterDefenseLowStarSafeReason(teams,rawHeroes,rawSides)===null
// The reason the counter mechanism must give when it skips a responder that
// has no na === 1 normal-attack row (a Gorilla or a summon), unless it uses
// that unit's own attack model. Such a responder must never be dropped
// silently and must never crash the counter.
export const ADAM_COUNTER_DEFENSE_NO_NORMAL_ATTACK_REASON='adam-counter-defense-responder-without-normal-attack'
const HEROES=5,FRONT_ROW_CAP=3
// The compiled skill whose source row has na === 1, null when the unit has
// none, undefined when the unit's skill list cannot be read.
const normalAttackSkillOf=u=>{
 const skills=own(u,'skills')
 if(!Array.isArray(skills))return undefined
 const rows=heroSkills[own(u,'id')]?.skills??[]
 for(const sk of skills){
  if(!sk||typeof sk!=='object'||Array.isArray(sk))return undefined
  const id=own(sk,'id')
  if(!Number.isSafeInteger(id))return undefined
  if(rows.some(r=>r.id===id&&r.na===1))return id
 }
 return null
}
const responderOf=(u,index)=>{
 const normalAttackSkillId=normalAttackSkillOf(u)
 if(normalAttackSkillId===undefined)return null
 const unitId=own(u,'id')
 return Object.freeze({index,slot:own(u,'slot'),unitId:Number.isSafeInteger(unitId)?unitId:null,
  kind:index<HEROES?'hero':(u.gorilla===true||own(u,'slot')===GORILLA_SLOT?'gorilla':'summon'),
  frontRow:index<2||index>=HEROES,hasNormalAttack:normalAttackSkillId!==null,normalAttackSkillId})
}
// The counter-arm scope the later engine work consumes. rawRoster and
// compiledLineup are both arrays of two per-side arrays: rawRoster[j] is that
// side's raw heroes in slot order, compiledLineup[j] that side's compiled units
// in engine order (heroes first, then that side's support units, exactly as
// src/sim41-core.js:85 builds units[j]). The responder set is read from the
// carried row and the weapon level:
//   weapon 0-9, carried 502210-502213 (0-3 stars): the caster alone. The source
//     rows put the type-8 counter-state marker 50221x on the caster only, and
//     the source rows take precedence over the owner's front-row ruling here.
//   weapon 0-9, carried 502214 (4 stars) or 502215 (5 stars): the caster plus
//     the front-row candidate set - the heroes in slots 1 and 2, that side's
//     Gorilla and any summon on that side. The source cap of 3 on the
//     front-row type-8 clause is reported as frontRowCap; the helper drops no
//     candidate, because no source fixes the order a cap is applied in.
//   weapon 10-30, carried 502250-502255 or 502270: every targetable unit of
//     the side (the owner's ruling: the whole team). There is no team-wide
//     scope below weapon 10.
// Each responder is {index, slot, unitId, kind, frontRow, hasNormalAttack,
// normalAttackSkillId}: kind is 'hero', 'gorilla' or 'summon'; hasNormalAttack
// is true only when the unit carries a compiled skill whose source row has
// na === 1. A Gorilla or a summon has no such row. The counter mechanism must
// handle a responder with hasNormalAttack false - skip it with the named
// reason ADAM_COUNTER_DEFENSE_NO_NORMAL_ATTACK_REASON or use that unit's own
// attack model - and must never drop it silently or crash on it. An
// untargetable support unit (the drone, target false) is not a responder: it
// cannot be hit. The compiled shape carries no position for a non-hero unit,
// so every targetable non-hero unit on the caster's side is taken as a
// front-row candidate.
// Only sides carrying hero 50022 get responders; the Adam hero's own raw
// weapon must equal the weapon argument; a carried row that contradicts the
// census weapon tier, an unknown carried id, two base rows or any shape this
// function cannot read returns null. Admission (awakening, a receipt, an
// already compiled projection) is the wiring task's job.
export function adamCounterDefenseResponderScope(rawRoster,compiledLineup,weapon){
 if(!Number.isSafeInteger(weapon)||weapon<0||weapon>MAX_WEAPON)return null
 if(!Array.isArray(rawRoster)||rawRoster.length!==2||!rawRoster.every(Array.isArray))return null
 if(!Array.isArray(compiledLineup)||compiledLineup.length!==2||!compiledLineup.every(Array.isArray))return null
 const known=new Map(source().map(s=>[s.id,s]))
 const sides=[]
 for(let j=0;j<2;j++){
  const raw=rawRoster[j],team=compiledLineup[j]
  if(raw.length!==HEROES||team.length<HEROES)return null
  for(let k=0;k<HEROES;k++){
   const h=raw[k],u=team[k]
   if(!h||typeof h!=='object'||!u||typeof u!=='object')return null
   if(own(h,'id')!==own(u,'id')||u.slot!==k+1||u.gorilla!==false||u.target===false)return null
  }
  // Every unit after the five heroes must be readable; the targetable ones are
  // that side's Gorilla and summons.
  const candidates=[]
  for(let k=HEROES;k<team.length;k++){
   const u=team[k]
   if(!u||typeof u!=='object'||Array.isArray(u)||!Number.isSafeInteger(own(u,'slot')))return null
   if(u.target!==false)candidates.push(k)
  }
  const owners=[0,1,2,3,4].filter(k=>own(raw[k],'id')===HERO)
  if(owners.length>1)return null
  if(owners.length===0){sides.push(Object.freeze({side:j,carriesAdam:false,responders:Object.freeze([])}));continue}
  const owner=owners[0]
  if(own(raw[owner],'weapon')!==weapon)return null
  const carried=own(raw[owner],'skills')
  if(!Array.isArray(carried)||!carried.length)return null
  const ids=carried.map(s=>own(s,'skillId'))
  if(ids.some(id=>!Number.isSafeInteger(id)||!known.has(id)))return null
  const base=ids.filter(id=>known.get(id).g===STAR_GROUP)
  const ew=ids.filter(id=>REPLACED_GROUPS.includes(known.get(id).g))
  if(!base.length&&!ew.length)return null
  let rule,indices,skillId,star
  if(weapon<WEAPON_REPLACED_FROM){
   // The census keeps the base family at weapon 0-9 only: an exclusive-weapon
   // row here, or anything but exactly one base row, is a contradiction.
   if(ew.length||base.length!==1)return null
   skillId=base[0];star=known.get(skillId).s??0
   const casterOnly=star<4
   rule=casterOnly?'caster':'caster-plus-front-row'
   indices=[...new Set(casterOnly?[owner]:[owner,0,1,...candidates])].sort((a,b)=>a-b)
  } else {
   // From exclusive weapon 10 the census replaces 502210 with 502250: a base
   // row here is a contradiction.
   if(base.length||!ew.length)return null
   skillId=ew[0];star=known.get(skillId).s??null
   rule='whole-team';indices=[0,1,2,3,4,...candidates]
  }
  const responders=indices.map(k=>responderOf(team[k],k))
  if(responders.some(r=>r===null))return null
  sides.push(Object.freeze({side:j,carriesAdam:true,ownerSlot:owner+1,skillId,star,rule,frontRowCap:FRONT_ROW_CAP,
   responders:Object.freeze(responders)}))
 }
 if(!sides.some(s=>s.carriesAdam))return null
 return Object.freeze({weapon,teamWide:weapon>=WEAPON_REPLACED_FROM,sides:Object.freeze(sides)})
}
export const ADAM_COUNTER_DEFENSE_LOW_STAR_IDS=LOW_STAR_IDS
export const ADAM_COUNTER_DEFENSE_LOW_STAR_STAT=STAT
export const ADAM_COUNTER_DEFENSE_LOW_STAR_WINDOW_MS=COUNTER_WINDOW_MS
export const ADAM_COUNTER_DEFENSE_LOW_STAR_WEAPON_TIER=WEAPON_REPLACED_FROM
