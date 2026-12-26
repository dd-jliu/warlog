// Fully invented opening/selected data for actual schedule and display tests;
// no recorded battle, external data, or user inputs.
import {marshallTopClockWire} from '../scripts/fixtures/marshall-top-clock.mjs'
import {builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {v41BrowserOpenedReport} from '../src/sim41-browser-opening.js'
const model={...builtinModel4,cap:18,spread:0,scale:0,shields:0,counter:0,seed:1397},common={trace:true}
export function marshallNoteCase(side,spec){
 const bytes=marshallTopClockWire({side,...spec}),plain=read(bytes),pair=[toPlayer(plain,0),toPlayer(plain,1)]
 const opened=spec.plainSource?plain:v41BrowserOpenedReport(pair[side],plain,bytes)
 const source=spec.cloneSource?structuredClone(opened):opened,sources=side?[null,source]:[source,null]
 if(spec.selectedWeapon!==undefined)pair[side].heroes[2].weapon=spec.selectedWeapon
 if(spec.duplicateSpeed)pair[side].heroes[2].effects.push({effectId:75750,value:Math.fround(spec.rate??.42)})
 const options={...common,marshallOpenedReports:sources}
 const stock=simulate4(...pair,model,1,common),v4=simulate4WithEngine(...pair,model,1,{...options,engineVersion:'v4'}),alpha=simulate4WithEngine(...pair,model,1,{...options,engineVersion:'v4.1'})
 return {pair,stock,v4,alpha}
}
export function fionaNoteCase(side,{rank,weapon,skillLv=30,speed=.1,normalIds=[],specialist=false,extraSpeed=[]}){
 const caster={id:50014,hp:100_000_000,soldiers:100,gear:[],...(rank===undefined?{}:{star:rank}),...(weapon===undefined?{}:{weapon}),
  skills:[...normalIds.map((skillId,i)=>({skillId,skillLv:30,slot:i===0?1:5+i})),{skillId:501415,skillLv,slot:2},{skillId:501425,skillLv:30,slot:3},{skillId:501430,skillLv:1,slot:4},...(specialist?[{skillId:501470,skillLv:1,slot:7}]:[])],effects:[{effectId:50015,value:10000},...(speed==null?[]:[{effectId:75750,value:Math.fround(speed)}]),...extraSpeed.map(value=>({effectId:75750,value:Math.fround(value)}))]}
 const owner={heroes:[caster]},other={heroes:[{id:50010,hp:100_000_000,soldiers:100,gear:[],skills:[{skillId:501015,skillLv:30,slot:2}],effects:[{effectId:50015,value:10000}],weapon:0}]}
 const pair=side?[other,owner]:[owner,other],m={...model,cap:40},stock=simulate4(...pair,m,1,common),v4=simulate4WithEngine(...pair,m,1,{...common,engineVersion:'v4'}),alpha=simulate4WithEngine(...pair,m,1,{...common,engineVersion:'v4.1'})
 return {pair,stock,v4,alpha}
}
