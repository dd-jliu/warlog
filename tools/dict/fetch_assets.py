#!/usr/bin/env python3
"""Fetch hero portraits and gorilla skill icons from the reverse-engineering asset pack.

The pack is a GitHub release asset of Ogxcoders/last-war-survival-game-RE. Only the
central directory and the wanted members are read, so the 498 MB zip is never
downloaded in full.

Usage:
  python3 tools/dict/fetch_assets.py --out /tmp/portraits          # download PNGs
  python3 tools/dict/fetch_assets.py --list                         # only report coverage

Convert the PNGs afterwards, for example:
  cwebp -quiet -resize 64 64 -q 82 in.png -o assets/portraits/in.webp
"""
import argparse
import json
import os
import struct
import urllib.request
import zlib

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RELEASE = 'https://api.github.com/repos/Ogxcoders/last-war-survival-game-RE/releases/tags/assets-1.0.328'
UA = {'User-Agent': 'Mozilla/5.0'}
GORILLA_SKILL_ICONS = ['ljq_zhuzai_jineng_xingxing_%02d' % i for i in range(1, 6)]
# The six level skins of the drone, display_drone_icon of lw_uav_level_preview.json.
DRONE_ICONS = ['FX_wurenji_pifu%02d' % i for i in range(1, 7)]


def hero_icon_names():
    src = open(os.path.join(ROOT, 'src', 'dict', 'heroes.js'), encoding='utf-8').read()
    heroes = json.loads(src[src.index('{'): src.rindex('}') + 1])
    return sorted({v['icon'] for v in heroes.values() if isinstance(v.get('icon'), str)})


def pack_url():
    with urllib.request.urlopen(urllib.request.Request(RELEASE, headers=UA), timeout=60) as r:
        release = json.load(r)
    return [a['browser_download_url'] for a in release['assets'] if 'UI_Icons' in a['name']][0]


def read_index(url):
    def fetch(start, end):
        req = urllib.request.Request(url, headers={**UA, 'Range': 'bytes=%d-%d' % (start, end)})
        with urllib.request.urlopen(req, timeout=180) as r:
            return r.read()

    with urllib.request.urlopen(urllib.request.Request(url, headers={**UA, 'Range': 'bytes=0-0'}), timeout=120) as r:
        total = int(r.headers['Content-Range'].split('/')[-1])
    tail = fetch(total - 65536, total - 1)
    eocd = tail.rfind(b'PK')
    _, cdsize, cdoff = struct.unpack_from('<HII', tail, eocd + 10)
    cd = fetch(cdoff, cdoff + cdsize - 1)
    entries, p = {}, 0
    while p + 46 <= len(cd) and cd[p:p + 4] == b'PK':
        (_, _, _, _, method, _, _, _, csize, _, nlen, elen, clen, _, _, _, loff) = struct.unpack_from(
            '<IHHHHHHIIIHHHHHII', cd, p)
        name = cd[p + 46:p + 46 + nlen].decode('utf-8', 'replace')
        entries[name] = (method, csize, loff)
        p += 46 + nlen + elen + clen
    return entries, fetch


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='/tmp/portraits')
    ap.add_argument('--list', action='store_true', help='report coverage without downloading')
    args = ap.parse_args()

    url = pack_url()
    entries, fetch = read_index(url)
    bases, lower = {}, {}
    for path in entries:
        base = path.rsplit('/', 1)[-1]
        bases.setdefault(base, path)
        lower.setdefault(base.lower(), path)

    def resolve(name):
        for cand in (name + '.png', name.rsplit('/', 1)[-1] + '.png'):
            if cand in bases:
                return bases[cand]
            if cand.lower() in lower:
                return lower[cand.lower()]
        return None

    names = hero_icon_names() + GORILLA_SKILL_ICONS + DRONE_ICONS
    missing, saved, total = [], 0, 0
    os.makedirs(args.out, exist_ok=True)
    for name in names:
        path = resolve(name)
        if path is None:
            missing.append(name)
            continue
        if args.list:
            saved += 1
            continue
        method, csize, loff = entries[path]
        blob = fetch(loff, loff + 30 + 256 + csize)
        nlen, elen = struct.unpack_from('<HH', blob, 26)
        start = 30 + nlen + elen
        raw = blob[start:start + csize]
        data = zlib.decompress(raw, -15) if method == 8 else raw
        open(os.path.join(args.out, name.replace('/', '__') + '.png'), 'wb').write(data)
        saved += 1
        total += len(data)

    print('%d of %d assets resolved' % (saved, len(names)))
    if not args.list:
        print('saved %d files, %.1f KB to %s' % (saved, total / 1024, args.out))
    if missing:
        print('missing (%d):' % len(missing))
        for name in missing:
            print('   ', name)


if __name__ == '__main__':
    main()
