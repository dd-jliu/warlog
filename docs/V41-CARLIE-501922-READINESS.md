# Carlie 5019610 → 501922: Outgoing damage debuff, grant condition unverified

Baseline `e7b8d9e`: regular hero 50019, Exclusive Weapon levels 10–30, and Lv.1 skill 501961. This is offline validation only. It adds no Alpha rule and does not change the release timing, single-target weights, damage, or native RNG for 501961.

| Item | Established | Not established |
|---|---|---|
| Source 1.0.328 | `5019610: pvp_buff_ID=501922, pvp_buff_condition=1, pvp_pos_condition=10, pvp_pos_num=1`; `501922: para=75150;-0.15;0, buff_time=5000`. `501961` references parent group 501950. | The two condition codes do not identify the game's actual predicates. A shared timestamp does not make the parent, child P2, and P3 a single action. |
| Existing evidence §196 | The 21 previously exposed reports contain 67 strictly matched enemy regular-hero P3s with original recipient instances. They identify 501961/5019610, the negative sign, and an absolute expiry at application time +5000 ms. No upstream P2 key is available. An omitted removal field is not an explicit zero. | These are observed grants, not a denominator of all eligible opportunities. The 169 positive outgoing hits in nominal windows do not isolate the game's actual attack effect or the order of conflicting effects. |
| Current Alpha consumer | In `src/buffmodel.js`, `75150` affects **damage the holder deals afterward**, not damage it receives. Before computing that hero's next hit, `src/sim41-core.js` clears expired effects and uses the existing exponent of 0.653. The current 501961 loadout does not write 501922. | The test-only grant, modeled multiplier, and expiry handling are not game measurements. Do not add a separate `×0.85` factor or grant 501922 on every hit. |

## Reproduce

```bash
node --test tests/sim41-carlie-501922-consumer.node.mjs
```

The independent synthetic fixture uses four fixed seeds. The normal public V4.1 entry point matches the V4 results and trace, with no special rule. An explicit test-only grant probes the existing core's consumer. Targets and random opportunities are the same in both arms. Compared with an inert control, the recipient's subsequent modeled outgoing damage is 0.899312347942 inside the window and 1 before the window, at exact expiry, and afterward. The other original instance, damage dealt to the recipient, and the buffs-disabled case are unchanged. This is not a finding of 10.1% damage reduction in real reports.

Evidence comes from the previously saved anonymized report results in §196 (SHA-256 `4ff59c75fc3da2a2c36f07596ca01f879f22adc7b68f133362eefc248e3c5ba7`) and the earlier static extraction receipt for the 1.0.328 tables (SHA-256 `783bf46a4cabf8b3d65095024fcf9d185f636fdc38e211e65d097ff716cbee6e`). No reports were decoded, opened, or rerun for this check.

## Minimum evidence needed

1. **Grant producer:** Obtain an independent, same-version ordinary PvP control with the same Carlie build and original enemy regular-hero instance. Require an exact ordered child P1, the original address, a positive P2, and a valid P3 at that address. Distinct event keys need a reliable link; neither time nor slot alone is enough. Also require an equally eligible no-grant control with an explicit reason for refusal or suppression, or an executable interpretation of the game's source condition. One missing P3 or omitted field is not a negative control.
2. **Effect in combat:** Use that original recipient as the attacker. Match two hits using the same skill and target: one inside a confirmed window and one in a nearby clean window outside it. Confirm crit, shielding, competing 75150 effects, and same-clock order. Otherwise classify the hits as exposure only. Do not infer the game's actual target or marker lifetime from the model.

Do not write a grant in the forecast until 1 is met. Meeting 1 does not replace the damage verification in 2. Fallback when no rear-row target is eligible is a separate gap and is not resolved here.
