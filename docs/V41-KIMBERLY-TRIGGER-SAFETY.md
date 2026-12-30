# Kimberly exclusive-weapon trigger safety · Alpha
With an already available original ordinary PvP v8 report, V4.1 checks the exact
Kimberly EW30 carry and removes only the unsupported payload-free `5009600`
periodic timer. V4 and unverified inputs remain unchanged. The actual trigger,
self effect, barrage recipients and late hit ordering are still unmodeled. This
is a scheduler correction, not evidence of improved win-rate prediction.

## 2026-12-30 note: base tactic table projection

The new base tactic projection (`src/sim41-kimberly-base-barrage-low-star.js`)
is unrelated to this inert-trigger guard and does not change it. The `500960`
inert timer suppression and the `500970` static marker scope are untouched: the
base rows declare no `dp`/`bf`, so no marker, buff, child or timer is projected.
