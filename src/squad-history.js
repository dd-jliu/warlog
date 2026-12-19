import { gearRank, gearSlot } from './gear.js'
import { playerLineupIdentity, snapshotFallbackKey } from './players.js'
import { simulatorSnapshotIdentity } from './sim-selection-memory.js'
import { componentPercent } from './art.js'
import { buffRows, buffValue } from './buffs.js'
import { equipment } from './dict/equipment.js'

const snapshotKey = p => p.reportId + ':' + p.side

export function mergeSquadSnapshots(...lists) {
  const snapshots = new Map()
  for (const list of lists) {
    for (const p of list) {
      const key = snapshotKey(p)
      snapshots.set(key, { ...snapshots.get(key), ...p })
    }
  }
  return [...snapshots.values()]
}

export function squadIdentity(p) {
  const identity = playerLineupIdentity(p)
  return identity ? JSON.stringify(['squad-v2', ...identity]) : snapshotFallbackKey(p)
}

export function battleTimeMs(value) {
  const n = Number(value)
  if (!Number.isSafeInteger(n)) return null
  const ms = n < 100_000_000_000 ? n * 1000 : n
  return ms >= Date.UTC(2000, 0, 1) && ms < Date.UTC(2100, 0, 1) ? ms : null
}

export const squadPower = p => Number.isFinite(p.power) && p.power > 0 ? p.power : null

export function compareSquadPower(a, b) {
  return (squadPower(a) ?? 0) - (squadPower(b) ?? 0)
    || (battleTimeMs(a.battleTime) ?? 0) - (battleTimeMs(b.battleTime) ?? 0)
    || a.reportId.localeCompare(b.reportId) || a.side - b.side
}

function squadFields(p) {
  const values = new Map()
  function set(key, value, subject, label, unit) {
    if (Number.isFinite(value)) values.set(key, { key, value, subject, label, unit })
  }
  for (const [key, label] of Object.entries({
    power: '阵容战力', soldiers: '兵力', tech: '科技战力', drone: '无人机等级',
    chip: '芯片总等级', decor: '装饰战力', form: '阵型装备'
  })) set(key, p[key], null, label)

  for (const hero of p.heroes) {
    for (const [key, label] of Object.entries({
      level: '英雄等级', star: '英雄星级', hp: 'HP', weapon: '专武等级', wp: '专武战力'
    })) set('hero.' + hero.id + '.' + key, hero[key], hero.name, label, key === 'star' ? 'stars' : null)

    for (const gear of hero.gear || []) {
      const prefix = 'gear.' + hero.id + '.' + gearSlot(gear)
      const subject = { hero: hero.name, gear: gear.equipId }
      set(prefix + '.item', gear.equipId, subject, '装备更换', 'gear')
      set(prefix + '.level', gear.equipLv, subject, '装备等级')
      if (gear.promote == null) continue
      const { stars, tier } = gearRank(gear.promote)
      set(prefix + '.stars', stars, subject, '装备星级', 'stars')
      set(prefix + '.tier', tier, subject, '装备阶级')
    }
    for (const skill of hero.skills || []) {
      set('skill.' + hero.id + '.' + skill.skillId, skill.skillLv,
        { hero: hero.name, skill: skill.skillId }, '技能等级')
    }
  }
  for (const chip of p.chips || []) {
    const subject = { chip: chip.cfgId }
    set('chip.' + chip.cfgId + '.level', chip.lv, subject, '芯片等级')
    set('chip.' + chip.cfgId + '.star', chip.star, subject, '芯片星级', 'stars')
  }
  for (const component of p.components || []) {
    const slot = component.slot ?? Math.floor(component.id / 100) % 10
    const subject = { component: component.id }
    set('component.' + slot + '.level', component.level, subject, '组件等级')
    set('component.' + slot + '.progress', componentPercent(component), subject, '组件进度', 'percent')
  }
  for (const tech of p.science || []) {
    set('research.' + tech.scienceTabId, tech.progress, { research: tech.scienceTabId }, '科技进度', 'percent')
  }
  for (const buff of buffRows([p])) {
    set('buff.' + buff.src + '.' + buff.id, buff.sum[0], { buff: buff.id }, '加成', 'buff')
  }
  if (p.gorilla) {
    const gorilla = p.gorilla
    const prefix = 'gorilla.' + gorilla.id
    const subject = gorilla.name || 'Gorilla'
    set(prefix + '.hp', gorilla.hp, subject, 'HP')
    set(prefix + '.power', gorilla.power, subject, '阵容战力')
    set(prefix + '.level', gorilla.level, subject, '等级')
    set(prefix + '.rank', gorilla.rankLv, subject, '星级')
    for (const skill of gorilla.skills || []) {
      set(prefix + '.skill.' + skill.skillId, skill.skillLv, subject, '技能等级')
    }
  }
  return values
}

function changesBetween(before, after) {
  const changes = []
  for (const [key, field] of after) {
    const prev = before.get(key)
    if (!prev || prev.value === field.value) continue
    // A replacement may reset the displayed stars or tier. Report the item change separately.
    if (field.subject?.gear !== prev.subject?.gear && field.unit !== 'gear') continue
    // A component starts a new progress bar when it levels up.
    if (field.subject?.component !== prev.subject?.component && field.unit === 'percent') continue
    if (field.unit === 'buff' && buffValue(field.subject.buff, field.value) === buffValue(field.subject.buff, prev.value)) continue
    const up = field.unit === 'gear'
      ? equipment[field.value]?.quality > equipment[prev.value]?.quality
      : field.value > prev.value
    changes.push({ ...field, from: prev.value, to: field.value, up })
  }
  return changes
}

export function squadTimeline(selected, snapshots) {
  // Do not match unidentifiable legacy objects through a lossy numeric report ID.
  if (!playerLineupIdentity(selected) && !simulatorSnapshotIdentity(selected)) {
    return [{ player: selected, changes: [] }]
  }
  const identity = squadIdentity(selected)
  const matching = mergeSquadSnapshots([selected], snapshots)
    .filter(p => squadIdentity(p) === identity)
    .sort(compareSquadPower)
  const ranked = matching.filter(p => squadPower(p) !== null)
  const players = ranked.length ? ranked : [matching.at(-1)]
  const baseline = squadFields(players[0])
  return players.map((player, index) => ({
    player,
    changes: index === 0 ? [] : changesBetween(baseline, squadFields(player))
  }))
}

// A report without a battle timestamp has no position on the chronological line.
export function orderSquadTimeline(entries) {
  return entries.map(entry => ({ ...entry, at: battleTimeMs(entry.player.battleTime) }))
    .sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity) || compareSquadPower(a.player, b.player))
}
