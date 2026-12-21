# Original opening tactic-speed evidence

The opt-in ordinary-v8 parser distinguishes opening tactic speed `75750`
from attack speed `75650`. Each receipt uses the original effect ID
and finite fixed32 value. Missing rows, omitted values, wrong wire types,
duplicate values or rows, and ambiguous effect IDs remain distinguishable;
none implies +10%. An explicit typed zero is preserved as zero.

Receipts are bound to the exact in-memory report, report ID, side, original
slot, and hero. They are not written into the normalized report, saved
players, or restored lineups. The presence of either receipt does not prove
that all opening effects are present. This measurement is independent of
skill identity, duration, resets, or the actual interval between casts.

This change does not add a browser consumer or a cadence rule. A
report-backed estimate still needs a verified actor/carry and legal
weapon stage, actual ordered repetitions of that exact skill, and a
control for mid-fight cooldown changes and resets.
