# Gold17 source-definition eligibility census (WL461)

**Scope: source-definition eligibility, a planning snapshot and the user-facing Progress page.** WL461 changes the English, Chinese and German eligibility text and markup on `/progress`. That is a runtime UI change: `src/simulator-progress.js` is bundled into the client served at `/app.js`. It does not change either simulation engine, Fit, the skill dictionary or battle results. The counts below do not measure release readiness or gameplay skill coverage. Building the client locally does not establish that it has been deployed.

Baseline definition manifest and source helper independently pinned to local commit 8a79c161a9d1b8ed9271cb9a094271d0acc0a932; the active workspace advanced during this read-only census but both helper and manifest bytes matched that exact commit. No raw/held/sealed report or outcome accessed. The 718 definition count is immutable history here.

**Current modeled behavior is separate.** Canonical e0450f79 retains five guarded low-star table-projection families (four native Carlie variants and 20 EW-only variants). The 200-source-definition inactive classification below remains the pinned five-star prerequisite, not a claim that the current simulator never estimates a lower-star EW row. The separately guarded estimates are not proof of actual game eligibility or validated coverage.

## Four disjoint buckets, exactly 718 unique source skill IDs

| Bucket | Count | Interpretation |
|---|---:|---|
| inactive-sub-five-star-EW | 200 | Exact 0–4-star rows of explicitly EW-only ordinary maxStar=5 families under pinned five-star weapon activation prerequisite. Source definitions retained; no legal lower-star active EW runtime proposal in this contract. |
| season-deferred-EW | 17 | Additional direct, nonexcluded EW definitions for Stetmann, Fiona, Morrison only, user said unavailable entering S5. Does NOT include their 40 already classified low-star rows. |
| unknown-or-auxiliary | 32 | 12 special rank resolver rows, 1 ordered-list conflict, 19 nondirect roles (including two known separate summon actors). These groups are disjoint; uncertainty has priority, not a second subtraction. |
| residual-definition | 469 | Ordinary base families and explicit EW definitions not ruled out or put aside by this particular check. Neither a proof of runtime scheduling nor a count of actual legal casts. |
| **Total** | **718** | Count each exact definition ID once. |

The primary role-axis (before bucket selection) is 408 base + 291 explicit EW + 19 nondirect = 718. Exactly 31 base groups (186 rows) are replaced at applicable EW stages, but remain legitimate **base/pre-unlock-stage** source definitions; 37 base groups (222 rows) are retained through available stages. Do not remove base rows globally merely because enhanced groups replace them at an equipped stage. Promoted Gold Sarah and Scarlett contribute four base groups / 24 definitions each; the pinned table has no EW rows for them. The 450 raw EW level rows and the 718 source skill definitions are different denominators. A direct addition is not necessarily a standalone cast: e.g. Murphy 500660, Swift 501562, Adam 502290 and other one-level child or passive markers are legitimately star=0,maxStar=0,need_rank=1 source definitions which belong to a five-star hero's EW stage. EW Specialist for Tesla/DVA uses six source rows each with maxStar=0,need_rank=1,star=0..5; the legal exact carry resolver is not established by those raw star integers. Do not assume those rows are impossible merely from star<5.

The 469 is specifically **a residual source-definition count**. Within the 408 base rows, all 102 Super Sensing entries are opening/passive rather than additional scheduled casts; six Gold Sarah 502720–502725 Falcon Strike entries are monster-only properties rather than hostile PvP action. The prior source coverage document records the same 12 Sarah empty PvP links and the separate Carlie summon template 450019. Neither change the four disjoint definition buckets; they show why 469 cannot be the denominator of “active PvP casts” or a coverage percentage. Other rows represent stat/passives, conditional state writes, repeated subeffects or supplemental ownership rather than independent skill issues. Actual applicability/current version/season, rank, level, slot, exact legal carries, original evidence and active mechanism each require their own gates.

## Per-hero conserved counts

