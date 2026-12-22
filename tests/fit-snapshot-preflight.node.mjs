import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, writeFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { preflight } from '../scripts/fit-snapshot-preflight.mjs'

const sha = x => createHash('sha256').update(x).digest('hex')
const script = fileURLToPath(new URL('../scripts/fit-snapshot-preflight.mjs', import.meta.url))
const header = 'id,version,payload,created_at'
const quote = x => '"' + x.replaceAll('"', '""') + '"'
const row = (id, payload = '{"synthetic":true}', version = '1') =>
  [id, version, quote(payload), '2001-01-01T00:00:00Z'].join(',')
const make = (...rows) => [header, ...rows].join('\r\n')
const manifest = (csv, list = ['allow 101', 'allow 102', 'deny 103']) =>
  ['warlog-fit-preflight-v1', 'csv-sha256 ' + sha(csv), ...list, ''].join('\n')
async function fixture (t, csv, m = manifest(csv)) {
  const d = await mkdtemp(join(tmpdir(), 'fit-synthetic-test-'))
  t.after(() => rm(d, { recursive: true, force: true }))
  const csvPath = join(d, 'synthetic.csv'), manifestPath = join(d, 'synthetic.manifest')
  await writeFile(csvPath, csv); await writeFile(manifestPath, m)
  return { csvPath, manifestPath, manifestSha256: sha(m) }
}
function cli (o, entry = script) {
  return spawnSync(process.execPath, [entry, ...(o ? ['--csv', o.csvPath, '--manifest', o.manifestPath,
    '--manifest-sha256', o.manifestSha256] : [])], { encoding: 'utf8' })
}

test('reads exact synthetic members in any order; allows escaped quotes, CRLF and chunk splits', async t => {
  const csv = make(row(102, '{\r\n"text":"' + 'q'.repeat(65510) + ',\\"bravo\\""\r\n}'), row(101)) + '\r\n'
  const out = cli(await fixture(t, csv))
  assert.equal(out.status, 0)
  assert.deepEqual(JSON.parse(out.stdout), { status: 'metadata-preflight-only', rows: 2, payloadsParsed: 0 })
  assert.equal(out.stderr, '')
})

for (const [label, csv, reason] of [
  ['denied member after an approved row', make(row(101), row(103)), 'row-membership'],
  ['unclassified member', make(row(101), row(90001)), 'row-membership'],
  ['duplicate member', make(row(101), row(101)), 'row-membership'],
  ['missing allowed member', make(row(101)), 'incomplete-membership'],
  ['extra row after complete membership', make(row(101), row(102), row(104)), 'row-membership'],
  ['malformed ID', make(row('1e2'), row(102)), 'row-membership'],
  ['empty metadata', make(row(101, '{}', ''), row(102)), 'invalid-metadata'],
  ['wrong header order', 'version,id,payload,created_at\n' + row(101), 'csv-header'],
  ['extra column', make(row(101) + ',extra', row(102)), 'csv-width'],
  ['missing column', make('101,1,"{}"', row(102)), 'csv-width'],
  ['blank record', make(row(101), '', row(102)), 'row-membership'],
  ['bad escape', make('101,1,"{}"oops,x', row(102)), 'csv-quote'],
  ['unterminated quoted field', make('101,1,"{}'), 'csv-truncated'],
  ['empty payload', make(row(101, '  '), row(102)), 'payload-envelope'],
  ['non-object envelope', make(row(101, '[]'), row(102)), 'payload-envelope'],
  ['trailing bare CR', make(row(101), row(102)) + '\r', 'csv-truncated']
]) {
  test(label + ': rejects before decoding or echoing row content', async t => {
    const out = cli(await fixture(t, csv))
    assert.equal(out.status, 1)
    assert.equal(out.stdout, '')
    assert.equal(out.stderr.trim(), 'Preflight rejected: ' + reason)
  })
}

test('metadata preflight never interprets interior JSON even on success or late denial', async t => {
  const good = await fixture(t, make(row(101, '{interior deliberately not JSON}'), row(102)))
  const bad = await fixture(t, make(row(101, '{interior deliberately not JSON}'), row(99999)))
  const original = JSON.parse
  let calls = 0
  JSON.parse = () => { calls++; throw Error('no JSON allowed') }
  try {
    assert.equal((await preflight(good)).payloadsParsed, 0)
    await assert.rejects(preflight(bad), /row-membership/)
  } finally { JSON.parse = original }
  assert.equal(calls, 0)
})

