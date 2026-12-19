# Preserve regular heroes' reported opening and maximum HP

The existing numeric `hero.hp` still drives both engines exactly as before. This patch only preserves which pre-battle HP fields the report actually carried. For a regular hero, the parser's optional `reportHp` receipt copies `.protobuf.LwBattleUnit` field 9 (`hpBeforeStart`) as `opening` and field 7 (`maxHp`) as `max`. Each entry is an exact, bounded decimal string, including a deliberately present `"0"`; no 64-bit precision is lost in the receipt. Field 8 (terminal `hp`), report unit indexes and global/instance identities are not copied into player records.

| Wire or stored case | Optional saved `reportHp` | Meaning |
| --- | --- | --- |
| Explicit opening 45,000, max 100,000 | `{ "opening": "45000", "max": "100000" }` | The report supplied both; the regular simulation input remains 45,000 |
| Explicit opening equals max | `{ "opening": "100000", "max": "100000" }` | Evidence that both values were present in that input |
| Only max 100,000 | `{ "max": "100000" }` | Existing simulation fallback; not a verified full opening value |
| Existing export or row without the receipt | Omitted | Unknown; never manufactured just from the saved `hp` |

Only those two scalar keys are kept when importing or storing JSON. A malformed supplied value drops the whole optional receipt, rather than turning a malformed opening into a max-only one; a receipt inconsistent with the saved HP input is also dropped. Presence is **not** a certificate of game truth for a hand-edited JSON import, or proof of the current target eligibility, lifetime, or a proposed formation's battle HP. A future ratio reader must separately validate scope and numeric range, and never use a rounded legacy number as source confirmation.

## Compatibility

- Browser IndexedDB, JSON exports and imports, legacy snapshot storage, and per-squad JSONB storage keep their existing version, keys and schemas. The two remote formats already serialize these payloads; no database or cache migration is required.
- If a matching original report is already supplied, the current repair path can fill a missing receipt for a uniquely matched hero whose stored, safely representable starting HP agrees with the original. It preserves current squad order, gear and existing receipt values. It cannot attach an ambiguous or edited HP receipt, and it initiates no fetch.
- Re-importing the original BIN can fill the optional field in an existing remote row via the same revision-checked repair used for other restored fields. A duplicate JSON import remains insert-only, not an authority to overwrite a previously saved snapshot. Legacy rows remain usable without any re-import.
- The de-identified sample pool keeps its previous payload keys. Neither selector, Fit, damage award nor the numerical engine input reads this receipt. Swift's actual target eligibility and denominator validation remain separate steps.

## Verification

The offline tests use authored wire fixtures (explicit full/underfilled/zero/large, omitted, malformed-import and legacy controls), v1 IndexedDB, both built Worker storage modes with mocked PostgREST, and exact V4/V4.1 simulation output parity. No real report, database mutation, Fit or deployment is needed.

```sh
npm run build:worker
node --test tests/regular-report-hp-provenance.node.mjs tests/v41-swift-primary-agreement.node.mjs tests/v41-swift-primary-hp.node.mjs tests/sim41-sarah-super-sensing-opening.node.mjs
npx --offline vitest run tests/player-storage.test.js tests/player-squads.test.js tests/library.test.js
```
