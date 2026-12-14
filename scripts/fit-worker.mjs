// The worker of the fit pool: it simulates the reports of its slice and writes the numbers into
// the shared buffer the main thread reads. It never touches a report itself - the main thread
// hands it the two player records of each one - so a worker holds no action log.
import { parentPort, workerData } from 'node:worker_threads'
import { simulate } from '../src/sim.js'
import { simulate4 } from '../src/sim4.js'

const { version, stride, signal, data, sides } = workerData
const simulateWith = version === 4 ? simulate4 : simulate
const out = new Float64Array(data)
const flag = new Int32Array(signal)

// One record per report: both win counts and the draws, the runs, the length in seconds, the
// length of each side's damage row, then the damage of both sides. The stride is fixed, so the
// main thread knows where the next record starts.
parentPort.on('message', ({ model, runs, pick }) => {
  try {
    let o = 0
    for (const pos of pick) {
      const [a, b] = sides[pos]
      const sim = simulateWith(a, b, model, runs)
      out[o] = sim.wins[0]
      out[o + 1] = sim.wins[1]
      out[o + 2] = sim.wins[2]
      out[o + 3] = sim.runs
      out[o + 4] = sim.seconds
      out[o + 5] = sim.damage[0].length
      out[o + 6] = sim.damage[1].length
      let p = o + 7
      for (const v of sim.damage[0]) out[p++] = v
      for (const v of sim.damage[1]) out[p++] = v
      o += stride
    }
    Atomics.store(flag, 0, 1)
    Atomics.notify(flag, 0)
  } catch (err) {
    console.error('a fit worker failed:', err)
    Atomics.store(flag, 0, 2)
    Atomics.notify(flag, 0)
  }
})
