// Guards the node:test entry point: the Vitest gate stays unchanged, the new
// script exists, and the runner discovers every tests/*.node.mjs file without
// filtering any of them out.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { nodeTestFiles, REQUIRED_BUILD_ARTIFACT } from '../scripts/test-node.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

test('the existing Vitest gate is unchanged', () => {
  assert.equal(pkg.scripts.test, 'npm run build && vitest run')
})

test('the node:test entry point is exposed and builds first', () => {
  assert.equal(pkg.scripts['test:node'], 'npm run build && node scripts/test-node.mjs')
})

test('the runner discovers every node:test file and skips none', () => {
  const expected = readdirSync(join(root, 'tests'))
    .filter(name => name.endsWith('.node.mjs'))
    .sort()
    .map(name => join('tests', name))
  const actual = nodeTestFiles(root)
  assert.ok(actual.length > 0)
  assert.deepEqual(actual, expected)
  assert.ok(actual.includes(join('tests', 'test-node-entrypoint.node.mjs')))
})

test('the build prerequisite is declared', () => {
  assert.equal(REQUIRED_BUILD_ARTIFACT, 'dist/server/index.js')
  assert.ok(pkg.scripts['test:node'].includes('npm run build'))
})
