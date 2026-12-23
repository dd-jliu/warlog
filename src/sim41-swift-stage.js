import {stageVetoIndexes} from './sim41-ew-stage-veto.js'
const SHOT = 501561, STATE = 501562;
const thresholds = new Map([[SHOT, 30], [STATE, 10]]);
export const swiftStageVetoIndexes=(stage,carry,compiled)=>stageVetoIndexes(stage,carry,compiled,thresholds)
