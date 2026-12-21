# Marshall Rapid Start: opening property versus the fitted defensive write

At game table 1.0.328, Rapid Start contains exact IDs 500820–500825.
The raw 90,000 ms source field is shared by the six rows; it does not
establish a cast clock. The source-described self cooldown-speed property
is distinct from the separate allied damage-reduction write. The fitted
500825 row has 53 opening observations, a first timestamp of 264 ms,
no fitted repeat interval and no direct hits. The generated marker is
500825 with one allied recipient and effect 76050 ("Reduce Damage
Taken"). The fitted effect value is 0.126; it is not a verified rank
curve. The fitted row does not establish a self cooldown mechanic.

The existing opt-in V4.1 engine path changes that one opening recipient only when the
original ordinary PvP side is matched and its highest opening ATK is
unique and stable. Timing, effect value and the original random draw
remain unchanged. Synthetic Node/Vitest controls also confirm fallback
for tied or changed lineups and an active modeled ranking state, as well
as unchanged V4 output on the tested inputs. This is simulator behavior,
not a new observation of the exact game selector.

The four previously opened ordinary PvP v8 samples (IDs ending 64544,
06626, 10520 and 94835) contain no regular Marshall actor.
They provide no carry, time, target or magnitude evidence for 500820–500824,
which have no fitted rows in this snapshot. Before extending the runtime,
seek an ordinary PvP report with the exact lower-rank carry, the separate
recipient write joined from its original action and effect IDs, and
complete opening ATK for the eligible allies. To validate a self cooldown
effect separately, compare the same exact eligible skill across repeated
casts with and without the property while holding other speed and reset
sources fixed. Do not copy the star-5 cast, fitted amount or lifetime into
lower ranks: those are separate unresolved questions.