| Hero | Base replaced | Base retained | EW direct | Nondirect | Inactive sub-5 | Additional season-deferred | Unknown/auxiliary | Residual |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Murphy | 12 | 12 | 17 | 1 | 10 | 0 | 1 | 31 |
| Williams | 12 | 12 | 20 | 2 | 15 | 0 | 3 | 28 |
| Marshall | 12 | 12 | 15 | 1 | 10 | 0 | 1 | 29 |
| Kimberly | 12 | 12 | 14 | 1 | 10 | 0 | 1 | 28 |
| Stetmann | 12 | 12 | 21 | 1 | 15 | 6 | 1 | 24 |
| McGregor | 12 | 12 | 21 | 1 | 15 | 0 | 1 | 30 |
| Fiona | 12 | 12 | 19 | 2 | 15 | 4 | 2 | 24 |
| Swift | 12 | 12 | 15 | 1 | 10 | 0 | 1 | 29 |
| Tesla | 12 | 12 | 30 | 1 | 20 | 0 | 7 | 28 |
| DVA | 12 | 12 | 30 | 1 | 20 | 0 | 7 | 28 |
| Schuyler | 12 | 12 | 14 | 1 | 10 | 0 | 1 | 28 |
| Carlie | 12 | 12 | 16 | 3 | 10 | 0 | 3 | 30 |
| Morrison | 12 | 12 | 17 | 1 | 10 | 7 | 1 | 24 |
| Lucius | 12 | 12 | 21 | 1 | 15 | 0 | 1 | 30 |
| Adam | 18 | 6 | 21 | 1 | 15 | 0 | 1 | 30 |
| Scarlett | 0 | 24 | 0 | 0 | 0 | 0 | 0 | 24 |
| Sarah | 0 | 24 | 0 | 0 | 0 | 0 | 0 | 24 |
| **Total** | **186** | **222** | **291** | **19** | **200** | **17** | **32** | **469** |

17 additional season-deferred IDs: Stetmann 501045/501055/501060/501070/501080/501095; Fiona 501445/501455/501465/501470; Morrison 502045/502055/502060/502080/502081/502090/502091. Their 40 sub-five-star definitions were already counted as inactive; **57 directly listed EW definitions** of three heroes in total. Unknown nondirect Fiona 501480 remains UNKNOWN, not silently counted again as season-locked. No new claims regarding their current server release.

32 unknown-or-auxiliary IDs split precisely: 501680–501685 and 501780–501785 (12 EW Specialist resolver rows), 500780 (1 explicit addition conflicts with ordered source 507780; latter absent from 718, never autoalias), 500699/500790/500799/500899/500999/501099/501399/501480/501499/501599/501699/501799/501899/501964/501965/501999/502099/502199/502299 (19 nondirect). Inside the 19, fifteen Blazing Cover catalog-only rows, Williams 500790 and Fiona 501480 have no direct owner carry; 501964/501965 are specifically summoned template 450019 via Carlie EW30 producer 501963, not independent Carlie regular carry. Existing approved source/evidence summaries identify their separate actor but do not complete runtime trigger, ownership or PvP recipient admission. Keep them as dependent/other unresolved mechanisms, not impossible skills. All exact IDs, per-family classification, per-hero source role and stage milestones are in [the deterministic census JSON](v41-alpha17/legal-carry-census.json).

## Ready task scope, not state changes

The shared board read snapshot (SHA-256 recorded in census and ready-task-map) has **58 ready items**, of which **17 entire stated low-star-only gaps, 10 partially affected, 31 otherwise unaffected/meta**. Across the 27 affected tasks exactly 135 distinct inactive IDs are named (not all 200). The following recommendations are not closures or claims; formal WL461 review/owner must approve scope and preserve other actual work. The [frozen ready-task snapshot](v41-alpha17/legal-carry-ready-task-snapshot.json) includes title, exact IDs, reviewed scope and classification for each of the 58. The impact field is the mechanical title-range scan, while reviewedImpact is the proposed task-scope classification with contextual correction for WL-415. This is a historical planning snapshot (2026-12-25), not the live board or confirmation that tasks have been closed.

**Entire stated low-star gap (17):** WL-418 Marshall Focus Fire 500840–44; WL-419 McGregor Relentless Assault EW1–29 501340–44; WL-420 McGregor EW30 501370–74; WL-421 Kimberly Energy Assault II 500940–44; WL-422 Kimberly Barrage Strike II 500950–54; WL-424 DVA Vortex Missile II 501750–54; WL-433 DVA EW30 Overdrive 501770–74; WL-438 Murphy Cannon Fire II 500640–44; WL-439 Murphy Ironclad Barrier II 500650–54; WL-442 Williams EW Iron Will 500750–54; WL-443 Williams EW30 Iron Will II 500770–74; WL-444 Marshall Command: Full Assault 500850–54; WL-446 McGregor Indomitable Force 501350–54; WL-451 Lucius EW10 Knight's Spirit II 502150–54; WL-452 Lucius EW30 Knight's Spirit II 502160–64; WL-454 Adam Counter Defense II 502250–54; WL-415 Carlie Inferno Blaze II 501950–54 (family title includes top 501955 but original MiniMax 2026-12-23 add explicitly identifies the unscheduled gap 501950–54, top already has a fitted estimate; preserve top and separately scoped WL380/WL108 work). Keep their source definitions/evidence, do not manufacture lower-star EW activation. Reopen if contrary versioned unlock proof plus exact original active carry and action.

