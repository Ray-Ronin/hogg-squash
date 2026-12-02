-- A18 build: Mr. Alvarado's full sheet, with his American football, from the SpriteCook animations
-- (art/spritecook/a18/), to player-100's contract plus an 8-frame front_ready and (A19) an 8-frame trophy. Writes art/character/alvarado.aseprite
-- (replacing A17's two-frame concept; its prints and glasses live on in art/tools/a18-print.lua); export with
-- art/tools/a18-export.sh, previews with art/tools/a18-preview.lua.
-- Run: Aseprite -b --script "C:/Hogg Squash/hogg-squash/art/tools/a18-build.lua"
--
-- As a14-build.lua: every file is read at its own scale (96 px head to soles for its source pose, frame 1). In each
-- frame the football is found from its leather (a dark, saturated red-brown that leans to yellow, unlike the polo's
-- reds, which lean to blue) and put on Ronin's freed auburn tones, as A17 did; the polo is the big patches of red (not
-- the cap's brim and boar, not the shoe trim) moved into Mr. Sells's three shirt entries, so the black P2 / CPU polo
-- only changes the polo. A17's hand-drawn prints (COACH, the chest boar) and glasses are stamped afresh at the polo's
-- anchor, so they don't shimmer. The dive keeps the generator's print.

local L = dofile("C:/Hogg Squash/hogg-squash/art/tools/pixel-lib.lua")
local A = dofile("C:/Hogg Squash/hogg-squash/art/tools/a14-lib.lua")
local PRINT = dofile("C:/Hogg Squash/hogg-squash/art/tools/a18-print.lua")
local R = L.ROOT
local pal = L.loadPalette(R .. "art/palette/hogg-squash.gpl")
local I = function(n) return L.paletteIndex(pal, n) end
local S = A.indices(pal)
local O = S.O

local HEIGHT = 96
local FRAME, PIVOT_X, PIVOT_Y = 150, 73, 148

-- as a17-build.lua: neutrals, reds, skin 2 to 6 (L3: the photo's tones) and hair (the shirt entries come from the mask)
local ALLOW = {}
for _, n in ipairs({ "outline", "black kit", "black kit light", "grey 1", "grey 2", "grey 3", "side wall",
  "white kit shade", "front wall", "white", "red 1 (deepest)", "red 2", "tin", "Hogg red (court lines)", "kit red",
  "red highlight", "skin 2", "skin 3", "skin 4", "skin 5", "skin 6 (highlight)",
  "hair dark", "hair" }) do ALLOW[I(n)] = true end
-- the football, as a17-build.lua: brown leather on Ronin's auburn tones, white laces and stripes
local BALL = {}
for _, n in ipairs({ "outline", "hair dark", "hair auburn dark (S15)", "hair auburn (S15)",
  "grey 2", "grey 3", "white kit shade", "white" }) do BALL[I(n)] = true end
local AUBURN = { [I("hair auburn (S15)")] = true, [I("hair auburn dark (S15)")] = true }
local HAND = { [I("skin 4")] = true, [I("skin 5")] = true, [I("skin 6 (highlight)")] = true }
-- his face, hair and the glasses: what a print on the front may paint over (his skin is skin 2 to 6, not Mr. Sells's)
local FACE = {}
for _, n in ipairs({ "skin 2", "skin 3", "skin 4", "skin 5", "skin 6 (highlight)", "hair dark", "hair", "grey 1",
  "black kit light" }) do FACE[I(n)] = true end

-- Leather: red above green above blue (the polo's reds have blue above green), saturated, not light. In each file the
-- animator's darker leather browns pass; his skin's shading (about 129, 53, 35 and lighter) mostly doesn't.
local function hueSat(p)
  local r, g, b = p[1], p[2], p[3]
  local mx, mn = math.max(r, g, b), math.min(r, g, b)
  if mx == 0 or mx == mn then return -1, 0, mx end
  local h = (mx == r and g >= b) and 60 * ((g - b) / (mx - mn)) or -1
  return h, (mx - mn) / mx, mx
end
-- The seed colours, per file. Each file has its own palette of about 24 colours, and how the animator shares them
-- between the leather, the polo's shadows and his skin's shading differs from file to file (ready.png's darkest
-- leather browns are also its polo's shadows; serve.png's mid brown is 117,38,26, ready.png's 129,53,35), so no one
-- colour rule fits all ten. Frame 1 of every file is the concept's pose, with the football beside his right shoulder
-- (the picture's left in the front view): a seed colour is a leather-like one (red above green above blue, fairly
-- saturated, not light) with at least 60% of its frame-1 pixels in that spot, and at least 20 of them.
local BALLZONE = { back = { 145, 0, 255, 110 }, front = { 0, 20, 110, 120 } }
local function seedColours(src, view)
  local z = BALLZONE[view]
  local n, inz, rgb = {}, {}, {}
  for y = 0, src.h - 1 do for x = 0, src.w - 1 do
    local p = src.px[y][x]
    if p[4] >= 128 then
      local h, s, v = hueSat(p)
      if h >= 0 and h <= 25 and s >= 0.5 and v <= 175 then
        local k = p[1] * 65536 + p[2] * 256 + p[3]
        n[k] = (n[k] or 0) + 1
        if x >= z[1] and x <= z[3] and y >= z[2] and y <= z[4] then inz[k] = (inz[k] or 0) + 1 end
        rgb[k] = p
      end
    end
  end end
  local seeds, list = {}, {}
  for k, c in pairs(n) do
    if (inz[k] or 0) >= 20 and inz[k] >= 0.6 * c then
      seeds[k] = true
      list[#list + 1] = string.format("%d,%d,%d (%d of %d)", rgb[k][1], rgb[k][2], rgb[k][3], inz[k], c)
    end
  end
  return seeds, table.concat(list, "; ")
end
local SEEDS   -- the current file's, set by cleanFrame
local function isSeed(p)
  return p[4] >= 128 and SEEDS[p[1] * 65536 + p[2] * 256 + p[3]] == true
end
-- inside the ball's box: what goes onto the ball's colours (leather of any shade, and the laces' whites and greys)
local function ballish(p)
  local h, s, v = hueSat(p)
  if h >= 2 and h <= 30 and s >= 0.5 and v <= 175 then return true end
  return v >= 120 and (math.max(p[1], p[2], p[3]) - math.min(p[1], p[2], p[3])) < 30
end

-- The ball's box in source pixels: the largest 8-connected patch of seeds, plus any patch of at least a third of its
-- size within 10 px of it (the laces split the leather), grown by 2 px. nil if there's no patch of 12 px or more.
local function ballBox(src)
  local seen = {}
  for y = 0, src.h - 1 do seen[y] = {} end
  local comps = {}
  for y = 0, src.h - 1 do for x = 0, src.w - 1 do
    if not seen[y][x] and isSeed(src.px[y][x]) then
      local n, x0, y0, x1, y1, stack = 0, x, y, x, y, { { x, y } }
      seen[y][x] = true
      while #stack > 0 do
        local p = table.remove(stack)
        n = n + 1
        x0 = math.min(x0, p[1]); x1 = math.max(x1, p[1]); y0 = math.min(y0, p[2]); y1 = math.max(y1, p[2])
        for dy = -1, 1 do for dx = -1, 1 do
          local nx, ny = p[1] + dx, p[2] + dy
          if nx >= 0 and ny >= 0 and nx < src.w and ny < src.h and not seen[ny][nx] and isSeed(src.px[ny][nx]) then
            seen[ny][nx] = true
            stack[#stack + 1] = { nx, ny }
          end
        end end
      end
      comps[#comps + 1] = { n = n, b = { x0, y0, x1, y1 } }
    end
  end end
  table.sort(comps, function(a, b) return a.n > b.n end)
  if #comps == 0 or comps[1].n < 12 then return nil end
  local b = { table.unpack(comps[1].b) }
  for i = 2, #comps do
    local c = comps[i]
    if c.n * 3 >= comps[1].n and c.b[1] <= b[3] + 10 and c.b[3] >= b[1] - 10 and c.b[2] <= b[4] + 10
      and c.b[4] >= b[2] - 10 then
      b = { math.min(b[1], c.b[1]), math.min(b[2], c.b[2]), math.max(b[3], c.b[3]), math.max(b[4], c.b[4]) }
    end
  end
  return { b[1] - 2, b[2] - 2, b[3] + 2, b[4] + 2 }
end

---------------------------------------------------------------- the tags
-- `f` lists { file, source frame (1-based) }. Which frames, and why: art/spritecook-manifest.md, A18.
local SWINGMS = { 40, 40, 42, 39, 38, 38, 38, 39 }
local function seq(file, list)
  local o = {}
  for _, f in ipairs(list) do o[#o + 1] = { file, f } end
  return o
end
local TAGS = {
  { name = "ready", f = seq("ready", { 1, 2, 3, 4, 5, 6, 7, 8 }), ms = { 125 } },
  { name = "run_side", f = seq("run_side", { 2, 3, 4, 5, 6, 7, 8 }), ms = { 75 }, runs = true },
  { name = "run_up", f = seq("run_up", { 2, 3, 4, 5, 6, 7, 8 }), ms = { 75 }, runs = true },
  { name = "run_down", f = seq("run_down", { 2, 3, 4, 5, 6, 7, 8 }), ms = { 75 }, runs = true },
  -- contact: the football swung up in front of his chest (serve.png 7). The generator hides the football during the
  -- toss (2-4) and after the swing (9-12), so the tag uses only frames that show it, ending back on the ready pose.
  { name = "serve", f = seq("serve", { 1, 5, 6, 7, 8, 1 }), ms = { 40, 40, 42, 64, 64, 64 }, contact = 4, once = true },
  -- contact: the football out on his right at shoulder height, arm extended (forehand.png 4)
  { name = "forehand", f = seq("forehand", { 1, 2, 3, 4, 6, 7, 8, 11 }), ms = SWINGMS, contact = 4, once = true },
  -- contact: the football out on his left, arm extended (backhand.png 7)
  { name = "backhand", f = seq("backhand", { 3, 5, 6, 7, 8, 9, 10, 12 }), ms = SWINGMS, contact = 4, once = true },
  -- contact: the football coming over his right shoulder beside his head (overhead.png 7)
  { name = "overhead", f = seq("overhead", { 2, 4, 5, 7, 8, 9, 10, 12 }), ms = SWINGMS, contact = 4, once = true },
  -- contact: full stretch on the floor, the football at the end of his right arm (dive.png 6)
  { name = "dive", f = seq("dive", { 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16 }),
    ms = { 40, 40, 42, 100, 230, 230, 230, 230, 230, 231, 100, 100, 100, 100 }, contact = 4, once = true, dive = true },
  { name = "front_ready", f = seq("front_ready", { 1, 2, 3, 4, 5, 6, 7, 8 }), ms = { 125 }, view = "front" },
  -- A19: holding A12's trophy up, from the front (art/spritecook/a19/alvarado-trophy.png), as Coach Zain's A19z tag.
  -- Last, so frames 0-80 keep their places. The trophy and hands of frame TROPHY_KEY are stamped into every frame.
  { name = "trophy", f = seq("trophy", { 1, 2, 3, 4, 5, 6, 7, 8 }), ms = { 125 }, view = "front", trophy = true },
}
local TROPHY_KEY = 1
local FILE_PATH = { trophy = "a19/alvarado-trophy" }
-- Above the plinth's bottom the trophy may use A12's gold (as a8z-build.lua) besides the character colours.
local GOLD = {}
for k, v in pairs(ALLOW) do GOLD[k] = v end
for _, n in ipairs({ "flash", "flash shade", "hair blond (S15)", "hair blond dark (S15)", "hair auburn dark (S15)" }) do
  GOLD[I(n)] = true
end
-- The top of his cap in the trophy file's frame 1, in source pixels (read off the frame: the plinth's bottom is row 74
-- and touches the cap in some frames, so a8z-build.lua's gap search can't find it). He is scaled head to soles from it.
local HEAD_SRC = { trophy = 76 }
-- The head's top in a cleaned trophy frame, from its soles (frames are 96 px head to soles, give or take the bob).
local function headFromSoles(q)
  local _, _, _, soles = L.bounds(q)
  return soles - HEIGHT + 1
end

-- Hand fixes: tag -> tag frame (1-based) -> rectangles to erase, in frame pixels { x0, y0, x1, y1 }.
local ERASE = {}

---------------------------------------------------------------- cleaning
local FILES = {}
local function fileInfo(name)
  if FILES[name] then return FILES[name] end
  local img = Image { fromFile = R .. "art/spritecook/" .. (FILE_PATH[name] or ("a18/" .. name)) .. ".png" }
  local info = { img = img, cell = img.height, cache = {}, trophy = name == "trophy" }
  -- head to soles in the source pose (frame 1: the ball is beside his chest, below the cap's top)
  local src = L.loadCell(img, 0, info.cell, info.cell)
  local y0, y1 = src.h, -1
  for y = 0, src.h - 1 do for x = 0, src.w - 1 do
    if src.px[y][x][4] >= 128 then y0 = math.min(y0, y); y1 = math.max(y1, y) end
  end end
  if info.trophy then y0 = HEAD_SRC[name] end   -- head to soles, not trophy to soles
  info.scale = HEIGHT / (y1 - y0 + 1)
  local list
  if info.trophy then info.seeds, list = {}, "(none: no football)"
  else info.seeds, list = seedColours(src, name == "front_ready" and "front" or "back") end
  print(string.format("%-11s ball colours: %s", name, list))
  FILES[name] = info
  return info
end

local function cleanFrame(name, f)
  local info = fileInfo(name)
  if info.cache[f] then return info.cache[f] end
  local src = L.loadCell(info.img, f - 1, info.cell, info.cell)
  local scaled = L.areaScale(src, info.scale)
  local q = L.quantize(pal, scaled, 0.5, ALLOW)
  local b = L.quantize(pal, scaled, 0.5, BALL)
  SEEDS = info.seeds
  local box = ballBox(src)
  local k = info.scale
  if info.trophy then   -- the trophy is everything above his cap
    local gold = L.quantize(pal, scaled, 0.5, GOLD)
    for y = 0, math.min(q.h - 1, headFromSoles(q) - 2) do q.px[y] = gold.px[y] end
  end
  if box then
    for y = math.max(0, math.floor(box[2] * k)), math.min(q.h - 1, math.ceil(box[4] * k)) do
      for x = math.max(0, math.floor(box[1] * k)), math.min(q.w - 1, math.ceil(box[3] * k)) do
        local c = q.px[y][x]
        if c ~= 0 and not HAND[c] and ballish(scaled.px[y][x]) then q.px[y][x] = b.px[y][x] end
      end
    end
  end
  L.despeckle(q)
  L.smoothLone(q, { [O] = true })
  L.outline(q, O)
  L.despeckle(q)
  L.dropIslands(q, 60)         -- the squash balls the generator drew (the serve's toss)
  info.cache[f] = q
  return q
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
      out[#out + 1] = { list = list, x = sx / #list, y = sy / #list }
    end
  end end
  table.sort(out, function(a, b) return #a.list > #b.list end)
  return out
end

-- The football (in place of the racket): all its auburn, at least 8 px. Its "racket" point for the game is the
-- patch's centre; its mask reaches 2 px round, so a print never paints over it.
local function findRacket(q)
  local c = { list = {}, x = 0, y = 0 }
  for y = 0, q.h - 1 do for x = 0, q.w - 1 do
    if AUBURN[q.px[y][x]] then c.list[#c.list + 1] = { x, y }; c.x = c.x + x; c.y = c.y + y end
  end end
  if #c.list < 8 then return nil end
  c.x, c.y = c.x / #c.list, c.y / #c.list
  c.mask = {}
  for _, p in ipairs(c.list) do
    for dy = -2, 2 do for dx = -2, 2 do c.mask[(p[2] + dy) * 1000 + p[1] + dx] = true end end
  end
  return c
end

-- The polo: every red patch of 40 px or more above the shoes (the biggest one always), but not the cap: a patch whose
-- middle is in the top 14 rows of the figure (his head; the brim and its boar on the front view) stays standard red.
local function shirt(q, isDive, head)
  local _, top, _, soles = L.bounds(q)
  if head then top = head end   -- a trophy frame: the sprite's top is the trophy, whose reds stay standard
  local comps = components(q, function(x, y) return S.toShirt[q.px[y][x]] end)
  local n = 0
  for i, c in ipairs(comps) do
    local cap = not isDive and c.y < top + 14 or (head and c.y < head)
    if not cap and (i == 1 or (#c.list >= 40 and (isDive or c.y < soles - 30))) then
      for _, p in ipairs(c.list) do q.px[p[2]][p[1]] = S.toShirt[q.px[p[2]][p[1]]] end
      n = n + #c.list
    end
  end
  -- outline specks inside the polo (closed clusters of 3 px or fewer) become shirt shade, as in a13-build.lua
  for _, c in ipairs(components(q, function(x, y) return q.px[y][x] == O end)) do
    if #c.list <= 3 then
      local closed = true
      for _, p in ipairs(c.list) do
        for dy = -1, 1 do for dx = -1, 1 do
          local v = L.at(q, p[1] + dx, p[2] + dy)
          if v ~= O and not S.shirt[v] then closed = false end
        end end
      end
      if closed then for _, p in ipairs(c.list) do q.px[p[2]][p[1]] = S.SD end end
    end
  end
  return n
end

-- One of A17's prints at the polo's anchor. A print paints only over the polo, the generator's print (light, outline,
-- the reds) and, on the front, his face; never the football's mask, so an arm or the ball crossing it stays in front.
-- The glasses paint only over his face.
local function stamp(q, racket, P, cx, top, faceOnly)
  local key = {}
  for k, n in pairs(P.key) do key[k] = I(n) end
  for r, row in ipairs(P.rows) do
    for c = 1, #row do
      local k = row:sub(c, c)
      local x, y = cx + P.box[1] + c - 1, top + P.box[2] + r - 1
      local v = L.at(q, x, y)
      local paintable
      if faceOnly then paintable = v ~= 0 and (FACE[v] or v == O)
      else paintable = v ~= 0 and (S.shirt[v] or S.light[v] or S.toShirt[v] or v == O or FACE[v]) end
      if paintable and not (racket and racket.mask[y * 1000 + x]) and k ~= " " then
        q.px[y][x] = (k == ".") and S.SR or key[k]
      end
    end
  end
end

---------------------------------------------------------------- build
local frames, racketPoints = {}, {}
local anchors = {}
for _, t in ipairs(TAGS) do
  t.first = #frames + 1
  local view = t.view or "back"
  for n, spec in ipairs(t.f) do
    local name, f = spec[1], spec[2]
    local q = copy(cleanFrame(name, f))
    local head
    if t.trophy then head = headFromSoles(q) end
    local racket = not t.trophy and findRacket(q) or nil
    local tee = shirt(q, t.dive, head)
    local ax, ay = A.anchor(q, S)
    if ax and not t.dive then
      stamp(q, racket, PRINT[view], ax, ay)
      if view == "front" then
        -- The cap's brim: the lowest row with 4 or more standard reds across his face, 8 to 13 rows above the collar
        -- (A17's is 10). The glasses go on the row under it, as A17 drew them: the collar bobs a little differently
        -- from his head, so its anchor alone puts them a row off in some frames.
        local brim
        for y = ay - 13, ay - 8 do
          local n = 0
          for x = ax - 8, ax + 4 do if S.toShirt[L.at(q, x, y)] then n = n + 1 end end
          if y >= 0 and n >= 4 then brim = y end
        end
        local gy = brim and (brim + 1) or (ay - 9)
        -- reds on his face under the brim (the generator's shading on the nose and ears) become skin; the cap keeps
        -- its reds. Then the glasses.
        for y = gy, ay - 1 do for x = 0, q.w - 1 do
          if y >= 0 and S.toShirt[q.px[y][x]] then q.px[y][x] = I("skin 4") end
        end end
        if not brim then print("  (no brim found: glasses from the collar)") end
        stamp(q, racket, PRINT.glasses, ax, gy - PRINT.glasses.box[2], true)
      end
    end
    -- where this frame goes: the file's source pose has its feet on the pivot; every frame's soles on the ground line;
    -- the runs are steadied by the polo's anchor (the generator drifts them across the cell)
    local base = cleanFrame(name, 1)
    local fx = L.feetX(base)
    local _, _, _, soles = L.bounds(q)
    local dx = math.floor(PIVOT_X - fx + 0.5)
    if t.runs then
      if not anchors[name] then
        local b = copy(base)
        shirt(b, false)
        anchors[name] = A.anchor(b, S)
      end
      if ax then dx = dx + anchors[name] - ax end
    end
    local dy = PIVOT_Y - soles
    frames[#frames + 1] = { q = q, dx = dx, dy = dy, ms = t.ms[n] or t.ms[#t.ms], tag = t.name, n = n, ax = ax, ay = ay }
    if t.contact == n then
      racketPoints[t.name] = racket and { math.floor(racket.x + dx + 0.5), math.floor(racket.y + dy + 0.5) } or nil
    end
    print(string.format("%-11s %2d  %-11s src %2d  polo %4d px  anchor %s  ball %s", t.name, n, name, f, tee,
      ax and string.format("%d,%d", ax + dx, ay + dy) or "-",
      racket and string.format("%d,%d (%d px)", math.floor(racket.x + dx + 0.5), math.floor(racket.y + dy + 0.5),
        #racket.list) or "none"))
  end
  t.last = #frames
end

-- A19: one trophy (and the hands holding it) for every trophy frame, from frame TROPHY_KEY, as a8z-build.lua, but
-- lined up on the polo's anchor (the bob moves the collar and the head together) instead of the plinth's bottom.
local TROPHY_HALF = 26   -- columns either side of the centre line taken as trophy and hands
for _, t in ipairs(TAGS) do
  if t.trophy then
    local K = frames[t.first + TROPHY_KEY - 1]
    local khead = headFromSoles(K.q)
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
      end
      print(string.format("trophy %d  anchor %d,%d  offset %d,%d  head top (frame y) %d", i - t.first + 1, fr.ax + fr.dx,
        fr.ay + fr.dy, ox, oy, khead + oy + fr.dy))
    end
  end
end

local spr = Sprite(FRAME, FRAME, ColorMode.INDEXED)
spr:setPalette(L.asepritePalette(pal))
spr.transparentColor = 0
spr.layers[1].name = "alvarado"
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

spr:saveAs(R .. "art/character/alvarado.aseprite")
spr:close()
print("A18 build done, " .. #frames .. " frames")
