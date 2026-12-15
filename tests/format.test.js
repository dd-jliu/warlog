import { describe, expect, it } from 'vitest'
import { esc, gameColorText } from '../src/format.js'
import { skillName } from '../src/dict/skillnames.js'

describe('game skill name formatting', () => {
  it('renders the game colour tag in a localized skill name', () => {
    const name = '<color=#FFC83F>【军种强化】</color>导弹专家'
    expect(gameColorText(name)).toBe('<span style="color:#FFC83F">【军种强化】</span>导弹专家')
    expect(gameColorText(skillName(1))).toBe('#1')
  })

  it('escapes ordinary HTML and rejects unsupported colour values', () => {
    const text = '<color=red><img src=x></color>'
    expect(gameColorText(text)).toBe(esc(text))
    expect(gameColorText('<color=#112233><img src=x></color>')).toBe(
      '<span style="color:#112233">'+esc('<img src=x>')+'</span>'
    )
  })
})
