import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
import { gunzipSync } from 'node:zlib'
import { backup } from '../src/backup.js'
import { prefix } from '../src/prefix.js'

const loadBuiltWorker = createRequire(import.meta.url)('./helpers/built-worker.cjs')

const ids = Object.keys(backup)
const bin = id => new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))
const cdn = id => 'https://lastwar-fight-report-s3.akamaized.net/report/' + prefix(id) + '/' + id + '.bin'
const get = path => new Request('https://warlog.test' + path)

// The only diagnostic values the public /data/<id> route may ever emit.
const CODES = {
  UPSTREAM_TIMEOUT: 'upstream timeout',
  UPSTREAM_DNS: 'upstream DNS failure',
  UPSTREAM_CONNECTION: 'upstream connection failed',
  UPSTREAM_TLS: 'upstream TLS failure',
  UPSTREAM_REDIRECT: 'upstream redirect refused',
  UPSTREAM_ERROR: 'upstream fetch failed'
}
const FIXED_CODES = Object.keys(CODES)
const FIXED_ERRORS = Object.values(CODES)

let fresh
beforeAll(async () => {
  const { createWorker } = await loadBuiltWorker()
  // The public route is switched off by default; these diagnostic tests enable the
  // switch explicitly so the upstream-failure contract is exercised unchanged.
  fresh = () => createWorker({ fetch: true })
})

const failing = error => { vi.stubGlobal('fetch', async () => { throw error }) }
afterEach(() => vi.unstubAllGlobals())

// Every failing request must keep status 502 and source 'network', add only the two
// fixed diagnostic fields, and pair each fixed code with its fixed phrase.
const expectDiagnostic = async (error, index = 0) => {
  failing(error)
  const res = await fresh().fetch(get('/data/' + ids[index % ids.length]))
  expect(res.status).toBe(502)
  expect(res.headers.get('cache-control')).toBe('no-store')
  const raw = await res.text()
  const body = JSON.parse(raw)
  expect(body.source).toBe('network')
  expect(Object.keys(body).sort()).toEqual(['code', 'error', 'source'])
  expect(FIXED_CODES).toContain(body.code)
  expect(FIXED_ERRORS).toContain(body.error)
  expect(CODES[body.code]).toBe(body.error)
  return { res, raw, body }
}

const expectNoSecrets = (raw, secrets) => {
  for (const secret of secrets) expect(raw).not.toContain(secret)
}
const hasControl = text => [...text].some(ch => {
  const n = ch.codePointAt(0)
  return n <= 0x1f || n === 0x7f || (n >= 0x80 && n <= 0x9f) || (n >= 0x202a && n <= 0x202e) || (n >= 0x2066 && n <= 0x2069)
})

const C1 = String.fromCharCode(0x85)
const BIDI = String.fromCharCode(0x202e)
const NUL = String.fromCharCode(0)
const ESC = String.fromCharCode(0x1b)
const DEL = String.fromCharCode(0x7f)
const WIN_PATH = String.raw`C:\Users\jianpingliu\AppData\secret.txt`
const POSIX_PATH = '/Users/jianpingliu/private/creds.key'
const upperKey = 'QWERTYUIOPASDFGHJKLZXCVBNM123456' // 32 characters
const longCode = 'K'.repeat(33)
const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.c2VjcmV0LXNpZ25hdHVyZQ'
const opaqueToken = 'opaque_token_AbCdEfGhIjKlMnOpQrStUvWxYz012345'
const longMessage = 'LONG-MESSAGE-START-' + 'M'.repeat(320) + '-LONG-MESSAGE-END'

const withCause = (message, cause) => Object.assign(new TypeError(message), { cause })
const withCode = (message, code, ErrorType = Error) => Object.assign(new ErrorType(message), { code })

const nested = () => {
  const deepest = Object.assign(new Error('deep https://deep-user:deeppass@deep.example.org/?k=v'), { code: 'ENOTFOUND' })
  const middle = Object.assign(new Error('middle Bearer ' + jwt + ' at /var/lib/secret/nested.key'), { cause: deepest })
  return withCause('outer ' + WIN_PATH, middle)
}

