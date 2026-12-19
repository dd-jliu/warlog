# Adam 502272: detached own-roster recipient control

**Decision:** keep the existing selected-engine behavior. The detached control removes incidental opponent-width aliasing in the **modeled regular-recipient projection** of gold Adam `502255/5022550 → 502272`. It does not decide which game supports receive that marker. Baseline `767428a`; no raw reports, runtime changes or Fit.

## What is actually wrong

The native buff sampler walks array ordinals ending at the larger of the two regular-roster lengths. On a shorter allied lineup, appended support entries can then occupy indices with weights learned for ordinary slots 1–5. The same starting heroes, Gorilla and drone receive no support writes facing two originals but can receive two facing five. The physical support slots are still 6 and 7. A longer opponent is not evidence that an own-side unit became a valid recipient.

The existing `502272` model has five positive **regular-slot** weights, limited to five draws. Every living original with a positive weight already gets a draw even when support aliases are present. The [exact rank audit](V41-ADAM-EW-RECIPIENT-RANKS.md) documents the separate max-star source branch, nominal width six, and unresolved support eligibility. That width is not an authoritative list of eligible roles.

## The comparator and invariant

The probe starts from the public V4.1 engine selection and modifies a temporary in-memory copy of only the exact allied branch's enumeration. It retains the native sampler, weights, owner, marker value and expiry. The explicit `regular-only` arm enumerates only the caster side's attested original slots; the native live-HP filter still applies at the application point. A dead original keeps its slot rather than compacting the formation. Nonregular recipients remain **unmodeled / eligibility unknown** in this comparator. The default observer and disabled V4/V4.1 paths retain native behavior.

Conditional on the exact carry, marker and original state, two fixtures that differ only in opposing roster width must have the same eligible regular member set and draw count for this branch. Their draw order and exit seed must also match if their **entry** RNG state is equal. This does not claim whole-fight seed parity after a short-roster alias has been removed. The shadow consumes fewer draws in changed fixtures; the unchanged earlier Spike Armor branch can already consume a different draw count. No compensating draws or new support weights were added.

Scope is deliberately narrow: synthetic mode 8, original typed slots and unique IDs on the caster's side, exact reported effect and five-star carry, EW10–30 and the currently observed skill-level stratum, no competing Counter Defense carry, validated compiled five-regular-slot marker and stable support identities. Even with typed supports their eligibility remains unknown. Mismatched or unknown inputs revert to the unmodified path. No assumption is made about `502225` Spike Armor, the type-8 Counter Defense state, repair of another skill, or HP/damage compensation.

## What passed

- **720 paired one-release schedules:** both sides, own and opposing original-roster sizes 1–5, four support combinations and living/dead original controls. Stock had accidental support writes in 192 cases (228 writes). The regular-only arm kept exactly the living original set, without copying support into that set. Equal entering RNG gave equal draws across opposing widths.
- **16 paired 5v5 combat controls:** exact output, trace and branch RNG parity against the public V4.1 engine, including Gorilla/drone and a dead original. V4, disabled buffs, unknown provenance, contradictory carry, other ranks and no-op/default controls passed.
- Tests use authored fixtures, not a reconstruction of actual short-roster combat or a measured chance of a real support grant. The application does not import the probe.

```sh
node --test tests/v41-adam-team-recipient-shadow.node.mjs \
  tests/v41-adam-ew-recipient-ranks.node.mjs tests/sim41-adam-scope.node.mjs \
  tests/sim41-adam-team-defense-window.node.mjs
```

## Smallest validation gate

For any support behavior, first obtain an authorized ordinary-PvP exact `50022/502255/5022550` release with an intact original adjacent-time roster snapshot, separately typed support address, and ordered same-action P1 declaration and P3 `502272` application to the same original instance. Include a positive ordinary-recipient control. A positive Gorilla receipt establishes Gorilla eligibility only for that context, not drone eligibility. A missing P3 without an independently complete eligible set and application ledger is not a negative result. Do not select support from the opponent's width or relabel an ordinal. Any eventual eligibility expansion or short-roster rollout requires that separately verified scope; neither follows from these synthetic checks.
