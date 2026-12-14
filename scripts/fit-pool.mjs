// A pool of worker threads that scores a model on a list of reports in parallel.
//
// A fit evaluates the whole training set about eighty times and every report is simulated on its
// own, so the work splits across threads without changing a single number: the simulator draws
// from a linear congruential generator seeded from the model and never from Math.random, so a
// report simulated in a worker gives what it gives here. The pool is synchronous on purpose: the
// main thread waits on a shared signal while the workers run, which leaves src/fit.js and every
// caller of it exactly as they are.
import { Worker } from 'node:worker_threads'
import os from 'node:os'
import { prepare, rowOf, summarize } from '../src/evaluate.js'
import { simulate, builtinModel } from '../src/sim.js'
import { simulate4, builtinModel4 } from '../src/sim4.js'

// A worker that dies without answering would leave the main thread waiting for the signal, so the
// wait is bounded and a crash surfaces as an error instead of a hang. A slice takes seconds.
const TIMEOUT_MS = 10 * 60 * 1000

// WARLOG_FIT_WORKERS=0 scores in this thread, which is what a machine that may not start a thread
// needs; otherwise the pool takes one worker per core, the main thread only waits.
const wantedWorkers = () => {
  const raw = process.env.WARLOG_FIT_WORKERS
  if (raw == null || raw === '') return typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : os.cpus().length
}

// What a report costs to simulate, as a share of the others: two fights of the built-in model,
// which is enough to tell the fights that run a minute from the ones that run twenty seconds.
// The numbers are thrown away - only the time is kept - and no state survives the call, so the
// probe changes nothing a later simulation can see.
const probeCost = (pairs, version) => {
  const simulateWith = version === 4 ? simulate4 : simulate
  const model = version === 4 ? builtinModel4 : builtinModel
  return pairs.map(([a, b]) => {
    const t0 = performance.now()
    simulateWith(a, b, model, 2)
    return performance.now() - t0
  })
}

// null when there is nothing to gain: one worker asked for, or a pool too small to split.
export function createPool(reports, { version = 4, workers } = {}) {
  const list = [...reports]
  const count = workers == null ? wantedWorkers() : workers
  if (!(count > 1) || list.length < 2) return null
  const n = Math.min(Math.floor(count), list.length)
  const index = new Map(list.map((r, i) => [r, i]))
  const pairs = list.map(r => prepare(r).sides)
  const maxHeroes = pairs.reduce((m, s) => Math.max(m, s[0].heroes.length, s[1].heroes.length), 0)
  const stride = 7 + 2 * maxHeroes
  // The cost of a report varies fifteenfold, so the most expensive one goes to the least loaded
  // worker instead of every worker taking the same number of reports.
  const cost = probeCost(pairs, version)
  const slices = Array.from({ length: n }, () => [])
  const load = new Array(n).fill(0)
  const owner = new Array(list.length).fill(0)
  const position = new Array(list.length).fill(0)
  for (const i of list.map((_, k) => k).sort((x, y) => cost[y] - cost[x])) {
    let k = 0
    for (let j = 1; j < n; j++) if (load[j] < load[k]) k = j
    owner[i] = k
    position[i] = slices[k].length
    slices[k].push(i)
    load[k] += cost[i]
  }
  const pool = slices.map(pick => {
    const signal = new Int32Array(new SharedArrayBuffer(4))
    const data = new Float64Array(new SharedArrayBuffer(8 * stride * pick.length))
    const worker = new Worker(new URL('./fit-worker.mjs', import.meta.url), {
      workerData: { version, stride, signal: signal.buffer, data: data.buffer, sides: pick.map(i => pairs[i]) }
    })
    worker.on('error', err => {
      console.error('a fit worker failed:', err)
      Atomics.store(signal, 0, 2)
      Atomics.notify(signal, 0)
    })
    return { worker, signal, data, pick }
  })

  // What src/evaluate.js returns, computed over the workers.
  const evaluate = (subset, model, runs) => {
    const picks = pool.map(() => [])
    const slot = new Map()
    subset.forEach((r, pos) => {
      const i = index.get(r)
      if (i === undefined) throw new Error('the fit pool does not hold a report it was asked to score')
      slot.set(i, pos)
      picks[owner[i]].push(position[i])
    })
    pool.forEach((w, k) => {
      Atomics.store(w.signal, 0, 0)
      if (picks[k].length) w.worker.postMessage({ model, runs, pick: picks[k] })
    })
    const rows = new Array(subset.length)
    pool.forEach((w, k) => {
      if (!picks[k].length) return
      if (Atomics.load(w.signal, 0) === 0) Atomics.wait(w.signal, 0, 0, TIMEOUT_MS)
      if (Atomics.load(w.signal, 0) !== 1) throw new Error('a fit worker did not finish its share of the reports')
      let o = 0
      for (const pos of picks[k]) {
        const i = w.pick[pos]
        const n0 = w.data[o + 5]
        const n1 = w.data[o + 6]
        const sim = {
          wins: [w.data[o], w.data[o + 1], w.data[o + 2]],
          runs: w.data[o + 3],
          seconds: w.data[o + 4],
          damage: [Array.from(w.data.subarray(o + 7, o + 7 + n0)), Array.from(w.data.subarray(o + 7 + n0, o + 7 + n0 + n1))]
        }
        rows[slot.get(i)] = rowOf(list[i], sim)
        o += stride
      }
    })
    return summarize(rows)
  }

  const close = () => { for (const w of pool) w.worker.terminate() }
  return { evaluate, close, size: n }
}
