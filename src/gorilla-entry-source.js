import {samePlayerOrigin} from './report-player-origin.js'
// Private opening-envelope provenance. The saved Player
// has no mode field: its report ID is not a license to swap the opened source.
const reports=new WeakMap(),players=new WeakMap(),originalPlayerSides=new WeakMap()
const supported=t=>t===8||t===24
const width=n=>n===0n?1:Math.ceil(n.toString(2).length/7)
export function troopEnvelope(){
  let valid=true,roundStructure=false
  const values=new Map()
  return {
    field(tag,raw,tagBytes,valueBytes,within){
      if(tag<=0n||tag>0xffffffffn||!within){valid=false;return}
      const n=Number(tag>>3n)
      // A Duel packet with round/combined-player structure cannot license its root counts,
      // even with no combine flag or an explicit zero. This does not reinterpret type 8.
      if(n===21||n===22){roundStructure=true;return}
      if(n!==1&&n!==2&&n!==20&&n!==23)return
      if(values.has(n)||(tag&7n)!==0n||typeof raw!=='bigint'||tagBytes!==width(tag)||valueBytes!==width(raw)||
          (n===1?(raw<=0n||raw>0x7fffffffffffffffn):n===2?(raw!==8n&&raw!==24n):n===20?raw!==8n:raw!==0n)){
        valid=false;return
      }
      values.set(n,raw)
    },
    finish(report,participantPair=null){
      const mode=Number(values.get(2))
      const receipt=valid&&!(mode===24&&roundStructure)&&values.has(1)&&String(values.get(1))===report.id&&
        supported(mode)&&report.type===mode&&values.get(20)===8n&&report.version===8
        ?Object.freeze({id:report.id,mode,standalone:!roundStructure,participantPair}):null
      reports.set(report,receipt)
      return receipt!==null
    }
  }
}
function current(report){
  const origin=reports.get(report)
  return origin&&origin.id===report.id&&origin.mode===report.type&&report.version===8?origin:null
}
export function bindTroopPlayer(player,report){
  if(reports.has(report)){
    players.set(player,current(report))
    originalPlayerSides.set(player,Object.getOwnPropertyDescriptor(player,'side')?.value)
  }
}
// Opt-in: an unbound JSON player may be corroborated by original source
// records; an explicitly bound non-player or conflicting account cannot.
export function contradictsBoundPlayerBattle(player,...opened){
 if(!players.has(player))return false
 const pair=players.get(player)?.participantPair
 return !pair||!Object.is(originalPlayerSides.get(player),Object.getOwnPropertyDescriptor(player,'side')?.value)||
   opened.some(report=>!samePlayerOrigin(pair,current(report)?.participantPair))
}
// A saved record is unbound (unknown), not contradictory. A player derived
// from an invalid original is explicitly bound to null and cannot borrow proof.
export function contradictsBoundOpening(player,expectedMode){
  if(!players.has(player))return false
  const p=players.get(player)
  return !p||p.id!==player.reportId||p.mode!==expectedMode
}
export function sameOpeningSource(player,displayed,original){
  const a=current(displayed),b=current(original),p=players.get(player)
  return !!a&&!!b&&a.id===b.id&&a.mode===b.mode&&player?.reportId===a.id&&
    (!players.has(player)||(p?.id===a.id&&p.mode===a.mode))
}
// Opt-in strict receipt for new ordinary-only rules. Existing troop and mode guards
// retain their previous semantics for mode 8 even if nested round fields were present.
export function standaloneOpeningSource(player,displayed,original){
  return sameOpeningSource(player,displayed,original)&&current(displayed).standalone===true&&
    current(original).standalone===true&&(!players.has(player)||players.get(player)?.standalone===true)
}
// Object identity only: an unbound JSON/player is unknown, not an original.
// This is opt-in; existing mechanics retain their prior source requirements.
export function boundToOpenedSource(player,...opened){
 if(!players.has(player))return null
 const token=players.get(player)
 return !!token&&opened.some(report=>report&&current(report)===token)
}
// Backwards-compatible name for the separately guarded Gorilla troop-input lane.
export const sameTroopSource=sameOpeningSource
