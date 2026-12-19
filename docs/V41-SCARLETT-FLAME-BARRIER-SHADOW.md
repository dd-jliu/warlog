# Detached Flame Barrier co-recipient shadow

The exact gold Scarlett tactic intends **one adjacent non-self original ally** to receive both its shield and its allied reduction. The engine can represent that co-recipient on an explicitly authored, complete layout, but available reports and saved lineups do not establish the layout or the actual co-recipient. This is a detached test, not a production candidate awaiting a switch.

## Evidence and gate

Pinned 1.0.328 `50026 / 502615 / 5026150` declares position codes 1/13/13, counts 1/1/1 and statuses `502615` (own reduction), `502600` (shield), `502635` (ally reduction). The localized description says the latter two affect the same ally and describes a nearest-rear preference if several are adjacent. It does not expose a combat adjacency graph, tie handling, replacement, or a fallback if the intended ally has fallen. See the [complete promoted audit](V41-PROMOTED-ALL-SKILL-TARGETS.md) and [primary source and native target probes](V41-SCARLETT-ACTIVE-TARGETS.md).

The approved summaries give separate evidence: [17 early shield grants](V41-SCARLETT-SHIELD-WINDOW.md) support a nominal 9-second window and [four ordered self-reduction grants](V41-SCARLETT-SELF-MITIGATION-CLOCK.md) support a separate 9-second self window in one lineup group. Neither summary joins the two **allied** markers to the same parent issue and original recipient. The learned shield and ally-reduction pools are also separate; neither is a co-recipient receipt. No new or raw replay has been read for this probe.

The detached probe admits only a matching same-clock synthetic adjacency certificate, exact top-rank gold carry, a complete set of five unique typed originals per side, and one declared adjacent original ally who is still alive at release. It does not infer adjacency from slot number, liveness, attack power or screen coordinates. More than one declared adjacent ally means abstain even if exactly one remains alive. Missing/stale layout, changed original identity, partial formation, disabled branch, any support or summon, and competing same-clock dispatch all retain full incumbent behavior. Mode 8 is the authored control here; this is not a classification of other PvP modes.

## Native shadow and quantity isolation

The harness reads the actual Alpha scheduler into memory, observes both real writes, and retains the native clock and draws. In its detached routing arm it spends the old ally-marker draw, then writes the unchanged `502635` to the exact attested ally. The self marker still uses its original native path. Only that ally's existing *per-slot share* of `502600` is kept; other shares are suppressed and **none is redistributed**. The unchanged shield pool denominator is intentional: this is a targeting experiment, not evidence for the total or per-target shield amount. If the attested ally has no incumbent share (such as slot 1), the source address is reported but routing is not applied. The model's existing self/ally mitigation clocks and the separately shipped shield lifetime are not recalibrated.

| Fixed synthetic checks | Native | Detached routing arm |
| --- | --- | --- |
| 24 first casts, both orientations, three caster/ally layouts, four seeds | Four live shield addresses each; independently drawn allied mitigation | Exactly one shield and one mitigation at the same attested ally in all 24; the caster's own marker remains separate |
| Same-cast use of RNG; recipient's shield share | Two native draws; old per-slot share | Same two native draws and exactly the same retained share; fixed enemy hit times, slots and crit flags agree |
| 23 uncertain or unsupported inputs; two possible same-clock dispatch orders | Current behavior | Full native-output parity whenever routing is withheld |

Later fights could diverge after changed mitigation or absorption; the draw check is bounded to these fixtures. No conclusion about real-battle outcomes, target share, caster death cleanup, stacking, or another Scarlett skill follows.

## Next evidence required for runtime discussion

Use authorized ordinary-PvP receipts with (1) a uniquely identified `5026150` issue, an independently known original five-slot adjacency/eligibility snapshot, and no competing attach; (2) ordered, signed `502600` and `502635` writes matched to the same original non-self recipient; (3) independent moved-caster and depletion controls. Keep the amount and its HP/attack basis separate from the selection result. Until then no app entry, engine, Fit, or deployment is changed.

Run: `node --test tests/v41-scarlett-flame-barrier-shadow.node.mjs tests/sim41-scarlett-active-targets.node.mjs tests/sim41-scarlett-shield-window.node.mjs tests/v41-scarlett-ally-scope.node.mjs`. Baseline `22ef0f6`.
