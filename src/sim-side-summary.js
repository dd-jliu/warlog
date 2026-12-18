import { esc } from './format.js'
import { ARMY_ORDER, armyMix, playerParts } from './players.js'

const letters={missile:'M',air:'A',tank:'T',other:'?'}
const copy={
 zh:{lineup:'阵容',army:'兵种',power:'战报战力',missing:'未记录',million:'百万',missile:'导弹',air:'飞机',tank:'坦克',other:'未知兵种'},
 en:{lineup:'Lineup',army:'Vehicle types',power:'Recorded power',missing:'not recorded',million:'million',missile:'Missile',air:'Aircraft',tank:'Tank',other:'unknown type'},
 de:{lineup:'Aufstellung',army:'Fahrzeugtypen',power:'Erfasste Kampfkraft',missing:'nicht erfasst',million:'Millionen',missile:'Raketenfahrzeuge',air:'Flugzeuge',tank:'Panzer',other:'unbekannter Typ'}
}

export function simulationSideSummary(player, heroes=player?.heroes){
 if(!player)return null
 const lineup={...player,heroes}
 const mix=armyMix(lineup)
 const types=ARMY_ORDER.filter(t=>mix[t]>0).sort((a,b)=>mix[b]-mix[a]||ARMY_ORDER.indexOf(a)-ARMY_ORDER.indexOf(b))
 if(mix.other)types.push('other')
 const counts=types.map(type=>({type,count:mix[type]}))
 const rawPower=player.power
 const recordedPower=typeof rawPower==='number'?rawPower:
  typeof rawPower==='string'&&/^\d+(?:\.\d+)?$/.test(rawPower.trim())?Number(rawPower):NaN
 const millions=Number.isFinite(recordedPower)&&recordedPower>=0?(recordedPower/1e6).toFixed(2):null
 return {initials:playerParts(lineup).heroes||'—',army:counts.map(({type,count})=>count+letters[type]).join('+')||'—',
  counts,millions,power:millions===null?'—':millions+'M'}
}

// The result HTML is kept when a user edits the next lineup. Each language
// already has text in the snapshot; root document lang selects the current one.
export function simulationSideSummaryHtml(summary){
 if(!summary)return ''
 const {initials,army,counts,millions,power}=summary
 const readable=Object.entries(copy).map(([lang,c])=>{
  const lineup=initials==='—'?c.missing:Array.from(initials).join(' ')
  const mix=counts.map(({type,count})=>count+' '+c[type]).join(', ')||c.missing
  const p=millions===null?c.missing:new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(millions))+' '+c.million
  return '<span class=sim-meta-a11y lang='+lang+'>'+esc(c.lineup+': '+lineup+'. '+c.army+': '+mix+'. '+c.power+': '+p+'.')+'</span>'
 }).join('')
 return '<span class=sim-side-meta translate=no><span class=sim-meta-code aria-hidden=true><span>'+esc(initials)+
  '</span> / <span>'+esc(army)+'</span> / <span>'+esc(power)+'</span></span>'+readable+'</span>'
}
