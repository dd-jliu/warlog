# V4.1 Alpha: Lucius's existing EW30 aid shield expires after 3 seconds

The exact regular Lucius `50021`, exclusive weapon 30, carries Lv.1
`502190` for `5021452 → 502123`. The [pinned 1.0.328 audit](V41-AIRCRAFT-ALL-SKILL-TARGETS.md)
maps this to the `502140` normal family; do not derive an effect ID
`5021900` or borrow the team shield `5021650 → 502122`. The
[previously approved summary](V41-LUCIUS-TEAM-SHIELD-WINDOW.md) and
[exact skill assessment](v41-alpha17/skills-d.json)
distinguish the aid branch's nominal +3,000 ms after application from
the two team shields' +8,000 ms. This change uses those summaries and
the checked-in compact source/learned rows, not a new game replay.

The selected Alpha engine changes only the existing normalized
`shield.every` of the exact aid proxy, **18,715 → 3,000 ms**. It requires
the already-modeled normal carry `502145` as a loadout check, not as the
trigger. The proxy still first issues at 2,000 ms and repeats at 1,000 ms;
the amount, living-regular-ally distribution (which may include self),
same-ID refresh and older-layer absorption order are untouched. It does
not model the true attack/impact trigger, lowest-HP rule, conversion,
shield amount, or game cleanup when the caster dies.
For the separate EW1–29 Lv.1 aid proxy `502180 → 5021451 → 502121`,
Alpha also sets the nominal lifetime to 3,000 ms (from 21,200 ms; see
[Findings §30.2](FINDINGS.md#302-lucius-pre-ew30-aid-shield-expires-three-seconds-after-application)).
These aid-window adjustments leave both team shields, V4 and the fitted data unchanged.

The exact-duration fixture and a public selected-lineup fixture verify
shield absorption separately from incoming gross damage. A fixture
expires an unrefreshed grant after an authored caster death; that is an
expiry control, not a finding about game death behavior.

```sh
node --test tests/sim41-lucius-aid-shield-window.node.mjs tests/sim41-lucius-team-shield-window.node.mjs tests/simulator-progress.node.mjs
```
