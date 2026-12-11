import { esc, fmt } from './format.js'
import { icons } from './dict/icons.js'
import { heroes } from './dict/heroes.js'
import { portraits } from './dict/portraits.js'
import { skills as skillTable } from './dict/skills.js'
import { skillIcons } from './dict/skillicons.js'
import { weaponFaces } from './dict/weaponfaces.js'
import { equipment } from './dict/equipment.js'
import { gearRank } from './gear.js'
export const paths={1:'M3 18l5-7 2 2L20 3l2 2-10 10 2 2-7 4z',2:'M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM12 6v12',3:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M2 9h3m-3 6h3m4 4v3m6-3v3m4-13h3m-3 6h3',4:'M12 12l8-6A10 10 0 1 1 15 3M12 7a5 5 0 1 0 5 5',skill:'M14 2L4 14h7l-1 8 10-12h-7z',tech:'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'}
export function iconImage(name, kind){return icons[name]?'<img class="iconimg" alt="" src="'+icons[name]+'">':icon(kind)}
export function icon(k){return '<svg aria-hidden="true" class="symbol s'+k+'" viewBox="0 0 24 24"><path d="'+(paths[k]||paths.star)+'"/></svg>'}
export function portrait(name){
 if(!name)return ''
 if(portraits[name])return portraits[name]
 return portraits[name.replace(/_(awaken|ur|zw)$/,'')]||''
}
// The unique weapon changes the hero model at level 1, 10, 20 and 30; the game
// shows the tier 4 portrait from level 30 on, and only for the heroes that have one.
export const weaponMaxed=level=>(level||0)>=30
export function face(id,weaponLevel){
 const special=weaponMaxed(weaponLevel)?weaponFaces[id]:null
 const src=(special&&portrait(special))||portrait(heroes[id]?.icon)
 return src?'<img class=face alt="" src="'+src+'">':''
}
// Weapons: icon with the star row underneath. The game packs stars and tier
// into one promotion code and draws five slots, one star per five steps.
export const gearStars=promote=>Math.min(5,Math.max(0,gearRank(promote).stars))
export function gearTile(g){
 const e=equipment[g.equipId]||{},src=icons[e.icon]||'',stars=gearStars(g.promote)
 const row=Array.from({length:5},(_,i)=>'<i'+(i<stars?'':' class=off')+'></i>').join('')
 return '<span class="gtile q'+(e.quality||0)+'">'+(src?'<img alt="" src="'+src+'">':'')+'<span class=stars>'+row+'</span></span>'
}
// The two star sprites are inlined once as CSS variables, so a tile only
// carries five empty tags instead of five data URLs.
export function starStyle(){
 const on=icons.Common_icon_stars,off=icons.cfm_xinshou_xingxing_1
 return on&&off?'.gtiles{--star-on:url('+on+');--star-off:url('+off+')}':''
}
export function gearTiles(list=[]){return '<div class=gtiles>'+list.map(gearTile).join('')+'</div>'}
// The report carries every skill the hero has, including the ones the unique
// weapon adds later. The game shows slots 1 to 4 only.
export const heroSkillSlots=list=>(list||[]).filter(v=>(v.slot||0)>=1&&(v.slot||0)<=4).sort((a,b)=>(a.slot||0)-(b.slot||0))
// Skills: icon with the level underneath, nothing else.
export function skillTile(v){
 const info=skillTable[v.skillId]||[0,0,0],src=skillIcons[info[2]]
 return '<span class=stile>'+(src?'<img alt="" src="'+src+'">':'<span class=noimg></span>')+'<em>Lv.'+(v.skillLv||0)+'</em></span>'
}
export function skillTiles(list=[]){return '<div class=stiles>'+heroSkillSlots(list).map(skillTile).join('')+'</div>'}
const gorillaSkill=slot=>portrait('ljq_zhuzai_jineng_xingxing_'+String(slot||0).padStart(2,'0'))
export function skills(list=[],iconFor,label){return '<div class=skills>'+list.map(v=>{const src=iconFor?iconFor(v):'';return '<span>'+(src?'<img class="iconimg" alt="" src="'+src+'">':icon('skill'))+(label?label(v):v.skillId+' · Lv.'+(v.skillLv||0))+'</span>'}).join('')+'</div>'}
export function gor(x){let a=x.gorilla;return a?'<div class=gor>'+face(a.id)+'<div><b>Gorilla · <span translate=no>'+esc(a.name||'Overlord')+'</span></b><br>HP '+fmt(a.hp)+' · '+'原战输出'+' '+fmt(a.damage)+'<br>'+'原战力'+' '+fmt(a.power)+'</div>'+skills([...(a.skills||[])].sort((p,q)=>(p.slot||0)-(q.slot||0)),v=>gorillaSkill(v.slot),v=>'Lv.'+(v.skillLv||0))+'</div>':'<p>Gorilla · 未出战</p>'}
