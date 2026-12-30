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

## 2026-12-30 update: base tactic 500910-500914 is now a bounded V4.1 table estimate

Under the 2026-12-29 fixed-formula ruling, `src/sim41-kimberly-base-barrage-low-star.js`
now projects the carried lower-star base tactic `500910`–`500914` in the V4.1
`!isDemo && useBuffs` path only. The old statement above that the simulator
"does not currently schedule these twelve variants" is superseded for the
tactic at weapon 0/1/9; the base normal `500900`–`500905` at EW0 still
schedules nothing. The projection is a skill-table estimate, not
report-confirmed: 10000 ms first cast and every repeat, `N = 8/8/12/12/16`
packets per dispatch from the configured packet counts, per-packet ratio
`0.0887 * (declared dr / 2.2)` from the fitted EW donor `500955`, and one
opposing target per packet drawn with replacement from the donor-inherited
weights `{1:24,2:31,3:21,4:29,5:25,gorilla:20}`. All packets settle at the
dispatch clock, so the nominal 200 ms offsets are source metadata and arrival
timing is not simulated. The donor's 9090 ms clock and the EW 100 ms spacing
are not copied; the 8/12/16 counts and the 200 ms interval are still "neither a
verified arrival grid nor a target-repeat rule". Weapon 0–9 only (EW10 replaces
the family with `500950`). See
[FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-B.md](FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-B.md).
