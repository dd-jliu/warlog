// Player records: one side of a report with every battle outcome field removed.
// A record keeps the army as it entered the fight, so it can be saved, shared and
// reloaded without carrying duration, troops lost or damage.

import { readPlayerCache, writePlayerCache } from './player-storage.js'
import { heroArmy } from './lookup.js'
import { sideOfIndex } from './analyze.js'
import { bindTroopPlayer } from './gorilla-entry-source.js'
import { bindSwiftOpeningPlayer,keepSwiftOpeningOnCopy } from './swift-opening-taken.js'
import { droneUnitOf, DRONE_FINAL_ATTACK_DEFAULT } from './drone-unit.js'
import { reportHpOf, withValidReportHp } from './report-hp.js'
import { simulatorSnapshotIdentity } from './sim-selection-memory.js'
import {luciusAidReportState,sameLuciusAidReportOrigin} from './read.js'
import {snapshotAidPlayer,snapshotAidLineup,aidGraphCurrent,aidGraphValuesEqual} from './lucius-aid-owned-graph.js'

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
// The soldiers a hero leads: the report sends them as a list of soldier types with a count each.
const soldiersOf = h => (Array.isArray(h.soldiers) ? h.soldiers.reduce((n, s) => n + num(Number(s?.total ?? s)), 0) : num(h.soldiers))

// Opening HP proof-only lineage. No exported caller-built object adoption.
// Every positive graph is minted only at the existing internal allocation seam.
const aidPlayers=new WeakMap(),aidWorking=new WeakMap(),aidSlices=new WeakMap(),aidSelections=new WeakMap()
const invalidAid=Object.freeze({})
const currentAid=p=>{
 const o=aidPlayers.get(p)
 if(!o||o===invalidAid)return null
 const original=o.root.source,source=aidPlayers.get(original)
 const sourceOK=!!source&&source!==invalidAid&&aidGraphCurrent(original,source.graph)&&luciusAidReportState(o.root.report)==='bound'
 if(!sourceOK&&source&&source!==invalidAid)aidPlayers.set(original,invalidAid)
 if(!sourceOK||!aidGraphCurrent(p,o.graph)){aidPlayers.set(p,invalidAid);return null}
 // A prepared copy is authorized by the exact internally minted slice, not
 // merely another equal-valued working roster from the same original.
 if(o.prepared&&currentAidSlice(o.prepared.selected,o.prepared.lineup)!==o.prepared.slice){aidPlayers.set(p,invalidAid);return null}
 return o
}
export function luciusAidHpOriginState(p){
 if(!aidPlayers.has(p))return 'unbound'
 return currentAid(p)?'bound':'contradiction'
}
function invalidCopy(target,primary){if(aidPlayers.has(primary))aidPlayers.set(target,invalidAid);return target}
function bindAidPlayer(player,report,side){
 if(luciusAidReportState(report)==='unbound')return
 const graph=luciusAidReportState(report)==='bound'?snapshotAidPlayer(player):null
 if(graph)aidPlayers.set(player,{root:Object.freeze({report,side,source:player}),graph})
 else aidPlayers.set(player,invalidAid)
}
function copyAidPlayer(target,primary,secondary=null,restorePrepared=false){
 if(target===primary)return target
 const root=currentAid(primary),other=secondary&&currentAid(secondary)
 if(!root||root.prepared&&!restorePrepared||secondary&&(!other||root.root.side!==other.root.side||!sameLuciusAidReportOrigin(root.root.report,other.root.report)))return invalidCopy(target,primary)
 // Only internal allocation can reach here. Existing copies may fill display
 // metadata, but never repair/upgrade a changed proof-bound projection.
 const graph=snapshotAidPlayer(target)
 if(!graph||!aidGraphValuesEqual(root.graph,graph))return invalidCopy(target,primary)
 aidPlayers.set(target,{root:root.root,graph,...(root.prepared&&restorePrepared?{prepared:root.prepared}:{})});return target
}
export function cloneLuciusAidLineup(player){
 const prior=currentAid(player),h=structuredClone(player?.heroes??[])
 if(prior&&!prior.prepared&&currentAid(player)===prior){
  const graph=snapshotAidLineup(h),original=snapshotAidLineup(player.heroes)
  if(graph&&original&&aidGraphValuesEqual(graph,original))aidWorking.set(h,{player,root:prior.root,graph})
 }
 return h
}
export function sliceLuciusAidLineup(player,working){
 const prior=currentAid(player),entry=aidWorking.get(working),same=!!prior&&!prior.prepared&&entry?.player===player&&entry.root===prior.root,ok=same&&aidGraphCurrent(working,entry.graph)
 if(same&&!ok)aidWorking.delete(working)
 const lineup=working.slice()
 if(ok){const graph=snapshotAidLineup(lineup);if(graph&&aidGraphValuesEqual(graph,entry.graph))aidSlices.set(lineup,{entry,working,graph})}
 return lineup
}
function currentAidSlice(player,lineup){
 const prior=currentAid(player),x=aidSlices.get(lineup)
 if(!prior||prior.prepared||!x||x.entry.player!==player||x.entry.root!==prior.root||aidWorking.get(x.working)!==x.entry)return null
 if(!aidGraphCurrent(x.working,x.entry.graph)){aidWorking.delete(x.working);aidSlices.delete(lineup);return null}
 if(!aidGraphCurrent(lineup,x.graph)){aidSlices.delete(lineup);return null}
 return x
}
export function prepareLuciusAidPlayer(player,lineup){
 const prior=currentAid(player),x=currentAidSlice(player,lineup),target={...player,heroes:lineup}
 if(!prior||prior.prepared||!x)return invalidCopy(target,player)
 copyAidPlayer(target,player)
 const bound=currentAid(target)
 if(bound)aidPlayers.set(target,{...bound,prepared:Object.freeze({selected:player,lineup,slice:x})})
 return target
}
export function captureLuciusAidHpSelection(player,lineup){
 const prior=currentAid(player),x=currentAidSlice(player,lineup)
 if(!prior||prior.prepared||!x)return null
 const handle=Object.freeze({});aidSelections.set(handle,{player,lineup,prior:prior.root,slice:x});return handle
}
export function currentLuciusAidHpSelection(context,prepared,selected){
 const c=aidSelections.get(context),p=currentAid(prepared),s=currentAid(selected)
 if(!c||!p||!s||s.prepared||c.player!==selected||p.root!==c.prior||s.root!==c.prior||
   !p.prepared||p.prepared.selected!==selected||p.prepared.lineup!==c.lineup||p.prepared.slice!==c.slice||
   currentAidSlice(selected,c.lineup)!==c.slice||!aidGraphValuesEqual(p.graph,s.graph))return null
 return c.prior.report
}
// Application constructors keep exactly the ordinary previous copy behavior.
export function withLuciusAidImportedAt(next,importedAt){return copyAidPlayer({...next,importedAt},next)}
export function mergeLuciusAidFilledPlayer(primary,filled){return copyAidPlayer({...primary,...filled},primary,filled)}

