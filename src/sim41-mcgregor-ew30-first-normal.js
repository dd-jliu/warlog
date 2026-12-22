// One first-dispatch estimate from the exact ordinary-v8 EW30 lineage in
// FINDINGS §34 and the pinned 1.0.328 501375 row. No projectile inference.
import { heroSkills } from './dict/heroskills.js'
import { weaponSkillCaps } from './dict/weaponcaps.js'
import { skillOf } from './skillmodel.js'
import { castIntervalOf } from './castinterval.js'
import { hasNoncombinedOpening } from './read.js'
import { originalOpeningWire } from './opening-wire.js'

const HERO=50013, SKILL=501375, EFFECT=5013750, RATE=75650, TACTIC_RATE=75750
const RANK=26, EW=30, LEVEL=40, FORMATION=3, POOLED=1000, FIRST=1350, REPEAT=1350
const LATE_SKILL=501361, LATE_MARKER=501332, LATE_MS=8272, LATE_WINDOW_MS=24544
const KIND='mcgregor-ew30-first-normal'
const catalog=new Map((heroSkills[HERO]?.skills??[]).map(row=>[row.id,row]))
const source=catalog.get(SKILL), fitted=skillOf(SKILL), interval=castIntervalOf(SKILL)
const sourceOK=source?.g===501370&&source.s===5&&source.nr===RANK&&source.na===1&&source.at===1&&
  source.cd===FIRST&&source.iv===REPEAT&&!source.tt&&!source.pv&&weaponSkillCaps[EW]===LEVEL&&
  fitted?.heroes?.length===1&&fitted.heroes[0]===HERO&&fitted.firstCastMs===FIRST&&fitted.intervalMs===POOLED&&
  fitted.damageOverAttack?.n>0&&fitted.damageOverAttack?.median>0&&
  interval?.from==='table'&&interval.ms===REPEAT
const skillFields=['skillId','skillLv','slot'], effectFields=['effectId','value'], gearFields=['equipId','equipLv','promote']
const stages=new Map([[SKILL,[1,LEVEL]],[501355,[2,LEVEL]],[501325,[3,LEVEL]],[501330,[4,1]]])
const children=new Set([501360,501361,501362])
const typed=(field,value)=>field?.status==='present'&&Object.is(field.value,value)
const absentOrZero=field=>field?.status==='absent'||typed(field,0)
const sameRows=(a,b,fields)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
  Array.from(a).every((x,i)=>x&&b[i]&&fields.every(key=>Object.is(x[key],b[i][key])))

export function isMcgregorEw30FirstNormalCarry(raw) {
  if(!sourceOK||raw?.id!==HERO||raw.star!==RANK||raw.weapon!==EW||
     (raw.unitType!=null&&raw.unitType!==1)||(raw.awakenLv!=null&&raw.awakenLv!==0)||
     !Number.isSafeInteger(raw.hp)||raw.hp<=0||
     !Array.isArray(raw.skills)||raw.skills.length<1||raw.skills.length>7||
     !Array.isArray(raw.effects)||raw.effects.length<1||
     raw.effects.some(e=>!Number.isSafeInteger(e?.effectId)||e.effectId<=0||
       e.effectId===RATE||!Number.isFinite(e.value))||
     new Set(raw.effects.map(e=>e.effectId)).size!==raw.effects.length)return false
  const slots=new Set(), ids=new Set()
  for(const s of raw.skills) {
    const id=s?.skillId, slot=s?.slot, lv=s?.skillLv, expected=stages.get(id)
    if(!Number.isSafeInteger(lv)||lv<1||ids.has(id)||slots.has(slot)||
        !(expected ? slot===expected[0]&&lv===expected[1] :
          children.has(id)&&lv===1&&Number.isSafeInteger(slot)&&slot>=5&&slot<=7))return false
    ids.add(id);slots.add(slot)
  }
  return [...stages.keys(),...children].every(id=>ids.has(id))
}

// The normalized all-view match and the parser snapshot are both needed.
// A cached object, a coherently edited trio, or omitted attack-speed data
// parsed from an unknown/malformed field cannot substitute for this scope.
export function openedMcgregorEw30FirstNormal(input, report) {
  if(!hasNoncombinedOpening(report)||report.type!==8||report.version!==8||
     typeof input?.reportId!=='string'||input.reportId!==report.id||(input.side!==0&&input.side!==1)||
     !Array.isArray(input.heroes)||input.heroes.length!==5||
     !Array.isArray(report.sides)||report.sides.length!==2||
     !report.sides.every(s=>s?.npc===false&&s.monster===0&&Array.isArray(s.heroes)&&s.heroes.length===5)||
     !Array.isArray(report.units))return null
  const before=report.sides[input.side].heroes
  const i=input.heroes.findIndex(isMcgregorEw30FirstNormalCarry)
  if(i+1!==FORMATION||new Set(input.heroes.map(h=>h?.id)).size!==5)return null
  const matched=input.heroes.every((hero,k)=>{
    const slot=k+1, index=input.side*5+slot, source=before[k]
    const stored=report.units.filter(u=>u?.index===index), unit=stored[0]
    const raw=originalOpeningWire(report,{reportId:input.reportId,side:input.side,slot,heroId:hero?.id})
    const p=raw?.projection
    if(!p||stored.length!==1||unit.heroId!==hero.id||source?.id!==hero.id||source.unitIndex!==index||
       unit.unitType!==1||unit.summonId!==0||(hero.unitType!=null&&hero.unitType!==1)||
       !Number.isSafeInteger(p.hp)||p.hp<=0||
       ![hero,source,unit].every(h=>Object.is(h.hp,p.hp)&&sameRows(h.effects,p.effects,effectFields))||
       ![hero,source].every(h=>sameRows(h.gear,p.gear,gearFields)))return false
    if(k!==i)return true
    return typed(raw.rank,RANK)&&typed(raw.weapon,EW)&&absentOrZero(raw.summon)&&absentOrZero(raw.awakening)&&
      raw.attackSpeed.status==='unobserved'&&raw.skillCarry.status==='present'&&
      [hero,source,unit].every(h=>h.weapon===EW&&(h.awakenLv==null||h.awakenLv===0)&&
        sameRows(h.skills,raw.skillCarry.rows,skillFields))&&source.star===RANK&&unit.rankLv===RANK
  })
  return matched?{slot:i+1}:null
}

