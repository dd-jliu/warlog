#!/usr/bin/env python3
"""Rewrite a game table entry so a stock Lua 5.3 can load it.

The game writes format byte 1 and only four size bytes (int, Instruction,
lua_Integer, lua_Number); stock Lua 5.3 expects format 0 and five
(int, size_t, Instruction, lua_Integer, lua_Number).

Usage: python3 patch_header.py <in> <out>
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
b = bytearray(open(src, 'rb').read())
assert b[:4] == b'\x1bLua' and b[4] == 0x53, 'not a Lua 5.3 chunk'
b[5] = 0x00
sizes = bytes([4, 8, 4, 8, 8])
open(dst, 'wb').write(bytes(b[:12]) + sizes + bytes(b[16:]))
