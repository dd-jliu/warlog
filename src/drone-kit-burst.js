// WL-KIT-CADENCE: the drone's own kit channel repeats on a 9000 ms cycle but the report shows it
// land several damage actions inside every one of those cycles. The engine replays one event per
// cycle, so `droneKitBurst` opts into replaying the whole measured shape. It is independent of
// `droneFinalAttack`: neither implies the other, and each has its own default.
//
// The single source for the switch's answer when a caller states no preference, in the shape
// item 66 set: one constant, read through `??` so an explicit `false` still means "no".
export const DRONE_KIT_BURST_DEFAULT = false

// The kit family the switch reaches: the drone's own skills, as opposed to the 7140/7240/7340/7440
// chip families it wears. Only this family moves; a chip row keeps its one event per cycle.
export const DRONE_KIT_SKILL_ID = /^7001\d{2}$/

// Where the kit's damage actions fall inside their cycle, measured from the 147-report corpus:
// 734 of 734 complete cycles carry exactly three actions, and every one of them sits at
// cycleStart + [0, +2000, +2000] with cycleStart = 7000 + n*9000. The engine already puts its
// single event at 9000 + n*9000, which is cycleStart + 2000, so anchored to the event the engine
// has today the shape is [-2000, 0, 0]: one action 2000 ms earlier and two on the tick itself.
// Measured with /tmp/wl-cadence/measure-cadence.mjs; no deviating side was found, so this is the
// median shape and the only shape.
export const DRONE_KIT_BURST_OFFSETS = [-2000, 0, 0]

export const isDroneKitSkillId = id => DRONE_KIT_SKILL_ID.test(String(id))
