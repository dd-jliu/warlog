// Module hook for scripts/dispel-default-on-delta.mjs --tests: makes the two removal switches
// read as on for every caller, whatever the caller passes, so the existing suite can be run with
// both switches forced. `dispelInstances` is on by default since the owner's ruling of
// 2026-12-31; the hook still rewrites its read so that an explicit `false` is forced on too. The
// file on disk is never written: the hook rewrites the two option reads in the source it hands
// to the loader, and a test that hashes or anchors on the file still reads the committed bytes.
//
// It is a measuring tool, not a runtime path. Nothing imports it unless the delta script is
// started with --tests.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const CORE = /\/src\/sim41-core\.js$/
const READS = [
  ['const removalObservation = opts.dispelObservation === true', 'const removalObservation = true'],
  ['const removalInstances = opts.dispelInstances !== false', 'const removalInstances = true']
]

export async function load (url, context, nextLoad) {
  if (!CORE.test(url)) return nextLoad(url, context)
  let source = await readFile(fileURLToPath(url), 'utf8')
  for (const [from, to] of READS) {
    if (!source.includes(from)) throw new Error(`dispel-force-on: "${from}" is not in src/sim41-core.js`)
    source = source.replace(from, to)
  }
  return { format: 'module', source, shortCircuit: true }
}
