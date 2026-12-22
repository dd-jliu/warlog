# Murphy: inspect the physical-only marker on a modeled energy hit

The ordinary V4.1 simulation still uses the fitted, untyped damage reader.
For an offline comparison, call `simulate4WithEngine` with
`{engineVersion: 'v4.1', trace: true, offlineMurphyTypedTrace: true, openedReports}`.
The opened original must qualify for the existing Murphy **amount** rule
(or use its existing separate `murphyAmountReports` receipt). Merely
qualifying for the duration rule is insufficient. V4 ignores the option.
No new web control, data collection, or battle rule is installed.

**What appears.** An eligible positive gross hit in the **first retained
run only** gets `hit.murphyTypedApplicability`. The enclosing cast supplies
the attacking side and modeled time; the hit supplies the recipient slot,
actual simulated gross damage, critical flag, shield absorption and HP
afterward. A fully shielded positive gross hit is not HP loss. Other runs
still contribute to normal batch totals, not this observation.

- **Source:** the exact regular Tesla `501645` direct payout linked in
  the pinned 1.0.328 PvP source to `5016450` (action 1, type 1, energy).
  This is a source-table label on a modeled hit, not a decoded historical
  impact, proof of its delivery time or a label for its accompanying status.
  Never infer energy from hero, display type or another skill in the family.
- **Writer:** the admitted original Murphy `500655 / 5006550`, its side,
  slot, carry slot, weapon and skill levels, marker `500615 / 76051`,
  actual modeled grant time and exclusive expiry. The amount is .305 at
  EW15/Lv35 or .320 at EW30/Lv40 with carry slot 2. A nominal cast time or
  matching value is not proof of receipt.
- **Counterfactual only:** `legacyLiveNumerator` is the current combined
  taken modifier. `counterfactualLiveNumerator` removes only the admitted
  physical marker from a copy, preserving all other surviving effects.
  With no others, .695 (or .680) becomes 1. Neither field is damage, a
  reweighted fitted denominator or a prediction of true game damage.
- **Abstention:** no annotation for a missed/zero payout, nonregular actor
  or recipient, a physical or unknown packet, no eligible original writer,
  expiry or active writer ambiguity. A competing live marker with the same
  stat also blocks attribution. Same-time events follow actual simulation
  order. Overwriting a marker does not restore the old grant on expiry.

**Still required before changing damage:** join real ordered positive direct
impact rows to exact identities, source/effect, recipient, noncritical
status, active and expired writes with reliable ownership and amount. Both
reference and fitted ratio must be checked on the same eligible cohort.
The shipped 501645 median ratio .6635 (208 observations) and untyped taken
mean .3826 do not identify their underlying typed rows. Do not divide a new
typed live numerator by the old reference. See the [applicability and fit
audit](V41-TYPED-LIVE-MITIGATION-DEFECT.md).

The synthetic test in `tests/sim41-murphy-barrier-opened.node.mjs` covers
the public admission path, both orientations and amounts, four seeds,
grant-order ties, expiry, competing writers, shielded and critical hits.
Removing only the optional field leaves equal complete simulation results.
This verifies observer isolation, not a historical re-fit or a gameplay fix.
