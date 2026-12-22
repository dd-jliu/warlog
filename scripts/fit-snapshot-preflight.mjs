// Offline metadata preflight never buffers payload fields or decodes JSON.
// An explicitly separate consumer can request the complete verified CSV as immutable text.
import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { open } from 'node:fs/promises'

const HEADER = ['id', 'version', 'payload', 'created_at']
const HASH = /^[a-f0-9]{64}$/
const ID = /^[1-9][0-9]{0,23}$/
const MAX_MANIFEST = 1024 * 1024
const MAX_CSV = 256 * 1024 * 1024
const sha = bytes => createHash('sha256').update(bytes).digest('hex')

export class PreflightRejected extends Error {}
const Rejected = PreflightRejected
function reject (code) { throw new Rejected(code) }

// A line format deliberately avoids JSON's implicit "last duplicate key wins".
function readManifest (bytes, pin) {
  if (!HASH.test(pin) || bytes.length > MAX_MANIFEST || sha(bytes) !== pin) reject('manifest-integrity')
  const s = bytes.toString('latin1')
  const lines = s.split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()
  if (lines.shift() !== 'warlog-fit-preflight-v1') reject('manifest-format')
  const digest = /^csv-sha256 ([a-f0-9]{64})$/.exec(lines.shift() || '')?.[1]
  if (!digest) reject('manifest-format')
  const allow = new Set(), deny = new Set()
  for (const line of lines) {
    const m = /^(allow|deny) ([1-9][0-9]{0,23})$/.exec(line)
    if (!m || allow.has(m[2]) || deny.has(m[2])) reject('manifest-membership')
    ;(m[1] === 'allow' ? allow : deny).add(m[2])
  }
  if (!allow.size || !deny.size) reject('manifest-membership')
  return { digest, allow, deny }
}

// Bound reads even if a regular file changes after stat; do not follow a final-component symlink.
async function withFile (path, limit, consume) {
  const f = await open(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW)
  try {
    const st = await f.stat()
    if (!st.isFile() || st.size < 1 || st.size > limit) reject('input-file')
    async function * blocks () {
      let size = 0
      const buf = Buffer.alloc(65536)
      while (true) {
        const { bytesRead } = await f.read(buf)
        if (!bytesRead) break
        size += bytesRead
        if (size > limit) reject('input-size')
        yield buf.subarray(0, bytesRead)
      }
      if (size !== st.size) reject('input-size')
    }
    return await consume(blocks())
  } finally { await f.close() }
}

