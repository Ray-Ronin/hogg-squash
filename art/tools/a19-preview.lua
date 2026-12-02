-- A19 previews: the `trophy` tag of every character who has one (Mr. Alvarado and Mr. Sells from A19, Coach Zain from
-- A19z), in both kits, each P2 / CPU kit by the character's own `kit` swap in assets/characters.json.
-- art/mockups/a19-trophy.png: at the top, the champion screen's middle as S18 draws it (the red line, A12's trophy
-- standing at TROPHY_X, the figure's feet at FIG_X, at the game's 1:1 scale), for each character in roster order, P1
-- over P2 / CPU; under that every frame of each tag, P1 then P2, on the court floor colour with the feet pivot marked.
-- The whole image is 2x. art/mockups/a19-<id>-trophy-p1.gif and -p2.gif: the loop, 3x (Zain's are A19z's).
-- Run: Aseprite -b --script "C:/Hogg Squash/hogg-squash/art/tools/a19-preview.lua"

local L = dofile("C:/Hogg Squash/hogg-squash/art/tools/pixel-lib.lua")
local R = L.ROOT
local pal = L.loadPalette(R .. "art/palette/hogg-squash.gpl")
local I = function(n) return L.paletteIndex(pal, n) end
local pc = app.pixelColor
local FLOOR = pc.rgba(223, 189, 140, 255)
local PANEL = pc.rgba(22, 22, 26, 255)
local GUIDE = pc.rgba(40, 90, 220, 255)

local CHARS = {
  { id = "alvarado", gif = true,
    shirt = { "shirt red shade (A13)", "shirt red (A13)", "shirt red light (A13)" } },
  { id = "sells", gif = true,
    shirt = { "shirt red shade (A13)", "shirt red (A13)", "shirt red light (A13)" } },
  { id = "zain", gif = false,
    shirt = { "shirt black (A7z)", "shirt black light (A7z)", "shirt print (A7z)" } },
}

-- each character's P2 / CPU kit, from the roster: [from, to] hex colours -> palette index to palette index
local roster = io.open(R .. "public/hogg-squash/assets/characters.json"):read("a")
local function hexIndex(h)
  local r, g, b = tonumber(h:sub(2, 3), 16), tonumber(h:sub(4, 5), 16), tonumber(h:sub(6, 7), 16)
  for i, p in pairs(pal) do if p[1] == r and p[2] == g and p[3] == b then return i end end
  error("colour not in the palette: " .. h)
end
for _, ch in ipairs(CHARS) do
  local entry = roster:match('"id": "' .. ch.id .. '".-"kit": (%b[])')
  ch.kit = {}
  for from, to in entry:gmatch('%["(#%x+)", "(#%x+)"%]') do ch.kit[hexIndex(from)] = hexIndex(to) end
end
local function rgb(i) local p = pal[i]; return pc.rgba(p[1], p[2], p[3], 255) end

-- A12's trophy, from the game's own sheet
local tsp = app.open(R .. "public/hogg-squash/assets/tournament.png")
app.command.ChangePixelFormat { format = "rgb" }
local tsheet = Image(tsp.width, tsp.height, ColorMode.RGB)
tsheet:drawSprite(tsp, 1)
tsp:close()
local TROPHY = { x = 2, y = 2, w = 64, h = 84, px = 32, py = 83 }   -- tournament.json, slice `trophy`

