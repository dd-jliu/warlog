// Prints how far a model is from the embedded reports: the baseline the fitter has to beat.
//   node scripts/evaluate.mjs            the built-in model on the six embedded reports
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { evaluate } from '../src/evaluate.js'
import { builtinModel } from '../src/sim.js'

const reports = Object.keys(backup).map(id => read(new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))))
const m = evaluate(reports, builtinModel, 400)
const pct = v => (v == null ? '—' : (v * 100).toFixed(1) + '%')

console.log('model', builtinModel.id, '· reports', m.reports, '· decided', m.decided)
console.log('win accuracy', pct(m.accuracy), '· Brier', m.brier.toFixed(3), '· damage share MAPE', pct(m.damageMape), '· duration MAE', m.durationMae.toFixed(1) + ' s')
for (const r of m.rows) {
  console.log(r.id.slice(-6), 'winner', r.winner == null ? '—' : r.winner ? 'defender' : 'attacker', '· P(attacker)', pct(r.pA), '· damage MAPE', pct(r.damageMape), '· duration', r.duration.toFixed(0) + ' s vs ' + r.seconds.toFixed(0) + ' s')
}