const SEEDED = 'warlog.players.seeded'
const SIDE_FIELDS = ['name', 'server', 'power', 'tech', 'science', 'scienceEffects', 'buffs', 'powers', 'decor', 'form', 'chip', 'drone', 'droneSkin', 'chips', 'components', 'ape', 'gorilla', 'soldiers', 'maxSoldierCount', 'weaponStrengTotalLv']
const HERO_FIELDS = ['id', 'name', 'level', 'star', 'hp', 'weapon', 'wp', 'gear', 'skills', 'effects', 'weaponStrengthen']

// Display only: initials (including G for a fielded Gorilla) and rounded power
// are deliberately kept separate from identity.
function hasGorilla(p) {
  // Older exports only carried the fielded Gorilla's rank as "ape".
  // A modern explicit null is authoritative; don't infer from account progress.
  return p.gorilla === undefined ? Number.isInteger(p.ape) && p.ape > 0 : Boolean(p.gorilla)
}
export function playerParts(p) {
  return {
    name: String(p.name || '').toLowerCase(),
    heroes: (hasGorilla(p) ? 'G' : '') + (p.heroes || []).map(h => (String(h.name || '').trim()[0] || '?').toUpperCase()).join(''),
    power: ((Number(p.power) || 0) / 1e6).toFixed(2)
  }
}

// Exact ordered regular hero IDs are independent of their names and labels.
export function lineupIdentity(p) {
  if (!Array.isArray(p?.heroes) || p.heroes.length !== 5) return null
  const ids = Array.from(p.heroes, hero => hero?.id)
  if (ids.some(id => !Number.isSafeInteger(id) || id <= 0) || new Set(ids).size !== ids.length) return null
  return ['lineup-v1', ids, hasGorilla(p)]
}

function normalizedServer(server) {
  const value = typeof server === 'string' && /^\d+$/.test(server.trim()) ? Number(server) : server
  return Number.isSafeInteger(value) && value > 0 ? String(value) : ''
}