describe.sequential('report fetch upstream diagnostic contract', () => {
  it('emits only a fixed code and its fixed phrase on an upstream failure', async () => {
    const { body, raw } = await expectDiagnostic(new TypeError('upstream dial failed'), 0)
    expect(body).toEqual({ source: 'network', code: 'UPSTREAM_ERROR', error: 'upstream fetch failed' })
    expect(raw).toBe(JSON.stringify(body))
  })

  it('keeps status 502 and the same no-store headers on an upstream failure', async () => {
    failing(withCode('dial failed', 'ECONNREFUSED'))
    const res = await fresh().fetch(get('/data/' + ids[0]))
    expect(res.status).toBe(502)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(res.headers.get('content-type')).toContain('application/json')
    expect(Object.keys(await res.json()).sort()).toEqual(['code', 'error', 'source'])
  })

  const classified = [
    ['e.code ETIMEDOUT', () => withCode('dial failed', 'ETIMEDOUT'), 'UPSTREAM_TIMEOUT'],
    ['cause.code UND_ERR_CONNECT_TIMEOUT', () => withCause('fetch failed', withCode('Connect Timeout Error', 'UND_ERR_CONNECT_TIMEOUT')), 'UPSTREAM_TIMEOUT'],
    ['e.code fallback when the cause has no code', () => Object.assign(new TypeError('fetch failed'), { code: 'ECONNRESET', cause: new Error('reset') }), 'UPSTREAM_CONNECTION'],
    ['cause.code ENOTFOUND', () => withCause('fetch failed', withCode('getaddrinfo ENOTFOUND', 'ENOTFOUND')), 'UPSTREAM_DNS'],
    ['cause.code ECONNREFUSED', () => withCause('fetch failed', withCode('connect ECONNREFUSED', 'ECONNREFUSED')), 'UPSTREAM_CONNECTION'],
    ['cause.code CERT_HAS_EXPIRED', () => withCause('fetch failed', withCode('certificate has expired', 'CERT_HAS_EXPIRED')), 'UPSTREAM_TLS'],
    ['redirect message without a code', () => withCause('fetch failed', new Error('unexpected redirect')), 'UPSTREAM_REDIRECT'],
    ['unknown code', () => withCause('mystery', withCode('mystery', 'EUNKNOWN')), 'UPSTREAM_ERROR'],
    ['no error value at all', () => undefined, 'UPSTREAM_ERROR']
  ]
  for (const [name, make, code] of classified) {
    it('classifies ' + name + ' as ' + code, async () => {
      const { body, raw } = await expectDiagnostic(make())
      expect(body.code).toBe(code)
      expect(body.error).toBe(CODES[code])
      expect(raw).not.toMatch(/UND_ERR|ETIMEDOUT|ENOTFOUND|ECONNREFUSED|CERT_HAS_EXPIRED|EUNKNOWN|unexpected redirect/i)
    })
  }

  const probes = [
    {
      name: 'a 32-character uppercase key supplied as cause.code',
      make: () => withCause('dial failed', withCode('dial failed', upperKey)),
      secrets: [upperKey, 'QWERTYUIOPASDFGHJKL', 'dial failed']
    },
    {
      name: 'a lowercase code',
      make: () => withCause('dial failed', withCode('dial failed', 'super-secret-lowercase-code')),
      secrets: ['super-secret-lowercase-code', 'lowercase']
    },
    {
      name: 'a punctuated code',
      make: () => withCause('dial failed', withCode('dial failed', 'ERR_SECRET;DROP/../../X?token=abc')),
      secrets: ['ERR_SECRET;DROP/../../X?token=abc', 'ERR_SECRET', 'DROP', 'X?token=abc', 'token=abc']
    },
    {
      name: 'a 33-character code',
      make: () => withCause('dial failed', withCode('dial failed', longCode)),
      secrets: [longCode, 'K'.repeat(10)]
    },
    {
      name: 'credentials without a scheme (user:super-secret-pw@host)',
      make: () => withCause('dial failed', new Error('proxy rejected user:super-secret-pw@host')),
      secrets: ['user:super-secret-pw@host', 'super-secret-pw', '@host', 'proxy rejected', 'dial failed']
    },
    {
      name: 'an IPv6 literal with a port',
      make: () => new TypeError('connect to [2001:db8::1]:443 failed'),
      secrets: ['[2001:db8::1]:443', '2001:db8', 'db8::1', ':443']
    },
    {
      name: 'a single-label host with a port',
      make: () => new TypeError('dial redis-internal:6379 failed'),
      secrets: ['redis-internal:6379', 'redis-internal', '6379']
    },
    {
      name: 'an IPv4 address and a dotted host name',
      make: () => new TypeError('dial 10.0.0.7 and internal.example.com failed'),
      secrets: ['10.0.0.7', 'internal.example.com', 'example.com']
    },
    {
      name: 'Unicode C1 and bidi controls plus C0 and DEL',
      make: () => new TypeError('fail' + C1 + BIDI + NUL + ESC + DEL + 'END-SECRET-MARKER'),
      secrets: ['END-SECRET-MARKER', C1, BIDI, NUL, ESC, DEL, 'u0085', 'u202e', 'u0000', 'u001b', 'u007f'],
      controls: true
    },
    {
      name: 'a URL with credentials and a query string',
      make: () => new TypeError('GET https://svc-user:s3cr3t-pass@cdn.example.net:8443/report/abc?X-Amz-Signature=deadbeef&token=tok123 failed'),
      secrets: ['svc-user', 's3cr3t-pass', 'cdn.example.net', 'example.net', '8443', 'X-Amz-Signature', 'deadbeef', 'token=tok123', 'report/abc', 'https://', '?']
    },
    {
      name: 'a bearer token and a JWT',
      make: () => new TypeError('Authorization: Bearer opaque-bearer-token-XYZ987 jwt ' + jwt),
      secrets: ['Bearer', 'bearer', 'Authorization', 'opaque-bearer-token-XYZ987', 'eyJhbGciOiJIUzI1NiJ9', 'c2VjcmV0LXNpZ25hdHVyZQ', jwt]
    },
    {
      name: 'absolute POSIX and Windows paths',
      make: () => new TypeError('open ' + POSIX_PATH + ' and ' + WIN_PATH + ' failed'),
      secrets: [POSIX_PATH, 'creds.key', 'C:\\Users', 'AppData', 'secret.txt', 'jianpingliu']
    },
    {
      name: 'a 24+ character opaque token',
      make: () => new TypeError('token ' + opaqueToken + ' rejected'),
      secrets: [opaqueToken, 'AbCdEfGhIjKlMnOpQrSt', 'opaque_token_']
    },
    {
      name: 'a nested cause chain',
      make: nested,
      secrets: ['ENOTFOUND', 'deep-user', 'deeppass', 'deep.example.org', '?k=v', jwt, '/var/lib/secret/nested.key', WIN_PATH, 'nested', 'middle']
    },
    {
      name: 'a 300+ character message',
      make: () => new TypeError(longMessage),
      secrets: ['LONG-MESSAGE-START-', '-LONG-MESSAGE-END', 'M'.repeat(40)],
      maxRawLength: 200
    },
    {
      name: 'an internal undici identifier as cause.code',
      make: () => withCause('fetch failed', withCode('Connect Timeout Error', 'UND_ERR_CONNECT_TIMEOUT')),
      secrets: ['UND_ERR', 'Connect Timeout Error', 'UND_ERR_CONNECT_TIMEOUT']
    },
    {
      name: 'an unknown internal undici identifier as cause.code',
      make: () => withCause('fetch failed', withCode('socket exploded', 'UND_ERR_FUTURE_INTERNAL')),
      secrets: ['UND_ERR', 'UND_ERR_FUTURE_INTERNAL', 'socket exploded']
    },
    {
      name: 'a recognised code with a hostile message',
      make: () => withCause('connect failed for https://user:pass@host.example/x?token=SECRET', withCode('connect refused at 10.1.2.3:5432', 'ECONNREFUSED')),
      secrets: ['user:pass', 'SECRET', 'host.example', 'token=', '10.1.2.3', '5432']
    }
  ]
  for (const probe of probes) {
    it('never leaks ' + probe.name, async () => {
      const { body, raw } = await expectDiagnostic(probe.make())
      expectNoSecrets(raw, probe.secrets)
      expectNoSecrets(body.error, probe.secrets)
      if (probe.controls) expect(hasControl(raw)).toBe(false)
      if (probe.maxRawLength) expect(raw.length).toBeLessThan(probe.maxRawLength)
      expect(CODES[body.code]).toBe(body.error)
    })
  }

  it('keeps the success path untouched, including its headers and bytes', async () => {
    const id = ids[3]
    vi.stubGlobal('fetch', async url => (String(url) === cdn(id)
      ? new Response(bin(id))
      : new Response('nope', { status: 500 })))
    const res = await fresh().fetch(get('/data/' + id))
    expect(res.status).toBe(200)
    expect([...res.headers.keys()].sort()).toEqual(['cache-control', 'content-type', 'x-warlog-source'])
    expect(res.headers.get('cache-control')).toBe('private, max-age=3600')
    expect(res.headers.get('content-type')).toBe('application/octet-stream')
    expect(res.headers.get('x-warlog-source')).toBe('cdn')
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bin(id))
  })

  it('keeps the 422 parse path untouched', async () => {
    const id = ids[1]
    vi.stubGlobal('fetch', async url => (String(url) === cdn(id)
      ? new Response(new Uint8Array([1, 2, 3]))
      : new Response('nope', { status: 500 })))
    const res = await fresh().fetch(get('/data/' + id))
    expect(res.status).toBe(422)
    const body = await res.json()
    expect(body.source).toBe('parse')
    expect(Object.keys(body).sort()).toEqual(['error', 'source'])
  })

  // Hostile error objects whose accessors throw must not reject the handler: every
  // classification step is total, so the route still answers 502 with fixed literals.
  const throwingGetter = (target, property, thrown) =>
    Object.defineProperty(target, property, { get() { throw thrown }, configurable: true })
  const FALLBACK = { source: 'network', code: 'UPSTREAM_ERROR', error: 'upstream fetch failed' }
  const expectFallback = async (error, secrets = []) => {
    const { body, raw } = await expectDiagnostic(error)
    expect(body).toEqual(FALLBACK)
    expect(raw).toBe(JSON.stringify(FALLBACK))
    expectNoSecrets(raw, secrets)
    return { body, raw }
  }

  const throwingAccessors = [
    ['a cause getter throws', () => throwingGetter(new TypeError('fetch failed'), 'cause', new Error('boom secret-CAUSE-GETTER')), 'secret-CAUSE-GETTER'],
    ['a code getter throws', () => throwingGetter(new Error('fetch failed'), 'code', new Error('boom secret-CODE-GETTER')), 'secret-CODE-GETTER'],
    ['a message getter throws', () => throwingGetter(new Error('fetch failed'), 'message', new Error('boom secret-MESSAGE-GETTER')), 'secret-MESSAGE-GETTER'],
    ['a cause.code getter throws', () => withCause('fetch failed', throwingGetter(new Error('inner'), 'code', new Error('boom secret-CAUSE-CODE'))), 'secret-CAUSE-CODE'],
    ['a cause.message getter throws', () => withCause('fetch failed', throwingGetter(new Error('inner'), 'message', new Error('boom secret-CAUSE-MSG'))), 'secret-CAUSE-MSG']
  ]
  for (const [name, make, secret] of throwingAccessors) {
    it('still answers 502 with the fixed fallback when ' + name, async () => {
      await expectFallback(make(), [secret, 'boom'])
    })
  }

  it('falls back to the fixed literal when an accessor throws otherwise-valid upstream data', async () => {
    const validLooking = withCause('getaddrinfo ENOTFOUND', withCode('getaddrinfo ENOTFOUND', 'ENOTFOUND'))
    await expectFallback(throwingGetter(new TypeError('fetch failed'), 'cause', validLooking),
      ['ENOTFOUND', 'getaddrinfo', 'valid-looking-secret'])
  })

  it('still answers with a fixed literal when an accessor returns valid data before throwing', async () => {
    let reads = 0
    const err = new TypeError('fetch failed')
    Object.defineProperty(err, 'cause', {
      get() {
        reads += 1
        if (reads === 1) return new Error('connect refused')
        throw new Error('boom secret-SECOND-READ')
      },
      configurable: true
    })
    await expectFallback(err, ['secret-SECOND-READ', 'connect refused', 'boom'])
  })
})
