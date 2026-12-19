# V4.1 target audit: what counts as a skill

At Warlog revision `642ed5d`, the priority roster contains **17 heroes, 168 skill groups and 718 exact skill definitions** in both the checked-in dictionary and the pinned 1.0.328 client skill table. **166 groups have at least one explicitly declared PvP effect; two have none.** This is a source inventory, not a count of working target selectors, actual casts or enabled V4.1 mechanics.

## Reconciled counts

“Definition” means an exact client skill ID, including star/rank variants. A “link” is an entry in that definition's own `effect_pvp` field, not a matching translation, numeric prefix, animation, buff or observed hit. One effect may be shared by multiple definitions.

| Priority lane | Heroes | Groups | Definitions | Declared links | Distinct PvP effects |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tank (regular gold) | 5 | 53 | 213 | 231 | 182 |
| Aircraft (regular gold) | 5 | 55 | 225 | 225 | 215 |
| Missile (regular gold) | 5 | 52 | 232 | 244 | 214 |
| Promoted gold (Scarlett, Sarah) | 2 | 8 | 48 | 42 | 42 |
| **Total** | **17** | **168** | **718** | **742** | **653** |

For the 718 definitions, exactly **12/676/24/6** have **0/1/2/3** linked effects, respectively. All 742 links resolve against the PvP effect table. No individual definition repeats a link, and no effect is shared across these four lanes. By exact skill ID, the repository has no omissions, additions, duplicates or mismatched client groups for the selected roster.

## What must not become an extra cast

- **Sarah:** `502720–502725` are the six ranks of *Falcon Strike*. They specify a monster-only property, not a hostile PvP effect. `502730–502735` are the six *Super Sensing* definitions with out-of-battle stat properties; they have no linked PvP cast. Do not ignore a relevant opening stat just because there is no cast. Scarlett supplies the other 24 promoted definitions and has no empty links.
- **Carlie:** `501963` is granted by her level-30 exclusive weapon. The summoned unit template `450019`, not Carlie's basic skill list, declares `501964` and `501965`. All three share the *Pebble Strike!* name key but have different effect IDs. Keep all three source definitions without scheduling three hero casts.
- **Shared names:** the 168 groups use 113 distinct client name keys, 22 of them shared by multiple groups. Seventeen groups share the mastery name key; 15 single-definition groups share the *Blazing Cover* key. A localized name, by itself, cannot assign an actor, target or equipment gate.
- **Effect-only IDs:** the numeric effect namespaces resemble 655 effects, but `5007700` and `5020700` are referenced by **none** of the 2,843 regular skill rows' `effect_pvp` lists. They remain outside the 653 even though they exist in the effect table. Conversely, 174 skill rows *outside* the roster link 170 of the counted effects. An effect ID alone does not establish its caster.
- **Grants and replacements:** 149 of the 168 groups are named directly in the priority heroes' base skill lists or their exclusive-weapon skill lists, additions or replacement destinations. The other 19 are the 15 *Blazing Cover* groups, the two summoned-unit groups above, Williams's `500790` and Fiona's `501480`. These 19 are still counted as source definitions, not assumed to be ordinary hero casts. Conversely, Williams's serialized weapon lists spell `507780`, which is absent from the source skill table; the level-1 addition instead explicitly names existing `500780`. Preserve the discrepancy rather than silently accepting a new skill. The weapon table has 30 rows for each of the 15 regular gold heroes and none for either promoted hero; a catalog weapon number is not a weapon-mechanic grant.

## How to repeat the count

1. Use the regular 1.0.328 tables below, not the separate `_B` tables. Resolve compact Lua rows and indirect values with the corresponding JSON column-index and shared-value metadata.
2. Follow the dictionary builder's ownership rule: select regular category-zero skill IDs in `[500000,600000)`, joined to `lw_hero` by `skill_id // 100 + 45000`. Select the regular Tank IDs 50006–50010, Aircraft 50017–50021, Missile 50013–50016 and 50022, and promoted 50026–50027. Compare each exact ID and its source `group` to `src/dict/heroskills.js` **before** deduplicating. Treat this namespace as catalog organization, not runtime ownership.
3. For each selected definition, flatten only its declared `effect_pvp` list, verify each member exists in `lw_hero_skill_effect_pvp`, then count links and distinct effects separately. For grant checks, use base `skills`, weapon `skillist`, the **keys** of `skill_add` and the replacement **destinations** of `skill_change`. Verify summon ownership against the child template.
4. For target behavior, audit each linked effect and distinguish the cast target, each hit's recipient, a buff's recipient and a summon. Neither this inventory nor an absent link establishes lane preference, retargeting, cast frequency, buff uptime or simulation coverage. No battle reports, outcomes, fit or simulator runs were used for this count.

### Source fingerprints (SHA-256)

| Table | Lua data | JSON schema source |
| --- | --- | --- |
| `lw_hero` | `aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05` | `f495110d47dbdf29a025c69aaa23d2248785eb0ab0a9cb9fe62ad55dc16f575d` |
| `lw_hero_skill` | `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5` | `22520e880d214eb5bed34c03ca697d2e51de22e9010a9eded84e7406c94010b4` |
| `lw_hero_skill_effect_pvp` | `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a` | `a2e6e61dc26b3a789bd0e5b583904fadad85f8e419a2b1b85f4806f1a51aba50` |
| `lw_hero_unique_weapon` | `edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc` | `43f0764bff97acf941bdec907ac21e60d976e818bccad82af5a1e446ecf7169d` |

English labels only: locale SHA-256 `cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d`.
