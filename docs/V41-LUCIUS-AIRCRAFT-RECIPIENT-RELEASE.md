# Lucius Knight's Spirit II: Aircraft-only extra recipient

V4.1 Alpha only. The exact five-star `502155/5021550` (exclusive weapon 10–29)
and `502165/5021650` (exclusive weapon 30) source rows carry
`pvp_troop_condition=0|3|0`. It applies only to extra marker `502119`,
not the primary `502115` or the two shield markers. In the exposed,
hash-pinned development cohort, 52 strictly joined positive marker grants
(4 from the earlier exclusive branch, 48 from the later branch) all went
to Aircraft. This does not establish a shield, damage-type or stacking rule.

For an already-opened matching original ordinary v8 PvP lineup and exact
carry, the Alpha core consumes the original random recipient draw as before,
but skips an extra-marker write to a confirmed original Tank or Missile
hero. It does not choose a replacement recipient. Legacy V4, unknown report
contexts, unmatched lineups, primary mitigation, shield grant/amount, marker
duration, damage formula and Fit stay unchanged. No source report is fetched
for this rule.

In the 64-seed saved Tank/Air diagnostic with only the left side in scope,
the candidate and stock both yielded 10/54/0 wins/losses/draws and 42/64 Kim
first knockouts. The candidate corrects recipient scope, not the general
frontline survival or typed mitigation problem.

Run `node --test tests/sim41-lucius-aircraft-opened.node.mjs` to check the
public sync/async path, exact provenance, V4/unknown-scope parity and
localized progress copy.
