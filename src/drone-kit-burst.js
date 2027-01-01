// WL-KIT-CADENCE: the kit channel repeats on a 9000 ms cycle and the report shows three `7001xx` rows
// inside each one — one cast decomposed into phase 1 declaration, phase 2 damage, phase 3 buff. Only
// phase 2 deals damage, so the engine's single event is already the report's damage cadence; turning
// the switch on replays the row grid and books one cast three times. Independent of `droneFinalAttack`.
//
// The single source for the switch's answer when a caller states no preference, in the shape
// item 66 set: one constant, read through `??` so an explicit `false` still means "no".
export const DRONE_KIT_BURST_DEFAULT = false

// The kit family the switch reaches: the drone's own skills, as opposed to the 7140/7240/7340/7440
// chip families it wears. Only this family moves; a chip row keeps its one event per cycle.
export const DRONE_KIT_SKILL_ID = /^7001\d{2}$/

// Where the kit's rows fall inside their cycle, measured from the 147-report corpus: 734 of 734
// complete cycles carry exactly three rows, at cycleStart + [0, +2000, +2000] with
// cycleStart = 7000 + n*9000. The engine already puts its single event at 9000 + n*9000, which is
// cycleStart + 2000, and that is where the cycle's one damage-bearing row sits — phases 1 and 3 carry
// none. Anchored to the event the engine has today the grid is therefore [-2000, 0, 0]: one row 2000 ms
// earlier and two on the tick. Measured with /tmp/wl-cadence/measure-cadence.mjs and phases.mjs; no
// deviating side was found, so this is the median grid and the only grid.
export const DRONE_KIT_BURST_OFFSETS = [-2000, 0, 0]

export const isDroneKitSkillId = id => DRONE_KIT_SKILL_ID.test(String(id))
