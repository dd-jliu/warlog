import './lang.js'
import { choose, choosePlayer, chooseBoth, cloudDialog, cloudSync, closeDialog, draft, loadID, importFile, pickGear, pickCompare, pickPlayer, removePlayer, resetLineup, exportPlayers, importPlayers, saveSide, downloadBin, run, tokenDialog, tokenSave } from './ui.js'

// Inline HTML handlers resolve their names from the global scope.
Object.assign(globalThis, { choose, choosePlayer, chooseBoth, cloudDialog, cloudSync, closeDialog, draft, loadID, importFile, pickGear, pickCompare, pickPlayer, removePlayer, resetLineup, exportPlayers, importPlayers, saveSide, downloadBin, run, tokenDialog, tokenSave })
