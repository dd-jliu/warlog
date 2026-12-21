# Lucius Silver Armor: opening mitigation and attribution

The pinned source audit for Silver Armor (502120–502125) associates
this passive with the two allied front positions and fields 76050
(general reduction) and 76052 (energy reduction). Neither field is
exclusive to this skill. Do not equate the Silver Armor carry ID
with a same-number shield/aid marker from another skill.

In four previously exposed ordinary v8 PvP reports (suffixes 64544,
06626, 10520 and 94835), there are six regular Lucius actors. All six
carry 502125 in slot 3, at skill level 33 (original weapon 10) or 40
(original weapon 30). On each of those six sides, both front heroes
already have decoded opening 76050 and 76052; all three rear heroes
have decoded 76050, with no decoded 76052 row. These observations
include Lucius in both front and rear. No owner and carry pair shows a
matching phase-1 declaration. For example, on one level-40 side the
two front 76052 values are 0.580 and 0.140 despite the same Lucius
carry. These are aggregate opening fields, not that skill's isolated
contribution, and missing decoded rows are not proof of wire-level
absence or an original zero.

At baseline `2da1c72`, all six carry-only compiler comparisons retain
identical supplied opening stats and schedules. The existing fitted
opening damage scale (when it is enabled and both side powers are
positive) consumes imported 76050. It does not consume opening 76052
as a separate field. This finding excludes dynamic 76052 from timed
buffs, which has a different runtime path. It neither proposes a new
energy coefficient nor implies that all effects correlated with
76052 are absent from the model.

Keep the imported opening general mitigation and do not add a second
Silver Armor grant. Opening energy mitigation merits a separate
validation case: independently linked front/rear opening sources, a
matched comparison changing only the exact Silver Armor contribution,
and typed physical versus energy hits with other opening and dynamic
effects fixed. Do not use this sample to alter the existing timed
Lucius team reduction or normal-attack aid.
