# Gold17: which skills an exclusive weapon replaces or adds

A hero does **not** have a fixed ceiling of three gameplay skills plus Super Sensing. Exclusive-weapon (EW) levels can replace the normal attack, tactic or passive, add troop-type and tactics boosts, or add internal components with the same displayed name. A carried family is not necessarily a cast.

## How to read the census

All 17 base hero records list four groups. Their slot unlock **hero levels** are 1 / 5 / 21 / 31 and required **hero ranks** are 1 / 1 / 1 / 21. These are base-slot gates, not a four-record limit at EW30. The EW table contains 30 consecutive levels per regular Gold hero. Its ordered family list changes at EW1 / 10 / 20 / 30; levels in between retain the same list (not necessarily the same level cap or strength). Family IDs are not necessarily exact star-variant cast IDs. The serialized list can reorder skills; use explicit replacement mappings rather than assigning a canonical slot by array position.

Read `A→B` as a replacement in `skill_change`; `+X` as a supplemental entry in `skill_add`. The latter field's stored flag is preserved in the JSON export and is not interpreted here as a display or cast flag. At EW30, “IDs / labels” counts raw entries / distinct **resolved English labels**: not verified game UI rows for every hero, effects, schedules or coverage. “?” denotes unresolved entries. All counts include Super Sensing. The three EW tracks marked † are present in this client but deferred for the user's pre-S5 server, not blockers for its release. Base tracks are still in scope.

| Hero | Base family IDs | EW1 | EW10 | EW20 | EW30 | EW30 IDs / labels |
|---|---|---|---|---|---|---|
| Murphy | 500600, 500610, 500620, 500630 | 500600→500640, +500660 | 500610→500650, +500661 | +500664 | 500660→500662, 500661→500663 | 7 / 6 |
| Williams | 500700, 500710, 500720, 500730 | 500700→500740, +500780 | 500710→500750 | +500760 | 500750→500770 | 6 / 5 + 1? |
| Marshall | 500800, 500810, 500820, 500830 | 500800→500840 | 500810→500850 | +500860 | +500861, +500862 | 7 / 6 |
| Kimberly | 500900, 500910, 500920, 500930 | 500900→500940 | 500910→500950 | +500970 | +500960 | 6 / 6 |
| Stetmann † | 501000, 501010, 501020, 501030 | 501000→501040 | 501040→501050, +501060 | +501070 | 501010→501090, +501080 | 7 / 7 |
| McGregor | 501300, 501310, 501320, 501330 | 501300→501340 | 501310→501350 | +501360 | 501340→501370, +501361, +501362 | 7 / 6 |
| Fiona † | 501400, 501410, 501420, 501430 | 501400→501440 | 501410→501450 | +501470 | 501450→501460 | 5 / 5 |
| Swift | 501500, 501510, 501520, 501530 | 501500→501540 | 501510→501550, +501562 | +501560 | +501561 | 7 / 6 |
| Tesla | 501600, 501610, 501620, 501630 | 501600→501640 | 501610→501650 | +501680 | +501670, +501660 | 7 / 6 |
| DVA | 501700, 501710, 501720, 501730 | 501700→501750, +501740 | 501710→501760 | +501780 | +501770 | 7 / 6 |
| Schuyler | 501800, 501810, 501820, 501830 | 501800→501840 | 501810→501850 | +501861 | +501860 | 6 / 6 |
| Carlie | 501900, 501910, 501920, 501930 | 501920→501940, +501960 | 501910→501950, +501961 | +501962 | +501963 | 8 / 6 |
| Morrison † | 502000, 502010, 502020, 502030 | 502000→502040, +502080 | 502010→502050, +502090 | +502060 | 502080→502081, 502090→502091 | 7 / 6 + 1? |
| Lucius | 502100, 502110, 502120, 502130 | 502100→502140, +502180 | 502110→502150 | +502170 | 502150→502160, 502180→502190 | 6 / 6 |
| Adam | 502200, 502210, 502220, 502230 | 502200→502240, 502220→502260 | 502210→502250 | +502280 | +502290, +502270 | 7 / 6 |
| Scarlett | 502600, 502610, 502620, 502630 | — | — | — | — | No EW row |
| Sarah | 502700, 502710, 502720, 502730 | — | — | — | — | No EW row |

## EW30 label cross-check

Parentheses list all IDs sharing that English label. A shared label is **not** proof that two components fire twice, are interchangeable, or are deduplicated by the game's UI. Unresolved IDs are never silently corrected. For promoted Gold Scarlett and Sarah the table below shows base skills only: their absence from this EW table does not prove they will never receive a weapon.

