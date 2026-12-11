import { build } from 'esbuild'
import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// --static (or WARLOG_STATIC=1) builds a client that never fetches a report: the player
// downloads the .bin from the game CDN and imports the file. The default build keeps the proxy.
const staticClient = process.argv.includes('--static') || process.env.WARLOG_STATIC === '1'
const p = (...parts) => resolve(root, ...parts)

await rm(p('src/.build'), { recursive: true, force: true })
await mkdir(p('src/.build'), { recursive: true })

await build({
  entryPoints: [p('src/client.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  outfile: p('src/.build/client.txt'),
  define: { __WARLOG_STATIC__: String(staticClient) },
  legalComments: 'none',
  logLevel: 'warning'
})

// export-static.mjs reads this flag so it can refuse to publish a proxy-reading client.
await writeFile(p('src/.build/static.flag'), staticClient ? '1' : '0')

await rm(p('dist'), { recursive: true, force: true })
await mkdir(p('dist/server'), { recursive: true })
await mkdir(p('dist/.openai'), { recursive: true })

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

await copyFile(p('.openai/hosting.json'), p('dist/.openai/hosting.json'))
console.log('Built dist/server/index.js' + (staticClient ? ' with a static client' : ''))
