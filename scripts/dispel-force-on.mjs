// Preload for scripts/dispel-default-on-delta.mjs --tests. Started with
//   node --import ./scripts/dispel-force-on.mjs --test tests/*.node.mjs
// it registers the hook in dispel-force-on-hooks.mjs, which makes `dispelObservation` and
// `dispelInstances` read as true for every caller, whatever the caller passes, without touching
// src/sim41-core.js.
import { register } from 'node:module'

register('./dispel-force-on-hooks.mjs', import.meta.url)
