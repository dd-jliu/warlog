import { esc, fmt } from './format.js'
import { icons } from './dict/icons.js'
import { heroes } from './dict/heroes.js'
import { portraits } from './dict/portraits.js'
import { weapons } from './dict/weapons.js'
export const paths={1:'M3 18l5-7 2 2L20 3l2 2-10 10 2 2-7 4z',2:'M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM12 6v12',3:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M2 9h3m-3 6h3m4 4v3m6-3v3m4-13h3m-3 6h3',4:'M12 12l8-6A10 10 0 1 1 15 3M12 7a5 5 0 1 0 5 5',skill:'M14 2L4 14h7l-1 8 10-12h-7z',tech:'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'}
export function iconImage(name, kind){return icons[name]?'<img class="iconimg" alt="" src="'+icons[name]+'">':icon(kind)}
export function icon(k){return '<svg aria-hidden="true" class="symbol s'+k+'" viewBox="0 0 24 24"><path d="'+(paths[k]||paths.star)+'"/></svg>'}
export function portrait(name){
 if(!name)return ''
 if(portraits[name])return portraits[name]
 return portraits[name.replace(/_(awaken|ur|zw)$/,'')]||''
}
export function face(id){const src=portrait(heroes[id]?.icon);return src?'<img class=face alt="" src="'+src+'">':''}
export function weaponTier(level){return level>=30?4:level>=20?3:level>=10?2:1}
export function weaponTile(id,level){
 const q=heroes[id]?.quality||0,src=(weapons[id]||[])[weaponTier(level)-1]||icons.icon_hero_weapons||''
 const pips=Array.from({length:5},(_,i)=>'<i'+(i<q?'':' class=off')+'></i>').join('')
 return '<span class="wtile q'+q+'"><b>Lv.'+(level||0)+'</b>'+(src?'<img alt="" src="'+src+'">':'')+'<span class=pips>'+pips+'</span></span>'
}
const gorillaSkill=slot=>portrait('ljq_zhuzai_jineng_xingxing_'+String(slot||0).padStart(2,'0'))
export function skills(list=[],iconFor,label){return '<div class=skills>'+list.map(v=>{const src=iconFor?iconFor(v):'';return '<span>'+(src?'<img class="iconimg" alt="" src="'+src+'">':icon('skill'))+(label?label(v):v.skillId+' · Lv.'+(v.skillLv||0))+'</span>'}).join('')+'</div>'}
export function gor(x){let a=x.gorilla;return a?'<div class=gor>'+face(a.id)+'<div><b>Gorilla · <span translate=no>'+esc(a.name||'Overlord')+'</span></b><br>HP '+fmt(a.hp)+' · '+'原战输出'+' '+fmt(a.damage)+'<br>'+'原战力'+' '+fmt(a.power)+'</div>'+skills([...(a.skills||[])].sort((p,q)=>(p.slot||0)-(q.slot||0)),v=>gorillaSkill(v.slot),v=>'Lv.'+(v.skillLv||0))+'</div>':'<p>Gorilla · 未出战</p>'}
