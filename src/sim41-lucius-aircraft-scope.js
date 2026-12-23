// V4.1: only an already opened original ordinary PvP side can verify this narrow recipient scope.
import { heroSkills } from './dict/heroskills.js'
import { heroArmy } from './lookup.js'

const HERO=50021, AIR=502119, MAIN=502115, STAT=76052
const branches=new Map([[502155,{g:502150,min:10,max:29,shield:502120}],[502165,{g:502160,min:30,max:30,shield:502122}]])
const catalog=new Map(heroSkills[HERO].skills.map(s=>[s.id,s]))
const eq=(a,b)=>a===b
const integer=x=>Number.isSafeInteger(x)&&x>=0
const one=xs=>xs.length===1?xs[0]:null
const sameSkills=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
  a.every((r,i)=>r&&b[i]&&['skillId','skillLv','slot'].every(k=>eq(r[k],b[i][k])))
const isTeam=id=>[502110,502150,502160].includes(catalog.get(id)?.g)

function originalTeam(player, original) {
  if(typeof player?.reportId!=='string'||original?.id!==player.reportId||
    original.type!==8||original.version!==8||![0,1].includes(player.side)||
    !Array.isArray(original.sides)||original.sides.length!==2||
    !original.sides.every(s=>s?.npc===false&&s.monster===0&&s.heroes?.length===5)||
    !Array.isArray(player.heroes)||player.heroes.length!==5||!Array.isArray(original.units))return null
  const bySlot=original.sides[player.side].heroes
  const knownIds=new Set()
  const originalUnits=[]
  for(let i=0;i<5;i++){
    const current=player.heroes[i], prev=bySlot[i], originalIndex=player.side*5+i+1
    const unit=one(original.units.filter(u=>u?.index===originalIndex))
    if(!integer(current?.id)||!current.id||knownIds.has(current.id)||prev?.id!==current.id||
      prev.unitIndex!==originalIndex||unit?.heroId!==current.id||unit.unitType!==1||unit.summonId!==0)return null
    knownIds.add(current.id);originalUnits.push(unit)
  }
  return {bySlot,originalUnits}
}

/** Same report/side, ordinary v8, original owner/regular roster and exact carry. */
export function openedLuciusAirOnlyScopes(sides, originalReports){
  if(!Array.isArray(sides)||sides.length!==2||!Array.isArray(originalReports)||originalReports.length!==2)return []
  const scopes=[]
  for(const [side,p] of sides.entries()){
    const check=originalTeam(p,originalReports[side])
    if(!check)continue
    for(const [i,current] of p.heroes.entries()){
      if(current.id!==HERO)continue
      const old=check.bySlot[i], unit=check.originalUnits[i]
      const raw=Array.isArray(current.skills)?one(current.skills.filter(r=>isTeam(r?.skillId))):null
      const rule=branches.get(raw?.skillId), d=catalog.get(raw?.skillId), w=current.weapon
      if(!rule||!integer(w)||w<rule.min||w>rule.max||old.weapon!==w||unit.weapon!==w||
        !integer(raw.skillLv)||!raw.skillLv||!integer(raw.slot)||
        current.skills.filter(s=>s?.slot===raw.slot).length!==1||
        !sameSkills(current.skills,old.skills)||!sameSkills(current.skills,unit.skills)||
        d?.g!==rule.g||d.s!==5||d.tc!=='0|3|0'||d.bf!==[MAIN,AIR,rule.shield].join('|'))continue
      scopes.push({side,slot:i+1,skillId:raw.skillId,weapon:w,originals:p.heroes.map(h=>h.id)})
    }
  }
  return scopes
}

/** Caller passes only the scopes above; consume precisely the already-selected write. */
export function excludesLuciusAircraftMarker(scopes, frame){
  if(frame?.hero!==HERO||frame.ownerRegular!==true||frame.targetRegular!==true||
    frame.side!==frame.ownerSide||frame.onEnemy!==false||frame.marker!==AIR||
    !(frame.effects instanceof Map)||frame.effects.size!==1||frame.effects.get(STAT)!==.15||
    frame.targetSlot<1||frame.targetSlot>5||!integer(frame.targetSlot))return false
  const s=one(scopes.filter(x=>x.side===frame.ownerSide&&x.slot===frame.ownerSlot&&x.skillId===frame.skillId))
  const army=heroArmy(frame.targetHero)
  return !!s&&s.originals[frame.targetSlot-1]===frame.targetHero&&
    frame.targetArmy===army&&(army==='tank'||army==='missile')
}

// Receipt for the runtime counter luciusAircraftExcludedRecipients. The core
// tallies excluded recipients without a side, so the receipt stays side-less.
export const LUCIUS_AIRCRAFT_EXCLUSION_KIND = 'lucius-aircraft-recipient-excluded'
export function luciusAircraftExcludedReceipt(count) {
  return Number.isSafeInteger(count) && count > 0
    ? { kind: LUCIUS_AIRCRAFT_EXCLUSION_KIND, heroId: HERO, markerId: AIR, excludedRecipients: count }
    : null
}
export function isLuciusAircraftExcludedReceipt(row) {
  return row?.kind === LUCIUS_AIRCRAFT_EXCLUSION_KIND && row.heroId === HERO && row.markerId === AIR &&
    Number.isSafeInteger(row.excludedRecipients) && row.excludedRecipients > 0
}
