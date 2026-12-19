// Regular hero HP fields from the report, not simulation HP or proof of a
// current target. The reader decodes these 64-bit varints as decimal strings.
const scalar = v => typeof v === 'string' && /^(?:0|[1-9][0-9]{0,19})$/.test(v) &&
  (v.length < 20 || v <= '18446744073709551615')
const own = (value, key) => value && Object.getOwnPropertyDescriptor(value, key)?.value

export function reportHpFields(opening, max) {
  // An invalid supplied opening field must not turn into a max-only fallback.
  if ((opening !== undefined && !scalar(opening)) || (max !== undefined && !scalar(max))) return undefined
  if (opening === undefined && max === undefined) return undefined
  return {
    ...(opening === undefined ? {} : { opening }),
    ...(max === undefined ? {} : { max })
  }
}

export function reportHpOf(hero) {
  const source = own(hero, 'reportHp')
  if (!source || typeof source !== 'object' || Array.isArray(source)) return undefined
  const vector = reportHpFields(own(source, 'opening'), own(source, 'max'))
  // Keep the receipt attached to the HP view it describes. A player with
  // edited, absent, or incompatible HP must not carry a confirmation for it.
  return vector && own(hero, 'hp') === Number(vector.opening ?? vector.max) ? vector : undefined
}

export function withValidReportHp(hero) {
  if (!hero || !Object.hasOwn(hero, 'reportHp')) return hero
  const hint = reportHpOf(hero)
  if (!hint) {
    const { reportHp, ...without } = hero
    return without
  }
  // Only the two pre-battle scalar fields may travel through shared exports.
  return Object.keys(hero.reportHp).length === Object.keys(hint).length ? hero : { ...hero, reportHp: hint }
}