export function playerLineupIdentity(p) {
  const name = typeof p?.name === 'string' ? p.name.trim().toLowerCase().normalize('NFC') : ''
  const server = normalizedServer(p?.server)
  const lineup = lineupIdentity(p)
  // Reports do not expose an account ID here; the best verified grouping is
  // a normalized name/server and the exact lineup.
  return name && server && lineup ? [name, server, lineup] : null
}

// Missing grouping facts use the exact report-side reference, not a bucket of
// unknown names/servers. A legacy numeric report ID is not a trusted reference;
// an otherwise unidentifiable object only gets a key within this session.
const unidentifiedSnapshots = new WeakMap()
let nextUnidentifiedSnapshot = 0
export function snapshotFallbackKey(p) {
  const id = simulatorSnapshotIdentity(p)
  if (id) return 'snapshot-v1:' + id
  if (!p || typeof p !== 'object') return ''
  if (!unidentifiedSnapshots.has(p)) {
    unidentifiedSnapshots.set(p, 'unidentified-snapshot-v1:' + (++nextUnidentifiedSnapshot))
  }
  return unidentifiedSnapshots.get(p)
}

function inheritSnapshotFallback(from, to) {
  keepSwiftOpeningOnCopy(to, from)
  copyAidPlayer(to, from)
  const key = unidentifiedSnapshots.get(from)
  if (key !== undefined) unidentifiedSnapshots.set(to, key)
  return to
}

// Library dedup includes the exact power value, not its rounded display.
export function playerKey(p) {
  const identity = playerLineupIdentity(p)
  return identity && Number.isFinite(p?.power)
    ? JSON.stringify(['player-v2', ...identity, p.power])
    : snapshotFallbackKey(p)
}

// The report side minus the outcome: no lost, no damage, no crit, no duration.
export function toPlayer(report, side, opts) {
  const x = report.sides[side]
  const p = { v: 1, reportId: report.id, side }
  if (report.battleTime != null) p.battleTime = report.battleTime
  for (const f of SIDE_FIELDS) if (x[f] !== undefined) p[f] = structuredClone(x[f])
  if (p.gorilla) {
    // Both the summary and the per-skill settlement belong to the finished fight.
    delete p.gorilla.damage
    delete p.gorilla.stat
  }
  const unitOf = type => (report.units || []).find(u => u.unitType === type && sideOfIndex(u.index) === side)
  // The side fields carry the drone level only; its skills are what the simulator replays its
  // buffs and its hits from, and a hit is measured per point of the drone's own attack, so both
  // travel with the record.
  const drone = unitOf(2)
  if (drone) {
    p.droneUnit = droneUnitOf(drone, opts)
    // The skin the drone wears is read off the unit itself. A report parsed before the side
    // carried it has the skin on the unit only, and a record without it shows the level skin.
    if (drone.skinId != null) p.droneSkin = drone.skinId
  }
  // The Gorilla stands on the field as a target, so its soldiers travel with the record as well;
  // the side field already carries its hit points, its skills and its effects.
  const gorilla = unitOf(4)
  if (p.gorilla && gorilla) p.gorilla.soldiers = num(gorilla.soldiers)
  p.heroes = x.heroes.map(h => {
    const o = {}
    for (const f of HERO_FIELDS) if (h[f] !== undefined) o[f] = structuredClone(h[f])
    const reportHp = reportHpOf(h)
    if (reportHp) o.reportHp = reportHp
    // A side is out when it has no soldiers left, so the count travels with the record.
    const soldiers = soldiersOf(h)
    if (soldiers > 0) o.soldiers = soldiers
    return o
  })
  p.key = playerKey(p)
  bindTroopPlayer(p,report)
  bindSwiftOpeningPlayer(p,report)
  bindAidPlayer(p,report,side)
  return p
}

