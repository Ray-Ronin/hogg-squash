-- A15 build: Mr. Canales's concept, cleaned to a ready frame from the back and the front at the 100 px scale,
-- in the standard Hogg red kit (the standard P2 / CPU swap, so no `kit` entry), with short dark hair, his keyboard
-- redrawn by hand in the palette's blacks and greys (which the standard swap leaves alone), CODING across his back in
-- black (it reads on the red shirt and the white one), a closed smile, and the owner's previews in both kits.
-- Run in Aseprite (batch): Aseprite.exe -b --script "C:/Hogg Squash/hogg-squash/art/tools/a15-build.lua"
-- Sources: art/spritecook/a15/back-edit-5.png and front-edit-4.png, the owner's changes (short hair, his hand
-- around the keyboard with no stick, CODING, a closed smile, the keyboard held up at his shoulder, small round ears)
-- made as still edits of back-3.png and front-1.png (art/spritecook-manifest.md, A15).

local L = dofile("C:/Hogg Squash/hogg-squash/art/tools/pixel-lib.lua")
local R = L.ROOT
local pal = L.loadPalette(R .. "art/palette/hogg-squash.gpl")
local I = function(n) return L.paletteIndex(pal, n) end

local HEIGHT = 100          -- head to soles, the standard (plan-v3.md, A15 "Agreed with the owner")
local FRAME, PIVOT_X, PIVOT_Y = 150, 73, 148   -- player-100's frame and `feet` pivot
local O = I("outline")

-- Colours the cleaner may pick: neutrals, the kit reds, skin 2 to 6 (the photo's tones, as Mr. Alvarado's) and the
-- beard's hair dark and hair. No shirt entries of his own: he wears the standard kit.
local ALLOW = {}
for _, n in ipairs({ "outline", "black kit", "black kit light", "grey 1", "grey 2", "grey 3", "side wall",
  "white kit shade", "front wall", "white", "red 1 (deepest)", "red 2", "tin", "Hogg red (court lines)", "kit red",
  "red highlight", "skin 2", "skin 3", "skin 4", "skin 5", "skin 6 (highlight)",
  "hair dark", "hair" }) do ALLOW[I(n)] = true end
local SKIN = {}
for _, n in ipairs({ "skin 2", "skin 3", "skin 4", "skin 5", "skin 6 (highlight)" }) do SKIN[I(n)] = true end

-- The standard P2 / CPU kit swap (art-style-guide.md §2, KIT_SWAP in js/render/sprites.js): the reds turn white.
local KITMAP = {
  [I("red 1 (deepest)")] = I("grey 1"), [I("red 2")] = I("grey 2"), [I("tin")] = I("grey 3"),
  [I("Hogg red (court lines)")] = I("white kit shade"), [I("kit red")] = I("front wall"),
  [I("red highlight")] = I("white"),
}

local function clean(file)
  local q = L.quantize(pal, L.areaResize(L.loadSource(R .. "art/spritecook/a15/" .. file), HEIGHT), 0.5, ALLOW)
  L.despeckle(q)
  L.smoothLone(q, { [O] = true })
  L.outline(q, O)
  L.despeckle(q)
  return q
end

-- The keyboard, redrawn inside its box: every pixel there that isn't skin (his hand) is keyboard. Its edge is
-- outline, a 1 px black kit frame inside that, and the face a grid of grey 3 keys on black kit light, every other
-- pixel each way, so it reads as keys at the 100 px scale. None of these are in the kit swap, so it's the same
-- in both kits.
local function keyboard(q, box)
  local function isKb(x, y)
    if x < box[1] or x > box[3] or y < box[2] or y > box[4] then return false end
    local c = L.at(q, x, y)
    return c ~= nil and c ~= 0 and not SKIN[c]
  end
  local mask = {}
  for y = box[2], box[4] do mask[y] = {} for x = box[1], box[3] do mask[y][x] = isKb(x, y) end end
  local function m(x, y) return mask[y] and mask[y][x] end
  local function depth(x, y)   -- 0 on the edge (touching background or skin), 1 one in, 2 or more inside
    for d = 1, 2 do
      for dy = -d, d do for dx = -d, d do
        if math.abs(dx) + math.abs(dy) <= d and not m(x + dx, y + dy) then return d - 1 end
      end end
    end
    return 2
  end
  for y = box[2], box[4] do for x = box[1], box[3] do
    if mask[y][x] then
      local d = depth(x, y)
      local c
      if d == 0 then c = O
      elseif d == 1 then c = I("black kit")
      elseif x % 2 == 0 and y % 2 == 0 then c = I("grey 3")
      else c = I("black kit light") end
      q.px[y][x] = c
    end
  end end
end

-- The shirt's edge at the shoulders sometimes quantizes to skin, which shows as tan specks on the white kit: inside
-- the shirt box, a skin pixel with two or more kit-red neighbours (of four) becomes kit red. Two passes.
local REDS = {}
for _, n in ipairs({ "red 1 (deepest)", "red 2", "tin", "Hogg red (court lines)", "kit red", "red highlight" }) do
  REDS[I(n)] = true end
