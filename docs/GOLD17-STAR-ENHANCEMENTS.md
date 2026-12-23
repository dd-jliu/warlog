# Gold17: where star-enhancement descriptions live

**Source inventory, not engine coverage.** The 17 heroes have **51 upgradeable skills in their base loadouts**: three per hero, in addition to fixed entries such as Super Sensing. All **255/255** one-to-five-star base upgrade lines resolve in both the English and Simplified Chinese files. Across **40** additional rankable exclusive-weapon (EW) families, **39** have another **195** localized lines. The exceptional fortieth is DVA’s Overdrive, not five established missing combat bonuses.

| Scope | Families with five distinct, readable star slots / rankable families | Readable lines / declared slots |
|---|---:|---:|
| Base loadouts: 15 regular Gold + promoted Scarlett and Sarah | 51/51 | 255/255 |
| EW replacements and extra groups, across available source stages | 39/40 | 195/200 |
| Total | **90/91** | **450/455** |

The separate inventory of 718 exact definitions covers 168 families. The other **77** have `maxStar=0`: 55 single fixed/internal rows; 19 groups with six internal rows, not five unlockable bonuses; and three single-row components that carry a five-entry preview but are not independently rankable. These are not 385 missing effects. Three EW tracks present in the pinned client (Stetmann, Fiona, Morrison) remain deferred on the user’s pre-S5 server, not missing base skills. Promoted Scarlett and Sarah have no EW record in this pinned archive.

## Reproduce

From the repository, using the existing unpacked language files and Lua archive:

```sh
python3 scripts/gold17-star-enhancements.py \
  --archive /path/to/LastWar_1.0.328_tables_lua.zip \
  --en /path/to/en.json --zh /path/to/zh_CN.json --format summary
```

Choose `--format csv` for one bilingual row per declared upgrade slot, or `--format json` for family roles, exact IDs, per-row level caps, description parameters, projectile coefficients, static properties, star damage ratio and PvP effect IDs. `--zh` is optional. No private battle report, game install, database, network, Fit or runtime simulation is used. Do not commit generated dumps. The CLI fails if inputs, counts, DVA’s equal combat fields or the Swift coefficient equality drift.

**Two routes, not one.** Resolve `lw_hero_skill.enhance_desc_pre[star]` or the exact star row’s `level_up_desc` + `level_up_desc_param` (one-based parameter `1` substitutes `{0}`). There are 165 preview-only lines, 282 template-only lines, and three with both; all placeholders in resolved labels are bound. Morrison’s EW `502050` at two/four stars is an example of a missing preview key (`1502051`) with a working independent per-star key (`1502011`, “+5 Attack Count”). Do not invent an alias. The script expands each table’s own string pool; reading the index alone returns IDs, not localized explanations. Game archive and locale versions must not be inferred to match solely from similar English wording.

## Two useful distinctions

- **Swift, Weakness Targeting II (`501550–501555`).** At one/three/five stars, the damage tier *changes to* +30%/+70%/+120%; it does not sum to +220%. At two/four stars the per-cast increase to Swift’s own ATK becomes +5%/+10%, stacking until the end of battle according to the tooltip. These are separate effects; three targets do not mean three casts. At five stars the raw projectile term `(2.107 + 0.05 × skill level) × 2.2` matches the display parameter `4.6354 + 0.11 × skill level` **in both the constant and slope**. At level 40 this is **903.54% of ATK**, already including +120%. Do not apply 2.2 again to that tooltip or multiply an already fitted post-mitigation hit. The tooltip formula is shared across the source family; this equality is for the five-star row, not every star. The archived self-ATK markers have `max_level=4`; the live tooltip says unlimited. A synthetic fifth grant does not establish a real game cap.
- **DVA, Overdrive (`501770–501775`).** Her in-game **exclusive weapon preview** states EW30 unlock, an immediate Steel Barrage dealing **718.17% ATK as energy damage** to two front-row enemies, and on hit one Storm Surge stack per own Aircraft hero. The source matches the coefficient and main description. All six exact parent rows have identical combat fields apart from progression metadata and child references. The six linked PvP child rows differ **only** by their own IDs. There are no independent one-to-five-star upgrade texts here; the screenshot is an EW preview, not a star panel. It establishes neither a fallback to the back row nor the actual arrival time of an opening hit, or the effective stack cap. [Runtime evidence](V41-DVA-STETMANN-ACTIVE-TARGETS.md) is tracked separately.

**Implementation work starts after the lookup:** test the exact star/EW/skill-level combination, owner, event that triggers it, actual recipients, and whether another source already incorporates the amount. “Template rendered”, “declared in game”, “compiled”, “changes a simulated hit”, and “corroborated by a real PvP report” are distinct claims. No engine feature or release is claimed by this census.

**Provenance.** 1.0.328 Lua ZIP `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`; `lw_hero_skill` `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`; `lw_hero_skill_effect_pvp` `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`. English `cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d`; Simplified Chinese `81e8eb73e59719b50fe8679e9165c072ee661e58a7ca4bd9221a907a45477b1b`. Input anchors and the primary EW membership source are shared with the [17-hero EW census](GOLD17-EW-CARRY-CENSUS.md).
