// Synthetic ordinary-PvP opening only: generated in memory, never loaded from a report.
const varint = value => {
  let n = BigInt(value)
  const out = []
  while (n > 127n) { out.push(Number(n & 127n) | 128); n >>= 7n }
  return [...out, Number(n)]
}
const scalar = (n, v) => [...varint(n * 8), ...varint(v)]
const message = (n, data) => [...varint(n * 8 + 2), ...varint(data.length), ...data]
const float = (n, v) => {
  const b = new Uint8Array(4)
  new DataView(b.buffer).setFloat32(0, v, true)
  return [...varint(n * 8 + 5), ...b]
}
const speed = (values, id = 75650) => message(6, [...scalar(1, id), ...values])
const identity = (weapon, awaken, summon) => [...scalar(18, weapon), ...scalar(25, awaken), ...scalar(20, summon)]

const carry = (id, level, slot = 2) => message(5, [
  ...scalar(1, id), ...scalar(2, level), ...scalar(3, slot),
])
const cd = speed(float(2, .1), 75750)
function make({ j = 0, heroId = 50026, mode = 8, version = 8, rank = 21,
  hpOffset = 0, opening = identity(0, 0, 0), effect = cd, carries = carry(502614, 20), fields = scalar(2, 150), unitIds = null, williamsRank = null } = {}) {
  return Uint8Array.from([
    ...scalar(1, 1234567890123456789n), ...scalar(2, mode), ...scalar(20, version),
    ...message(6, message(1, [])), ...message(6, message(1, [])),
    ...Array.from({ length: 10 }, (_, k) => message(8, [
      ...scalar(1, k === j ? heroId : williamsRank !== null && k === j + 1 ? 50007 : (unitIds?.[k] ?? (williamsRank === null ? 50001 : 50008) + k)), ...scalar(3, k + 1), ...scalar(16, 1),
      ...scalar(7, 100000 + hpOffset + k), ...scalar(9, 90000 + hpOffset + k),
      ...(k === j ? [...opening, ...scalar(10, rank), ...carries, ...effect, ...fields] :
        williamsRank !== null && k === j + 1 ? [...identity(0,0,0),
          ...scalar(2,150), ...scalar(10,williamsRank), ...carry(500712,5), ...speed(float(2,0),75750)] : []),
    ])).flat(),
  ])
}
export { make, carry, speed, float, identity, scalar, cd }