- **Murphy:** Cannon Fire II (500640); Ironclad Barrier II (500650); Stand Firm (500620); Super Sensing (500630); [Tactics Boost] Power Armor (500662, 500663); [Troop Type Boost] Tank Specialist (500664).
- **Williams:** [Tactics Boost]Iron Will II (500770); All-Around Armor (500720); Super Sensing (500730); Stun Bomb II (500740); unresolved English label (507780); [Troop Type Boost] Tank Specialist (500760).
- **Marshall:** Command: Focus Fire (500840); Command: Full Assault (500850); Rapid Start (500820); Super Sensing (500830); [Troop Type Boost] Tank Specialist (500860); Command: Ultimate Reset (500861, 500862).
- **Kimberly:** Energy Assault II (500940); Barrage Strike II (500950); Energy Boost (500920); Super Sensing (500930); [Troop Type Boost] Tank Specialist (500970); [Tactics Boost] Lethal Fireworks (500960).
- **Stetmann:** Shield-Break Pulse (501050); Lightning Rush (501090); Super Sensing (501030); Critical Charge (501020); EM Charge (501060); [Troop Type Boost] Tank Specialist (501070); Tesla Barrier (501080).
- **McGregor:** Relentless Assault (501370); Indomitable Force (501350); HP Boost (501320); Super Sensing (501330); [Troop Type Boost] Missile Specialist (501360); [Tactics Boost] Winning Pursuit (501361, 501362).
- **Fiona:** Double Trajectory II (501440); Atomic Blast II (501460); Super Sensing (501430); Ballistic Boost (501420); [Troop Type Boost] Missile Specialist (501470).
- **Swift:** Targeted Strike II (501540); Weakness Targeting II (501550); Precise Guidance (501520); Super Sensing (501530); [Tactics Boost] Winning Pursuit (501562, 501561); [Troop Type Boost] Missile Specialist (501560).
- **Tesla:** Lightning Chain II (501640); Electric Grid Lockdown II (501650); Electric Power Boost (501620); Super Sensing (501630); [Troop Type Boost] Missile Specialist (501680); [Tactics Boost] EM Induction (501660, 501670).
- **DVA:** Vortex Missile II (501750, 501740); Steel Barrage II (501760); Precision Upgrade (501720); Super Sensing (501730); [Troop Type Boost] Aircraft Specialist (501780); [Tactics Boost] Overdrive (501770).
- **Schuyler:** Disruptive Beam (501840); Plasma Blast (501850); Antimatter Armor (501820); Super Sensing (501830); EMP Overdrive (501860); [Troop Type Boost] Missile Specialist (501861).
- **Carlie:** Dual-string Rocket (501900); Inferno Blaze II (501950, 501961); Energy Adaption II (501940, 501960); Super Sensing (501930); [Troop Type Boost] Aircraft Specialist (501962); Pebble Strike! (501963).
- **Morrison:** Annihilation Shots (502040); Devastation Barrage (502050); [Troop Type Boost] Aircraft Specialist (502060); Super Sensing (502030); Full Firepower (502020); Explosive AP Rounds (502081); unresolved English label (502091).
- **Lucius:** Lightning Triple Strike II (502140); Knight's Spirit II (502160); Silver Armor (502120); Super Sensing (502130); [Troop Type Boost] Aircraft Specialist (502170); [Tactics Enhancement]Shield Breaker (502190).
- **Adam:** MK43 Vehicle-Mounted Machine Gun (502240); Counter Defense II (502250, 502270); Spike Armor II (502260); Super Sensing (502230); [Troop Type Boost] Missile Specialist (502280); Armor Break Counter (502290).
- **Scarlett:** Inferno Strike (502600); Flame Barrier (502610); Armored Shell (502620); Super Sensing (502630).
- **Sarah:** Phantom Shot (502700); Airspace Supremacy (502710); Falcon Strike (502720); Super Sensing (502730).

## Swift: six player-facing labels, two different pursuit components

The player observed six labels at EW30. The source accounts for all six using seven listed groups. In `lw_hero_unique_weapon.lua`, rows `50015001` (line 5893), `50015010` (6244), `50015020` (6634), and `50015030` (7024) are the four transition rows:

| Player-facing label | Source and meaning |
|---|---|
| Targeted Strike II | EW1 replaces base 501500 with 501540 family (star variants 501540–545). The skill table marks it as the **normal attack**. Description selects the lowest remaining HP percentage. No extra ordinary attack is added alongside it. |
| Weakness Targeting II | EW10 replaces 501510 with 501550 family (501550–555). A tactic, not a second ordinary attack. PvP effect 5015500 declares three targets. |
| Precise Guidance | Retained base 501520 family: in-battle crit-rate property. A Burn marker with the same number is a separate entity. |
| Super Sensing | Retained base 501530 family: outside-battle properties, not another scheduled cast. |
| Missile Specialist | EW20 adds 501560, listing +7.5% HP, attack and defense. Do not separately reapply an opening property already present in imported combat stats. |
| Winning Pursuit | EW10 already adds self-state component 501562; EW30 **adds** attack component 501561 and retains 501562. Both share the exact same name **and** description key. The existence of the EW10 self-state is not evidence that the EW30 bonus attack is available early. |

