// Run the node:test suite from the repository root:
//   node scripts/test-node.mjs
// The Vitest gate in `npm test` collects only *.test.js and *.spec.* files, so
// the tests/*.node.mjs files are not part of it. This entry point keeps them
// inside a project-level test command. It never filters or skips a file.
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// tests/regular-report-hp-provenance.node.mjs imports this build output.
export const REQUIRED_BUILD_ARTIFACT = 'dist/server/index.js'

export function nodeTestFiles (root) {
  return readdirSync(join(root, 'tests'))
    .filter(name => name.endsWith('.node.mjs'))
    .sort()
    .map(name => join('tests', name))
}

function main () {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const files = nodeTestFiles(root)
  if (!files.length) {
    console.error('No tests/*.node.mjs files found.')
    process.exit(1)
  }
  if (!existsSync(join(root, REQUIRED_BUILD_ARTIFACT))) {
    console.error(REQUIRED_BUILD_ARTIFACT + ' is missing. Run `npm run build` first.')
    process.exit(1)
  }
  const run = spawnSync(process.execPath, ['--test', ...files], { cwd: root, stdio: 'inherit' })
  process.exit(run.status === null ? 1 : run.status)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
