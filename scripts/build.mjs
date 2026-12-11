import { build } from 'esbuild'
import { copyFile, mkdir, rm } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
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
  legalComments: 'none',
  logLevel: 'warning'
})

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
console.log('Built dist/server/index.js')
