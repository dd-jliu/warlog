# Gold17 supplementary carry: runtime audit

Pinned source census: generate JSON from the independent WL-373 source extractor (v1.0.328); this audit refuses other source bytes, HEAD or Node versions. The script runs entirely offline, constructs its own protobuf miniatures and reads no gameplay or holdout reports. It does not change the default model, evidence or working tree.

Run: `/Users/jianpingliu/.local/node24/bin/node scripts/audit-gold17-ew-runtime.mjs /absolute/clean/repo /path/to/census.json`. Preserve the original report separately. The executable verifies the exact source JSON digest, repository HEAD and Node version. Each equipment stage below uses five-star family variants where a source entry exists, synthetic slot numbers for additional groups, and a 25-second deterministic arena. Slot numbers demonstrate the reader handles fifth and later entries; they are not an inference about exact slot numbering in the game.

## Observations

- Source model: 17 heroes, 15 EW30 rosters plus two promoted base rosters; the user's three season-deferred EW tracks are included only as hypothetical client definitions. Four base role families are tracked through explicit replacements; distinct supplemental raw groups may share a player-facing name.
- Across those 17 selected rosters, all **108** carried records round-tripped identically through synthetic wire, player projection, JSON save and restore. This is not a census of 108 fully modeled skills; the broader native catalog has 718 *exact definitions*, not 718 simultaneously available skills.
- Of **40 final supplemental groups** beyond retained/replaced core roles, **4** produced an actual positive synthetic hit, **5** have a modeled marker/shield reader, **2** write without such a reader, **8** have inert fitted timer templates, **20** do not compile as actions and **1** cannot be resolved at all (Williams ordered ID 507780). A compiled reader does not establish trigger, recipient or activation at the chosen fight length. A Specialist absent from cast output does not mean its opening property was excluded. Morrison's 502091 has a source skill row but no English label; it is not the Williams unknown. See the per-hero table below and script output, including V4/Alpha cast counts and season limitations.
- No global fixed cap of four in the decoder, player projection, save/restore, or native loadout compiler. Source-specific EW0 four-slot support eligibility guards are not a global cap. A separate forensic guard (`sim41-basic-star-origin.js` original.skillCarry validation) skips origin-veto evidence when a fifth or later slot is present; this is not data loss or yet a confirmed valid gameplay regression. Only revisit after proving the projected low-rank variant and fifth slot can legally coexist.
- Swift EW30's 7 raw groups resolve to 6 player-facing labels, not seven tactics: Missile Specialist is not a timer; Winning Pursuit 501562 is EW10+ self-state and 501561 is EW30-only damage. Source trigger type 6, parent family 501550. Historical learned timers are approximations. The core actually executes equal-time actions by random candidate selection; this is not a cosmetic trace sort. Across 2 sides × 64 seeds × 2 casts, the damaging child preceded its parent 128/256 times; state preceded parent 106/256. At seed4, 9.090s the order was shot→parent→state; existing direct ratio, target and fitted marker parameters are not validated by these diagnostics.
- Recommended next runtime boundary: only previously compiled evidence-backed child instances; link to actual living same-owner parent dispatch (not any nearby hit, not a second freely ticking clock). If caster dies before parent, parent does not issue, or lawful actual parent is unavailable, no independent phantom child. Do not invent order *between* children, Burn ownership, retarget/tie-break, no-Burn behavior, ratio or stacking. Separate stage-veto check and default V4/Fit parity. Distinguish correction to an existing proxy from a new skill.

Independent synthetic results are not real PvP outcomes.

## Final-roster exact variant and current path

These are the sampled highest-rank exact IDs, not every star variant of their family. **Opening** means no scheduled action for the troop Specialist; its marginal contribution to stock opening stats is not independently known (WL-127). **Omitted** means no compiled action. **Inert** means a compiled timer without modeled payload. **Writer** has a marker but none of the stat readers used by the existing audit. **Reader** has a supported marker/mitigation reader or shield template; it does not prove correct target or activation. **Hit** means a positive synthetic damage event in this fixture.

| Hero | Supplemental entries and observed path |
|---|---|
| Murphy | 500662/500663 inert; 500664 opening. Single-charge attribution: WL-358/359, not an automatic mitigation grant. |
| Williams | 500760 opening; 507780 unresolved source group (WL-377). Do not substitute 500780. |
| Marshall | 500860 opening; 500861 inert; 500862 reader (no event within this 25-second fixture). |
| Kimberly | 500970 opening; 500960 inert in native compiler, one V4 event and intentionally zero Alpha events here. |
| Stetmann (deferred EW) | 501060/501080 omitted; 501070 opening. |
| McGregor | 501360 opening; 501361 writer; 501362 reader. |
| Fiona (deferred EW) | 501470 opening. |
| Swift | 501560 opening; 501561 hit; 501562 reader. WL-375 parent dependency/order; WL-376 stage admissibility. |
| Tesla | 501685 opening; 501665/501675 inert. |
| DVA | 501745 reader; 501785 opening; 501775 hit. Rear fallback remains WL-246. |
| Schuyler | 501860 omitted; 501861 opening with a label/filter conflict (WL-378); not evidence of which allies receive it. |
| Carlie | 501960 writer; 501961 hit; 501962 opening; 501963 inert. |
| Morrison (deferred EW) | 502060 opening; 502081/502091 omitted. ID 502091 exists; only its English label is missing. |
| Lucius | 502170 opening; 502190 reader. |
| Adam | 502280 opening; 502270 inert; 502290 hit. |
| Promoted Scarlett, promoted Sarah | No EW roster row in the pinned source; both ordinary four-entry rosters round-trip. No forecast about future seasons. |

Raw variant groups and labels: [source roster census](GOLD17-EW-CARRY-CENSUS.md). Regression fixture reference: [runtime audit](../scripts/audit-gold17-ew-runtime.mjs). No source here proves that a given class is a faithfully implemented new skill or that an omitted opening passive is absent from imported stats.