local function shirtEdge(q, box)
  for _ = 1, 2 do
    local fix = {}
    for y = box[2], box[4] do for x = box[1], box[3] do
      if SKIN[q.px[y][x]] then
        local n = 0
        for _, d in ipairs({ { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }) do
          if REDS[L.at(q, x + d[1], y + d[2])] then n = n + 1 end
        end
        if n >= 2 then fix[#fix + 1] = { x, y } end
      end
    end end
    for _, f in ipairs(fix) do q.px[f[2]][f[1]] = I("Hogg red (court lines)") end
  end
end

-- Clear a print area to plain kit red (the generator's lettering, its outline and specks included), keeping the
-- body's edge (any pixel touching the background); then stamp a pattern at (x, y).
local function clear(q, r)
  local fill = {}
  for y = r[2], r[4] do for x = r[1], r[3] do
    local c = q.px[y][x]
    local edge = false
    for _, d in ipairs({ { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }) do
      if (L.at(q, x + d[1], y + d[2]) or 0) == 0 then edge = true end
    end
    if c ~= 0 and not edge then fill[#fill + 1] = { x, y } end
  end end
  for _, f in ipairs(fill) do q.px[f[2]][f[1]] = I("kit red") end
end
local function stamp(q, x, y, rows, key)
  for dy, row in ipairs(rows) do
    for dx = 1, #row do
      local k = row:sub(dx, dx)
      if key[k] then q.px[y + dy - 1][x + dx - 1] = key[k] end
    end
  end
end

---------------------------------------------------------------- the back (back edit 3) and the front (front edit 1)
local back = clean("back-edit-5.png")     -- 78 x 100
keyboard(back, { 62, 0, 77, 14 })
shirtEdge(back, { 18, 11, 62, 46 })
-- From the back his ears came out in the beard's dark brown: skin, as from the front.
for y = 7, 9 do for _, x in ipairs({ 35, 36, 37, 48, 49, 50 }) do
  local c = back.px[y][x]
  if c == I("hair dark") or c == I("hair") then back.px[y][x] = I("skin 4") end
end end
-- The print (the owner's call in A15): CODING in 3 x 5 capitals across the shoulders, in black kit, which the
-- standard swap leaves alone, so it reads on the red shirt and on the white P2 / CPU one. No ring: black on red and
-- black on white both read.
clear(back, { 26, 15, 57, 24 })
local GLYPH5 = {
  C = { "PPP", "P..", "P..", "P..", "PPP" },
  O = { "PPP", "P.P", "P.P", "P.P", "PPP" },
  D = { "PP.", "P.P", "P.P", "P.P", "PP." },
  I = { "P", "P", "P", "P", "P" },     -- one column wide, so the word fits inside the shoulders (22 px)
  N = { "P..P", "PP.P", "P.PP", "P.PP", "P..P" },   -- four wide: a 3 px N reads as M
  G = { "PPP", "P..", "P.P", "P.P", "PPP" },
}
local word, wx = "CODING", 30
for i = 1, #word do
  local g = GLYPH5[word:sub(i, i)]
  stamp(back, wx, 17, g, { P = I("black kit") })
  wx = wx + #g[1] + 1
end

local front = clean("front-edit-4.png")   -- 88 x 100
keyboard(front, { 12, 0, 25, 17 })
shirtEdge(front, { 27, 15, 74, 46 })
-- No teeth (the owner's call in A15): front edit 4 already has a closed smile, so nothing to stamp.

---------------------------------------------------------------- checks
local function count(q, set)
  local n = 0
  for y = 0, q.h - 1 do for x = 0, q.w - 1 do if set[q.px[y][x]] then n = n + 1 end end end
  return n
end
for nm, q in pairs({ back = back, front = front }) do
  local minx, miny, maxx, maxy = L.bounds(q)
  print(string.format("%s: %d x %d, %d px tall, %d wide; skin px %d", nm, q.w, q.h, maxy - miny + 1,
    maxx - minx + 1, count(q, SKIN)))
end

---------------------------------------------------------------- art/character/canales.aseprite
-- 150 x 150 frames like player-100: frame 1 `ready` (the back), frame 2 `front_ready` (the front), one `feet`
-- slice with its pivot on the ground point. A16 builds the full sheet on this.
local function placeAt(q)
  local fx, fy = L.feetX(q)
  return math.floor(PIVOT_X - fx + 0.5), PIVOT_Y - fy
end
do
  local spr = Sprite(FRAME, FRAME, ColorMode.INDEXED)
  spr:setPalette(L.asepritePalette(pal))
  spr.transparentColor = 0
  spr.layers[1].name = "canales"
  spr:newEmptyFrame(2)
  for f, q in ipairs({ back, front }) do
    local img = Image(FRAME, FRAME, ColorMode.INDEXED)
    local ox, oy = placeAt(q)
    for y = 0, q.h - 1 do for x = 0, q.w - 1 do
      if q.px[y][x] ~= 0 then img:drawPixel(ox + x, oy + y, q.px[y][x]) end
    end end
    spr:newCel(spr.layers[1], f, img, Point(0, 0))
    spr.frames[f].duration = 0.125
  end
  local t1 = spr:newTag(1, 1); t1.name = "ready"
  local t2 = spr:newTag(2, 2); t2.name = "front_ready"
  local slice = spr:newSlice(Rectangle(PIVOT_X - 8, PIVOT_Y - 3, 16, 4))
  slice.name = "feet"
  slice.pivot = Point(8, 3)
  spr:saveAs(R .. "art/character/canales.aseprite")
  spr:close()
end

---------------------------------------------------------------- previews
local pc = app.pixelColor
local function rgb(r, g, b) return pc.rgba(r, g, b, 255) end

local function saveScaled(img, path, s)
  local spr = Sprite(img.width, img.height, ColorMode.RGB)
  spr.cels[1].image = img
  spr:resize(img.width * s, img.height * s)
  spr:saveAs(path)
  spr:close()
end

local function crop(q, r)
  local o = { w = r[3] - r[1] + 1, h = r[4] - r[2] + 1, px = {} }
  for y = 0, o.h - 1 do
    o.px[y] = {}
    for x = 0, o.w - 1 do o.px[y][x] = (q.px[r[2] + y] or {})[r[1] + x] or 0 end
  end
  return o
end

-- a15-closeup.png: 4x close-up of the top half (head, shirt, keyboard), back and front, P1 (red) then P2 / CPU
-- (white).
do
  local B, F = { 0, 0, 77, 50 }, { 0, 0, 87, 50 }
  local panels = {
    crop(back, B), crop(L.remap(back, KITMAP), B), crop(front, F), crop(L.remap(front, KITMAP), F),
  }
  local gap, Wd = 6, 6
  for _, p in ipairs(panels) do Wd = Wd + p.w + gap end
  local img = Image(Wd, 51 + 12, ColorMode.RGB)
  img:clear(rgb(223, 189, 140))
  local x = gap
  for _, p in ipairs(panels) do
    L.blit(img, pal, p, x, 6)
    x = x + p.w + gap
  end
  saveScaled(img, R .. "art/mockups/a15-closeup.png", 4)
end

-- The first frames of `ready` and `front_ready` from a character's sheet source (indices match: the palette only
-- grew).
local function frames(file)
  local spr = app.open(R .. "art/character/" .. file)
  local out = {}
  for _, tag in ipairs(spr.tags) do
    if tag.name == "ready" or tag.name == "front_ready" then
      local cel = spr.layers[1]:cel(tag.fromFrame.frameNumber)
      local q = { w = FRAME, h = FRAME, px = {} }
      for y = 0, FRAME - 1 do
        q.px[y] = {}
        for x = 0, FRAME - 1 do
          local sx, sy = x - cel.position.x, y - cel.position.y
          local img = cel.image
          q.px[y][x] = (sx >= 0 and sy >= 0 and sx < img.width and sy < img.height) and img:getPixel(sx, sy) or 0
        end
      end
      out[tag.name] = q
    end
  end
  spr:close()
  return out
end
local ZKIT = {
  [I("shirt black (A7z)")] = I("white kit shade"), [I("shirt black light (A7z)")] = I("white"),
  [I("shirt print (A7z)")] = I("black kit"),
}
local SKIT = {
  [I("shirt red shade (A13)")] = I("black kit"), [I("shirt red (A13)")] = I("black kit light"),
  [I("shirt red light (A13)")] = I("grey 1"),
}

-- a15-canales.png: on the court at the art's own size, top: from the back (Zain P1, Alvarado P1, Canales P1,
-- Sells P1, Canales P2, Alvarado P2); bottom: the same from the front.
do
  local cspr = app.open(R .. "public/hogg-squash/assets/court.png")
  app.command.ChangePixelFormat { format = "rgb" }
  local court = Image(640, 360, ColorMode.RGB)
  court:drawImage(cspr.cels[1].image, cspr.cels[1].position)
  cspr:close()
  local z, a, s = frames("zain.aseprite"), frames("alvarado.aseprite"), frames("sells.aseprite")
  local function place(img, q, gx, gy)
    local fx, fy = L.feetX(q)
    L.blit(img, pal, q, math.floor(gx - fx + 0.5), gy - fy)
  end
  local img = Image(640, 720, ColorMode.RGB)
  for row, set in ipairs({ { back, z.ready, a.ready, s.ready }, { front, z.front_ready, a.front_ready, s.front_ready } }) do
    local panel = Image(640, 360, ColorMode.RGB)
    panel:drawImage(court, Point(0, 0))
    local gy = 336
    place(panel, set[2], 120, gy)
    place(panel, set[3], 200, gy)
    place(panel, set[1], 280, gy)
    place(panel, set[4], 360, gy)
    place(panel, L.remap(set[1], KITMAP), 440, gy)
    place(panel, L.remap(set[3], SKIT), 520, gy)
    img:drawImage(panel, Point(0, (row - 1) * 360))
  end
  saveScaled(img, R .. "art/mockups/a15-canales.png", 2)
end

print("A15 build done")