**Partial, preserve eligible five-star/other mechanism (10):**

| WL | Excluded rank rows | Remaining work |
|---|---|---|
| WL-403 | 501540–44 | Swift 501545 selected attack, Burn 501520 write |
| WL-405 | 501640–44 | Tesla 501645, independent 501640 Burn writer/empty-attempt state; identical marker number is not excluded as a marker |
| WL-406 | 501650–54 | Tesla 501655, independent 501640 periodic branch |
| WL-407 | 501660–64 | Tesla EW30 EM Induction A 501665 exact parent/trigger |
| WL-408 | 501670–74 | Tesla EW30 EM Induction B 501675 exact parent/trigger |
| WL-410 | 501740–44 | DVA 501745 and second marker 501741 (marker ≠ prohibited low-star skill by ID) |
| WL-411 | 501760–64 | DVA 501765 and 501742 self-speed layers |
| WL-413 | 501840–44 | Schuyler 501845 and 501820 marker |
| WL-417 | 502260–64 | Adam EW Spike Armor II 502265 real counter-state reader/reaction; no base or lower-star borrowing |
| WL-435 | 501850–54 | Schuyler 501855 marker writes |

**No low-star EW exclusion by current task scope (31):** WL-326, WL-327, WL-372, WL-397, WL-399, WL-401, WL-402, WL-404, WL-409, WL-412, WL-414, WL-416, WL-423, WL-425, WL-426, WL-427, WL-428, WL-429, WL-431, WL-432, WL-434, WL-437, WL-440, WL-445, WL-447, WL-448, WL-449, WL-455, WL-459, WL-460, WL-461. This does not resolve other blockers or prove legal casts: WL-416 is a genuine EW singleton and its Gorilla/property-reader challenge remains; WL-437 is dependent summon behavior; WL-461 itself is the meta adjudication. Base low-star work remains important and eligible even for the three season-deferred EW heroes.

## Method, evidence and next gate

Reused the versioned WL373 pinned table audit helper and WL102/WL388 718 definition manifest, not an extrapolation from hero count. The extracted archive and each of five member hashes plus standalone English locale hash were verified; exact source row ID/group/star/maxLevel/needRank matched compact catalogue for all 718. Apply each of all 450 explicit EW stage delta rows and check ordered skill list; sole mismatch recorded, never silently alias 500780/507780. Mark a family inactive only if direct EW-only role plus six source rows maxStar=5, exact star0..5, raw rank minima1/6/11/16/21/26, and lower exact star with active five-star prerequisite. Forty groups satisfy; singleton/special EW rows and noncarried markers do not. Assign unknown/auxiliary first; then inactive low-star; then explicitly season-deferred remaining rows; finally residual candidate. This is a conservative lower-bound of excluded ordinary low-star EW definitions, not an exact current-game reachability proof.

Pinned client source archive SHA f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f; standalone English locale SHA cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d (locale release association not independently established). Exact positive locale keys: hero_unique_weapon_tips1 specifies five-star/S1 access and milestones 1/10/20/30; activity_hero_change_unique_weapon_lock_tips explicitly says “Temporarily locked and inactive in battle. Upgrade to 5 stars to reactivate exclusive weapon.”; activity_hero_change_cofirm_unique_weapon_tips_2 says “This will remain locked until the hero reaches 5 stars”. User S4→S5 season deferral is user confirmation, not pinned source availability. Existing parser preserves raw rank and weapon independently; strict Alpha EW-origin admission requires rank26 and matching views but not all legacy code guards every case. Held ownership/weapon level alone does not establish active enhanced skill. Official release-specific contrary evidence should reopen review, not overwrite the source inventory.

## Reproduction

Run in the repository with the local hash-pinned client archive and English locale already available:

    python3 scripts/audit-gold17-legal-carry.py --archive PINNED_TABLES.zip --locale PINNED_EN.json > fresh-census.json
    cmp fresh-census.json docs/v41-alpha17/legal-carry-census.json
    node --test tests/gold17-legal-carry-census.node.mjs tests/simulator-progress.node.mjs

The source audit is deterministic and refuses drift of the versioned source manifest, decoder helper, archive, locale or any required table hash. It has no current board dependency, reads no battle report and works without network, Fit or deployed engine. Ready-task snapshot records the separate board digest and the point-in-time scope analysis; it is not regenerated by the source audit. Node tests check source inventory/role conservation, unique IDs, precedence of unknown vs low-star vs season-deferred, and the localized Progress explanation. Source evidence, model implementation and real current-server validation remain distinct.