Both pursuit rows point to trigger type 6 and parent group 501550. The attack row 501561 is action type 1, with an 8.0 coefficient in its source bullet-rate data; PvP child 5015610 names one target with condition 7 keyed to Burn 501520. The English text identifies the enemy with the most Burn stacks. In contrast, 501562 is action type 2: child 5015620 specifies two self entries, markers 501515 and 501521. Their source properties are 75151 +0.10 and 76050 +0.05, respectively. Do not turn the attack's shared name/description into a second 800% hit or use the common 90000-ms table interval as the parent's cadence. There is no live-battle validation here of tie-breaking, no-Burn behavior, proc order, actual grant/expiry or stacking.

**What the engine actually does at the audited revision:** a synthetic EW30 roster carrying both components produced a zero-hit state event (501562) and a one-hit attack (501561) at 9.090 and 18.180 seconds in both V4 and V4.1. In a separate deliberately incomplete fixture, both events still fired without the parent skill present. That is a timer proxy, not a verified trigger. EW10/20 fixtures carrying only 501562 produced the zero-hit state event, not the extra attack. These are isolated compiler/simulator observations, not live battle data.

**Runtime follow-up:** the existing [Swift queue](v41-alpha17/queue.md#swift--50015) separates two fitted 9.09-second approximations from the true parent condition. Check after each relevant model-owned parent event: EW9 has neither supplement; EW10/19 has the state only; EW20/29 also carries Specialist; EW30 carries the state and the attack. Prove trigger ordering, enemy Burn ownership/consumption and positive/abstention cases separately. Preserve V4 and avoid counting Specialist or Super Sensing twice. This is a source inventory, not a new simulation or percentage of complete skills.

## Boundaries that must not be papered over

- **Williams:** EW1 add explicitly names **500780**, but all 30 ordered EW lists spell **507780**. No `lw_hero_skill` row exists for 507780. Preserve both fields; do not silently alias them or schedule two attacks. A same-version authoritative correction, or an exact ordinary opening showing the added carry and independently attributable trigger, is needed before changing eligibility. Classifying fitted 500780 is distinct from canonically mapping 507780.
- **Schuyler:** 501861 has the English *Missile Specialist* label and description. Its PvP troop filter is 3, also used by DVA's *Aircraft Specialist*. Do not infer the eligible troop from the owner's type, English label, or numeric code alone. Check matched opening attributes on a mixed squad before attributing a grant. See [the aircraft target audit](V41-AIRCRAFT-ALL-SKILL-TARGETS.md).
- **Morrison:** the pinned English locale has no value for `hero_skil_equip_name_502091`. Preserve the source key or mark it unresolved. The user-confirmed current-season deferral also covers Fiona and Stetmann EW (not their base skills).
- **Different kinds of changes:** at EW1 Carlie replaces a passive (501920→501940), not her basic; Adam replaces both the normal and Spike Armor families. At EW30 Williams/Lucius/Fiona contain replacements rather than an obligatory new standalone attack. Two equal labels on Murphy, DVA, Marshall, McGregor, Tesla, Carlie, Adam or Swift cannot establish duplicate active casts.

## Reproduce

Run from the Warlog checkout with the pinned archive and locale already on disk. No game installation, live report, BIN, account data, network, Fit or database is required. The script reuses the repository's decompiled-Lua parser, verifies both inputs and five member digests, expands each table's own vExt pool, checks the explicit changes against every ordered list, and asserts the exact Swift parent, payload split and the Williams mismatch.

```sh
python3 scripts/gold17-ew-carry-audit.py --archive /path/to/LastWar_1.0.328_tables_lua.zip --locale /path/to/en.json --format markdown
python3 scripts/gold17-ew-carry-audit.py --archive /path/to/LastWar_1.0.328_tables_lua.zip --locale /path/to/en.json --format json
```

JSON includes all 450 stage-level rows with raw additions, replacements, ordered groups, labels, unresolved deltas and skill-level caps. The 17 heroes, 450 EW rows, 60 EW transitions and 718 exact definitions refer to **different denominators**. This document changes none of the runtime counts.

- Archive SHA-256: `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`
- English locale SHA-256: `cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d`
- `tables_lua/lw_hero.lua` SHA-256: `aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05`
- `tables_lua/lw_hero_unique_weapon.lua` SHA-256: `edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc`
- `tables_lua/lw_hero_skill.lua` SHA-256: `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`
- `tables_lua/lw_hero_skill_effect_pvp.lua` SHA-256: `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`
- `tables_lua/lw_buff.lua` SHA-256: `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`
