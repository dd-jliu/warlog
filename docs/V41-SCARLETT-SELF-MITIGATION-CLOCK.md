# V4.1 Alpha: Scarlett self-mitigation clock, exposed ordinary-PvP evidence

**Queue:** `50026/502610`, exact five-star `50026 / 502615 / 5026150 → own 502615` (Flame Barrier). This checks the caster's positive `76050` status marker only, not the `502600` shield or the allied `502635` marker.

The pinned, already exposed v8 archive contains 67 entries. The checker verifies the manifest and each report hash, then scores only explicit ordinary PvP mode 8. Of 15 such reports, one contains an eligible exact Scarlett carry. It contributes four unique ordered P1/P3 self grants in one known lineup group. No other mode contributes to the denominator. The checker projects identity and carry fields needed for the join, the exact marker add, and the two clocks; it does not decode outcome, settlement, HP, or damage fields. The [anonymous aggregate](V41-SCARLETT-SELF-MITIGATION-RECEIPT.json) records no report or player IDs.

| P1 issue (ms) | P3 application `T` (ms) | Raw end `E` (ms) | `E−T` (ms) |
| ---: | ---: | ---: | ---: |
| 9090 | 9090 | 18090 | 9000 |
| 18180 | 18180 | 27180 | 9000 |
| 27270 | 27270 | 36270 | 9000 |
| 36360 | 36360 | 45360 | 9000 |

**The four observed fields are absolute ends, and the marker's nominal interval is 9,000 ms in this lineage.** None of the four fields is the relative value 9,000, and none gives a 27,180 ms interval after application. One raw field is numerically 27,180: it is `18180 + 9000`. This directly supports the marker's own 1.0.328 `buff_time=[9000,0]` independently of the shield. The generator stored a median raw field in `durationMs`; adding that absolute-style field again at application can explain the inflated fitted value. After the fitted-clock correction of 2026-12-31 the generator treats it as an expiry, and the fitted `durationMs` is the nominal 9000. The four audited grants do not reconstruct the full fitting pool.

**Report-verified promotion remains blocked.** A separate [source-table Alpha estimate](V41-SCARLETT-TOP-SELF-WINDOW.md) handles the exact rank-26, level-30, EW0 self grant without claiming report verification. Four repeats from one exposed lineup group are not independent PvP confirmation. The evidence supports the nominal end encoding, not actual hit ordering exactly at expiry, early cleanup, a new targeting rule, or whole-battle improvement. Do not promote this estimate to report-verified until the same exact ordered self grant checks out in an independent ordinary PvP lineup. An unrefreshed hit straddling its end would separately check actual use. The historical evidence check itself does not change an engine.

Use the checker only against the already approved local archive:

```bash
node --test tests/audit-v41-scarlett-self-mitigation-clock.node.mjs
node scripts/audit-v41-scarlett-self-mitigation-clock.mjs APPROVED_OLD_MANIFEST.json \
  6fb09a545f191505f2a57b04d971085fb4ba77ecb182a36e9d833ad0e972109b
```

Synthetic controls refuse wrong modes, ambiguous repeated actions, unmatched slots, replaced actors, sibling markers, and removals. A late field of 9,000 is deliberately retained rather than ruled out in advance by an `E>T` filter.

## 2026-12-30 update (WL-LOWSTAR-BATCH-A-20261230)

This evidence note is unchanged: it still documents the exposed five-star
`502615` self grants. The lower-star self branch `502610`–`502614` is now a
table-only V4.1 projection (see
[FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-A.md](FINDINGS-FIXED-FORMULA-LOW-STAR-BATCH-A.md));
it reads no opened report, so this audit neither gates nor verifies it.
