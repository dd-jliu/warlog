# Which modeled opponent pools load Kimberly's front slot?

**First test Gold Sarah's normal in the game.** It is the only one of these three normals for which the compiled general pool with a living opposing Gorilla heavily favors **front 2 over front 1**. The DVA and Schuyler normals raise front-2 exposure relative to the rear, but within the front row both favor **front 1**. These hypotheses need different evidence. Do not remove any skill or change the runtime selector on the basis of this calculation.

## Leave only one owner's contribution out of the total

A slot-2/slot-3 gap is the selected hit count at front 2 minus rear 3 through 20 seconds. The older **64-trace aggregate** is taken directly from the previously approved [front-slot routing audit](V41-FRONT-SLOT-TARGET-ROUTING.md); no saved roster, report, or outcome was reopened. The second column below subtracts only an owner's contribution from that aggregate. The all-live synthetic column counts each variant's actual scheduled casts in a separate authored Alpha fixture with Gorilla, then multiplies by the compiled per-cast inclusion probability. In the synthetic fixture DVA has 15 normals, Sarah and Schuyler each have 20, and all three have two tactics. No attacks or slots are removed from the actual simulator. The remaining totals are mathematical projections, not a resimulation of a weakened team, and do not account for subsequent deaths or RNG divergence.

| Contribution omitted from projection | Remaining older slot gap | Remaining synthetic slot gap | Synthetic front-2 hits remaining |
| --- | ---: | ---: | ---: |
| None | 24.00 | 25.45 | 32.50 |
| DVA 501755 + 501765 | 17.69 | 19.07 | 23.99 |
| Gold Sarah 502705 + 502715 | **8.86** | **9.47** | 13.90 |
| Schuyler 501845 + 501855 | 21.45 | 22.36 | 27.10 |

DVA and Sarah's offensive tactics hit both audited slots in the all-live fixture; omitting either subtracts hits but does not reduce the gap. Schuyler's rear-leaning tactic **offsets** the Schuyler normal's contribution: omit only 501855 and the synthetic gap widens to 26.99. Keep that tactic and Sarah's allied 5027150 branch separate from the normal exposure question.

## Which change to a recipient pool would affect Kimberly?

A target-only contrast mixes the existing labels and the same labels with two positions exchanged, each with probability one half. It affects only one exact row at a time, retaining its cast opportunities, distinct target count, combined inclusion of those two positions, and all other slots' inclusion probabilities. It is not a proposed game rule or a change to the fit. In particular, front 1/2 equalization holds total targeting of the two-front set constant, not total front-row damage.

| Exact normal | Existing front-2 share of that normal's two-front hits | Change in Kim front-2 hits if balancing fronts 1 and 2 | Change if balancing front 2 against rear 3 |
| --- | ---: | ---: | ---: |
| DVA 501755 | 46.36% | **+0.51** | −3.19 |
| Gold Sarah 502705 | 92.19% | **−7.59** | −7.99 |
| Schuyler 501845 | 45.31% | **+0.53** | −2.32 |

Thus the largest **left/right** hypothesis is Gold Sarah; adjusting that dimension for the other two would actually increase front-2 pressure. If Sarah's real pool has similar front-2 concentration, the next hypothesis is the overall front-versus-rear preference of the DVA and Schuyler **normals**, not the Schuyler tactic nor an all-target damage count. Keeping DVA's Alpha first-normal clock at 1,650 ms in a separate sensitivity control lowers the DVA count to 14 and the baseline gap to 25.02 without changing the order of the leave-out results.

**Gorilla is a required stratum, not a micro-adjustment.** In the authored 20-second pool, Sarah puts 16.59 expected hits on front 2 with a living opposing Gorilla, regardless of her own slot 3 or 5. Without Gorilla the current model uses its learned lane: slot-3 Sarah gives front 2 **0** and slot-5 Sarah gives it **20**. In the same absence control DVA is unchanged and Schuyler's normal contributes 2.94 more expected front-2 hits as Gorilla drops out of its positive pool. None of these conditional model numbers is a measured game frequency. The earlier approved Sarah observation from live-Gorilla ordinary PvP includes one alternate front target from the right lane, so it does not license a hard front-2 rule.

**Next evidence:** Compare exact Gold Sarah 502705/5027050 P1 declarations and later linked positive P2 arrivals with both front slots alive and original Gorilla typed and available. Stratify by Sarah's left/right original caster slot and include a separate Gorilla-absent control. Compare front-2 share conditional on hitting a front, then the total front share. Keep damage type, magnitude, shields and protection windows out of the recipient counts. This focuses the next check without implying this cohort proves an error or predicts a new win share.

Reproduce with `node --test tests/v41-front-exposure-attribution.node.mjs` (Warlog `74283a9`). No raw, new or sealed replay, external data, Fit, deployment or application edits.
