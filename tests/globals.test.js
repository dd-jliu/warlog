import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ui = readFileSync(resolve('src/ui.js'), 'utf8')
const card = readFileSync(resolve('src/player-card.js'), 'utf8')
const client = readFileSync(resolve('src/client.js'), 'utf8')

const published = new Set(
  (client.match(/Object\.assign\(globalThis,\s*\{([^}]*)\}/)?.[1] || '')
    .split(',')
    .map(part => part.split(':')[0].trim())
    .filter(Boolean)
)

// Names an inline handler may use without being published by src/client.js.
const builtins = new Set(['document', 'window', 'event', 'this', 'if', 'else', 'return', 'true', 'false', 'null'])

const handlers = [...(ui + card).matchAll(/(?:onclick|onchange|onsubmit)="([^"]*)"/g)].map(m => m[1])

describe('inline handlers', () => {
  it('exist in the UI', () => {
    expect(handlers.length).toBeGreaterThan(0)
  })

  it('only reference published globals or browser builtins', () => {
    const missing = new Set()
    for (const raw of handlers) {
      // drop template holes and quoted literals, then read the bare identifiers
      const expr = raw.replace(/\$\{[^}]*\}/g, '0').replace(/'[^']*'/g, "''")
      for (const m of expr.matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)/g)) {
        const id = m[2]
        if (!builtins.has(id) && !published.has(id)) missing.add(id)
      }
    }
    expect([...missing]).toEqual([])
  })
})
