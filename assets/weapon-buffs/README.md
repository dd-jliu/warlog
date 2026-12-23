# Unique weapon strengthen badge icons

This directory holds the three small badge icons shown under a hero's unique
weapon card: slot 1 = attack, slot 2 = HP, slot 3 = defense. They are **not
present yet** — the three bitmaps could not be sourced from the
reverse-engineering asset pack, so this commit ships no image files and the
map stays empty.

## Naming and size convention

- File: `assets/weapon-buffs/<name>.webp`, 64x64 RGBA WebP on a transparent
  background, one icon per strengthen slot.
- Content: the white glyph that sits inside the hexagonal blue plate (the
  plate itself is drawn by the page CSS in `src/page.html`), matching the
  in-game screenshot where the hexagon is blue and the glyph is white.
- Encoding matches the other icon assets:

      cwebp -quiet -resize 64 64 -q 82 in.png -o assets/weapon-buffs/<name>.webp

## Wiring a bitmap

1. Drop the file in this directory.
2. Add its name to `tools/dict/weapon-buffs-map.json`, e.g.
   `{"1": "slot_1", "2": "slot_2", "3": "slot_3"}`.
3. Run `python3 tools/dict/build_weapon_buffs.py` to regenerate
   `src/dict/weaponbuffs.js`.

Slots without a mapped icon still render the strengthen number, with an empty
blue hexagon and no `<img>`; that state is a scaffold, not shippable, because
the glyph is what tells the three boosts apart in the game UI.
