// The card that shows one player. The simulator, the analysis tab and the squad tab show the
// same card and only differ in what they add, so what differs is an option here instead of a
// second function of its own.
import { esc, fmt } from './format.js'
import { face, dominatorFace, iconImage, gor, drone, droneIcon, skills, gearTiles, skillTiles, componentTiles, starRow, weaponCard, weaponBuffBadges, heroStars } from './art.js'
import { icons } from './dict/icons.js'
import { chipName, chipIcon, scienceName, scienceIcon } from './lookup.js'
import { components } from './dict/components.js'
import { droneSkinFor } from './dict/drone.js'
import { gearSlot } from './gear.js'
import { prefix } from './prefix.js'
import { buffPanel } from './buffs.js'
import { playerLabel, playerParts, armyLabel, armyMajority, cloneLuciusAidLineup } from './players.js'

// The working copy of a player, or an empty simulator side before one is selected.
export function init(p=null){return {player:p,h:cloneLuciusAidLineup(p),pick:null,gearPick:null,query:''}}

const compName=(c,lang)=>{const i=components[c.id]||{};return lang==='zh'?i.zh:lang==='de'?i.de:i.name||'#'+c.id}
// The skin the drone wears: the one the report names, or the one its level unlocks.
const droneSkinName=(p,lang)=>{const s=droneSkinFor(p.droneSkin,p.drone);return s?(lang==='zh'?s.zh:s.name):''}
// A search matches the name, the server, the line-up initials, the power and the troop type:
// typing missile finds a 4M+1A line-up as well, because missile is what it is mostly made of.
export const playerMatches=(p,q)=>{
 const k=playerParts(p)
 return [p.name,p.server,k.heroes,k.power,armyLabel(p),...armyMajority(p)].join(' ').toLowerCase().includes(q)
}
// The dropdown of the saved players.
export function playerOptions(rows,keyOf,selected,query,placeholder='选择已保存的玩家'){
 const q=query.trim().toLowerCase()
 return '<option value="">'+esc(placeholder)+'</option>'+rows
  .filter(p=>!q||keyOf(p)===selected||playerMatches(p,q))
  .map(p=>{
   const key=keyOf(p),troops=armyLabel(p)
   return '<option value="'+esc(key)+'"'+(key===selected?' selected':'')+'>'+esc(playerLabel(p)+(troops?' · '+troops:''))+'</option>'
  }).join('')
}
// The saved player the dropdown points at.
export const savedPlayerKey=p=>p.key

export function simPlayerPicker(i){
 const side='AB'[i]
 const team=i===0?'模拟进攻方':'模拟防守方'
 return `<fieldset class="sim-picker sim-picker-${side.toLowerCase()}"><legend><span class=sim-team-marker aria-hidden=true translate=no>${side}</span><span>${team}</span></legend>
 <div class=sim-picker-fields><input id="playerSearch${i}" type=search aria-label="搜索玩家 ${side}" placeholder="名字 / 服务器 / 兵种" autocomplete=off oninput="searchPlayer(${i},this.value)">
 <select id="playerSelect${i}" aria-label="已保存的玩家 ${side}" onchange="pickPlayer(${i},this.value)"></select></div></fieldset>`
}

