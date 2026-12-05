-- A16 build: Mr. Canales's full sheet, with his computer keyboard, from the SpriteCook animations
-- (art/spritecook/a16/), to player-100's contract plus an 8-frame front_ready and an 8-frame trophy (A19's recipe).
-- Writes art/character/canales.aseprite (replacing A15's two-frame concept); export with art/tools/a16-export.sh,
-- previews with art/tools/a16-preview.lua.
-- Run: Aseprite -b --script "C:/Hogg Squash/hogg-squash/art/tools/a16-build.lua"
--
-- As a18-build.lua: every file is read at its own scale (100 px head to soles for its source pose, frame 1). He wears
-- the standard kit (the kit reds, so the standard P2 / CPU swap and no `kit` entry). In each frame:
-- - the keyboard is found from its keys (light greys with dark greys round them, packed together) and redrawn by
--   hand as A15 drew it: an outline edge, a black kit frame, grey 3 keys on black kit light every other pixel (none of
--   them in the swap, so it's the same in both kits). Its centre is the `racket <tag>` point;
-- - CODING is cleared and stamped afresh in black kit 3 x 5 capitals at the shirt's anchor (the collar), as A15
--   placed it on the concept; the dive keeps the generator's;
-- - from the back, his ears (the animator draws them in the hair's dark brown) become skin;
-- - in the trophy frames, the trophy's reds go onto Mr. Sells's shirt entries, which aren't in the standard swap, so
--   the trophy stays red in both kits as everyone else's does.

local L = dofile("C:/Hogg Squash/hogg-squash/art/tools/pixel-lib.lua")
local R = L.ROOT
local pal = L.loadPalette(R .. "art/palette/hogg-squash.gpl")
local I = function(n) return L.paletteIndex(pal, n) end
local O = I("outline")

local HEIGHT = 95   -- the owner: a little shorter than the others' 100 (the sheet keeps its canales-100 name)
local SLIM = 0.85  -- width squeeze (the owner: a little skinnier); height stays HEIGHT
local FRAME, PIVOT_X, PIVOT_Y = 150, 73, 148

-- as a15-build.lua: neutrals, the kit reds, skin 2 to 6 and hair
local ALLOW = {}
for _, n in ipairs({ "outline", "black kit", "black kit light", "grey 1", "grey 2", "grey 3", "side wall",
  "white kit shade", "front wall", "white", "red 1 (deepest)", "red 2", "tin", "Hogg red (court lines)", "kit red",
  "red highlight", "skin 2", "skin 3", "skin 4", "skin 5", "skin 6 (highlight)",
  "hair dark", "hair" }) do ALLOW[I(n)] = true end
local SKIN = {}
for _, n in ipairs({ "skin 2", "skin 3", "skin 4", "skin 5", "skin 6 (highlight)" }) do SKIN[I(n)] = true end
local HAIR = { [I("hair dark")] = true, [I("hair")] = true }
local REDS = {}
for _, n in ipairs({ "red 1 (deepest)", "red 2", "tin", "Hogg red (court lines)", "kit red", "red highlight" }) do
  REDS[I(n)] = true end
local KITRED, BLACK = I("kit red"), I("black kit")
-- the shirt's own reds: the animator draws his ears and the collar's shadow in the darkest reds, so those don't count
-- when finding the shirt (else the anchor climbs up his neck)
local BRIGHT = { [I("Hogg red (court lines)")] = true, [I("kit red")] = true, [I("red highlight")] = true }
local EARS = { [I("hair dark")] = true, [I("hair")] = true, [I("red 1 (deepest)")] = true, [I("red 2")] = true }
-- the trophy's reds, onto Mr. Sells's shirt entries (not in the standard swap)
local TROPHY_RED = {
  [I("red 1 (deepest)")] = I("shirt red shade (A13)"), [I("red 2")] = I("shirt red shade (A13)"),
  [I("tin")] = I("shirt red shade (A13)"), [I("Hogg red (court lines)")] = I("shirt red (A13)"),
  [I("kit red")] = I("shirt red (A13)"), [I("red highlight")] = I("shirt red light (A13)"),
}

---------------------------------------------------------------- the keyboard
local function neutral(p) return math.max(p[1], p[2], p[3]) - math.min(p[1], p[2], p[3]) <= 14 end
local function lum(p) return math.max(p[1], p[2], p[3]) end
local function light(p) return p[4] >= 128 and neutral(p) and lum(p) >= 140 and lum(p) <= 228 end
local function dark(p) return p[4] >= 128 and neutral(p) and lum(p) <= 75 end

-- A shoe, not the keyboard: its box (grown by 3 px) holds 12 or more of the shoes' and socks' whites; the keyboard
-- has none near it. Used in the dive, where the feet move all over the cell.
local function shoeish(src, x0, y0, x1, y1)
  local n = 0
  for y = math.max(0, y0 - 3), math.min(src.h - 1, y1 + 3) do
    for x = math.max(0, x0 - 3), math.min(src.w - 1, x1 + 3) do
      local p = src.px[y][x]
      if p[4] >= 128 and neutral(p) and lum(p) >= 238 then n = n + 1 end
    end
  end
  return n >= 12
end

-- The keyboard's box in source pixels: key pixels (light grey with 3 or more dark greys in the 5 x 5 round them),
-- where 4 or more of them are within 3 px; the 8-connected patch of those with the most keys, not down by the shoes
-- and socks (a standing frame's lowest 60 source rows; in the dive, a patch by the shoes' white, since his
-- feet move about), grown by 4 px for the frame. nil if it has fewer than 6 keys.
local function keyboardBox(src, isDive)
  local key = {}
  for y = 0, src.h - 1 do
    key[y] = {}
    for x = 0, src.w - 1 do
      local p = src.px[y][x]
      local k = false
      if light(p) then
        local n = 0
        for dy = -2, 2 do for dx = -2, 2 do
          local yy, xx = y + dy, x + dx
          if yy >= 0 and xx >= 0 and yy < src.h and xx < src.w and dark(src.px[yy][xx]) then n = n + 1 end
        end end
        k = n >= 3
      end
      key[y][x] = k
    end
  end
  local soles = -1
  for y = 0, src.h - 1 do for x = 0, src.w - 1 do if src.px[y][x][4] >= 128 then soles = y end end end
  local dense = {}
  for y = 0, src.h - 1 do
    dense[y] = {}
    for x = 0, src.w - 1 do
      local n = 0
      if key[y][x] then
        for dy = -3, 3 do for dx = -3, 3 do
          local yy, xx = y + dy, x + dx
          if yy >= 0 and xx >= 0 and yy < src.h and xx < src.w and key[yy][xx] then n = n + 1 end
        end end
      end
      dense[y][x] = n >= 4
    end
  end
  local seen, best = {}, nil
  for y = 0, src.h - 1 do seen[y] = {} end
  for y = 0, src.h - 1 do for x = 0, src.w - 1 do
    if dense[y][x] and not seen[y][x] then
      local n, x0, y0, x1, y1, sy, stack = 0, x, y, x, y, 0, { { x, y } }
      seen[y][x] = true
      while #stack > 0 do
        local p = table.remove(stack)
        n = n + 1; sy = sy + p[2]
        x0 = math.min(x0, p[1]); x1 = math.max(x1, p[1]); y0 = math.min(y0, p[2]); y1 = math.max(y1, p[2])
        for dy = -2, 2 do for dx = -2, 2 do
          local nx, ny = p[1] + dx, p[2] + dy
          if nx >= 0 and ny >= 0 and nx < src.w and ny < src.h and not seen[ny][nx] and dense[ny][nx] then
            seen[ny][nx] = true
            stack[#stack + 1] = { nx, ny }
          end
        end end
      end
      local low
      if isDive then low = shoeish(src, x0, y0, x1, y1) else low = sy / n > soles - 60 end
      if not low and (not best or n > best.n) then best = { n = n, b = { x0 - 4, y0 - 4, x1 + 4, y1 + 4 } } end
    end
  end end
  if best and best.n >= 6 then return best.b, best.n end
  -- Fallback, for a keyboard seen edge-on or smeared by a fast swing (few keys show): the 8-connected patch of greys
  -- (neutral, not the outline's near-black, not the shoes' white) with the most light greys (3 or more), away from
  -- the shoes and socks as above. The shorts' blacks have hardly any light grey, so they lose.
  local g = function(x, y)
    local p = src.px[y][x]
    return p[4] >= 128 and neutral(p) and lum(p) >= 20 and lum(p) <= 230
  end
  seen = {}
  for y = 0, src.h - 1 do seen[y] = {} end
  best = nil
  for y = 0, src.h - 1 do for x = 0, src.w - 1 do
    if g(x, y) and not seen[y][x] then
      local n, nl, x0, y0, x1, y1, sy, stack = 0, 0, x, y, x, y, 0, { { x, y } }
      seen[y][x] = true
      while #stack > 0 do
        local p = table.remove(stack)
        n = n + 1; sy = sy + p[2]
        if lum(src.px[p[2]][p[1]]) >= 100 then nl = nl + 1 end
        x0 = math.min(x0, p[1]); x1 = math.max(x1, p[1]); y0 = math.min(y0, p[2]); y1 = math.max(y1, p[2])
        for dy = -1, 1 do for dx = -1, 1 do
          local nx, ny = p[1] + dx, p[2] + dy
          if nx >= 0 and ny >= 0 and nx < src.w and ny < src.h and not seen[ny][nx] and g(nx, ny) then
            seen[ny][nx] = true
            stack[#stack + 1] = { nx, ny }
          end
        end end
      end
      local low
      if isDive then low = shoeish(src, x0, y0, x1, y1) else low = sy / n > soles - 60 end
      if not low and n >= 15 and nl >= 3 and (not best or nl > best.n) then
        best = { n = nl, b = { x0 - 2, y0 - 2, x1 + 2, y1 + 2 } }
      end
    end
  end end
  if not best then return nil end
  return best.b, best.n
end

-- Redraw the keyboard inside its box (in frame pixels): every opaque neutral pixel there (the generator's keyboard,
-- not his skin, hair or shirt) is keyboard; its edge outline, then a black kit frame, then grey 3 keys on black kit
-- light every other pixel each way. Returns its centre and a mask (2 px round it) that prints never paint over.
local function keyboard(q, scaled, box)
  local mask = {}
  local function m(x, y) return mask[y * 1000 + x] end
  local n, sx, sy = 0, 0, 0
  for y = math.max(0, box[2]), math.min(q.h - 1, box[4]) do
    for x = math.max(0, box[1]), math.min(q.w - 1, box[3]) do
      local c, p = q.px[y][x], scaled.px[y][x]
      if c ~= 0 and not SKIN[c] and p[4] > 0 and neutral(p) and lum(p) < 235 then
        mask[y * 1000 + x] = true
        n = n + 1; sx = sx + x; sy = sy + y
      end
    end
  end
  if n < 6 then return nil end
  local function depth(x, y)
    for d = 1, 2 do
      for dy = -d, d do for dx = -d, d do
        if math.abs(dx) + math.abs(dy) <= d and not m(x + dx, y + dy) then return d - 1 end
      end end
    end
    return 2
  end
  local paint = {}
  for k in pairs(mask) do
    local x, y = k % 1000, k // 1000
    local d = depth(x, y)
    local c
    if d == 0 then c = O
    elseif d == 1 then c = BLACK
    elseif x % 2 == 0 and y % 2 == 0 then c = I("grey 3")
    else c = I("black kit light") end
    paint[#paint + 1] = { x, y, c }
  end
  for _, p in ipairs(paint) do q.px[p[2]][p[1]] = p[3] end
  local guard = {}
  for k in pairs(mask) do
    local x, y = k % 1000, k // 1000
    for dy = -2, 2 do for dx = -2, 2 do guard[(y + dy) * 1000 + x + dx] = true end end
  end
  return { x = sx / n, y = sy / n, n = n, mask = guard }
end

---------------------------------------------------------------- the tags
-- `f` lists source frames (1-based) of the tag's file. Which frames, and why: art/spritecook-manifest.md, A16.
local SWINGMS = { 40, 40, 42, 39, 38, 38, 38, 39 }
local TAGS = {
  { name = "ready", file = "ready", f = { 1, 2, 3, 4, 5, 6, 7, 8 }, ms = { 125 } },
  { name = "run_side", file = "run_side", f = { 2, 3, 4, 5, 6, 7, 8 }, ms = { 75 }, runs = true },
  { name = "run_up", file = "run_up", f = { 2, 3, 4, 5, 6, 7, 8 }, ms = { 75 }, runs = true },
  { name = "run_down", file = "run_down", f = { 2, 3, 4, 5, 6, 7, 8 }, ms = { 75 }, runs = true },
  -- contact: the keyboard out on his right at shoulder height after the swing over (serve.png 8)
  { name = "serve", file = "serve", f = { 3, 5, 6, 8, 12, 1 }, ms = { 40, 40, 42, 64, 64, 64 }, contact = 4, once = true },
  -- contact: the keyboard out on his right at shoulder height, arm extended (forehand.png 7)
  { name = "forehand", file = "forehand", f = { 3, 4, 5, 7, 8, 9, 12, 1 }, ms = SWINGMS, contact = 4, once = true },
  -- contact: the keyboard on his left at shoulder height (backhand.png 7)
  { name = "backhand", file = "backhand", f = { 4, 5, 6, 7, 9, 10, 11, 12 }, ms = SWINGMS, contact = 4, once = true },
  -- contact: the keyboard up above his head (overhead.png 4)
  { name = "overhead", file = "overhead", f = { 1, 2, 3, 4, 5, 6, 8, 12 }, ms = SWINGMS, contact = 4, once = true },
  -- contact: on the floor, the keyboard at the end of his right arm (dive.png 8, the re-run); lying 9, 10 three times
  -- (7 hides the keyboard), then up through 11, 13, 15, 16
  { name = "dive", file = "dive", f = { 3, 4, 6, 8, 9, 10, 9, 10, 9, 10, 11, 13, 15, 16 },
    ms = { 40, 40, 42, 100, 230, 230, 230, 230, 230, 231, 100, 100, 100, 100 }, contact = 4, once = true, dive = true },
  { name = "front_ready", file = "front_ready", f = { 1, 2, 3, 4, 5, 6, 7, 8 }, ms = { 125 }, view = "front" },
  -- A19's recipe: holding A12's trophy up, from the front. The trophy and hands of frame TROPHY_KEY are stamped into
  -- every frame (the generator draws a second, floating cup in frames 3-7).
  { name = "trophy", file = "trophy", f = { 1, 2, 3, 4, 5, 6, 7, 8 }, ms = { 125 }, view = "front", trophy = true },
}
local TROPHY_KEY = 1
local GOLD = {}
for k, v in pairs(ALLOW) do GOLD[k] = v end
for _, n in ipairs({ "flash", "flash shade", "hair blond (S15)", "hair blond dark (S15)", "hair auburn dark (S15)" }) do
  GOLD[I(n)] = true
end

-- Hand fixes: tag -> tag frame (1-based) -> rectangles to erase, in frame pixels { x0, y0, x1, y1 }.
local ERASE = {}

---------------------------------------------------------------- cleaning
-- His hair's top in a trophy source frame: the first row with 3 or more hair browns (red above green above blue,
-- dark) within 10 px of the middle column, under the trophy's plinth (which is neutral black).
local function hairTop(src)
  local x0, x1 = src.w, -1
  for y = 0, src.h - 1 do for x = 0, src.w - 1 do
    if src.px[y][x][4] >= 128 then x0 = math.min(x0, x); x1 = math.max(x1, x) end
  end end
  local cx = math.floor((x0 + x1) / 2)
  for y = 0, src.h - 1 do
    local n = 0
    for x = cx - 10, cx + 10 do
      local p = src.px[y][x]
      if p and p[4] >= 128 and p[1] > p[2] and p[2] >= p[3] and p[1] - p[3] >= 10 and p[1] <= 90 then n = n + 1 end
    end
    if n >= 3 then return y end
  end
end

local FILES = {}
local function fileInfo(name)
  if FILES[name] then return FILES[name] end
  local img = Image { fromFile = R .. "art/spritecook/a16/" .. name .. ".png" }
  local info = { img = img, cell = img.height, cache = {}, trophy = name == "trophy" }
  local src = L.loadCell(img, 0, info.cell, info.cell)
  local y0, y1 = src.h, -1
  for y = 0, src.h - 1 do for x = 0, src.w - 1 do
    if src.px[y][x][4] >= 128 then y0 = math.min(y0, y); y1 = math.max(y1, y) end
  end end
  if info.trophy then y0 = hairTop(src) end   -- head to soles, not trophy to soles
  info.scale = HEIGHT / (y1 - y0 + 1)
  print(string.format("%-11s cell %d, head row %d, soles %d, scale %.3f", name, info.cell, y0, y1, info.scale))
  FILES[name] = info
  return info
end

local function cleanFrame(name, f, isDive)
  local info = fileInfo(name)
  if info.cache[f] then return table.unpack(info.cache[f]) end
  local src = L.loadCell(info.img, f - 1, info.cell, info.cell)
  local k = info.scale
  local kx = k * SLIM
  local scaled = L.areaScale(src, kx, k)
  local q
  if info.trophy then q = L.quantize(pal, scaled, 0.5, GOLD) else q = L.quantize(pal, scaled, 0.5, ALLOW) end
  local kb
  if not info.trophy then
    local b = keyboardBox(src, isDive)
    if b then
      kb = { math.floor(b[1] * kx), math.floor(b[2] * k), math.ceil(b[3] * kx), math.ceil(b[4] * k) }
    end
  end
  L.despeckle(q)
  L.smoothLone(q, { [O] = true })
  L.outline(q, O)
  L.despeckle(q)
  L.dropIslands(q, 60)         -- the squash ball the generator draws (the serve's toss)
  info.cache[f] = { q, scaled, kb }
  return q, scaled, kb
end
local function copy(q)
  local o = { w = q.w, h = q.h, px = {} }
  for y = 0, q.h - 1 do
    o.px[y] = {}
    for x = 0, q.w - 1 do o.px[y][x] = q.px[y][x] end
  end
  return o
end

local function components(q, test)
  local seen, out = {}, {}
  for y = 0, q.h - 1 do seen[y] = {} end
  for y = 0, q.h - 1 do for x = 0, q.w - 1 do
    if test(x, y) and not seen[y][x] then
      local list, stack, sx, sy = {}, { { x, y } }, 0, 0
      seen[y][x] = true
      while #stack > 0 do
        local p = table.remove(stack)
        list[#list + 1] = p
        sx = sx + p[1]; sy = sy + p[2]
        for dy = -1, 1 do for dx = -1, 1 do
          local nx, ny = p[1] + dx, p[2] + dy
          if nx >= 0 and ny >= 0 and nx < q.w and ny < q.h and not seen[ny][nx] and test(nx, ny) then
            seen[ny][nx] = true
            stack[#stack + 1] = { nx, ny }
          end
        end end
      end
      local x0, y0, x1, y1 = q.w, q.h, -1, -1
      for _, p in ipairs(list) do
        x0 = math.min(x0, p[1]); x1 = math.max(x1, p[1]); y0 = math.min(y0, p[2]); y1 = math.max(y1, p[2])
      end
      out[#out + 1] = { list = list, x = sx / #list, y = sy / #list, b = { x0, y0, x1, y1 } }
    end
  end end
  table.sort(out, function(a, b) return #a.list > #b.list end)
  return out
end

-- The shirt: the biggest patch of its bright kit reds. Its anchor (as a14-lib.lua's): the mean column of its pixels and its top
-- row within 6 px of that column, i.e. the collar. Also its box, for the shoulder fix.
local function shirtOf(q, below)
  local comps = components(q, function(x, y) return BRIGHT[q.px[y][x]] and y >= (below or 0) end)
  local c = comps[1]
  if not c or #c.list < 40 then return nil end
  local sx = 0
  for _, p in ipairs(c.list) do sx = sx + p[1] end
  local cx = math.floor(sx / #c.list + 0.5)
  local top
  for _, p in ipairs(c.list) do
    if math.abs(p[1] - cx) <= 6 and (not top or p[2] < top) then top = p[2] end
  end
  return cx, top, c.b
end

-- As a15-build.lua's shirtEdge: tan specks at the shirt's shoulders show on the white kit, so inside the shirt's box
-- a skin pixel with three or four kit-red side neighbours becomes Hogg red. Two passes.
local function shirtEdge(q, box)
  for _ = 1, 2 do
    local fix = {}
    for y = box[2], box[4] do for x = box[1], box[3] do
      if SKIN[q.px[y][x]] then
        local n = 0
        for _, d in ipairs({ { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }) do
          if REDS[L.at(q, x + d[1], y + d[2])] then n = n + 1 end
        end
        if n >= 3 then fix[#fix + 1] = { x, y } end
      end
    end end
    for _, f in ipairs(fix) do q.px[f[2]][f[1]] = I("Hogg red (court lines)") end
  end
end

-- CODING (A15): 3 x 5 capitals in black kit, the I one column, the N four wide. It is placed by the shoulder line, not
-- the collar (the animator's own lettering often sits on the collar and splits it): the first row, going down, where
-- the run of shirt pixels (kit reds, the lettering's blacks, outline) through the anchor's column is 26 px or wider.
-- On A15's concept the word's top is the row under that and it starts 9 px left of the anchor. The generator's
-- lettering (its blacks come out in the outline, black kit and the hair's browns) is cleared first, in a box from 13 px
-- left to 18 right and from 6 rows above the shoulder line (but under the collar's top) to 9 under it, to
-- plain kit red: its blacks, darks and reds that aren't on the body's edge, his skin or the keyboard (above the
-- shoulder line, not what touches his neck, so the collar's shadow stays).
local GLYPH5 = {
  C = { "PPP", "P..", "P..", "P..", "PPP" },
  O = { "PPP", "P.P", "P.P", "P.P", "PPP" },
  D = { "PP.", "P.P", "P.P", "P.P", "PP." },
  I = { "P", "P", "P", "P", "P" },
  N = { "P..P", "PP.P", "P.PP", "P.PP", "P..P" },
  G = { "PPP", "P..", "P.P", "P.P", "PPP" },
}
local CLEARABLE = {}
for k in pairs(REDS) do CLEARABLE[k] = true end
for _, n in ipairs({ "outline", "black kit", "black kit light", "grey 1", "hair dark", "hair" }) do CLEARABLE[I(n)] = true end
local LETTER = { [I("outline")] = true, [I("black kit")] = true, [I("black kit light")] = true, [I("grey 1")] = true }
local function shoulderRow(q, ax, ay)
  local function shirtish(x, y) local c = L.at(q, x, y); return REDS[c] or LETTER[c] end
  for y = ay, math.min(q.h - 1, ay + 20) do
    if shirtish(ax, y) then
      local x0, x1 = ax, ax
      while shirtish(x0 - 1, y) do x0 = x0 - 1 end
      while shirtish(x1 + 1, y) do x1 = x1 + 1 end
      if x1 - x0 + 1 >= math.floor(26 * SLIM * HEIGHT / 100) then return y end
    end
  end
  return ay + 5
end
-- The collar's top under his head, straight down the anchor's column: the first kit red (any shade) after the last
-- skin or hair pixel of his head and neck. The bright-red anchor alone can land under the animator's lettering, which
-- it draws in the dark reds and browns and which splits the shirt's bright reds.
local function collarTop(q, ax, ay)
  -- only the head and neck's own run (the animator's lettering below can come out in the hair's browns too):
  -- from the first skin or hair pixel down, ending at the first pixel that is neither (the outline excepted)
  local last
  for y = 0, ay do
    local c = L.at(q, ax, y)
    if SKIN[c] or HAIR[c] then last = y
    elseif last and c ~= O then break end
  end
  if not last then return ay end
  for y = last + 1, ay do
    if REDS[L.at(q, ax, y)] then return y end
  end
  return ay
end
local function coding(q, kb, ax, ay)
  local function guarded(x, y) return kb and kb.mask[y * 1000 + x] end
  local top = collarTop(q, ax, ay)
  local S = shoulderRow(q, ax, top)
  local fill = {}
  for y = math.max(S - 6, top + 1), S + 9 do for x = ax - 13, ax + 18 do
    local c = L.at(q, x, y)
    if CLEARABLE[c] and not guarded(x, y) then
      local edge, skin = false, false
      for _, d in ipairs({ { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }) do
        local v = L.at(q, x + d[1], y + d[2])
        if v == 0 then edge = true end
        if SKIN[v] then skin = true end
      end
      -- an arm's or the neck's outline stays, and above the shoulder line whatever touches his neck
      if not edge and not (skin and (c == O or y < S)) then fill[#fill + 1] = { x, y } end
    end
  end end
  for _, f in ipairs(fill) do q.px[f[2]][f[1]] = KITRED end
  local word, wx = "CODING", ax - 9
  for i = 1, #word do
    local g = GLYPH5[word:sub(i, i)]
    for dy, row in ipairs(g) do for dx = 1, #row do
      local x, y = wx + dx - 1, S + 1 + dy - 1
      if row:sub(dx, dx) == "P" and REDS[L.at(q, x, y)] and not guarded(x, y) then q.px[y][x] = BLACK end
    end end
    wx = wx + #g[1] + 1
  end
  return S
end

-- From the back his ears come out in the hair's dark brown or the darkest reds: in the rows 5 to 11 under the top of his
-- head (above the collar's shadow), such a
-- pixel within 3 px of the head's side (its first or last opaque, non-outline pixel in that row, near the anchor's
-- column) becomes skin 4.
local function ears(q, kb, ax, ay)
  local top
  for y = 0, ay do
    for x = ax - 8, ax + 8 do
      local c = L.at(q, x, y)
      if (HAIR[c] or SKIN[c]) and not (kb and kb.mask[y * 1000 + x]) and not top then top = y end
    end
  end
  if not top then return 0 end
  local n = 0
  for y = top + 5, math.min(top + 11, ay - 2) do
    local lo, hi
    for x = ax - 14, ax + 14 do
      local c = L.at(q, x, y)
      if c ~= 0 and c ~= O and not (kb and kb.mask[y * 1000 + x]) then
        lo = lo or x; hi = x
      end
    end
    if lo then
      for x = ax - 14, ax + 14 do
        if EARS[L.at(q, x, y)] and (x - lo <= 3 or hi - x <= 3) and not (kb and kb.mask[y * 1000 + x]) then
          q.px[y][x] = I("skin 4"); n = n + 1
        end
      end
    end
  end
  return n
end

---------------------------------------------------------------- build
local frames, racketPoints = {}, {}
local anchors = {}
for _, t in ipairs(TAGS) do
  t.first = #frames + 1
  local view = t.view or "back"
  for n, f in ipairs(t.f) do
    local name = t.file
    local q0, scaled, box = cleanFrame(name, f, t.dive)
    local q = copy(q0)
    local kb = box and keyboard(q, scaled, box) or nil
    local head
    if t.trophy then
      local _, _, _, soles = L.bounds(q)
      head = soles - HEIGHT + 1
      for y = 0, math.min(q.h - 1, head - 2) do for x = 0, q.w - 1 do
        q.px[y][x] = TROPHY_RED[q.px[y][x]] or q.px[y][x]
      end end
    end
    local ax, ay, sbox = shirtOf(q, head)
    if sbox then shirtEdge(q, sbox) end
    local earPx = 0
    if ax and view == "back" and not t.dive then
      coding(q, kb, ax, ay)
      earPx = ears(q, kb, ax, ay)
    end
    -- where this frame goes: the file's source pose has its feet on the pivot; every frame's soles on the ground line;
    -- the runs are steadied by the shirt's anchor (the generator drifts them across the cell)
    local base = cleanFrame(name, 1)
    local fx = L.feetX(base)
    local _, _, _, soles = L.bounds(q)
    local dx = math.floor(PIVOT_X - fx + 0.5)
    if t.runs then
      if not anchors[name] then anchors[name] = shirtOf(base) end
      if ax then dx = dx + anchors[name] - ax end
    end
    local dy = PIVOT_Y - soles
    frames[#frames + 1] = { q = q, dx = dx, dy = dy, ms = t.ms[n] or t.ms[#t.ms], tag = t.name, n = n, ax = ax, ay = ay,
      head = head }
    if t.contact == n then
      racketPoints[t.name] = kb and { math.floor(kb.x + dx + 0.5), math.floor(kb.y + dy + 0.5) } or nil
    end
    print(string.format("%-11s %2d  src %2d  anchor %s  keyboard %s  ears %d", t.name, n, f,
      ax and string.format("%d,%d", ax + dx, ay + dy) or "-",
      kb and string.format("%d,%d (%d px)", math.floor(kb.x + dx + 0.5), math.floor(kb.y + dy + 0.5), kb.n) or "none",
      earPx))
  end
  t.last = #frames
end

-- A19's recipe: one trophy (and the hands holding it) for every trophy frame, from frame TROPHY_KEY, lined up on the
-- shirt's anchor (the bob moves the collar and the head together). Everything above the key frame's head, within
-- TROPHY_HALF columns of the anchor, is cleared first (the floating second cup goes with it).
local TROPHY_HALF = 28
for _, t in ipairs(TAGS) do
  if t.trophy then
    local K = frames[t.first + TROPHY_KEY - 1]
    local khead = K.head
    for i = t.first, t.last do
      local fr = frames[i]
      local ox, oy = fr.ax - K.ax, fr.ay - K.ay
      if i ~= t.first + TROPHY_KEY - 1 then
        local q = fr.q
        for y = 0, khead + oy - 1 do for x = K.ax + ox - TROPHY_HALF, K.ax + ox + TROPHY_HALF do
          if x >= 0 and x < q.w and y >= 0 then q.px[y][x] = 0 end
        end end
        for y = 0, khead - 1 do for x = K.ax - TROPHY_HALF, K.ax + TROPHY_HALF do
          local c = L.at(K.q, x, y)
          local tx, ty = x + ox, y + oy
          if c ~= 0 and tx >= 0 and ty >= 0 and tx < q.w and ty < q.h then q.px[ty][tx] = c end
        end end
        L.dropIslands(q, 60)
      end
      print(string.format("trophy %d  anchor %d,%d  offset %d,%d  head top (frame y) %d", i - t.first + 1, fr.ax + fr.dx,
        fr.ay + fr.dy, ox, oy, khead + oy + fr.dy))
    end
  end
end

local spr = Sprite(FRAME, FRAME, ColorMode.INDEXED)
spr:setPalette(L.asepritePalette(pal))
spr.transparentColor = 0
spr.layers[1].name = "canales"
for i = 2, #frames do spr:newEmptyFrame() end
local function erased(fr, x, y)
  for _, r in ipairs((ERASE[fr.tag] or {})[fr.n] or {}) do
    if x >= r[1] and x <= r[3] and y >= r[2] and y <= r[4] then return true end
  end
  return false
end
local clipped = 0
local minTop, minX, maxX = FRAME, FRAME, -1
for i, fr in ipairs(frames) do
  local img = Image(FRAME, FRAME, ColorMode.INDEXED)
  for y = 0, fr.q.h - 1 do for x = 0, fr.q.w - 1 do
    local c = fr.q.px[y][x]
    if c ~= 0 then
      local px, py = x + fr.dx, y + fr.dy
      if px < 0 or py < 0 or px >= FRAME or py >= FRAME then clipped = clipped + 1
      elseif not erased(fr, px, py) then
        img:drawPixel(px, py, c)
        minX = math.min(minX, px); maxX = math.max(maxX, px); minTop = math.min(minTop, py)
      end
    end
  end end
  spr:newCel(spr.layers[1], i, img, Point(0, 0))
  spr.frames[i].duration = fr.ms / 1000
end
for _, t in ipairs(TAGS) do
  local tag = spr:newTag(t.first, t.last)
  tag.name = t.name
  if t.once then tag.repeats = 1 end
  if t.contact then tag.data = "contact=" .. (t.contact - 1) end
  local total, before = 0, 0
  for i = t.first, t.last do
    if t.contact and i - t.first + 1 == t.contact then before = total end
    total = total + frames[i].ms
  end
  print(string.format("tag %-11s frames %d-%d, %d ms%s", t.name, t.first - 1, t.last - 1, total,
    t.contact and string.format(", contact on tag frame %d at %d ms", t.contact - 1, before) or ""))
end
local slice = spr:newSlice(Rectangle(PIVOT_X - 8, PIVOT_Y - 3, 16, 4))
slice.name = "feet"
slice.pivot = Point(8, 3)
for _, name in ipairs({ "serve", "forehand", "backhand", "overhead", "dive" }) do
  local p = racketPoints[name]
  if not p then error("no racket point for " .. name) end
  local s = spr:newSlice(Rectangle(p[1], p[2], 1, 1))
  s.name = "racket " .. name
  print(string.format("racket %-9s %d, %d", name, p[1], p[2]))
end
print(string.format("clipped pixels %d; highest pixel y %d, x range %d-%d", clipped, minTop, minX, maxX))

spr:saveAs(R .. "art/character/canales.aseprite")
spr:close()
print("A16 build done, " .. #frames .. " frames")
