import './lang.js'
import { choose, closeDialog, dropAnalysis, downloadBin, exportPlayers, importPlayers, openUpload, pickAnalysis, pickCompare, pickGear, pickPlayer, pickSide, pickSquad, reloadHeroes, removePlayer, resetLineup, run, saveSide, searchPlayer, searchSquad, toggleSquadProgress, uploadBin, uploadClicked, uploadConfirm, uploadFetch, uploadId, uploadPick, uploadScan } from './ui.js'

// Inline HTML handlers resolve their names from the global scope.
Object.assign(globalThis, { choose, closeDialog, dropAnalysis, downloadBin, exportPlayers, importPlayers, openUpload, pickAnalysis, pickCompare, pickGear, pickPlayer, pickSide, pickSquad, reloadHeroes, removePlayer, resetLineup, run, saveSide, searchPlayer, searchSquad, toggleSquadProgress, uploadBin, uploadClicked, uploadConfirm, uploadFetch, uploadId, uploadPick, uploadScan })
