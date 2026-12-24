# Unique weapon strengthen badge icons

This directory holds the three badge bitmaps shown under a hero's unique
weapon card: `slot_1.webp` = attack, `slot_2.webp` = HP, `slot_3.webp` =
defense. Each is the **complete in-game badge** — the blue pointy-top
hexagonal plate (with its light rim and dark outline) and the white glyph
inside — on a transparent background. The page renders the image as the badge
and draws its CSS hexagon plate only as a fallback for a slot whose icon is
not registered.

## Source and provenance

The three captures were supplied by the project owner on 2026-12-24 as
screenshots of their own game client (three 134x118 RGBA PNGs, in the order
attack, HP, defense). The original PNGs are not committed to this repository,
and no licence claim is made for these captures: the game UI and its artwork
belong to their respective owners. Only the processed 64x64 WebP copies in
this directory are shipped in warlog.

The captures were 2x pixel-doubled and showed the badge on a light pink
background with a dark unrelated UI element intruding at the bottom edge,
covering the bottom tip of the hexagon. Processing:

- the hexagon outline was fitted from the capture's blue/rim edge and
  everything outside it was discarded; plate and glyph pixels inside were
  kept as captured (no recolouring, redrawing or clean-up of the glyph);
- the badge's bottom wedge, hidden under the intruding element below the last
  fully clean doubled row (`y = 108`–`109` of the 134x118 capture; the grey
  intrusion tint already shows at source rows 110–111), was reconstructed by
  vertically mirroring the badge's own upper plate wedge onto it;
- the outer edge is an anti-aliased hexagon mask sampled only from inside the
  plate/rim, so no pink background pixels bleed into the transparent edge;
- the result was downscaled (never upscaled) into a 64x64 RGBA canvas: the
  hexagon fills the height and keeps its true proportions (60x64 for
  `slot_1`/`slot_2` and 62x64 for `slot_3`, with transparent margins at the
  left and right), so it is not stretched to a square.

## Naming and size convention

- File: `assets/weapon-buffs/<name>.webp`, 64x64 RGBA WebP on a transparent
  background, one full badge per strengthen slot.
- Content: the complete badge (blue hexagonal plate and white glyph),
  matching the in-game screenshot. The CSS plate in `src/page.html` is only
  the fallback when a slot has no registered icon.
- Encoding matches the other icon assets (the prepared input PNG is already
  64x64):

      cwebp -quiet -resize 64 64 -q 82 in.png -o assets/weapon-buffs/<name>.webp

| file | slot | dimensions | bytes | sha256 |
| --- | --- | --- | --- | --- |
| `slot_1.webp` | 1 attack | 64x64 | 1438 | `64f39412ae4bf0777fe81cc8f80b86f18365da996d2a5603bb8a9ad0ab57ff37` |
| `slot_2.webp` | 2 HP | 64x64 | 1458 | `c1f2b6b35951a16195a5de6a1c45a7c9c7e22dc328c5aa1b9b540762556b2b66` |
| `slot_3.webp` | 3 defense | 64x64 | 1396 | `17c368c5108efe24ede02be582dcc123e4ac9ebfa66d0c56df0430d0c8b5e084` |

## Wiring a bitmap

1. Drop the file in this directory.
2. Add its name to `tools/dict/weapon-buffs-map.json`, e.g.
   `{"1": "slot_1", "2": "slot_2", "3": "slot_3"}`.
3. Run `python3 tools/dict/build_weapon_buffs.py` to regenerate
   `src/dict/weaponbuffs.js`.

Slots without a mapped icon still render the strengthen number over the
CSS-drawn empty blue hexagon and no `<img>`.
