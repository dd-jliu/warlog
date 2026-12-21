# Carlie Dual-string Rocket: exact normal-attack timing and coverage

Carlie's normal family 501900–501905 is retained with or without an
exclusive weapon. It does not identify a Pebble summon, projectile
from that summon, or any of the summon state markers.

At baseline `3e71cd7`, synthetic V4 and V4.1 controls confirm both
engines schedule only 501904 and 501905 in this family, at 1,000 ms
for the initial dispatch and between repeats. The fitted 501904
weight pool contains only slot 1; when that slot is empty in a
synthetic lineup, its clock still advances but no one is hit.
501905 has a one-recipient draw with front, rear and Gorilla
weights. The deterministic positive control with weapon level 30
even hits a rear target on its third event. Neither fitted pool
establishes a game-wide lateral targeting rule.

The four previously exposed ordinary v8 PvP reports (suffixes
64544, 06626, 10520 and 94835) contain one regular Carlie. In 06626
she is side B, lineup position 1, rank 26, with original weapon 30
and 501905 level 40 in skill slot 1. Her first three phase-1
declarations for 501905/5019050 occur at 1,000, 2,000 and 3,000 ms,
all addressing opposing position 1. Each links to one phase-2 row
by action ID, caster, skill and effect 896 ms later. No damage
magnitude, battle winner or subsequent repositioning was used.

This is evidence for one exact max-rank clock, not a population-wide
target preference, a universal 896 ms travel time, or a proof of
low-rank scheduling or vacancy behavior. Verify lower ranks separately
with exact original carries, compare recipient eligibility at dispatch,
and do not reuse Pebble events to fill missing normal-attack evidence.
