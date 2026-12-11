import './lang.js'
import { choose, change, loadID, importFile, weapon, swapGear, saveSide, downloadBin, run, sideReport } from './ui.js'

// Inline HTML handlers resolve their names from the global scope.
Object.assign(globalThis, { choose, change, loadID, importFile, weapon, swapGear, saveSide, downloadBin, run, sideReport })
