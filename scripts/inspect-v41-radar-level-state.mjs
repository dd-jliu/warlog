// Static source lookup only. No war report, live player, aggregate or RPC input.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const read = file => JSON.parse(readFileSync(new URL('../docs/v41-gear-audit/' + file, import.meta.url), 'utf8'))
const { rows } = read('radar.json')
const values = read('radar-level-values.json')
const items = new Map(rows.map(row => [row.id, row]))
const levelProfiles = new Map(Object.values(values.levelBaseProfiles).flatMap(
  profile => profile.itemIds.map(id => [id, profile])
))
const promotion = values.promotionBaseProfile
const authoredPromotionItems = new Set(promotion.itemIds)
const nat = n => Number.isSafeInteger(n) && n >= 0
const copy = v => v == null ? null : structuredClone(v)
const reject = reason => ({ status: 'unattested-source-cell', reason, wearerAggregate: null })
const atom = (profile, key) => {
  const values = profile.values[key - profile.firstKey]
  if (!values) throw Error('Referenced Radar row has no pinned numeric projection')
  return Object.fromEntries(profile.effectIds.map((id, i) => [id, values[i]]))
}

/**
 * baseIndex is the literal index in basic_attributes (1-based).
 * milestoneLevel is a separate raw addition_attributes key; neither is
 * read from an equipLv or certified to be a wire/display level.
 * promoCode is a source table key, not an admission of legal live gear.
 */
export function inspectRadarSourceCell(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return reject('numeric-source-keys-required')
  const { itemId, baseIndex, milestoneLevel, promoCode } = input
  if (![itemId, baseIndex, milestoneLevel, promoCode].every(nat)) return reject('numeric-source-keys-required')
  const item = items.get(itemId)
  if (!item) return reject('not-exact-slot4-id')
  const base = item.base[baseIndex - 1]
  if (!base) return reject('base-array-key-unattested')
  if (!item.base.some(x => x.level === milestoneLevel)) return reject('milestone-level-key-out-of-source-range')
  const levelMilestone = item.levelMilestones.find(x => x.level === milestoneLevel)
  const promotionBase = item.promotionBase.find(x => x.code === promoCode)
  const promotionMilestone = item.promotionMilestones.find(x => x.code === promoCode)
  if (promoCode !== 0 && !promotionBase && !promotionMilestone)
    return reject('promotion-code-unattested-for-item')
  if (Boolean(promotionBase) !== (promoCode > 0 && authoredPromotionItems.has(itemId)))
    throw Error('Radar promotion references and numeric coverage differ')
  return {
    status: 'source-rows-only',
    itemId, slot: 4, quality: item.quality, armyType: item.armyType,
    base: {
      literalIndex: baseIndex, attributeId: base.attributeId,
      effects: atom(levelProfiles.get(itemId), baseIndex)
    },
    milestoneLevel, levelMilestone: copy(levelMilestone),
    promoCode, promotionBase: promotionBase ? {
      attributeId: promotionBase.attributeId, effects: atom(promotion, promoCode)
    } : null,
    promotionMilestone: copy(promotionMilestone),
    replacement: [...item.replacement],
    wearerAggregate: null
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  if (args.length !== 4 || args.some(v => !/^\d+$/.test(v) || !nat(Number(v)))) {
    process.stderr.write('Usage: node scripts/inspect-v41-radar-level-state.mjs ITEM_ID SOURCE_BASE_INDEX SOURCE_MILESTONE_LEVEL SOURCE_PROMO_CODE\n')
    process.exitCode = 2
  } else {
    const [itemId, baseIndex, milestoneLevel, promoCode] = args.map(Number)
    const result = inspectRadarSourceCell({ itemId, baseIndex, milestoneLevel, promoCode })
    process.stdout.write(JSON.stringify(result, null, 2) + '\n')
    if (result.status !== 'source-rows-only') process.exitCode = 1
  }
}