// Only fill fields recovered from the same original report side. Keep any existing
// equipment edits, arrangement, import metadata and known combat inputs.
export function fillSquadFromReport(saved, original) {return fillSquadFromReportInternal(saved,original,false)}
// Only the existing selected-player restore seam may retain a prepared anchor.
function fillSquadFromReportInternal(saved,original,restorePrepared,opts){
  if (saved.reportId !== original.reportId || saved.side !== original.side) return saved
  const originals = new Map(original.heroes.map(hero => [hero.id, hero]))
  if (saved.heroes.length !== original.heroes.length || !saved.heroes.every(hero => originals.has(hero.id))) return saved

  function fill(target, source, fields) {
    if (!source) return target
    for (const field of fields) {
      if (target[field] == null && source[field] != null) {
        target = { ...target, [field]: source[field] }
      }
    }
    return target
  }

  const unique = originals.size === original.heroes.length &&
    new Set(saved.heroes.map(hero => hero.id)).size === saved.heroes.length
  const heroes = saved.heroes.map(hero => {
    const source = originals.get(hero.id)
    const target = fill(withValidReportHp(hero), source, ['soldiers', 'weaponStrengthen'])
    // Keep an existing receipt. Only recover a missing one from a unique same-
    // report hero whose original starting value still matches this saved HP.
    if (!unique || target.reportHp || !Number.isSafeInteger(target.hp) || target.hp !== source.hp) return target
    const reportHp = reportHpOf(source)
    return reportHp ? { ...target, reportHp } : target
  })
  let gorilla = saved.gorilla
  if (gorilla && original.gorilla?.id === gorilla.id) {
    gorilla = fill(gorilla, original.gorilla, ['hp', 'maxHp', 'effects', 'soldiers', 'level', 'rankLv', 'train'])
    if (typeof gorilla.hp === 'string' && /^\d+$/.test(gorilla.hp)) {
      const hp = Number(gorilla.hp)
      if (Number.isSafeInteger(hp)) gorilla = { ...gorilla, hp }
    }
  }
  let droneUnit = saved.droneUnit
  if (!droneUnit) droneUnit = original.droneUnit ?? droneUnit
  else if (droneUnit.id === original.droneUnit?.id) {
    droneUnit = fill(droneUnit, original.droneUnit, ['level', 'skills', 'attack', 'chips'])
    // An armed restore has to let the report's bonus-included value win; off, nothing here moves.
    // Same decision as drone-unit.js's read, so it reads the same single default.
    if ((opts?.droneFinalAttack ?? DRONE_FINAL_ATTACK_DEFAULT) && original.droneUnit?.attack != null &&
      droneUnit.attack !== original.droneUnit.attack) droneUnit = { ...droneUnit, attack: original.droneUnit.attack }
  }
  const withTime = fill(saved, original, ['battleTime', 'droneSkin', 'weaponStrengTotalLv'])
  if (heroes.every((hero, index) => hero === saved.heroes[index]) && gorilla === saved.gorilla && droneUnit === saved.droneUnit) {
    return withTime === saved ? saved : copyAidPlayer(keepSwiftOpeningOnCopy(withTime, saved, original), saved, original, restorePrepared)
  }
  return copyAidPlayer(keepSwiftOpeningOnCopy({ ...withTime, heroes, gorilla, droneUnit }, saved, original), saved, original, restorePrepared)
}

export function fillWeaponStrengthen(saved, report) {
  if (!saved || !report || report.id !== saved.reportId) return saved
  const side = report.sides?.[saved.side]
  if (!side || !Array.isArray(side.heroes) || !Array.isArray(saved.heroes)) return saved
  const source = new Map(side.heroes.map(hero => [hero?.id, hero]))
  let changed = false
  const heroes = saved.heroes.map(hero => {
    if (!hero || Array.isArray(hero.weaponStrengthen)) return hero
    const weaponStrengthen = source.get(hero.id)?.weaponStrengthen
    if (!Array.isArray(weaponStrengthen)) return hero
    changed = true
    return { ...hero, weaponStrengthen }
  })
  let next = changed ? { ...saved, heroes } : saved
  if (next.weaponStrengTotalLv == null && side.weaponStrengTotalLv != null) {
    next = { ...next, weaponStrengTotalLv: side.weaponStrengTotalLv }
  }
  const prior=currentAid(saved)
  return next===saved?saved:prior&&sameLuciusAidReportOrigin(prior.root.report,report)?copyAidPlayer(next,saved):invalidCopy(next,saved)
}

export function restoreSimulationInputs(player, report, opts) {
  if (report?.id == null || report.id !== player.reportId || !report.sides?.[player.side]?.heroes) return player
  return fillSquadFromReportInternal(player,toPlayer(report,player.side,opts),true,opts)
}

// A side that entered the fight with fewer soldiers than it can field fought at a handicap: the
// engine reads the troop count and the power, but its damage is driven by attack and the measured
// skill ratios, so such a line-up is not one to keep in the library. Works on a report side and on
// a player record alike. A side that does not say how many soldiers it can field cannot be judged
// and is kept.
export function isFullSquad(p) {
  const max = p?.maxSoldierCount
  const soldiers = p?.soldiers
  if (typeof max !== 'number' || !Number.isFinite(max) || max <= 0) return true
  if (typeof soldiers !== 'number' || !Number.isFinite(soldiers)) return true
  return soldiers >= max
}

