# V4.1 Alpha: McGregor's exact EW30 first basic dispatch

Scope: original regular McGregor 50013, rank 26, exclusive weapon 30,
formation slot 3, unique exact 501375 / 5013750 Lv.40 in **skill slot 1**.
The full verified carry shape has 501355 Lv.40, 501325 Lv.40, 501330 Lv.1
and the three EW support carries. This does not infer a rule for another
formation position, actor, skill rank, exclusive stage, mode or basic family.

[Findings §34](FINDINGS.md#34-tesla-and-mcgregor-opening-declarations-versus-follow-up-effects)
reports one such EW30 original in the previously exposed ordinary v8
cohort, with three exact first P1 declarations at 1,350 / 2,700 / 4,050 ms.
[The companion opening audit](FINDINGS-MCGREGOR-OPENING-PASSIVES.md)
links the original formation position and the static carries. The pinned
1.0.328 [source family](v41-gold-targets/missiles.md#mcgregor-50013) has
1,350 ms first/repeat clocks; the fitted 501375 first field is already
1,350 ms, but the stock compiler starts from its pooled 1,000 ms interval,
then uses a 1,350 ms recurrence. Alpha models the observed first dispatch
instead. Subsequent absolute release timestamps may therefore be delayed
by 350 ms from stock; their interval does not change.

An exact already-open, unchanged **noncombined ordinary mode-8/version-8**
original is required. The parser's frozen identity, rank, carried weapon,
ordered skill tuples, HP, effect and gear projection must support the
same actor in formation slot 3. Wire 75650 must be **unobserved**; any
present, zero, ill-typed, duplicated or otherwise indeterminate record
does not qualify. Unobserved does not mean an in-game value of zero or a
complete attack-speed export. No new report is fetched. Newly decoded
cached evidence goes only to this rule, not to other Alpha opening rules.

## Existing late speed write

The complete EW30 carry really includes a modeled 501361 support action.
Only its unchanged **same-actor** 501332 marker is an allowed compiled
attack-/tactic-speed writer in the final lineup: one self recipient,
selfWeight 23, no slot weights, lifetime 24,544 ms, with 75650=−0.25 and
75968=−0.25; the 501361 dispatch is 8,272/8,272 ms, without damage or
shield. In the current simulator the event queue starts at each skill's
own initial clock, and just the selected event advances by its repeat
interval. The late self write cannot affect a dispatch by 1,350 ms in
this scheduler. A drifted, earlier, same-boundary, additional, foreign
or support-unit speed writer disables the estimate. This is a dependency
of the current model, not an assertion about the game's real cooldown,
buff order or attack-speed mechanics. The existing late skill itself
is not changed.

The candidate changes only 501375's initial dispatch. Existing damage,
selector, weights, projectile approximation and state formulas are left
in place. A shifted cast can change future targets, deaths or RNG in an
actual simulation. There is no new hit-arrival rule. The UI describes
the clock conditionally even when the fight ends before the cast. The
older EW1–29 501345 path, shared model and Fit, and default V4 are unchanged.
No new battle report or outcome was read during development.
