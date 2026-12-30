# V4.1: source eligibility, the Adam-only generic admission gate, and guarded estimates

**Scope.** The pinned 1.0.328 game text requires the hero to reach five stars to unlock an exclusive weapon. Lower-star EW source definitions and saved equipment do not establish that the real skill is playable. This is a source contract, not an exhaustive statement of current simulated behavior.

## Current canonical reconciliation (WL495)

| Hero/family | IDs | Current Alpha treatment |
| --- | --- | --- |
| Adam generic EW normal | 502240–502244 | Five exact estimates excluded from ordinary scheduling; 502245 retained |
| Carlie native normal | 501900–501903 | Canonical guarded table estimates, separate from the fitted 501904/501905 |
| Williams EW normal | 500740–500744 | Canonical guarded table estimates; fitted 500745 unchanged |
| Lucius EW normal | 502140–502144 | Canonical guarded table estimates; fitted 502145 unchanged |
| Swift EW tactic | 501550–501554 | Canonical guarded table estimates with parent-linked child behavior; fitted 501555 unchanged |
| Murphy EW normal | 500640–500644 | Canonical guarded table estimates; fitted 500645 unchanged |

Canonical e0450f79 retained 24 separately guarded estimate IDs (19 normal variants and five Swift tactics; four native Carlie and 20 EW-only). The shared guards verify exact actor level, known distinct carries, canonical parent slot and replacement consistency, exact ratio/receipt math, and fixed-reference disclosure as applicable. Such an estimate is **not** real-report confirmation or proof of a playable below-five-star exclusive weapon. WL495 preserves those existing upstream runtime paths and the linked Swift stack divisor. The Adam gate is negative-only for five exact generic candidates; missing saved rank or an edited five-star rank cannot authorize them. No global rank filter, saved gear deletion, speculative native substitute, stock retiming, new damage, shield, Fit, default V4 or dictionary behavior is added by this gate.

## Measured generic cohort versus source census

The ordinary synthetic Gold17 generic audit enumerates all 38 generic basic-attack source candidates; Adam’s five exact exclusions leave 33 observed Alpha-only generic basics, plus 13 support variants (46 Alpha-only observed in that audit). Including 69 native modeled variants gives 115 distinct variants across 65 families **in that measured cohort**. It does not enumerate the five separately guarded canonical projection families above; do not add 24 to this cohort or call either an exhaustive completed-skill count. All 718 source definitions remain cataloged. The source-only eligibility census can classify 200 below-five-star EW-only definitions as inactive under the pinned contract without asserting the current engine never estimates them. Real-game eligibility and current model estimates are explicitly separate.

## Historical 526/WL491 basis and current reproduction

Published 526bf607 withdrew the older four retained projections and their helpers/receipts, including the Swift divisor. The old exact WL491 preparation also excluded Adam’s five generic rows, tested 960 negative low-star cells and 64 Carlie native absence cells, and preserved 64 fitted top plus 14 native controls. That historical absence contract is no longer the current canonical contract after e0450f79. The frozen old patch and exact review receipts remain historical evidence; current tests must preserve the newer upstream behavior, not pretend those families are absent.

Run under Node 24.24.0:

- `node --test tests/sim41-locked-ew-stars.node.mjs`: exact Adam240 negative cases, all original fitted/native controls, and guard-positive/guard-denial tests for current canonical families. The default V4 and input bytes/carries are preserved; nonexistent or contradictory selected ranks do not create an unverified projected cast.
- Existing canonical tier suites for Carlie, Williams, Lucius, Swift and Murphy remain independent and unchanged.
- `node scripts/gold17-runtime-audit.mjs`: generic cohort source candidates, scheduled casts and positive hit rows, on synthetic data only.
- `node tests/sim41-browser.smoke.mjs --locked-ew-stars`: cached synthetic Adam negative and guarded W/L/Swift positive controls with V4 negatives, no live player report or network source.

No new battle-report outcome or model fitting was used. Exact reconciliation and release review remain independent from the prior named standalone review.

## 2026-12-30 update (WL-LOWSTAR-BATCH-A-20261230)

The 2026-12-29 fixed-formula ruling added a table-only projection for Murphy
base Cannon Fire `500600`–`500604` (a base family, weapon 0 only) and de-gated
the base support families Williams `500710`–`500712`, Marshall
`500810`–`500814`, Murphy base Barrier `500610`–`500614` and the Scarlett
Flame Barrier self branch `502610`–`502614`. Those are base low-star families,
not EW families: no EW low-star projection is expanded. The guarded census in
the progress copy is now 115 variants (58 normals, 57 tactics) across fourteen
heroes. See
[FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-A.md](FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-A.md).

## 2026-12-30 update (WL-BATCH-B-SCARLETT-20261230)

Batch B adds one base family: Scarlett Armored Shell `502620`–`502624`
(stars 0–4, weapon 0 only, ally grant branch) projected table-only by
`src/sim41-scarlett-armor-low-star.js` from the fitted same-family donor
`502625`, with the static self `pp[75251]` property disclosed and never
scheduled. This is a base low-star family, not an EW family: no EW low-star
projection is expanded, and the `502625` report-gated amount correction and the
non-self exclusion are untouched. The guarded census in the progress copy is now
**120 variants (58 normals, 62 tactics) across fifteen heroes**; the frozen
gold17 generic audit cohort in the coverage scope stays 115 variants across 65
families. See
[FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-B-SCARLETT.md](FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-B-SCARLETT.md).

## 2026-12-30 supersession note

Both figures in the dated updates above (115 / 58 / 57 / fourteen and 120 / 58 /
62 / fifteen) are those branches' own snapshots and are kept as history. They are
superseded by the integrated tree at `4b8e05e`, where the guarded low-star census
in `src/simulator-progress.js` (the authoritative surface) is **140 variants
(68 normals, 72 tactics) across sixteen heroes**. The `115` variants across `65`
families in the "Measured generic cohort versus source census" section above is
the frozen gold17 audit cohort, not this census, and is unchanged.