// One player card. The mode says which page shows it: the simulator lets the line-up be
// changed, the analysis tab shows the line-up as it was, and the squad tab adds the data
// behind the tiles and the growth against the earlier saves of the same player.
export function playerCard({state:s,index:i,mode='sim',mark=()=>'',baseline=null,lang='en',date=''}){
 const p=s.player,h=s.h,pick=s.pick
 const view=mode!=='sim',solo=mode==='squad'
 const companion=p.gorilla?'<div class="tile companion">'+dominatorFace(p.gorilla.id,p.gorilla.rankLv)+'<b>Gorilla</b><small translate="no">'+esc(p.gorilla.name||'Overlord')+'</small></div>':''
 // The hero card: square portrait in a gold frame, the level in the lower-left corner
 // and the stars under the card.
 const tile=k=>{
  const u=h[k],avatar=face(u.id,u.weapon)||'<span class=badge>?</span>'
  return '<button class="tile '+(pick===k?'chosen':'')+'" onclick="choose('+i+','+k+')"><span class="hcard"><span class="hface">'+avatar+'<span class="hlv" translate="no">Lv.'+(u.level||0)+'</span></span>'+starRow(u.star)+'</span><b>'+esc(u.name)+'</b><small>'+(k<2?'前':'后')+(k+1)+'</small></button>'
 }
 // The weapon card carries the strengthen badge row pinned underneath when the hero has boosts.
 const weaponTile=u=>{
  const card=weaponCard(u.id,u.weapon),badges=weaponBuffBadges(u.weaponStrengthen,u.weapon)
  return badges?'<span class="wstack">'+card+badges+'</span>':card
 }
 const gearAttrs=k=>view?null:(g,m)=>({onclick:'pickGear('+i+','+k+','+m+')',chosen:!!s.gearPick&&s.gearPick.k===k&&s.gearPick.m===m})
 const gearGrowth=u=>solo?g=>{
  const key='gear.'+u.id+'.'+gearSlot(g)
  const level=g.equipLv!=null?'<small>Lv.'+esc(g.equipLv)+'</small>':''
  return level+mark(key+'.item',key+'.level',key+'.stars',key+'.tier')
 }:null
 const skillGrowth=u=>solo?v=>mark('skill.'+u.id+'.'+v.skillId):null
 // Each group gets its own row: the weapon card (with its strengthen badges), the gear
 // tiles and then the skill tiles. A hero without a unique weapon draws no weapon row
 // at all, so no empty row pushes the gear and skill rows down.
 const heroTiles=(u,k)=>{
  const weapon=weaponTile(u)
  return (weapon?'<div class=wrow>'+weapon+'</div>':'')+gearTiles(u.gear,gearAttrs(k),gearGrowth(u))+skillTiles(u.skills,u.weapon,skillGrowth(u))
 }
 const componentGrowth=solo?c=>{
  const key='component.'+(c.slot??Math.floor(c.id/100)%10)
  return mark(key+'.level',key+'.progress')
 }:null
 // One row of chips, icon and stars only, and one row of components, under the drone block.
 const chipRow=(p.chips||[]).length?skills(p.chips,t=>icons[chipIcon(t.cfgId)]||'',t=>(t.star||0)+' ★'+mark('chip.'+t.cfgId+'.star')+mark('chip.'+t.cfgId+'.level'),t=>chipName(t.cfgId)+' · Lv.'+t.lv):'<p>无芯片记录</p>'
 const componentRow=(p.components||[]).length?componentTiles(p.components,c=>compName(c,lang),componentGrowth):''
 return `<section class="card ${i?'b':''}"><div class=pair><span class=eyebrow>${solo?'阵容':view?(i?'防守方':'进攻方'):i?'B / 模拟防守方':'A / 模拟进攻方'}</span><span class=id>${date?esc(date)+' · ':''}战报尾号 · ${p.reportId.slice(-6)}</span></div>

 ${view?`<div class=links><a href="${cdnUrl(p.reportId)}" target="_blank" rel="noreferrer">↗ CDN 下载直链 · ${p.reportId}</a></div>`:''}
 <div class=pair controls><h2><span translate=no>${esc(p.name)}</span> <small>#${esc(p.server)}</small>${armyLabel(p)?' <small>'+esc(armyLabel(p))+'</small>':''}</h2><b>${fmt(p.power)}${mark('power')} <small>原战力</small></b></div>
 ${baseline?'<p class=growth-reference>基准战力 · '+fmt(baseline.power)+' <small> · 战报 '+esc(baseline.reportId)+'</small></p>':''}
 <div class=pitch><div class=row>${companion+tile(0)+tile(1)}</div><div class=row>${tile(2)+tile(3)+tile(4)}</div></div>
 <div class=pair><small>${view?'':pick==null?'选中英雄，再点另一人交换站位':'已选 '+esc(h[pick].name)+' · 再点取消'+(view?'':' · 点击两个同类型武器可互换')}</small>${view?'':'<button style="padding:4px 9px" onclick="resetLineup('+i+')">还原阵容</button>'}</div>
 <div class=stats>${stat('兵力',fmt(p.soldiers)+mark('soldiers'))+stat('科技战力',fmt(p.tech)+mark('tech'))+stat(droneIcon(p.drone,p.droneSkin)+'无人机等级',fmt(p.drone)+mark('drone'))+stat('芯片总等级',fmt(p.chip)+mark('chip'))}</div>
 ${solo?heroTable(p,mark):''}
 <div class=heroes>${h.map((u,k)=>`<div class=hero><div class=hline><b>${k+1} · ${esc(u.name)}</b><small>专武 Lv.${u.weapon||0} · HP ${fmt(u.hp)}</small></div>
 <div class=tiles>${heroTiles(u,k)}</div></div>`).join('')}</div>
 <details open><summary>Gorilla · 无人机与辅助单位</summary>${gor(p,solo?mark:null,lang)}${drone(p,solo?mark:null,droneSkinName(p,lang))}${chipRow}${componentRow}</details>
 ${view&&!solo?'':'<details><summary>科技进度与加成</summary>'+(p.science||[]).map(t=>'<div class=line><span>'+iconImage(scienceIcon(t.scienceTabId), 'tech')+esc(scienceName(t.scienceTabId))+'</span><b>'+(t.progress||0)+'%'+mark('research.'+t.scienceTabId)+'</b></div>').join('')+'</details>'}
 ${solo?buffBlock([p],mark,lang):''}
 <div class=stats>${stat('装饰战力',fmt(p.decor)+mark('decor'))+stat('阵型装备',fmt(p.form)+mark('form'))}</div>
 <small>已载入 ${p.reportId}</small> ${view?'':'<button type=button onclick="saveSide('+i+')" style="padding:4px 8px">导出 JSON</button> <button type=button onclick="removePlayer('+i+')" style="padding:4px 8px">删除</button>'}</section>`
}
// The numbers behind the tiles of one player; nothing here is a battle outcome.
function heroTable(p,mark){
 const head='<div class=h>英雄</div><div class=h>等级</div><div class=h>星级</div><div class=h>HP</div><div class=h>专武等级</div><div class=h>专武战力</div>'
 const rows=p.heroes.map((u,k)=>{
  const key='hero.'+u.id+'.'
  return '<div translate=no>'+(k+1)+' · '+esc(u.name)+'</div><div>Lv.'+(u.level||0)+mark(key+'level')+
   '</div><div>'+heroStars(u.star)+' ★'+mark(key+'star')+'</div><div>'+fmt(u.hp)+mark(key+'hp')+
   '</div><div>Lv.'+(u.weapon||0)+mark(key+'weapon')+'</div><div>'+fmt(u.wp)+mark(key+'wp')+'</div>'
 }).join('')
 return '<h4 class=ah>英雄数据</h4><div class="atable c6">'+head+rows+'</div>'
}
// The report lists the buffs of the player being viewed; the simulator compares two players.
export function buffBlock(sides,mark,lang='en'){
 const html=buffPanel({sides},lang,mark)
 if(!html)return ''
 return '<details open><summary>'+(sides.length>1?'双方加成对比':'加成明细')+'</summary>'+html+'</details>'
}
// The stat tiles of the card.
export const stat=(k,v)=>'<div><small>'+k+'</small><b>'+v+'</b></div>'
// The report the card belongs to; the direct link the game uses.
export const cdnUrl=id=>'https://lastwar-fight-report-s3.akamaized.net/report/'+prefix(id)+'/'+id+'.bin'