// Strict CSV byte scanner: isolate the four fields while ignoring the contents of field 3.
// CRLF, doubled quotes and multi-line payloads may straddle a chunk boundary.
async function scan (blocks, { allow, deny, digest }) {
  const hash = createHash('sha256'), seen = new Set()
  // Validate encoding across chunk boundaries, without retaining decoded text or parsing payloads.
  const utf8 = new TextDecoder('utf-8', { fatal: true })
  function validateEncoding (chunk) {
    try {
      if (chunk) utf8.decode(chunk, { stream: true })
      else utf8.decode() // Reject incomplete final multibyte sequences.
    } catch { reject('invalid-utf8') }
  }
  let header = true, col = 0, field = '', nonblank = false, first = null, last = null
  let quoted = false, closed = false, started = false, afterCR = false
  let rowId = null, total = 0
  function value (b) {
    if (header || col !== 2) {
      if (b < 32 || b > 126 || field.length >= 128) reject('invalid-metadata')
      field += String.fromCharCode(b)
    }
    if (![32, 9, 10, 13].includes(b)) {
      nonblank = true
      first ??= b
      last = b
    }
  }
  function finishField () {
    if (header) {
      if (field !== HEADER[col]) reject('csv-header')
    } else if (col === 0) {
      if (!ID.test(field) || deny.has(field) || !allow.has(field) || seen.has(field)) reject('row-membership')
      rowId = field
    } else if (col === 2) {
      // Reject empty/non-object envelopes without asserting that interior JSON is valid.
      if (!nonblank || first !== 123 || last !== 125) reject('payload-envelope')
    } else if (!nonblank) reject('invalid-metadata')
    col++
    field = ''; nonblank = false; first = last = null; closed = started = false
  }
  function finishRow () {
    finishField()
    if (col !== 4) reject('csv-width')
    if (header) header = false
    else seen.add(rowId)
    col = 0; rowId = null
  }
  for await (const chunk of blocks) {
    total += chunk.byteLength
    if (total > MAX_CSV) reject('input-size')
    validateEncoding(chunk)
    hash.update(chunk)
    for (const b of chunk) {
      if (b === 0) reject('csv-nul')
      if (afterCR) {
        if (b !== 10) reject('csv-newline')
        afterCR = false; continue
      }
      if (quoted) {
        if (b === 34) { quoted = false; closed = true } else value(b)
        continue
      }
      if (closed && b === 34) { value(34); quoted = true; closed = false; continue }
      if (b === 44) {
        finishField()
        if (col >= 4) reject('csv-width')
      } else if (b === 10 || b === 13) {
        finishRow()
        afterCR = b === 13
      } else if (closed) reject('csv-quote')
      else if (b === 34) {
        if (started) reject('csv-quote')
        started = quoted = true
      } else {
        started = true; value(b)
      }
    }
  }
  validateEncoding()
  if (quoted || afterCR) reject('csv-truncated')
  if (col || started) finishRow()
  if (header || seen.size !== allow.size) reject('incomplete-membership')
  if (hash.digest('hex') !== digest) reject('input-integrity')
  return { status: 'metadata-preflight-only', rows: seen.size, payloadsParsed: 0 }
}

// Both paths and the independently supplied manifest digest are mandatory. No discovery, defaults,
// subprocesses, network, JSON payload decoder, or write paths.
async function checkedManifest ({ manifestPath, csvPath, manifestSha256 }) {
  if (!manifestPath || !csvPath || !HASH.test(manifestSha256)) reject('arguments')
  return withFile(manifestPath, MAX_MANIFEST, async blocks => {
    const parts = []
    for await (const chunk of blocks) parts.push(Buffer.from(chunk))
    return readManifest(Buffer.concat(parts), manifestSha256)
  })
}

export async function preflight (options) {
  const manifest = await checkedManifest(options)
  return withFile(options.csvPath, MAX_CSV, blocks => scan(blocks, manifest))
}

// Extraction only. The scanner verifies the *same private copies* returned as immutable text.
// Neither path is reopened; a later rename, in-place write or stale preflight receipt is irrelevant.
export async function verifiedCsvText (options) {
  const manifest = await checkedManifest(options)
  return withFile(options.csvPath, MAX_CSV, async blocks => {
    const parts = []
    async function * capture () {
      for await (const chunk of blocks) {
        const part = Buffer.from(chunk)
        parts.push(part)
        yield part
      }
    }
    await scan(capture(), manifest)
    return Buffer.concat(parts).toString('utf8')
  })
}

async function main (argv) {
  const opts = new Map(), keys = ['--manifest', '--manifest-sha256', '--csv']
  if (argv.length !== 6) reject('arguments')
  for (let i = 0; i < argv.length; i += 2) {
    if (!keys.includes(argv[i]) || opts.has(argv[i]) || !argv[i+1]) reject('arguments')
    opts.set(argv[i], argv[i+1])
  }
  const summary = await preflight({ manifestPath: opts.get('--manifest'), csvPath: opts.get('--csv'),
    manifestSha256: opts.get('--manifest-sha256') })
  console.log(JSON.stringify(summary))
}
if (import.meta.main) {
  main(process.argv.slice(2)).catch(e => {
    // OS errors can include the path, and parser errors can include raw input. Emit neither.
    console.error('Preflight rejected: ' + (e instanceof Rejected ? e.message : 'input-unavailable'))
    process.exitCode = 1
  })
}