local W, H = 150, 150
for _, ch in ipairs(CHARS) do
  local spr = app.open(R .. "art/character/" .. ch.id .. ".aseprite")
  local tag
  for _, t in ipairs(spr.tags) do if t.name == "trophy" then tag = t end end
  if not tag then error("no trophy tag in " .. ch.id .. ".aseprite") end
  ch.frames = {}
  for k = 0, tag.frames - 1 do
    local n = tag.fromFrame.frameNumber + k
    local cel = spr.layers[1]:cel(n)
    local q = { w = W, h = H, px = {} }
    for y = 0, H - 1 do q.px[y] = {}; for x = 0, W - 1 do q.px[y][x] = 0 end end
    for it in cel.image:pixels() do
      local c = it()
      local x, y = it.x + cel.position.x, it.y + cel.position.y
      if c ~= 0 and x >= 0 and y >= 0 and x < W and y < H then q.px[y][x] = c end
    end
    ch.frames[#ch.frames + 1] = { q = q, ms = spr.frames[n].duration }
  end
  spr:close()
end

---------------------------------------------------------------- the still
local SC = 2
local LINE_X, LINE_W, TROPHY_X, FIG_X = 56, 200, 112, 196    -- CHAMPION_LAYOUT in js/ui/tournament.js
local PW, PH, FLOOR_Y = 260, 170, 155                         -- a crop of the screen around them
local COLS = 8
local SW = (W + 4) * COLS
local top = 2 * PH
local out = Image(math.max(#CHARS * PW, SW) * SC, (top + #CHARS * 2 * (H + 4)) * SC, ColorMode.RGB)
out:clear(FLOOR)
local function put(x, y, v)
  for dy = 0, SC - 1 do for dx = 0, SC - 1 do out:drawPixel(x * SC + dx, y * SC + dy, v) end end
end
local function kitted(ch, q, kit) return kit == 2 and L.remap(q, ch.kit) or q end

for c, ch in ipairs(CHARS) do
  for kit = 1, 2 do
    local ox, oy = (c - 1) * PW, (kit - 1) * PH
    for y = 0, PH - 1 do for x = 0, PW - 1 do put(ox + x, oy + y, PANEL) end end
    for x = 0, LINE_W - 1 do
      for y = 0, 2 do
        put(ox + LINE_X - 30 + x, oy + FLOOR_Y + y, rgb(y == 0 and I("Hogg red (court lines)") or I("red 2")))
      end
    end
    for y = 0, TROPHY.h - 1 do for x = 0, TROPHY.w - 1 do
      local v = tsheet:getPixel(TROPHY.x + x, TROPHY.y + y)
      if pc.rgbaA(v) > 0 then put(ox + TROPHY_X - 30 - TROPHY.px + x, oy + FLOOR_Y - TROPHY.py + y, v) end
    end end
    local q = kitted(ch, ch.frames[1].q, kit)
    for y = 0, H - 1 do for x = 0, W - 1 do
      local v = q.px[y][x]
      if v ~= 0 then put(ox + FIG_X - 30 - 73 + x, oy + FLOOR_Y - 148 + y, rgb(v)) end
    end end
  end
end

for c, ch in ipairs(CHARS) do
  for kit = 1, 2 do
    local oy = top + ((c - 1) * 2 + kit - 1) * (H + 4)
    for k, fr in ipairs(ch.frames) do
      local q = kitted(ch, fr.q, kit)
      local ox = (k - 1) * (W + 4)
      for y = 0, H - 1 do for x = 0, W - 1 do
        local v = q.px[y][x]
        if v ~= 0 then put(ox + x, oy + y, rgb(v))
        elseif y == 148 or x == 73 then put(ox + x, oy + y, GUIDE) end
      end end
    end
  end
end
out:saveAs(R .. "art/mockups/a19-trophy.png")

---------------------------------------------------------------- the GIFs
for _, ch in ipairs(CHARS) do
  if ch.gif then
    for kit = 1, 2 do
      local g = Sprite(W, H, ColorMode.RGB)
      for _ = 2, #ch.frames do g:newEmptyFrame() end
      for k, fr in ipairs(ch.frames) do
        local img = Image(W, H, ColorMode.RGB)
        img:clear(FLOOR)
        L.blit(img, pal, kitted(ch, fr.q, kit), 0, 0)
        g:newCel(g.layers[1], k, img, Point(0, 0))
        g.frames[k].duration = fr.ms
      end
      g:resize(W * 3, H * 3)
      g:saveAs(R .. string.format("art/mockups/a19-%s-trophy-p%d.gif", ch.id, kit))
      g:close()
    end
  end
end

---------------------------------------------------------------- checks
-- The shirt's entries in the shirt only: none above the head's top (the raised arms and the trophy) and none in the
-- lowest 30 rows (the shorts and legs). A leak would show in the P2 / CPU kit. And the trophy inside the frame.
for _, ch in ipairs(CHARS) do
  local SHIRT = {}
  for _, n in ipairs(ch.shirt) do SHIRT[I(n)] = true end
  local leaks, counted = 0, 0
  for k, fr in ipairs(ch.frames) do
    local _, ftop, _, soles = L.bounds(fr.q)
    local head = soles - (ch.id == "zain" and 106 or 96) + 1
    for y = 0, H - 1 do for x = 0, W - 1 do
      if SHIRT[fr.q.px[y][x]] then
        counted = counted + 1
        if y < head or y > soles - 30 then leaks = leaks + 1 end
      end
    end end
    print(string.format("%-8s trophy %d: top y %d, soles y %d", ch.id, k - 1, ftop, soles))
  end
  print(string.format("%-8s shirt check: %d shirt pixels, %d out of place", ch.id, counted, leaks))
end
print("A19 previews done")
