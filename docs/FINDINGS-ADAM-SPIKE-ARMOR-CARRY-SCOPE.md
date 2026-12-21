# Adam Spike Armor: the current report cohort contains only the upgraded carry

The four previously exposed ordinary v8 PvP reports (suffixes 64544,
06626, 10520 and 94835) contain five regular Adam actors. All five are
rank 26 with original weapon level 20 or 21. All carry Spike Armor II
502265 in slot 3, at skill level 36 or 37 respectively. None carries
any of the six base Spike Armor variants 502220–502225.

On these five sides, the two front heroes have equal decoded opening
76050 within each side; the rounded front value varies across sides
from 0.436 to 0.610. Rear heroes have a nonzero decoded total as well.
This is no test of the base passive, and the total does not isolate
Spike Armor II or its conditional Missile bonus. Four Adam actors are
in slot 1 and one in slot 4; those are not a controlled position swap
of the same recipient.

At baseline `2da1c72`, six exact synthetic base variants, each
equipped once on a front Adam and once on a rear Adam, leave the
compiled units unchanged relative to the same supplied opening
totals and no carry. The [existing base opening audit](V41-ADAM-SPIKE-ARMOR-OPENING.md)
has stronger runtime parity tests and the specific evidence gate.
Keep the imported total; do not infer a separate grant, transfer a
mitigation component after a position edit or map the same-number
Counter Defense marker back to the base passive. A controlled base
carry requires explicit original weapon/carry data, stable pre-action
opening contributors, and the same recipient moved front to rear.
