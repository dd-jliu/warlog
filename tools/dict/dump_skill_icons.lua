-- Dump the hero skill icon mapping from the game's decompiled Lua table.
--
-- The table stores each skill's icon as an index into the table's own vExt
-- pool, and the pool entry is the sprite path. The JSON dump used by
-- build_skills.py loses the pool, so the mapping has to come from the Lua file.
--
-- Usage: lua tools/dict/dump_skill_icons.lua <lw_hero_skill.lua> <out.json>
local src, out = arg[1], arg[2]
local t = dofile(src)
local seen, ids = {}, {}
for id, row in pairs(t.data) do
  local icon = row[6]
  if type(icon) == 'number' then
    local path = t.vExt and t.vExt[icon] or nil
    if type(path) == 'string' and not seen[icon] then
      seen[icon] = true
      ids[#ids + 1] = string.format('%d\t%s', icon, path)
    end
  end
end
table.sort(ids)
local f = assert(io.open(out, 'w'))
f:write('{\n')
for i, line in ipairs(ids) do
  local icon, path = line:match('^(%d+)\t(.*)$')
  path = path:match('([^/]+)%.png$') or path
  f:write(string.format('  "%s": "%s"%s\n', icon, path, i < #ids and ',' or ''))
end
f:write('}\n')
f:close()
print('wrote ' .. out .. ' (' .. #ids .. ' icon ids)')
