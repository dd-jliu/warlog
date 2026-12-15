// Drone ids, names and skins. Hand-maintained, read from the reverse-engineering tables of
// Ogxcoders/last-war-survival-game-RE: tables_json/lw_uav.json, lw_uav_level.json,
// lw_uav_upgrade.json, lw_uav_level_preview.json, lw_decoration.json and download_packs.json,
// with the names taken from locale/en.json and locale/zh_CN.json. Read those tables again when
// the game ships a new drone or a new skin; nothing here is generated.
//
// A battle report names the drone by its heroId, its level and the skin it wears, so the
// appearance and the skill follow from the level while the skin comes from the report. The icons
// are the ones in assets/icons, built into src/dict/icons.js by tools/dict/build_icons.py.

// The drones the tables know. lw_uav.json declares MaxLevel 250, while lw_uav_level.json
// carries rows up to level 300.
export const drones = {
  "1000": { name: "Tactical Drone", zh: "战术无人机", nameKey: "141151", maxLevel: 250 }
}

// Level skins: display_drone_icon and display_drone_text of lw_uav_level_preview.json, with the
// id of the skin in lw_decoration.json, whose custom_variable is the last level of the tier. A
// skin holds from its own level up to the level before the next one, so level 278 is TD-6.
export const droneSkins = [
  { id: 60000, level: 1, name: "TD-1 \"Pathfinder\"", zh: "TD-1“斥候”", nameKey: "new_uav_level_drone_name1", icon: "FX_wurenji_pifu01" },
  { id: 60101, level: 50, name: "TD-2 \"Blaster\"", zh: "TD-2“轰炸者”", nameKey: "new_uav_level_drone_name2", icon: "FX_wurenji_pifu02" },
  { id: 60102, level: 100, name: "TD-3 \"Silver Knight\"", zh: "TD-3“银骑士”", nameKey: "new_uav_level_drone_name3", icon: "FX_wurenji_pifu03" },
  { id: 60103, level: 150, name: "TD-4 \"Phantom\"", zh: "TD-4“幻影”", nameKey: "new_uav_level_drone_name4", icon: "FX_wurenji_pifu04" },
  { id: 60104, level: 200, name: "TD-5 \"Destroyer\"", zh: "TD-5“破坏神”", nameKey: "new_uav_level_drone_name5", icon: "FX_wurenji_pifu05" },
  { id: 60105, level: 250, name: "TD-6 \"Colossus\"", zh: "TD-6“霸主”", nameKey: "new_uav_level_drone_name6", icon: "FX_wurenji_pifu06" }
]

// The skins a player can own besides the level ones. The keys are the items that grant them,
// which lw_decoration.json carries in para_gain; skinId is the id of the skin itself, the one a
// battle report sends. The game points at icon_item_610125.png and icon_item_610134.png, and
// neither file is in the reverse-engineering repo or in its asset pack, so the two icons here are
// cut out of screenshots of the game's skin screen.
export const droneSpecialSkins = {
  "610125": { skinId: 60001, name: "Christmas Hunter", zh: "圣诞猎手", nameKey: "decoration_name60001", icon: "icon_item_610125" },
  "610134": { skinId: 60002, name: "Legend of Nian", zh: "新春年兽", nameKey: "decoration_name60002", icon: "icon_item_610134" }
}

// Every skin by the id a battle report carries in the skinId of the drone unit.
export const droneSkinsById = Object.fromEntries([
  ...droneSkins.map(s => [String(s.id), s]),
  ...Object.values(droneSpecialSkins).map(s => [String(s.skinId), s])
])

// The download packs of the drone models, type 2 of download_packs.json.
export const dronePacks = {
  "301": { packId: 11000, name: "Drone - Blaster", zh: "无人机-轰炸者" },
  "302": { packId: 11001, name: "Drone - Silver Knight", zh: "无人机-银骑士" },
  "303": { packId: 11002, name: "Drone - Phantom", zh: "无人机-幻影" },
  "304": { packId: 11003, name: "Drone - Destroyer", zh: "无人机-破坏神" },
  "305": { packId: 11004, name: "Drone - Colossus", zh: "无人机-霸主" },
  "306": { packId: 11005, name: "Drone - Nian", zh: "无人机-年兽" },
  "307": { packId: 11006, name: "Drone - Christmas Hunter", zh: "无人机-圣诞猎手" },
  "308": { packId: 11007, name: "Drone Universal", zh: "无人机通用" }
}

// Skill ids by the level they start at: the skill column of lw_uav_level.json.
export const droneSkillLevels = [
  { level: 1, skill: 700100 },
  { level: 30, skill: 700101 },
  { level: 50, skill: 700102 },
  { level: 70, skill: 700103 },
  { level: 90, skill: 700104 },
  { level: 110, skill: 700105 }
]

// Appearance ids run 1201..1226, one per ten levels: 1201 covers levels 1 to 9, 1202 levels 10 to
// 19, and 1226 levels 250 to 300. The appearance column of lw_uav_level.json and the
// appearance_id column of lw_uav_upgrade.json agree on this.
export const droneAppearanceFirst = 1201
export const droneAppearanceLast = 1226

function lastAtOrBelow(list, level) {
  let hit = null
  for (const entry of list) if (entry.level <= level) hit = entry
  return hit
}

// The level skin a drone of this level wears, or null below level 1.
export function droneSkinAt(level) {
  return lastAtOrBelow(droneSkins, level)
}

// The skin a drone wears: the one the report names, or the one its level unlocks when the report
// names none or one these tables do not know.
export function droneSkinFor(skinId, level) {
  return droneSkinsById[String(skinId)] || droneSkinAt(level)
}

// The appearance id a drone of this level uses, or 0 below level 1.
export function droneAppearanceAt(level) {
  if (!(level >= 1)) return 0
  const step = Math.floor(level / 10)
  return Math.min(droneAppearanceFirst + step, droneAppearanceLast)
}

// The skill a drone of this level casts, or 0 below level 1.
export function droneSkillAt(level) {
  const hit = lastAtOrBelow(droneSkillLevels, level)
  return hit ? hit.skill : 0
}
