import { esc, fmt } from './format.js'
import { icons } from './dict/icons.js'
import { heroes } from './dict/heroes.js'
import { portraits } from './dict/portraits.js'
import { skills as skillTable } from './dict/skills.js'
import { skillIcons } from './dict/skillicons.js'
import { weaponSkillCaps } from './dict/weaponcaps.js'
import { weaponFaces } from './dict/weaponfaces.js'
import { weaponBuffIcons } from './dict/weaponbuffs.js'
import { weapons } from './dict/weapons.js'
import { equipment } from './dict/equipment.js'
import { components } from './dict/components.js'
import { droneSkinFor } from './dict/drone.js'
import { gearRank } from './gear.js'
import { bondGrades, dominatorTrains } from './dict/dominator.js'
import { TRAININGS, dominatorRankBand } from './dominator.js'
import { dominatorRankArt, dominatorLaurel } from './dict/dominator-art.js'
export const paths={1:'M3 18l5-7 2 2L20 3l2 2-10 10 2 2-7 4z',2:'M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM12 6v12',3:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M2 9h3m-3 6h3m4 4v3m6-3v3m4-13h3m-3 6h3',4:'M12 12l8-6A10 10 0 1 1 15 3M12 7a5 5 0 1 0 5 5',skill:'M14 2L4 14h7l-1 8 10-12h-7z',tech:'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'}
export function iconImage(name, kind){return icons[name]?'<img class="iconimg" alt="" src="'+icons[name]+'">':icon(kind)}
export function icon(k){return '<svg aria-hidden="true" class="symbol s'+k+'" viewBox="0 0 24 24"><path d="'+(paths[k]||paths.star)+'"/></svg>'}
export function portrait(name){
 if(!name)return ''
 if(portraits[name])return portraits[name]
 const base=name.replace(/_(awaken|ur|zw)$/,''),leaf=base.split('/').pop()
 if(portraits[base])return portraits[base]
 if(portraits[leaf])return portraits[leaf]
 const lower=leaf.toLowerCase(),key=Object.keys(portraits).find(k=>k.toLowerCase()===lower)
 return key?portraits[key]:''
}
// The unique weapon changes the hero model at level 1, 10, 20 and 30; the game
// shows the tier 4 portrait from level 30 on, and only for the heroes that have one.
export const weaponMaxed=level=>(level||0)>=30
export function face(id,weaponLevel){
 const special=weaponMaxed(weaponLevel)?weaponFaces[id]:null
 const src=(special&&portrait(special))||portrait(heroes[id]?.icon)
 return src?'<img class=face alt="" src="'+src+'">':''
}
// The game draws a hero's rank as 0 to 5 stars: every five rank levels add one and the
// first five levels show none (wire rank 26 is five stars; rank 1 and 5 show none).
export const heroStars=rankLv=>{const r=Number(rankLv);return Number.isFinite(r)&&r>0?Math.min(5,Math.max(0,Math.floor((r-1)/5))):0}
export function starRow(rankLv){
 const n=heroStars(rankLv)
 return '<span class="hstars" data-stars="'+n+'" aria-label="星级">'+Array.from({length:n},()=>'<svg class="hstar" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths.star+'"/></svg>').join('')+'</span>'
}
// The unique weapon switches icon at level 10, 20 and 30; level 0 means the hero has none.
export const weaponTier=level=>{const l=Number(level)||0;return l>=30?3:l>=20?2:l>=10?1:l>=1?0:-1}
export function weaponIcon(id,level){
 const tier=weaponTier(level)
 return tier>=0?(weapons[id]?.[tier]||''):''
}
// The weapon card: blue face with the weapon image, the level in the lower-right corner
// and the hero portrait in a gold frame overlapping the upper-left corner. A hero with
// no weapon shows no card; a hero without a mapped icon falls back to the generic icon.
export function weaponCard(id,level){
 const l=Number(level)||0
 if(l<=0)return ''
 const src=weaponIcon(id,l)||icons.icon_hero_weapons||''
 const hero=face(id,l)
 return '<span class="wcard" aria-label="专武 Lv.'+l+'"><span class="wface">'+
  (src?'<img class="wimg" alt="" src="'+src+'">':'<span class="wimg wnone"></span>')+
  '<span class="wlv" translate="no">Lv.'+l+'</span></span>'+
  (hero?'<span class="whero">'+hero+'</span>':'')+
  '</span>'
}
// Unique weapon strengthen badges: slot 1 is attack, slot 2 HP and slot 3 defense.
// Each badge is the boost glyph with its strengthen level underneath; the game shows
// only the glyph and the number. The icon registry is keyed by slot and is empty
// until the three bitmaps exist, so an unregistered slot keeps the number and draws
// no image. A hero without a weapon, absent data or a non-positive level draws nothing.
const WEAPON_BUFF_LABELS={1:'专武攻击强化',2:'专武生命强化',3:'专武防御强化'}
export const weaponBuffIcon=slot=>weaponBuffIcons[slot]||''
export function weaponBuffSlots(list){
 const bySlot=new Map()
 for(const entry of Array.isArray(list)?list:[]){
  const slot=entry?.slot,lv=entry?.lv
  if(typeof slot!=='number'||!Number.isInteger(slot)||slot<1||slot>3)continue
  if(typeof lv!=='number'||!Number.isInteger(lv)||lv<=0)continue
  if(!bySlot.has(slot))bySlot.set(slot,lv)
 }
 return [...bySlot].sort((a,b)=>a[0]-b[0]).map(([slot,lv])=>({slot,lv}))
}
export function weaponBuffBadges(strengthen,weaponLevel){
 if(!(Number.isFinite(weaponLevel)&&weaponLevel>0))return ''
 const slots=weaponBuffSlots(strengthen)
 if(!slots.length)return ''
 return '<span class="wbuffs">'+slots.map(({slot,lv})=>{
  const src=weaponBuffIcon(slot)
  return '<span class="wbuff" data-slot="'+slot+'" aria-label="'+WEAPON_BUFF_LABELS[slot]+' '+lv+'"><span class="wbuff-hex'+(src?' has-icon':'')+'">'+
   (src?'<img class="wbuff-icon" alt="" src="'+src+'">':'')+
   '</span><b class="wbuff-lv">'+lv+'</b></span>'
 }).join('')+'</span>'
}
// Weapons: icon with the promotion row underneath. The game packs stars and
// tier into one promotion code and draws five slots, one gem per five steps.
export const gearStars=promote=>Math.min(5,Math.max(0,gearRank(promote).stars))
export function gearTile(g,attrs){
 const e=equipment[g.equipId]||{},src=icons[e.icon]||'',stars=gearStars(g.promote)
 const row=Array.from({length:5},(_,i)=>'<i'+(i<stars?'':' class=off')+'></i>').join('')
 const a=typeof attrs==='function'?attrs(g):attrs||null,cls='gtile q'+(e.quality||0)+(a&&a.chosen?' chosen':'')
 const inner=(src?'<img alt="" src="'+src+'">':'')+'<span class=pips>'+row+'</span>'
 return a&&a.onclick?'<button type=button class="'+cls+'" onclick="'+a.onclick+'">'+inner+'</button>':'<span class="'+cls+'">'+inner+'</span>'
}
// The promotion gem from the game's equipment atlas is inlined once as a CSS
// variable, so a tile only carries five empty tags instead of five data URLs.
// Empty slots reuse the same sprite, dimmed by the stylesheet.
export function pipStyle(){
 const gem=icons.equip_promote_gem
 return gem?'.gtiles{--gear-gem:url('+gem+')}':''
}
function annotatedTile(tile, annotation){
 return annotation?'<span class="growth-tile">'+tile+annotation+'</span>':tile
}
export function gearTiles(list=[],attrs,annotate){
 return '<div class=gtiles>'+list.map((g,i)=>annotatedTile(gearTile(g,attrs?attrs(g,i):null),annotate?.(g))).join('')+'</div>'
}
// Drone components reuse the gear tile without the promotion row: icon plus level.
// The report carries the experience earned inside the current level, and the table
// says how much the next level needs. Levels 1-7 upgrade with materials only and
// level 12 is the cap, so those have no progress and return null.
export function componentPercent(c){
 const need=components[c.id]?.need||0
 return need>0&&c.exp!=null?Math.min(100,Math.max(0,Math.round(c.exp/need*100))):null
}
export function componentTile(c,name){
 const info=components[c.id]||{},src=icons[info.icon]||'',level=c.level||info.level||0,pct=componentPercent(c)
 const tip=[name,'Lv.'+level,pct==null?'':pct+'%'].filter(Boolean).join(' · ')
 return '<span class="gtile q'+(info.quality||0)+'"'+(tip?' title="'+esc(tip)+'"':'')+'>'+(src?'<img alt="" src="'+src+'">':'')+'<em>Lv.'+level+'</em>'+(pct==null?'':'<b class=pct>'+pct+'%</b>')+'</span>'
}
export function componentTiles(list=[],nameFor,annotate){
 return '<div class=gtiles>'+list.map(c=>annotatedTile(componentTile(c,nameFor?nameFor(c):''),annotate?.(c))).join('')+'</div>'
}
// The report carries every skill the hero has, including the ones the unique
// weapon adds later. The game shows slots 1 to 4 only.
export const heroSkillSlots=list=>(list||[]).filter(v=>(v.slot||0)>=1&&(v.slot||0)<=4).sort((a,b)=>(a.slot||0)-(b.slot||0))
// Skills: icon with the level underneath, nothing else. The unique weapon
// raises the cap of the hero's first three skills, and the weapon table carries
// that cap per weapon level; without a weapon the skill's own maxLevel applies.
// The last slot is the hero's one-level skill, so that tile always reads MAX.
export function skillCap(weaponLevel,skillId){
 const own=skillTable[skillId]?.[0]||0
 if(!weaponLevel)return own
 return weaponSkillCaps[weaponLevel]||Math.max(...Object.values(weaponSkillCaps))
}
export function skillTile(v,isLast,cap){
 const info=skillTable[v.skillId]||[0,0,''],src=skillIcons[info[2]]
 const maxed=isLast||(cap>0&&(v.skillLv||0)>=cap)
 return '<span class=stile>'+(src?'<img alt="" src="'+src+'">':'<span class=noimg></span>')+'<em>'+(maxed?'MAX':'Lv.'+(v.skillLv||0))+'</em></span>'
}
export function skillTiles(list=[],weaponLevel,annotate){
 const slots=heroSkillSlots(list)
 return '<div class=stiles>'+slots.map((v,i)=>{const last=i===slots.length-1;return annotatedTile(skillTile(v,last,last?0:skillCap(weaponLevel,v.skillId)),annotate?.(v))}).join('')+'</div>'
}
const gorillaSkill=slot=>portrait('ljq_zhuzai_jineng_xingxing_'+String(slot||0).padStart(2,'0'))
// Heading colors sampled from the in-game Rating Preview for confirmed tiers 1–9.
// The remaining tiers use a neutral fallback until their in-game swatches are captured.
const BOND_TINT=[null,'#e8e8ee','#62ee8a','#0f9b4c','#73e5f2','#259ac3','#ea88fc','#bf3fd1','#834de9','#d5aa6a']
const BOND_NEUTRAL='#8995a8'
const ROMAN=['','I','II','III','IV','V','VI','VII','VIII','IX','X']
const NUMERAL_SIZE=[52,52,46,40,34]
let badgeSeq=0
export const roman=n=>ROMAN[n]||''
export function bondBadge(grade){
 const text=roman(grade),id='bond'+(++badgeSeq),mask=id+'laurel'
 const fit=text.length>1?' textLength="44" lengthAdjust="spacingAndGlyphs"':''
 return '<svg class="bond-badge" viewBox="0 0 120 70" aria-hidden="true"><defs>'
  +'<mask id="'+mask+'" x="0" y="0" width="120" height="70" maskUnits="userSpaceOnUse" style="mask-type:alpha"><image x="2" y="5" width="116" height="57" href="'+dominatorLaurel+'"/></mask>'
  +'<linearGradient id="'+id+'" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c8c8cc"/></linearGradient></defs>'
  +'<rect class="bond-leaves" width="120" height="70" mask="url(#'+mask+')"/>'
  +(text?'<text class="bond-num" x="60" y="51" text-anchor="middle" font-size="'+(NUMERAL_SIZE[text.length]||34)+'"'+fit+' fill="url(#'+id+')" stroke="#6b6a6e" stroke-width="1.8" stroke-linejoin="round" paint-order="stroke">'+text+'</text>':'')
  +'</svg>'
}
const localised=(entry,lang)=>!entry?'':lang==='zh'?entry.zh:lang==='de'?entry.de:entry.name
// Sprite number is the verified rank band, not the raw rank or the Bond Rating grade.
export function dominatorFace(id,rankLv){
 const band=dominatorRankBand(id,rankLv)
 const src=band?portrait(heroes[band.appearance]?.icon):''
 const photo=src?'<img class=face alt="" src="'+src+'">':face(id)
 const art=band?dominatorRankArt[band.star]:''
 return '<span class="overlord-avatar">'+photo+(art?'<img class="overlord-rank" alt="" aria-hidden="true" data-rank="'+band.star+'" src="'+art+'">':'')+'</span>'
}
// Bond tier colors both the title and the original leaf sprite; Roman grades stay silver.
export function overlordBadge(p,lang='en'){
 const t=p?.gorilla?.train
 if(!t)return ''
 const grade=t.bond?bondGrades[t.bond.level]:null
 const tint=BOND_TINT[grade?.color]||BOND_NEUTRAL
 return '<div class=obond style="--bond-tint:'+tint+'">'+bondBadge(t.bond?.grade)+'<div class=otitle>'+esc(localised(grade,lang))+'</div></div>'
}
// The three trainings of the Overlord, each with the level the report carries.
export function overlordTrainings(p,lang='en'){
 const t=p?.gorilla?.train
 if(!t)return ''
 const rows=Object.entries(TRAININGS).filter(([,k])=>t[k]!=null)
  .map(([id,k])=>'<div class=otrain><span>'+esc(localised(dominatorTrains[id],lang))+'</span><b>Lv.'+esc(t[k])+'</b></div>').join('')
 return rows?'<div class=otrains>'+rows+'</div>':''
}
export function skills(list=[],iconFor,label,tipFor){return '<div class=skills>'+list.map(v=>{const src=iconFor?iconFor(v):'',tip=tipFor?tipFor(v):'';return '<span'+(tip?' title="'+esc(tip)+'"':'')+'>'+(src?'<img class="iconimg" alt="" src="'+src+'">':icon('skill'))+(label?label(v):v.skillId+' · Lv.'+(v.skillLv||0))+'</span>'}).join('')+'</div>'}
// The Gorilla block: the Overlord with its own portrait, its hit points, its skills and the
// bond rating the game shows next to the trainings.
export function gor(x,mark,lang='en'){
 const a=x.gorilla
 if(!a)return '<p>Gorilla · 未出战</p>'
 const key='gorilla.'+a.id
 const level=mark&&a.level!=null?'<br>Lv.'+esc(a.level)+mark(key+'.level'):''
 const rank=mark&&a.rankLv!=null?' · '+esc(a.rankLv)+' ★'+mark(key+'.rank'):''
 const units=[...(a.skills||[])].sort((p,q)=>(p.slot||0)-(q.slot||0))
 const badge=overlordBadge(x,lang)
 return '<div class=gor><div class=gorhead>'+dominatorFace(a.id,a.rankLv)+'<div class=gortext><b>Gorilla · <span translate=no>'+esc(a.name||'Overlord')+
  '</span></b><br>HP '+fmt(a.hp)+(mark?.(key+'.hp')||'')+'<br>原战力 '+fmt(a.power)+(mark?.(key+'.power')||'')+
  level+rank+'</div>'+(badge?'<div class=gorbadge>'+badge+'</div>':'')+'</div>'
  +skills(units,v=>gorillaSkill(v.slot),v=>'Lv.'+(v.skillLv||0)+(mark?.(key+'.skill.'+v.skillId)||''))
  +overlordTrainings(x,lang)
  +(a.train?'':'<p class=gornote>这份存档没有主宰训练数据，重新导入战报可以补齐。</p>')+'</div>'
}
// The drone wears the skin the report names, or the one its level unlocks; src/dict/drone.js names
// the icon of every skin.
export function droneIcon(level,skinId){const skin=droneSkinFor(skinId,level);return skin?iconImage(skin.icon,4):icon('skill')}
export function droneFace(level,skinId){const skin=droneSkinFor(skinId,level),src=skin&&icons[skin.icon];return src?'<img class="drone-face" alt="" src="'+src+'">':''}
// The drone of the Gorilla & drone section: the icon first, then the level, laid out like the
// Gorilla block. The chips and the components follow it in one row each. skinName is the name of
// the skin the icon shows, written by the caller in the language of the page.
export function drone(p,mark,skinName){
 const level=p.drone||0
 const name=skinName?' · <span translate=no>'+esc(skinName)+'</span>':''
 return '<div class="gor drone">'+droneFace(level,p.droneSkin)+'<div><b>无人机'+name+'</b><br>Lv.'+fmt(level)+(mark?.('drone')||'')+'</div></div>'
}
