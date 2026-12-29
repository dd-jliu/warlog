# Marshall: low-star Command Strategy (V4.1 estimate)

The original zero-/one-star slice below contains two complete attack-only variants. For the later two- to four-star variants, only their attack component is modeled; see the partial-coverage note below. They previously had no scheduled cast, including in the default V4, which is unchanged. No fitted magnitude or donor clock is borrowed. This is a source-table estimate, not a live-report observation.

| Exact ID | Base raw rank; skill level | First / repeat | Marker duration | Effect |
| --- | --- | --- | --- | --- |
| 500810 | 1–5; Lv1 | 12 / 12 s | 6 s | +6.15% attack |
| 500811 | 6–10; Lv1 | 12 / 12 s | 7 s | +6.15% attack |

**Source chain.** Pinned 1.0.328 archive SHA-256 `f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f`. The two `lw_hero_skill` primary rows (lines 214355/214490; SHA-256 `8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5`) admit a base tactic from hero level 5, max skill level 1; each has the 12000/12000 ms clock. Exact PvP effects 5008100/5008110 (lines 43196/43253; SHA-256 `5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a`) have one ally-type branch, no position filter, no damage/crit packet, and just their own marker. Buffs 500810/500811 (lines 12265/12322; SHA-256 `9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8`) set 75151 from `0.06;0.0015`, i.e. 0.06 + 1 × 0.0015 following FINDINGS §22.5. Lifetime is explicitly 6000 or 7000 ms in the same rows.

**Targets.** The source ally code alone does not count recipients. The separate English text (SHA-256 `cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d`, locale release not independently established) for shared description 1500810 specifies all team members; first enhancement 1000044 extends the duration to 7s. The next enhancement 1000043 adds crit only from two stars and is **not** included. Alpha therefore grants attack only to the living regular allied heroes, including Marshall, on an ordinary five-vs-five roster. A fallen caster never issues a later cast. There is no direct damage, crit grant, shield, extra cast or claim about invalid-target fallback in the game.

**Admission.** Require original noncombined mode/version 8 PvP packets with ten regular original units (per-actor summon field absent or typed zero; nonzero, duplicate or malformed fails closed), selected ordinary five-hero rosters, no drone or Gorilla, unedited inputs, matching typed zero EW/awakening, matching base tactic in slot 2, source-legal hero level and raw rank, and explicitly measured zero tactic speed (75750). The only optional companion is the same-rank base normal in its original slot at Lv1. Rapid Start, unmeasured/positive speed, duplicate or wrong slots, mirror low Marshalls, and any compiled live 75151 or 75750 writer on either team are excluded. This avoids overwriting a competing effect or inventing a stacking/cooldown rule. It intentionally does not extrapolate to higher ranks, EW, edited rosters or support-unit recipients.

**Synthetic observation.** The single-hit fixture pays 10,000 outside the window. Each surviving ordinary ally deals about 10,397.424 during it under the builtin 0.653 outgoing-state exponent. The enemy remains unchanged; the reader has returned to 10,000 at 18/19s; a second 24s cast refreshes the estimate. A killed recipient receives nothing. An overlapping 25% 75151 writer is not equivalent to this marker: the existing map replaces some writes, not a proven game stacking rule. The scope veto leaves that entire battle on its previous behavior. An eligible new dispatch consumes native target draws; no claim of general seeded draw parity is made. Ineligible controls retain their old trace.

See [Gold17 runtime audit](V41-GOLD17-RUNTIME-AUDIT.md) and `tests/sim41-marshall-low-command.node.mjs`. No historical reports, Fit data or dictionary changes are needed.

## Two to four stars: attack applied, crit not simulated

The additional Alpha variants 500812–500814 have a separate +10% crit-rate sibling. The source values for attack are 6% + 0.15 percentage point × level at two stars (Lv1–5), then 9% + 0.15 point × level at three/four stars (Lv1–10/1–20). First and repeat remain 12 s; durations are 7, 7 and 8 s. The existing original-opening, ten-regular and competing-writer guards apply. A mixed eligible zero-/one-star and two- to four-star matchup keeps only the former rather than cancelling an existing cast. The passive opening crit stat, live crit rate, and fitted damage are not modified; this is not evidence that the effect is absent in the game. [Source chain and synthetic payout](FINDINGS.md#wl-369--marshall-the-attack-component-of-two--to-four-star-command-strategy).

Both sides use the same ordinary-mode source check as the zero- and one-star cases. A selected Duel player, mismatching cached bytes, or explicitly invalid peer evidence cannot borrow an ordinary opening. A genuinely absent view may reuse the other side of the same authenticated ordinary report; it does not override an incompatible private selection.
A cached decode must also agree with the displayed opening and the actual selection on the new actor’s identity, stage, level, carry and speed. A source may still be a valid regular opponent for an existing zero-/one-star cast without licensing its own partial effect.

## 2026-12-30 update (WL-LOWSTAR-BATCH-A-20261230)

The report / peer / safe-report admission described above is no longer wired
into the V4.1 schedule. Under the 2026-12-29 fixed-formula ruling all five rows
`500810`–`500814` are projected table-only by
`src/sim41-marshall-base-command-low-star.js` (weapon 0–9, parent slot 2,
`attackBps = base + 15·L`, windows 6000/7000/7000/7000/8000 ms, all five allied
slots, clock 12000 / 12000 ms). The +10% crit-rate sibling of stars 2–4 is
still not simulated (`critRateNotSimulated`). The code-state safety rule is
kept: the projection abstains when any already compiled skill on either side
writes the live `75151` attack marker or the `75750` tactic-speed stat, or when
a `500810` / `500850` group row is already compiled. Each side now projects its
own Marshall independently; opposing proposals no longer suppress each other.
`src/sim41-marshall-low-command.js` stays exported and unit-tested but no
longer schedules. Skill-table estimate, not report-confirmed.
