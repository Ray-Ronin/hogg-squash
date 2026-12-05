-- A16 previews: every tag of art/character/canales.aseprite in both kits (the white P2 / CPU shirt by the standard swap).
-- art/mockups/a16-strips.png: each tag as a row, P1 then P2 / CPU, 2x on the court floor colour, with the feet pivot
-- marked and a red bar under each contact frame. art/mockups/a16-<tag>-p1.gif and -p2.gif: each tag playing, 3x.
-- Run: Aseprite -b --script "C:/Hogg Squash/hogg-squash/art/tools/a16-preview.lua"

local L = dofile("C:/Hogg Squash/hogg-squash/art/tools/pixel-lib.lua")
local R = L.ROOT
local pal = L.loadPalette(R .. "art/palette/hogg-squash.gpl")
local I = function(n) return L.paletteIndex(pal, n) end
local pc = app.pixelColor
-- the standard P2 / CPU swap (art-style-guide.md §2): he wears the standard kit, so no `kit` entry
local KIT = {
  [I("red 1 (deepest)")] = I("grey 1"), [I("red 2")] = I("grey 2"), [I("tin")] = I("grey 3"),
  [I("Hogg red (court lines)")] = I("white kit shade"), [I("kit red")] = I("front wall"),
  [I("red highlight")] = I("white"),
}
local FLOOR = pc.rgba(223, 189, 140, 255)
local GUIDE = pc.rgba(40, 90, 220, 255)
local CONTACT = pc.rgba(220, 20, 30, 255)

local spr = app.open(R .. "art/character/canales.aseprite")
local W, H = spr.width, spr.height
local function grid(frame)
  local cel = spr.layers[1]:cel(frame)
  local q = { w = W, h = H, px = {} }
  for y = 0, H - 1 do
    q.px[y] = {}
    for x = 0, W - 1 do q.px[y][x] = 0 end
  end
  if cel then
    for it in cel.image:pixels() do
      local c = it()
      if c ~= 0 then
        local x, y = it.x + cel.position.x, it.y + cel.position.y
        if x >= 0 and y >= 0 and x < W and y < H then q.px[y][x] = c end
      end
    end
  end
  return q
end
local tags = {}
for _, t in ipairs(spr.tags) do
  local ms = {}
  for i = 0, t.frames - 1 do ms[#ms + 1] = spr.frames[t.fromFrame.frameNumber + i].duration end
  tags[#tags + 1] = { name = t.name, from = t.fromFrame.frameNumber, n = t.frames, data = t.data, ms = ms }
end

local SC, GAP, COLS = 2, 4, 14
local cw, ch = (W + GAP) * SC, (H + GAP) * SC
local rows = #tags * 2
local out = Image(COLS * cw, rows * ch, ColorMode.RGB)
out:clear(FLOOR)
for row, t in ipairs(tags) do
  local contact = tonumber((t.data or ""):match("contact=(%d+)"))
  for kit = 1, 2 do
    local oy = ((row - 1) * 2 + kit - 1) * ch
    for k = 0, t.n - 1 do
      local q = grid(t.from + k)
      if kit == 2 then q = L.remap(q, KIT) end
      local ox = k * cw
      for y = 0, H - 1 do for x = 0, W - 1 do
        local c = q.px[y][x]
        local v
        if c ~= 0 then local p = pal[c]; v = pc.rgba(p[1], p[2], p[3], 255)
        elseif y == 148 or x == 73 then v = GUIDE end
        if v then
          for dy = 0, SC - 1 do for dx = 0, SC - 1 do out:drawPixel(ox + x * SC + dx, oy + y * SC + dy, v) end end
        end
      end end
      if k == contact then
        for y = H * SC + 1, H * SC + GAP * SC - 2 do for x = 0, W * SC - 1 do out:drawPixel(ox + x, oy + y, CONTACT) end end
      end
    end
  end
end
out:saveAs(R .. "art/mockups/a16-strips.png")

for _, t in ipairs(tags) do
  for kit = 1, 2 do
    local g = Sprite(W, H, ColorMode.RGB)
    for i = 2, t.n do g:newEmptyFrame() end
    for k = 0, t.n - 1 do
      local q = grid(t.from + k)
      if kit == 2 then q = L.remap(q, KIT) end
      local img = Image(W, H, ColorMode.RGB)
      img:clear(FLOOR)
      L.blit(img, pal, q, 0, 0)
      g:newCel(g.layers[1], k + 1, img, Point(0, 0))
      g.frames[k + 1].duration = t.ms[k + 1]
    end
    g:resize(W * 3, H * 3)
    g:saveAs(R .. string.format("art/mockups/a16-%s-p%d.gif", t.name, kit))
    g:close()
  end
end

-- His checks: Mr. Sells's shirt entries (the trophy's reds, kept out of the standard swap) appear only in the trophy
-- tag, above his head (soles - 95, his height since the owner asked for him a little shorter); and no kit red is left there, so the trophy stays red on the white P2 / CPU kit.
local SHIRT = { [I("shirt red shade (A13)")] = true, [I("shirt red (A13)")] = true, [I("shirt red light (A13)")] = true }
local REDS = {}
for _, n in ipairs({ "red 1 (deepest)", "red 2", "tin", "Hogg red (court lines)", "kit red", "red highlight" }) do
  REDS[I(n)] = true end
local bad, counted = 0, 0
for _, t in ipairs(tags) do
  for k = 0, t.n - 1 do
    local q = grid(t.from + k)
    local _, _, _, soles = L.bounds(q)
    local head = soles - 95
    local inFrame = 0
    for y = 0, H - 1 do for x = 0, W - 1 do
      local c = q.px[y][x]
      if SHIRT[c] then
        counted = counted + 1
        if t.name ~= "trophy" or y > head then inFrame = inFrame + 1 end
      elseif REDS[c] and t.name == "trophy" and y < head - 1 then inFrame = inFrame + 1 end
    end end
    if inFrame > 0 then
      bad = bad + inFrame
      print(string.format("  %s %d: %d misplaced pixels", t.name, k, inFrame))
    end
  end
end
print(string.format("trophy red check: %d trophy-red pixels, %d misplaced", counted, bad))
spr:close()
print("A16 previews done")
