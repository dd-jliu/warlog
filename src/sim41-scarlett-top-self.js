// Five-star Flame Barrier already casts. Adjust only its actual self grant.
import { heroSkills } from './dict/heroskills.js'
import { skillOf } from './skillmodel.js'
import { openedScarlettTopSelf } from './sim41-scarlett-opening-evidence.js'
import { heroes } from './dict/heroes.js'
import { skillName } from './dict/skillnames.js'

const HERO=50026, SKILL=502615, ALLY=502635, STAT=76050, STOCK=9000
const ALLY_STOCK=9090, KIND='scarlett-top-self-window', VERSION='1.0.328'
export const SCARLETT_TOP_WINDOW=9000
const admitted=new WeakMap()
const def=heroSkills[HERO]?.skills.find(row=>row.id===SKILL), fit=skillOf(SKILL)
const tableMatches=def?.g===502610 && def.s===5 && def.nr===26 && def.ml===30 && def.at===2 &&
  def.bf==='502615|502600|502635' && def.pn==='1|1|1' && def.pc==='1|10|10' &&
  def.tc==='0|0|0' && def.oc==='0|1|1' && def.cd===10000 && def.iv===10000 &&
  def.dp?.[0]?.[0]===.18 && def.dp[0][1]===.002 &&
  fit?.heroes?.length===1 && fit.heroes[0]===HERO && fit.firstCastMs===9090 && fit.intervalMs===9090 &&
  fit.buffs?.[SKILL]?.durationMs===STOCK && fit.buffs[SKILL].effects?.[STAT]?.value===.24
const exactMap=(m,entries)=>m instanceof Map && m.size===entries.length && entries.every(([k,v])=>m.get(k)===v)
const allySlots=[[2,2],[3,8],[4,30],[5,10]]
const ownMarker=b=>b?.id===SKILL && b.every===STOCK && b.onEnemy===false && b.count===1 &&
  b.selfWeight===78 && exactMap(b.slots,[]) && exactMap(b.effects,[[STAT,.24]])
function stockCast(unit) {
  const casts=unit?.skills?.filter(s=>s.id>=502610 && s.id<=502615)
  if (unit?.id!==HERO || unit.army!=='tank' || unit.gorilla!==false || unit.target===false || casts?.length!==1) return null
  const cast=casts[0], b=cast.buffs?.[1]
  return cast.id===SKILL && cast.at===9090 && cast.every===9090 && cast.ratio===0 && cast.enemyCount===0 &&
    cast.gorilla===0 && cast.rule===null && cast.buffs?.length===2 && ownMarker(cast.buffs[0]) &&
    b?.id===ALLY && b.every===ALLY_STOCK && b.count===1 && b.onEnemy===false && b.selfWeight===0 &&
    exactMap(b.slots,allySlots) && exactMap(b.effects,[[STAT,.30]]) ? cast : null
}
export function scarlettTopScopes(sides,reports,compiled) {
  if (!tableMatches || !Array.isArray(reports) || reports.length!==2) return [null,null]
  return sides.map((player,side)=>{
    const proof=openedScarlettTopSelf(reports[side],player), team=compiled[side]
    if (!proof || team?.length!==5 || !team.every((u,i)=>u?.id===player.heroes[i].id && u.slot===i+1 &&
      u.hp===player.heroes[i].hp && u.target!==false && u.gorilla===false)) return null
    const caster=team[proof.slot-1], cast=stockCast(caster)
    if (!cast) return null
    const scope=Object.freeze({side,slot:proof.slot})
    admitted.set(scope,{caster,cast,buff:cast.buffs[0]})
    return scope
  })
}
export function usesScarlettTopWindow(scope,caster,cast,buff) {
  const original=admitted.get(scope)
  return original && original.caster===caster && original.cast===cast && original.buff===buff &&
    caster.slot===scope.slot && cast===stockCast(caster)
}
export function scarlettTopReceipt(scope,grants) {
  return admitted.has(scope) && Number.isSafeInteger(grants) && grants>0 ?
    {kind:KIND,side:scope.side,slot:scope.slot,heroId:HERO,skillId:SKILL,effectId:5026150,markerId:SKILL,
      statId:STAT,stockMs:STOCK,nominalMs:SCARLETT_TOP_WINDOW,grants,evidence:'skill-table-estimate',
      reportVerified:false,sourceVersion:VERSION}:null
}
export function isScarlettTopReceipt(row) {
  return row?.kind===KIND && row.heroId===HERO && row.skillId===SKILL && row.effectId===5026150 &&
    row.markerId===SKILL && row.statId===STAT && row.stockMs===STOCK && row.nominalMs===SCARLETT_TOP_WINDOW &&
    (row.side===0||row.side===1) && Number.isInteger(row.slot) && row.slot>=1 && row.slot<=5 &&
    Number.isSafeInteger(row.grants) && row.grants>0 && row.evidence==='skill-table-estimate' &&
    row.reportVerified===false && row.sourceVersion===VERSION
}
const notes={
 zh:'自身减伤已生效。技能表估算每次持续 9 秒；该星级的实战时长尚未验证。队友减伤和护盾不变。',
 en:'Self damage reduction was applied. The skill table gives it 9 seconds per grant; that duration is unverified in battles at this rank. Ally protection and shields are unchanged.',
 de:'Eigene Schadensreduktion wurde gewährt. Laut Fähigkeitstabelle dauert sie je Anwendung 9 Sekunden; für diesen Rang ist das im Kampf nicht bestätigt. Schutz für Verbündete und Schilde bleiben unverändert.'
}
export function scarlettTopNotes(applied,language) {
  const lang=Object.hasOwn(notes,language)?language:'en'
  return (applied??[]).filter(isScarlettTopReceipt).map(row=>'AB'[row.side]+' '+(heroes[HERO]?.[lang]??heroes[HERO]?.name??'Scarlett')+
    ' · '+skillName(SKILL,lang)+(lang==='zh'?'：':': ')+notes[lang])
}