for (const [label, list] of [
  ['no denylist', ['allow 101', 'allow 102']],
  ['overlapping sets', ['allow 101', 'allow 102', 'deny 101']],
  ['repeated deny member', ['allow 101', 'allow 102', 'deny 103', 'deny 103']],
  ['empty allowlist', ['deny 103']],
  ['implicit membership', ['allow *', 'deny 103']]
]) {
  test('manifest: ' + label + ' rejects before opening CSV', async t => {
    const csv = make(row(101), row(102))
    const o = await fixture(t, csv, manifest(csv, list))
    o.csvPath += '.absent'
    assert.equal(cli(o).stderr.trim(), 'Preflight rejected: manifest-membership')
  })
}

test('a different snapshot is rejected even with the same member set', async t => {
  const a = make(row(101), row(102)), b = make(row(101, '{"other":1}'), row(102))
  const out = cli(await fixture(t, b, manifest(a)))
  assert.equal(out.status, 1); assert.equal(out.stdout, '')
  assert.match(out.stderr, /input-integrity/)
})
test('untrusted manifest pin is rejected before the CSV is opened', async t => {
  const o = await fixture(t, make(row(101), row(102)))
  o.csvPath += '.absent'; o.manifestSha256 = '0'.repeat(64)
  const out = cli(o)
  assert.equal(out.status, 1); assert.equal(out.stdout, '')
  assert.equal(out.stderr.trim(), 'Preflight rejected: manifest-integrity')
})
test('no path defaults or file discovery', () => {
  const out = cli()
  assert.equal(out.status, 1); assert.equal(out.stdout, '')
  assert.equal(out.stderr.trim(), 'Preflight rejected: arguments')
})

test('filesystem symlink invokes the CLI on both missing and valid arguments', async t => {
  const d = await mkdtemp(join(tmpdir(), 'fit-synthetic-link-'))
  t.after(() => rm(d, { recursive: true, force: true }))
  const link = join(d, 'launch.mjs')
  await symlink(script, link)
  const bad = cli(undefined, link)
  assert.equal(bad.status, 1)
  assert.equal(bad.stdout, '')
  assert.equal(bad.stderr.trim(), 'Preflight rejected: arguments')
  const good = cli(await fixture(t, make(row(101), row(102))), link)
  assert.equal(good.status, 0)
  assert.equal(good.stderr, '')
  assert.deepEqual(JSON.parse(good.stdout), { status: 'metadata-preflight-only', rows: 2, payloadsParsed: 0 })
})

// Deliberately place the first byte of a multibyte sequence at the end of the first 64 KiB read.
function boundary (bytes, suffix) {
  const prefix = Buffer.from(header + '\r\n101,1,"{""text"":""')
  return Buffer.concat([prefix, Buffer.alloc(65535 - prefix.length, 97), Buffer.from(bytes), Buffer.from(suffix)])
}
const continuation = '""}",2001-01-01T00:00:00Z\r\n' + row(102)
test('UTF-8 Chinese and emoji survive a real read boundary with the exact byte hash', async t => {
  const out = cli(await fixture(t, boundary(Buffer.from('🍞中文'), continuation)))
  assert.equal(out.status, 0, out.stderr)
  assert.deepEqual(JSON.parse(out.stdout), { status: 'metadata-preflight-only', rows: 2, payloadsParsed: 0 })
})
for (const [label, bytes, suffix] of [
  ['invalid continuation across chunks', [0xf0, 0x28, 0x8c, 0xbc], continuation],
  ['truncated code point at EOF', [0xf0, 0x9f, 0x8d], ''],
  ['overlong encoding', [0xc0, 0xaf], continuation]
]) {
  test('matching file digest does not bypass UTF-8: ' + label, async t => {
    const out = cli(await fixture(t, boundary(bytes, suffix)))
    assert.equal(out.status, 1); assert.equal(out.stdout, '')
    assert.equal(out.stderr.trim(), 'Preflight rejected: invalid-utf8')
  })
}
