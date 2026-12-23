# Swift 501562: separate the two self markers and their repeat records

**Original report-only conclusion:** keep the then-current V4/V4.1 forecast. On the two opened controls, Swift's attack marker was recorded again while the preceding record still had a distant nominal end. There is no comparable repeat witness for the mitigation marker. This supports tracking the two field writes separately. It does not establish a grant condition, effective duration, refresh policy, or an Alpha prediction rule.

**Later Alpha change:** the [five-star ATK stacking rule](V41-SWIFT-ATTACK-STACK.md) uses additional current-tooltip evidence, not a reinterpretation of these four-add traces. V4 and the recorded mitigation conclusions remain unchanged.

**Later bounded damage estimate:** [five-star self mitigation](V41-SWIFT-SELF-MITIGATION.md) now models one 5% reduction of qualifying direct hits before shields. The two observations below did not establish its magnitude.

## Exact scope

- Regular Swift `50015`, EW30 with the original exact `501555`, Lv.1 `501562`, and Lv.1 `501561` carries. Lower weapon levels, other tactics, and Burn are outside this check.
- The pinned 1.0.328 source links `5015620` to two self effects: `501515 → 75151 +0.10` and `501521 → 76050 +0.05`. The table has `buff_time=-1` for both. It does not specify the runtime grant or expiry policy.
- At `c60cd50`, the shared native compiler still places both writes in one `9090/9090 ms` event. Both are consumed, but `75151` modifies outgoing damage and `76050` modifies incoming damage. The long compiler lifetimes `100018179/100009089 ms` are model inputs, not measured game lifetimes.

## Observations

The allowlisted adapter checks only the two exact, already-open ordinary mode 8/version 8 files by SHA-256. It verifies the original regular hero, weapon and carries, then reads ordered P1/P3 keys, the self address, marker/effect value, recorded end, and relevant P7 removal fields. It excludes P2 payloads, damage, HP, winners, and settlement data. A P8 that could reuse the original slot disqualifies that owner. Neither file is a new or independent holdout.

| Opened control | EW30 Swift owners | Exact `501515` adds | Later `501515` adds within preceding recorded end | Exact `501521` adds | First support addressed, second targetless |
|---|---:|---:|---:|---:|---:|
| 964544 | 1 | 4 | 3 | 1 | 3 |
| 606626 | 1 | 4 | 3 | 1 | 3 |

- All ten exact adds carry raw end = application clock + `99999999`. For all six later `501515` adds the next end advances by the elapsed clock. No explicit intervening removal or competing update of that marker was observed for those pairs. This contradicts **no later write before the previous recorded end** for this marker in these records. It does not show that the preceding effect was still active in the game or that the later write changed its damage contribution.
- Across 16 exact parent-and-two-support declaration groups, two have both P3s addressed, six have an addressed first P3 and targetless second, seven have both P3s targetless, and one lacks a strict pair for either P3. A targetless row is not a failed proc or proof that an earlier state was absent. One addressed `501521` per actor provides no refresh or omission denominator.
- A generic duration fix would not solve the unresolved trigger or branch split. Do not copy the attack marker's repeat pattern to the mitigation marker or turn observed addresses into a prospective choice.

## Minimum discriminating input

For `5015620 → 501521`, obtain consecutive exact, ordered parent and support opportunities for the same original EW30 Swift: one with verified prior mitigation active and one with verified mitigation absent or explicitly removed. Require the exact self P3 result for each opportunity, or an explicit reason for a withheld grant, plus a trusted same-instance state observation before and after each application. Neither an omitted P3 nor a long wire end is that observation. An independently executable source predicate can substitute for the grant-opportunity contrast, but not for actual damage-effect validation.

## Verification

Seven synthetic controls were checked locally, and both passes over the approved controls produced the same anonymous receipt. The raw report references, replay harness and reports are not included in this repository.
