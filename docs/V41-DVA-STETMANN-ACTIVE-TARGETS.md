# DVA and Stetmann: active recipient and branch gates

Scope: DVA (50017, Aircraft) and Stetmann (50010, Tank). The only remaining Missile hero in the 17-priority list after excluding Fiona, Swift, Tesla and Adam is McGregor, covered separately. Kimberly is also outside this audit. Evidence: native source at 93545d6, the extracted 1.0.328 effect table, existing aggregate summaries, and authored synthetic lineups only. No raw report, winner, end-state, or new receipt was opened.

## DVA: separate base, EW10+ and EW30

| Carried branch | Exact PvP effect and configured fields | Current model, with the exact carry only |
|---|---|---|
| 501715 Steel Barrage | 5017150: position code 0; projectile 501715; configured cast count 1; no 501742 writer in this row | One scheduled 9090 ms resolution; max six distinct positive-weight living original targets. All five regular slots and Gorilla have weight 1. This is not proof of no recurrence. |
| 501765 Steel Barrage II | 5017650: position code 0; projectile 501728; cast count 1; configured self-marker reference 501742, parameter 5 | 9090/9090 ms release proxy, max six distinct positive-weight living original targets, five regular weights 135/135/141/143/144 and Gorilla 83. Settlement occurs at modeled release. This exact carry compiles no 501742 buff writer. |
| 501775 Overdrive | 5017750: distinct position code 5; projectile 501727; cast count 1; 501742 reference with parameter 5 | One modeled immediate event at 1144 ms, max three, positive weights only slots 1 (47), 2 (48) and original Gorilla (43). This exact carry also compiles no 501742 writer. |

The tests use five healthy regular candidates and a typed Gorilla: base/II hit all six once in this model, and Overdrive hits exactly [1,2,6]. Removing regular slot 1 gives Overdrive [2,6], not rear-slot backfill; removing Gorilla gives [1,2]. Both engines agree. This is proof of stock reachability/exclusion only; code 5 is not authoritatively decoded, and an unavailable/dead target in the model does not prove a real game selection condition. The shared marker reference does not prove equal release, application, eligibility, or layer count.

Existing [opening and state evidence](V41-DVA-SAME-TARGET-GROSS.md) on 501765 already shows one exact cast where the five regular recipients match, yet gross differs substantially. Changing only target selection cannot repair that witness. The Findings opening direct-hit tables also place observed early Overdrive positive direct damage at 945/918 ms in its distinct archived cases. Those clocks are impacts; they do not prove a scheduled issue time or a global launch-to-impact delay. Leave base/II, Overdrive, and normal attacks separate.

**Most useful next DVA discriminator:** for exact EW30 carry retain the old scout evidence where admitted, and require an independently ordered P11/P1, the declared typed recipient set with complete pre-release eligibility, and later exact-cast positives; prefer one qualified missing-front or no-Gorilla control. A positive rear regular recipient under those gates would falsify the current absolute no-backfill behavior. If no such control exists, keep the current proxy unchanged and report coverage, not confidence in its probability.

## Stetmann: same configured regular shape is not the same mechanism

| Branch | Exact source support | Current model and limit |
|---|---|---|
| 501015 base Lightning Rush (EW1–29 retains base family) | 5010150: position code 14, candidate field 5, cast count 1, projectile 501035 | 9090/9090 ms, up to 5 distinct positive-weight targets; Gorilla competes. The already reviewed [base target-scope note](V41-STETMANN-BASE-TACTIC-SCOPE.md) has positive Gorilla in ordinary mode 8 and selected/omitted controls in separate mode 9, not matched probability validation. |
| 501090–501095 EW30 Lightning Rush replacement | Shared exact 5010900: same configured position 14/candidate 5, but distinct projectile 501090 | No schedule for exact 501090 or 501095 in either engine; test confirms no fallback to 501015. Same source count cannot certify equal targets, damage, release or arrival. |
| EW10+ normal and charge | Exact 5010500 and 5010600 have shield field string 1;0 but distinct position fields 3 versus 10, different projectiles, and differing buff-condition fields. Charge candidate field 3 and marker reference 501050, parameter 3, are source configuration only. | No schedule for the audited normal 501055 or full-charge 501060. Do not copy base tactic recipients or read field strings as proven shield bypass, hit count, or charge trigger. |

**Most useful next Stetmann discriminator:** one already authorized or independently approved exact EW30 carry with original typed recipients and strict P11/P1→P2; a matching fielded-Gorilla presence is not enough to transfer base weights. For charge, find a normal that releases without a settled positive hit and inspect whether an explicit same-owner 501050 write and ordered consumption/release still occur. Separate cast count from target count and leave unknown ties unresolved.

Run `node --test tests/dva-stetmann-active-targets.node.mjs` to reproduce the authored native-engine controls. The decision is evidence-gated hold, not a simulator, Fit or publication change.
