import './lang.js'
import { choose, cloudDialog, cloudSync, closeDialog, dropAnalysis, downloadBin, exportPlayers, importPlayers, openUpload, pickAnalysis, pickCompare, pickGear, pickPlayer, pickSide, pickSquad, reloadHeroes, removePlayer, resetLineup, run, saveSide, searchPlayer, tokenDialog, tokenSave, uploadBin, uploadClicked, uploadConfirm, uploadId, uploadPick, uploadScan } from './ui.js'

// Inline HTML handlers resolve their names from the global scope.
Object.assign(globalThis, { choose, cloudDialog, cloudSync, closeDialog, dropAnalysis, downloadBin, exportPlayers, importPlayers, openUpload, pickAnalysis, pickCompare, pickGear, pickPlayer, pickSide, pickSquad, reloadHeroes, removePlayer, resetLineup, run, saveSide, searchPlayer, tokenDialog, tokenSave, uploadBin, uploadClicked, uploadConfirm, uploadId, uploadPick, uploadScan })
