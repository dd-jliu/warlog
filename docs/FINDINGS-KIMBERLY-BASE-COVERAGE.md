# Kimberly base normal and tactic are distinct from the fitted weapon variants

For the pinned 1.0.328 definitions, the base Energy Assault rows
500900–500905 are replaced at EW1. Base Barrage Strike 500910–500915
remains through EW9 and is replaced at EW10. Its source rows specify
8/12/16 nominal packets at 200 ms; that is neither a verified arrival
grid nor a target-repeat rule. The V4.1 simulator does not currently
schedule these twelve variants. Exact carried variants at their source
level caps produce no compiled skill or trace at EW0 for the normal
and EW0/1/9 for the tactic. The fitted 500945 at EW1 and 500955 at
EW10 both produce trace entries on these synthetic inputs; they do not
supply base-family timers, target weights or magnitudes. Revisit this
negative coverage control if base-family behavior is implemented.

The four previously opened ordinary PvP v8 samples (IDs ending 64544,
06626, 10520 and 94835) contain no regular Kimberly
actor. The earlier single mode-11 observation in the [tank targeting
map](v41-gold-targets/tanks.md#kimberly-50009-9-families-39-definitions)
is separate: seven observed positive arrivals for 500905 hit its
declared Gorilla at +1,140 ms; 500915 produced off-declaration positive
hits. Neither establishes the ordinary PvP selector, the reload
interval, or a damage coefficient. Follow-up WL-297: to admit a base runtime change,
identify the exact carried star/level and explicit original EW state in
an eligible ordinary match and separate first/second declarations,
original action-effect linkage and target/impact from any derived
estimate. No result or damage value from the four v8 samples is used.
