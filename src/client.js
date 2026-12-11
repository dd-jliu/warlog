import './lang.js'
import { choose, choosePlayer, closeDialog, draft, loadID, importFile, pickGear, pickPlayer, removePlayer, resetLineup, exportPlayers, importPlayers, saveSide, downloadBin, run } from './ui.js'

// Inline HTML handlers resolve their names from the global scope.
Object.assign(globalThis, { choose, choosePlayer, closeDialog, draft, loadID, importFile, pickGear, pickPlayer, removePlayer, resetLineup, exportPlayers, importPlayers, saveSide, downloadBin, run })