export function isPlayer(p) {
  return !!p && typeof p === 'object'
    && /^\d{19}$/.test(String(p.reportId || ''))
    && (p.side === 0 || p.side === 1)
    && Array.isArray(p.heroes) && p.heroes.length === 5
    && p.heroes.every(h => h && typeof h === 'object' && typeof h.id === 'number')
}

function normalize(p) {
  const q = structuredClone(p)
  q.heroes = q.heroes.map(h => ({ ...h, gear: Array.isArray(h.gear) ? h.gear : [], skills: Array.isArray(h.skills) ? h.skills : [] }))
  return withPlayerKey(q)
}

// Accepts { players: [...] } or a bare array; anything that is not a player is
// dropped and the same army listed twice counts once.
export function parsePlayers(text, { snapshots = false } = {}) {
  let data
  try { data = JSON.parse(text) } catch { throw Error('文件不是有效的 JSON') }
  const list = Array.isArray(data) ? data : Array.isArray(data?.players) ? data.players : null
  if (!list) throw Error('文件里没有玩家列表')
  const players = list.filter(isPlayer).map(({ cloudSnapshot, ...player }) => normalize(player))
  if (snapshots) return [...new Map(players.map(p => [p.reportId + ':' + p.side, p])).values()]
  return mergePlayers([], players)
}

// The key is derived data, not the database or IndexedDB record identity.
// This common snapshot boundary also keeps optional report HP metadata scalar-only.
export function withPlayerKey(p) {
  if (Array.isArray(p.heroes) && p.heroes.some(h => h && Object.hasOwn(h, 'reportHp'))) {
    const heroes = p.heroes.map(withValidReportHp)
    if (heroes.some((h, i) => h !== p.heroes[i])) p = inheritSnapshotFallback(p, { ...p, heroes })
  }
  const key = playerKey(p)
  return p.key === key ? p : inheritSnapshotFallback(p, { ...p, key })
}

export const loadPlayers = async () => (await readPlayerCache(parsePlayers)).map(withPlayerKey)
export const savePlayers = list => writePlayerCache(list.map(withPlayerKey), parsePlayers)

// The key is always recomputed, so records saved under an older key still collapse.
export function mergePlayers(list, incoming) {
  const by = new Map(list.map(withPlayerKey).map(p => [p.key, p]))
  for (const p of incoming.map(withPlayerKey)) by.set(p.key, p)
  return [...by.values()]
}

export function dropPlayer(list, key) {
  return list.filter(p => playerKey(p) !== key)
}

export function isSeeded() {
  try { return localStorage.getItem(SEEDED) === '1' } catch { return false }
}

export function markSeeded() {
  try { localStorage.setItem(SEEDED, '1') } catch {}
}

// The dropdown shows the player name and zone, then the hero initials and rounded power.
export function playerLabel(p) {
  const k = playerParts(p)
  return (p.name || '#' + p.reportId) + ' #' + (p.server ?? '—') + ' · ' + k.heroes + ' · ' + k.power
}

// Troop types, in the order a mixed line-up is written.
export const ARMY_ORDER = ['missile', 'air', 'tank']
const ARMY_LETTER = { missile: 'M', air: 'A', tank: 'T' }

// How many heroes of each troop type a player brought; a hero the dictionary does not know counts as "other".
export function armyMix(p) {
  const mix = { missile: 0, air: 0, tank: 0, other: 0 }
  for (const h of p.heroes || []) mix[heroArmy(h.id) || 'other']++
  return mix
}

// "missile" when the whole line-up is one type, otherwise "4M+1A" or "3M+1A+1T", largest group first.
export function armyLabel(p) {
  const mix = armyMix(p)
  const types = ARMY_ORDER.filter(t => mix[t] > 0).sort((a, b) => mix[b] - mix[a] || ARMY_ORDER.indexOf(a) - ARMY_ORDER.indexOf(b))
  if (!types.length) return ''
  if (types.length === 1 && !mix.other) return types[0]
  const parts = types.map(t => mix[t] + ARMY_LETTER[t])
  if (mix.other) parts.push(mix.other + '?')
  return parts.join('+')
}

// The troop types that make up most of the line-up; a tie keeps both.
export function armyMajority(p) {
  const mix = armyMix(p)
  const top = Math.max(mix.missile, mix.air, mix.tank)
  return top ? ARMY_ORDER.filter(t => mix[t] === top) : []
}