export function isMcgregorEw30FirstNormal(row) {
  return row?.kind===KIND&&row.heroId===HERO&&row.skillId===SKILL&&row.effectId===EFFECT&&
    row.weaponLevel===EW&&row.skillLevel===LEVEL&&row.rank===RANK&&(row.side===0||row.side===1)&&
    row.slot===FORMATION&&row.stockFirstMs===POOLED&&row.firstMs===FIRST&&row.repeatMs===REPEAT
}

// The exact EW30 same-actor self marker is first dispatched at 8272 ms,
// after the 1350 ms opening boundary. The native queue starts at each
// skill's own .at, advances only its selected dispatch, and does not
// consume these speed keys. This discriminates a late modeled writer
// from an opening-speed claim about the game.
function exactDelayedSelfWriter(s,b) {
  const d=catalog.get(LATE_SKILL), learned=skillOf(LATE_SKILL), t=castIntervalOf(LATE_SKILL)
  return d?.g===LATE_SKILL&&d.at===2&&d.ml===1&&d.bf==='501331|501332'&&
    d.pc==='1|1'&&d.pn==='1|1'&&!d.tt&&!d.pv&&!d.tp&&
    learned?.heroes?.length===1&&learned.heroes[0]===HERO&&learned.firstCastMs===LATE_MS&&
    learned.intervalMs===LATE_MS&&t?.ms===LATE_MS&&t.from==='log'&&
    s.id===LATE_SKILL&&s.at===LATE_MS&&s.every===LATE_MS&&s.at>FIRST&&
    s.ratio===0&&s.enemyCount===0&&s.shield===null&&s.buffs.length===1&&
    b.id===LATE_MARKER&&b.every===LATE_WINDOW_MS&&b.onEnemy===false&&b.count===1&&
    b.selfWeight===23&&b.slots instanceof Map&&b.slots.size===0&&
    b.effects.size===2&&b.effects.get(RATE)===-.25&&b.effects.get(75968)===-.25
}
function onlyDelayedSelfSpeed(lineups,support,caster) {
  let known=0
  for(const u of [...lineups,...support].flat())for(const s of u.skills)for(const b of s.buffs) {
    if(!(b?.effects instanceof Map))return false
    if(!b.effects.has(RATE)&&!b.effects.has(TACTIC_RATE))continue
    if(u!==caster||!exactDelayedSelfWriter(s,b))return false
    known++
  }
  return known===1
}

// Only the first dispatch changes. The stock basic's later interval,
// selection weights, RNG procedure, ratio, and all other event fields stay.
export function mcgregorEw30FirstNormalChanges(pair,reports,lineups,support) {
  if(!Array.isArray(reports)||reports.length!==2)return []
  const changes=[]
  for(const [side,input] of pair.entries()){
    if(!reports[side])continue
    const scope=openedMcgregorEw30FirstNormal(input,reports[side])
    if(!scope)continue
    const {slot}=scope, unit=lineups[side]?.[slot-1], exact=unit?.skills?.filter(s=>s.id===SKILL)??[]
    const sk=exact[0]
    if(unit?.id!==HERO||unit.slot!==slot||unit.target===false||exact.length!==1||
       sk.at!==POOLED||sk.every!==REPEAT||!(sk.ratio>0)||sk.enemyCount!==1||
       sk.buffs.length!==0||sk.shield!==null||!onlyDelayedSelfSpeed(lineups,support,unit))continue
    changes.push({kind:KIND,basis:'exact-ew30-table-and-one-archived-lineage',
      side,slot,heroId:HERO,skillId:SKILL,effectId:EFFECT,weaponLevel:EW,skillLevel:LEVEL,rank:RANK,
      stockFirstMs:POOLED,firstMs:FIRST,repeatMs:REPEAT})
  }
  return changes
}

const notes={
 zh:'按同条件战报与技能表估算：若释放普攻，首发为 1.35 秒，后续间隔仍为 1.35 秒。原始战报未记录攻速，这里是发起时间，不是命中时间。',
 en:'Estimate from a matching report and the skill table: if he attacks, his first basic attack is issued at 1.35 s. The repeat interval stays 1.35 s. The report did not record an attack-speed value. This is dispatch time, not impact time.',
 de:'Schätzung anhand eines passenden Berichts und der Fähigkeitstabelle: Falls er angreift, startet sein erster Standardangriff nach 1,35 s. Das Intervall bleibt 1,35 s. Der Bericht enthält keinen Wert zum Angriffstempo; angegeben ist der Startzeitpunkt, nicht der Trefferzeitpunkt.'
}
export function mcgregorEw30FirstNormalNotes(applied,lang) {
  const local=Object.hasOwn(notes,lang)?lang:'en'
  return (applied??[]).filter(isMcgregorEw30FirstNormal).map(row=>
    'AB'[row.side]+' '+(local==='zh'?'麦格雷戈：':'McGregor: ')+notes[local])
}
