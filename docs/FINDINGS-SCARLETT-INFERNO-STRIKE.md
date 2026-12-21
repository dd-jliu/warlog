# Gold Scarlett: base Inferno Strike scheduling

The audited model and both selected engines dispatch only five-star
`502605`, at 1,058 ms and every 4,000 ms thereafter in the stock synthetic
case. The source lists 1,000 ms initial and 4,000 ms repeat. The two
initial values describe different layers, not a proved 58 ms game delay.
The lower five exact carries are unscheduled in both engines.

The fitted five-star branch draws one enemy; all regular slots and Gorilla
have positive weights, with opposing front 1 highest. This is a fitted
distribution, not a fixed in-game lane, guarantee, or fallback order.
Three fixed-seed synthetic comparisons kept both engines identical for
Scarlett's exact attack rows. The regression does not exercise each
possible target, and no new damage or protective effect is added.

The scoped census of four already-exposed ordinary PvP reports contains no
regular Gold Scarlett actor. It cannot resolve the base ranks, onset, or
target choice. For a targeting change, require an exact-rank original
carry with comparable opening attack speed, paired caster positions,
known live eligibility, and dispatch-to-impact links. No outcomes were
inspected. See [the promoted-hero audit](V41-PROMOTED-ALL-SKILL-TARGETS.md).
