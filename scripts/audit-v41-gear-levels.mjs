import { readFileSync } from 'node:fs'

const json = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const gun = json('docs/gear-audit/gun-matrix.json')
const armor = json('docs/v41-gear-audit/armor.json')
const chip = json('docs/V41-GEAR-CHIP-MATRIX.json')
const radar = json('docs/v41-gear-audit/radar.json')
const attrs = gun.sourceAttributeRows
const guns = list => Object.fromEntries(list.map(([k, id]) => [k, {attributeId:id, effectRows:attrs[id] ?? null}]))
const coded = (list,key) => Object.fromEntries(list.map(r=>[r[key], {attributeId:r.attributeId, effects:r.effects ?? null}]))
const chips = list => Object.fromEntries(Object.entries(list).map(([k,effects])=>[k,{effects}]))
const fromRange = (min,max) => Array.from({length:max-min+1},(_,i)=>min+i)
const cap = quality => ({2:0,3:15,4:30,5:40,6:40})[quality]
const rows = new Map()
function add(slot, id, quality, max, rawBase, levelEvents, progression, promotionEvents) {
  if (rows.has(id) || Math.floor(id/100)%10 !== slot || max !== cap(quality)) throw new Error('inconsistent identity or cap: ' + id)
  rows.set(id, {id, slot, quality, levelSteps:fromRange(0,max), rawBase, levelEvents,
    promotionSteps:[0,...progression], promotionEvents})
}
for(const r of gun.items) add(1,r.equipId,r.rarityCode,r.highestLevel??0,r.baseLevelRowsByTableKey,
  guns(r.levelMilestones),r.basePromotionRows.map(a=>a[0]),guns(r.promotionMilestones))
for(const r of armor.rows) add(2,r.id,r.quality,r.upgradeCap[0]?.highestLevel??0,
  r.base.map(x=>[x.tableIndex,x.attributeId]),coded(r.levelMilestones,'level'),
  r.promotionBase.map(x=>x.code),coded(r.promotionMilestones,'code'))
for(const r of chip.items) add(3,r.item,r.quality,r.level.max,null,chips(r.levelMilestones),
  r.promotionBaseline?fromRange(r.promotionBaseline.min,r.promotionBaseline.max):[],chips(r.promotionMilestones))
for(const r of radar.rows) add(4,r.id,r.quality,r.upgradeCap[0]??0,
  r.base.map(x=>[x.level,x.attributeId]),coded(r.levelMilestones,'level'),
  r.promotionBase.map(x=>x.code),coded(r.promotionMilestones,'code'))

export function equipmentLevelInventory() { return structuredClone([...rows.values()]) }

// Returns exact source boundary rows, not their sums or a player's legal loadout.
// A positive result is not eligibility, a wire-to-table mapping, or a wearer delta.
export function inspectGearBoundary(id, axis, step) {
  const r = rows.get(id)
  if (!r || !Number.isSafeInteger(step)) return {status:'unknown'}
  if (axis === 'level' && r.levelSteps.includes(step)) return {status:'source-axis-only', milestone:structuredClone(r.levelEvents[step]??null)}
  if (axis === 'promotion' && r.promotionSteps.includes(step)) return {status:'source-axis-only', milestone:structuredClone(r.promotionEvents[step]??null)}
  if (axis === 'promotion' && Object.hasOwn(r.promotionEvents,step)) return {status:'orphan-source-milestone', milestone:structuredClone(r.promotionEvents[step])}
  return {status:'unknown'}
}
