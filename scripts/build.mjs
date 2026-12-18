import { build } from 'esbuild'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// --static (or WARLOG_STATIC=1) builds a client that never fetches a report: the player
// downloads the .bin from the game CDN and imports the file. The default build keeps the proxy.
// --worker builds the Cloudflare Workers bundle: the server keeps the player library in
// Postgres. Both builds fetch a report for the page; the pause in src/fetchguard.js is what
// keeps the host address inside the game CDN's limits.
const worker = process.argv.includes('--worker') || process.env.WARLOG_WORKER === '1'
const staticClient = worker || process.argv.includes('--static') || process.env.WARLOG_STATIC === '1'
const p = (...parts) => resolve(root, ...parts)

await rm(p('src/.build'), { recursive: true, force: true })
await mkdir(p('src/.build'), { recursive: true })

const buildClient = (entry, output) => build({
  entryPoints: [p('src', entry)],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  outfile: p('src/.build', output + '.txt'),
  minify: output === 'seeded-sim',
  define: { __WARLOG_STATIC__: String(staticClient), __WARLOG_LIBRARY__: JSON.stringify(worker ? 'server' : '') },
  legalComments: 'none',
  logLevel: 'warning'
})
await Promise.all([buildClient('client.js', 'client'), buildClient('seeded-sim.js', 'seeded-sim')])

// The OCR engine files are embedded as base64, so the deployed server stays one self-contained
// file and the page never asks a CDN for them.
const ocrFiles = {
  'worker.min.js': p('node_modules/tesseract.js/dist/worker.min.js'),
  'tesseract-core-simd-lstm.wasm.js': p('node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js'),
  'eng.traineddata.gz': p('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')
}
const ocrAssets = {}
for (const [name, file] of Object.entries(ocrFiles)) ocrAssets[name] = (await readFile(file)).toString('base64')
await writeFile(p('src/.build/ocr-assets.js'), 'export default ' + JSON.stringify(ocrAssets) + '\n')

// export-static.mjs reads this flag so it can refuse a client that is not self-contained.
// A worker build is static about reports but still calls /players, so it is not exportable.
await writeFile(p('src/.build/static.flag'), staticClient && !worker ? '1' : '0')

await rm(p('dist'), { recursive: true, force: true })
await mkdir(p('dist/server'), { recursive: true })

await build({
  entryPoints: [p('src/server.js')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: ['es2022'],
  loader: { '.html': 'text', '.txt': 'text' },
  outfile: p('dist/server/index.js'),
  legalComments: 'none',
  logLevel: 'warning'
})

console.log('Built dist/server/index.js' + (worker ? ' for Cloudflare Workers (server library)' : staticClient ? ' with a static client' : ''))
