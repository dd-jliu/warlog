local path, out = arg[1], arg[2]
local chunk = assert(loadfile(path))
local T = chunk()

local function esc(s)
  s = s:gsub('\\', '\\\\'):gsub('"', '\\"'):gsub('\n', '\\n'):gsub('\r', '\\r'):gsub('\t', '\\t')
  return s
end

-- Rows are positional arrays keyed 1..n, possibly with holes.
local function positional_size(t)
  local n = 0
  for k in pairs(t) do
    if math.type(k) ~= 'integer' or k < 1 then return nil end
    if k > n then n = k end
  end
  return n
end

local function enc(v, as_object)
  local ty = type(v)
  if ty == 'number' then
    if v ~= v or v == math.huge or v == -math.huge then return 'null' end
    if math.type(v) == 'integer' then return string.format('%d', v) end
    return string.format('%.17g', v)
  elseif ty == 'string' then
    return '"' .. esc(v) .. '"'
  elseif ty == 'boolean' then
    return v and 'true' or 'false'
  elseif ty == 'nil' then
    return 'null'
  elseif ty == 'table' then
    if not as_object then
      local n = positional_size(v)
      if n then
        local parts = {}
        for i = 1, n do parts[i] = enc(v[i]) end
        return '[' .. table.concat(parts, ',') .. ']'
      end
    end
    local parts = {}
    for k, val in pairs(v) do
      parts[#parts + 1] = '"' .. esc(tostring(k)) .. '":' .. enc(val)
    end
    return '{' .. table.concat(parts, ',') .. '}'
  end
  return 'null'
end

local parts = {}
for k, v in pairs(T) do
  -- data is always id -> row, so ids survive even when they start at 1
  parts[#parts + 1] = '"' .. esc(tostring(k)) .. '":' .. enc(v, k == 'data')
end

local f = assert(io.open(out, 'w'))
f:write('{' .. table.concat(parts, ',') .. '}')
f:close()
print('wrote ' .. out)
