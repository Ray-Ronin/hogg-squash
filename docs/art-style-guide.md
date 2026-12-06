# Art style guide

Pixel art, original characters and courts, drawn in Aseprite. Sharper than the 1992 arcade but still clearly pixel art.

## 1. Internal resolution: **640×360** (decided)
The game draws to a 640×360 canvas and scales it up to fill the window (16:9, with bars in the margin colour).
At 1280×720 (2×), 1920×1080 (3×) and 2560×1440 (4×) every pixel is exact. Other sizes use sharp-bilinear scaling:
a whole-number upscale with no smoothing, then a smooth shrink to fit, so pixels stay sharp with slightly soft edges.
`?scale=int` keeps the largest exact whole-number scale instead, with a border. Art is still drawn for 640×360.

- That's 2× the arcade's detail in each direction, so a sprite has about 4× as many pixels to draw.
- 16:9: the court sits in the middle; the extra width holds the score panel, player names and Hogg branding (and a crowd, later).
- The physics doesn't care: the sim works in arcade units and is projected onto the 640×360 canvas.

## 2. Palette
- **Base it on Hogg colours: red, black and white** (see `theme.md`), plus court neutrals (light wood floor, white walls) and skin/hair tones.
- One shared, limited palette (around 32–48 colours) for everything, so characters, court and UI look like they belong together. Aseprite can lock sprites to it.
- Court: white walls, red lines, light wood floor (like the Hogg courts). Bright and readable. The **ball must stand out from every background** (walls and floor), with a dark shadow under it on the floor.
- Players: a darker outline (or selective outlining) so they read against the floor.

**The palette (A1, 2026-10-20):** `art/palette/hogg-squash.gpl`, 36 colours, 42 since S15's skin and hair tones, 47 since A7z's Coach Zain entries, 50 since A13's Mr. Sells entries, still 50 after A17's Mr. Alvarado, who reuses Mr. Sells's shirt entries (hex values in `theme.md`). Load it in Aseprite and keep sprites in indexed mode on it. Characters use only the neutrals, reds, skin and hair (and a finalized character's own shirt entries); wood, glass, effects and the Mission colours are for the court and UI. New colours go into the `.gpl` file (up to 64), never ad hoc.

**Kit swap (P2 / CPU, white and black):** recolour these palette entries, and nothing else:

| P1 (Hogg red) | → P2 / CPU (white) |
|---|---|
| red 1 `#4a0610` | grey 1 `#5a5962` |
| red 2 `#7a0a14` | grey 2 `#8a8a94` |
| tin `#a50d26` | grey 3 `#b4b4bc` |
| Hogg red `#c8102e` | white kit shade `#e6e6ea` |
| kit red `#e8202a` | front wall `#f4f4f0` |
| red highlight `#ff5a52` | white `#ffffff` |

**A character's own kit (S15b):** a roster entry may carry `kit`, its own [from, to] list, which replaces the table above for its P2 / CPU kit (kit 0 is always the sheet as drawn). A character in the usual red kit has none and gets the table. Use the colours as they are on the sheet and in the `.gpl`: a swap of a colour that isn't there silently does nothing (`test/roster.test.js` checks every entry against its sheet).

## 3. Sprites needed for v1 (one character)
Viewed from behind, like the arcade.

| Animation | Notes |
|---|---|
| Ready / idle | waiting stance, knees bent |
| Run left/right, run toward front/back | may share frames with mirroring |
| Forehand swing | timing matters: the contact frame must be clear |
| Backhand swing | |
| Serve | |
| Dive + get up | dive reach plus recovery lockout |
| Celebrate / dejected | optional for v1 |

**Height and sizes (decided in A1):** on screen the character is **70 px tall at the front wall to 100 px at the back** (`heightAt` in `js/render/actors.js`). The art is drawn and cleaned **at 100 px only** (head to soles; the racket may stick out above), and the game scales it to the exact height at draw time **with smoothing on** (`docs/decisions.md`, "Sprites: one 100 px sheet, scaled smoothly"). So each animation is one sheet, `player-100.png` + `.json`, with a `feet` slice whose pivot is the ground point between the feet.

**The sheet as built in A2 and A3** (`public/hogg-squash/assets/player-100.png` + `.json`, from `art/character/player.aseprite`; rebuild with `art/tools/a2-build.lua` (hand fixes in `a2-fixes.lua`), export with `art/tools/a2-export.sh`): indexed (palette-locked), 73 frames of 150×150 px in rows of 8, Aseprite JSON array with `frameTags` and the `feet` slice (pivot at x 73, y 148 in the frame). Every frame is at A1's scale (×100/123), with the soles on the same line. The frames grew in A3 because the dive lies across 148 px and the overhead's racket reaches 48 px above the head. In A2 they were 62×115 with the pivot at x 27, y 113; A2's frames are pixel-for-pixel the same relative to the pivot.

Tags that play once have `"repeat": "1"`; tags with a contact frame have `"data": "contact=<n>"`, where n is the 0-based frame within the tag (the same number as in the frame name, e.g. `forehand 3`). Mirror a tag about the `feet` pivot (x → 2 × 73 − x), not the frame centre.

**Racket slices (S8b):** each swing tag (`serve`, `forehand`, `backhand`, `overhead`, `dive`) has a 1×1 slice `racket <tag>` on the racket head's centre in its contact frame (frame pixels: serve 59,65; forehand 111,69; backhand 59,66; overhead 79,15; dive 129,128). The game shifts a swinging sprite so this point meets the ball (`docs/decisions.md`, "Racket height at contact"). They are data only: `art/tools/racket-slices.lua` adds them to `player.aseprite` (and `a2-build.lua` calls it), and the exported PNG is unchanged.

| Tag | Frames | Timing | Notes |
|---|---|---|---|
| `ready` | 8 | 125 ms each, loop | a small knee bounce |
| `run_side` | 7 | 75 ms each, loop | runs to the right, facing the front wall; the game mirrors it for left |
| `run_up` | 7 | 75 ms each, loop | toward the front wall |
| `run_down` | 7 | 75 ms each, loop | backpedalling, still facing the front wall |
| `serve` | 6 | 40, 40, 42, 64, 64, 64 ms, once | the sim's swing: contact on frame 4 at 122 ms, back to `ready` at 314 ms |
| `forehand` | 8 | 40, 40, 42, then 39, 38, 38, 38, 39 ms, once | racket back high on the right, contact on frame 4 (122 ms) with the racket out to the right at shoulder height, follow-through across to the left; done at 314 ms (`SWING`) |
| `backhand` | 8 | as `forehand` | racket taken back behind the head to the left, contact on frame 4 (122 ms) with the racket on the left at shoulder height, follow-through out to the right; done at 314 ms |
| `overhead` | 8 | as `forehand` | racket dropped behind the back, contact on frame 4 (122 ms) with the racket straight up; in frames 5–7 the follow-through passes in front of the body, so the racket is mostly hidden for about 115 ms |
| `dive` | 14 | 40, 40, 42, 100, 6 × ≈230, 4 × 100 ms, once | dives to the right (mirror it for left): lunge, full stretch on contact (frame 4, 122 ms), lies flat 1.4 s with the racket on the floor, springs back up; done at 2003 ms (`DIVE`, 115 sim frames) |

The runners stand up straighter than the crouched ready pose, so their heads are 4–10 px higher at the same scale. That is the pose, not a size change. Mirrored, `run_side` and `dive` hold the racket in the left hand.

**Optional tag (S15b):** `front_ready`, the character from the front (it must loop; the same `feet` pivot). The select screen plays it on the cards and the big figures when a sheet has one, and `ready` from the back when it doesn't. The game never plays it in a match.

**Optional tag (A19z, 2026-11-17): `trophy`**, the character from the front holding A12's gold trophy up in both hands, for the champion screen: **8 frames, 125 ms each, looping**, a small happy bounce, the same `feet` pivot, the same height as `front_ready` (head to soles), squeezed to the same width as the character's `front_ready`. The trophy is the same in every frame, about 31 px tall from the cup's rim to the plinth's bottom (half the champion screen's standing trophy, 84 px), and it must stay inside the 150 × 150 frame at the top of the bounce (Zain's reaches y 0). Its colours are the ones A12's trophy uses: the gold (white, flash, flash shade, hair blond and blond dark, hair auburn dark), the reds and the blacks. A character's own shirt entries stay on the shirt only, as in every tag. **S20 (2026-12-05) shows it:** the champion screen plays it in the champion's kit, in the middle of the red line, with no standing trophy, placed by the `feet` pivot; it is optional in the sheet check like `front_ready` (it must loop and have frames). A sheet without it stands beside the standing trophy. A19 gives the other characters the same tag. *(A19, 2026-12-01: Mr. Alvarado and Mr. Sells have it too, frames 81–88 of their sheets; their trophies are about 28 and 32 px tall. Adam, a placeholder for Mr. Canales, has none; Mr. Canales gets his when A15 / A16 come back. A16, 2026-12-05: Mr. Canales has it, frames 81–88 of his sheet.)*

**Heights (S15b):** every frame is scaled by the same factor (`ART_HEIGHT` stays 100), so a character drawn taller plays taller. A finalized character may be about 94 to 108 px head to soles in the 150 × 150 frame; Coach Zain is 106. Play is unchanged.

The v1 character is an **adult player in red and black**. The CPU and P2 in versus use the same character, **palette-swapped** (different shirt colour). No second character needed.

Also needed: the ball + shadow, landing marker, front-wall impact ring, the court (front wall, side walls, floor and lines, tin; **no back wall or crowd in v1**), score panel, a bitmap font, POINT / OUT / FAULT / GAME text, and simple menu screens.

**The court (A4):** `public/hogg-squash/assets/court.png`, 640×360, indexed on the shared palette, painted to the frozen `wide` camera only (`docs/decisions.md`, "FROZEN"). It is built by `art/tools/a4-court.lua` into `art/court/court.aseprite`: layers `margin`, `floor`, `walls`, `boards`, `lines`, plus a hidden `code court (reference)` (the game's code-drawn court, exported from the browser as `art/court/court-code.png`). The script inverts the game's projection at 6×6 samples per pixel: a surface wins a pixel by majority (the canvas's 50% edge), a line wins it at 35% coverage, so the thinnest floor lines (under 1 px deep) stay unbroken. Of the code's 3,242 line pixels, 99.8% are painted as lines, and every painted line pixel is within 1 px of a code line (`art/mockups/a4-court-compare.png`). The floor is a SpriteCook maple texture mapped in perspective (boards about 0.25 m, running front to back), pulled towards the plain floor colour (halfway at the back, 85% at the front wall) and locked to the five wood colours. Hand touches: a grey seam in the front corners and along the foot of the side walls, and faint ball marks on the front wall. The glass edge is the floor's last 2 px in glass blue. **Moving the camera means re-running the script** (its camera and line constants are copied from `projection.js` and `court-rules.js`).
- **Wall boards (the owner's call, A4):** a Hogg red board low on each side wall (z 70–178, 0.14–0.77 m up), white lettering "HOGG" on the left wall and "RAZORBACKS" on the right, so they read "HOGG … RAZORBACKS" across the court. A thin Mission Success orange-and-teal stripe runs along the bottom of each. The letters are our own 5×7 blocky font, spaced evenly on screen (not in metres), so the far end stays readable. **No school logo** (open question 6).

**The effects (A4):** `public/hogg-squash/assets/fx.png` + `fx.json` (Aseprite JSON array, frames named `<tag> <n>`), from `art/fx/fx.aseprite` (built by `art/tools/a4-fx.lua`, exported by `art/tools/a4-export.sh`, previews by `a4-preview.lua`). 48×48 frames; every item is centred on the `centre` slice pixel (24, 24) (odd sizes reach half a pixel further right and down). Hand-drawn, no credits.

| Tag | Frames | Notes |
|---|---|---|
| `ball` | 5 | diameter 3, 4, 5, 6, 7 px (`data` `d=3,4,5,6,7`): the game's 0.05 m ball, so 3 px below z 36, 4 to z 103, 5 to 145, 6 to 174, 7 beyond. Outline black with a grey shine (the two smallest are all outline black, for contrast on the tin). Checked on every background: `art/mockups/a4-ball-contrast.png` |
| `shadow` | 5 | one per ball size, 4–8 px wide (the code's 1.2 r × 0.5 r ellipse), wood 1 with a wood 2 rim from 6 px; opaque, so no alpha needed |
| `landing` | 5 | the code's 0.3 m floor ring with its 2×2 dot, foreshortened as at z 40, 80, 115, 145, 172 (`data`); pick the nearest |
| `ring` | 6 × 58 ms, once | front-wall impact ring, radius 3 → 15 px over the code's 20 sim frames, Hogg red fading through red highlight and grey to a dotted near-white |
| `sparkle` | 4 × 35 ms, once | contact starburst over the code's 8 sim frames, flash yellows, a white core on the first frame |

**The font (A5):** `public/hogg-squash/assets/font.png` + `font.json`, from `art/ui/font.aseprite` (built by `art/tools/a5-font.lua`; the glyphs and styles are in `art/tools/a5-lib.lua`; preview `art/mockups/a5-font.png`). Our own lettering: the A4 boards' blocky 5×7 capitals, plus lowercase (descenders 2 px), 0–9 (all 5 px wide, so scores line up) and `- – : . ! ? ' , / ( ) < > +`. Bigger sizes double the 5×7 letters with a Scale2x-style rule that adds pixels on diagonal steps only (smooth diagonals, square corners). The game never tints: each font is one size in fixed colours.

| Font | Capitals | Look | For |
|---|---|---|---|
| `small`, `small-grey`, `small-dark`, `small-red` | 7 px | plain white, grey 2, black kit, Hogg red; 1 px apart | HUD labels, wall notes ("P1's point"), menus' small print |
| `large-white`, `large-red` | 14 px | 2×, 1 px outline, 1 px drop shadow (Hogg red under white, grey 3 under red) | names, menu items, "P1 WINS 11–9" |
| `huge-white`, `huge-red` | 28 px | 4×, outline, 2 px drop shadow, a red highlight along the tops of the red letters | the score digits in the margins |

`font.json` is `{ image, fonts: { <name>: { height, baseline, spacing, space, glyphs: { <char>: [x, y, w] } } } }`: every glyph of a font is `height` px tall at sheet (x, y), w wide. Draw it at the pen position and advance by w + `spacing` (0 for `large`, 2 for `huge`: the outlines touch); a space advances by `space` + `spacing`. `baseline` is the row just under the capitals. Characters missing from the font must be avoided (or upper-cased).

**The UI pieces (A5):** `public/hogg-squash/assets/ui.png` + `ui.json` (Aseprite JSON array, one frame, with slices), from `art/ui/ui.aseprite` (built by `art/tools/a5-ui.lua`, exported by `art/tools/a5-export.sh`; preview over the court `art/mockups/a5-ui.png`).

| Slice | Size | Notes |
|---|---|---|
| `score panel p1`, `score panel p2` | 66 × 84 | for the 78 px margins (6 px each side). Header in the kit colour (Hogg red for P1, white for P2 / CPU), black body. Sub-slices `… name` (62 × 20, the header), `… score` (62 × 42) and `… serve` (62 × 14) are where to centre the name (`large-white` on P1's red, `large-red` on P2's white), the score (`huge-white`) and the serve tag |
| `serve` | 46 × 11 | the serve indicator: a red tag with a ball and SERVE |
| `serve ball` | 7 × 7 | the ball alone (a bullet or a small serve marker) |
| `panel dark`, `panel light` | 24 × 24, 9-slice | the slice's `center` is the stretchable middle (4 px borders). Dark: black with a red frame, for the margins ("FIRST TO 11 / WIN BY 2") and menus. Light: front-wall white with a red frame |
| `highlight` | 16 × 14, 9-slice | the bar behind the selected menu row |
| `cursor` | 8 × 11 | a red arrow pointing right; mirror it for left |
| `callout POINT`, `OUT`, `TIN`, `DOWN`, `GAME`, `WINS` | 62–110 × 32 | front-wall callouts in the 28 px red lettering |
| `callout DOUBLE BOUNCE` | 107 × 52 | the second-bounce callout (the reason `notUp`), on two lines, a size smaller (21 px capitals, the lettering tripled) so it fits the 220 px wall (the owner's wording) |

**The title (A5):** `public/hogg-squash/assets/title.png`, 640×360, from `art/ui/title.aseprite` (built by `art/tools/a5-title.lua`; preview with a sample menu `art/mockups/a5-title.png`). A squash front wall seen square on (out-line, faint ball marks, tin, a strip of maple floor), the "HOGG SQUASH" logotype (the lettering at 8×, 2 px outline, a 5 px drop: HOGG red on black, SQUASH black on red) and, on the right, the school's Hogg Razorbacks shield (the owner's file `art/ui/hogg-logo-source.png`, area-averaged to 240 px and locked to the neutrals and reds). **The menu goes in x 44–350, y 196–292** (the `menu` slice in `title.aseprite`). The hidden `mascot` layer is the unused SpriteCook razorback.

**The tournament (A12, 2026-11-14):** `public/hogg-squash/assets/tournament.png` + `tournament.json` (Aseprite JSON array, one frame, with slices and pivots), from `art/ui/tournament.aseprite` (built by `art/tools/a12-tournament.lua`, exported by `art/tools/a12-export.sh`; preview `art/mockups/a12-trophy.png`). Hand-drawn, no credits. The screens' look is `decisions.md`, "Tournament", "The look (A12)"; the mockups over the game are `art/mockups/a12-bracket-16.png`, `-8`, `-4`, `-2`, `a12-round-card.png`, `a12-round-cards.png` and `a12-champion.png`, drawn with the game's own font, panels and sheets by `art/tools/a12-mock.js` (open `?dev` from `art/tools/a12-mock-server.mjs`, launch config `a12-mock`; the code to copy from for S18).

| Slice | Size | Pivot | Notes |
|---|---|---|---|
| `trophy` | 64 × 84 | 32, 83 (the plinth's bottom centre) | the gold cup, two handles, a Hogg red band, on a black plinth with a red plate lettered HOGG, for the champion screen |
| `trophy small` | 21 × 25 | 9, 24 | the same cup redrawn small (not shrunk), for the middle of the bracket |

- **Gold, from colours already in the palette** (it is at 47 of 48): white (the glint), flash, hair blond, flash shade, hair blond dark (Will's unused blond tones), and hair auburn dark for the inside of the cup. The cup is drawn in the neutrals and turned to gold at the end of the script (`goldify`), so its shading is the silver ramp's.
- **Everything else is drawn at run time** from A5's pieces (no new sheet art): the bracket's slots are `black kit` boxes with a 1 px frame (grey 2 while in, black kit light when out or open, Hogg red for a human, a 2 px kit red frame for the next match) and a 2 px Hogg red bar on a human's outer side; the lines are grey 1 while open, and a winner's 2 px white (kit red for a human); the text is the `small` fonts. The round title cards are `panel dark` across the front wall (x 120, 400 wide) with the round's name in `huge-red`. In the mockups at 640 × 360, the bracket's first-round slots are 76 × 24, later ones 44 × 13, the champion's 60 × 13, from y 48 to 228 (16 players) or 208.
- **No face crops yet** (the owner's call): Ronin, Adam and Ben have no front view. When characters with front views come, a face crop from `front_ready` can go in the first round's slots.
- **Holding the trophy** (the owner's call): future finalized characters get a pose holding the trophy for the champion screen (`plan-v2.md`, "Finalized characters"); the others stand beside it. *(A19z, 2026-11-17: Coach Zain's is made, the `trophy` tag in §3; A19, 2026-12-01: Mr. Alvarado's and Mr. Sells's too (Adam, a placeholder, has none); A16, 2026-12-05: Mr. Canales's; S20, 2026-12-05: the champion screen shows it, the champion holding the trophy in the middle of the line in place of the standing one.)*

## 4. Pipeline: SpriteCook + Aseprite
1. **SpriteCook** (AI generation): concept art, a base character sprite, first-pass animations, court pieces and UI. Use the same style reference images on every request so assets stay consistent.
2. **Aseprite** (cleanup, done by Claude through the Aseprite connection): AI output always needs fixing for a game: lock it to our palette, fix the size so the character is the same height in every frame, line up the feet, remove stray pixels and blur, and tidy the timing of the contact frame.
3. One `.aseprite` file per character, with **tags** for each animation and a **slice or pivot** marking the feet (ground contact point).
4. Export: **spritesheet PNG + JSON (array, with tags)**. Both Phaser and a plain-Canvas loader can read this.
5. Source `.aseprite` files go in the repo (e.g. `art/`); exported PNG/JSON go in `public/hogg-squash/assets/`.
6. **Scripted cleanup (A1):** `art/tools/pixel-lib.lua` does the first pass from a SpriteCook still to a clean sprite at an exact height: crop, area-average downscale, alpha cut at 50%, nearest palette colour (character colours only), 1 px outline, stray-pixel removal. `art/tools/a1-build.lua` shows how it's used. Hand fixes come after it.
7. **Style reference:** SpriteCook concept 4 from A1 (asset `db1eb2a8-7816-44de-b78a-ee5810bd5790`) is the reference for every later character generation; pass it as `reference_asset_id` or `style_asset_ids`.

**SpriteCook account (checked 2026-10-18):** free tier, **0 credits**. Still images cost roughly **5–25 credits each** depending on model and quality (e.g. GPT 2.5 Flare: 5 low / 8 medium / 25 high at 1K; it supports pixel art and transparency). Animations cost more. Credits are needed before any generation.
**Update (2026-10-20, A1):** the account is now on the Apprentice tier (800 credits when A1 started). A1 spent 32 (`art/spritecook-manifest.md`). Flare bills a non-square 1K image as 2K and adds 8 credits per reference image.
**After A5 (2026-10-22):** 488 credits (A4 spent 8, A5 32).
**After A7z (2026-11-07):** 296 credits (A7z spent 192). **Flare bills each reference image once per variation**, not once per job: 4 variations with 3 references cost 4 × (8 + 3 × 8) = 128.
**After A8z (2026-11-08):** 96 credits (A8z spent 200). An animation is still 20 credits on pixel-engine v1.1, whatever the frame count. **Pixel animation sources must be 256 px or smaller** (a larger one is refused, free of charge), and cells stop at 256 px, so a 256 px source gets no edge margin.
**After A17 (2026-11-25):** 1,828 credits (172 before A17, topped up to 2,020, now the Adventurer tier; A17 spent 192).
**After A18 (2026-11-30):** 1,688 credits (1,888 before A18; A18 spent 200, no re-runs). A 250 px concept animates as it is.
**After A19z (2026-11-17):** 28 credits (A19z spent 68). Animation sources must also be between 1:2 and 2:1 (a tall, narrow still is refused at no charge: pad it to a square). An edit (`edit_asset_id`) can't take a `reference_asset_id` too; pass the reference as a style image, billed the same.
**After A19 (2026-12-01):** 1,456 credits (A19 spent 232).
**After A15 (2026-12-04):** 1,072 credits (A15 spent 384: two concept rounds, 192, and four rounds of still edits for the owner's look changes, 192). A still edit bills the edited image as a reference: 2 × (8 + 8) = 32 with no style images.

## Characters (S15)
The roster is `public/hogg-squash/assets/characters.json`, in order: since A16 Mr. Alvarado (in Ronin's place), Mr. Canales (in Adam's place), Mr. Sells (in Ben's place) and Coach Zain, all four on their own sheets, so no character uses a recolour any more (S20 kept the support, tested on Ronin's old recolour as a test entry); before A16 the roster was Mr. Alvarado, Adam (a recolour of `player-100`, as drawn), Mr. Sells and Coach Zain, the three on their own sheets (from S15b to A14 the third was Ben, a recolour; until A18 the first was Ronin, a recolour) (A7–A10 stay on hold; new bodies come one at a time as finalized characters). A recolour is a list of [from, to] palette colours: **skin** applies everywhere, **hair** only to the head (the largest blob of the sheet's two hair colours in each frame, which are also the shorts' shading). The white kit is the kit swap above, on top. A recolour must not use the kit's reds. Preview: `art/mockups/s15-roster.png` (both kits, ready, forehand contact, dive).

| Character | Skin (skin 6 → skin 1 become) | Hair (`hair`, `hair dark` become) |
|---|---|---|
| Ronin (replaced by Mr. Alvarado in A18; his auburn tones are now the football's, and his recolour stays as a test entry) | skin 7, 6, 5, 4, 3, 2 | auburn `#8a4a24`, auburn dark `#5c2e18` |
| Adam (P2's start) | as drawn | as drawn |
| Ben (replaced by Mr. Sells in A14) | as drawn | hair dark, outline |
| Will (replaced by Coach Zain in S15b; his blond tones stay in the palette, unused) | skin 8, 7, 6, 5, 4, 2 | blond `#d9b060`, blond dark `#a87e3c` |

**Coach Zain (A7z, 2026-11-07), the first finalized character** (`plan-v2.md`, "Finalized characters"): his own body and art, in the roster since S15b in Will's place. The concept is `art/character/zain.aseprite` (built by `art/tools/a7z-build.lua` from SpriteCook back concept 3 and front concept 1, `art/spritecook-manifest.md`), 150 × 150 frames with the `feet` pivot at 73, 148 like `player-100`: frame 1 `ready` (from the back), frame 2 `front_ready` (from the front, squeezed to 90% width). Previews: `art/mockups/a7z-print.png` (the print at 4×), `art/mockups/a7z-zain.png` (beside Ronin on the court).

| | |
|---|---|
| Height | 106 px head to soles (the others 100), slimmer: 58 px wide from the back, 62 from the front |
| Skin | skin 0, 1, 2, 2b, 3, 4 (`#2a1710 #3e2216 #6b3a24 #7f4529 #9c5232 #c46a40`), drawn in; no recolour |
| Hair and beard | hair dark, hair (short, faded at the sides; short full beard) |
| P1 shirt | black Hogg Squash Team shirt in its own entries: `shirt black` `#26252a`, `shirt black light` `#3b3a41`, used nowhere else |
| Print, back | a red boar's head (kit red, red 2, a white tusk) between the shoulder blades, over SQUASH down the spine in `shirt print` `#dcdce0`, 3 × 3 capitals (the shirt is 31 rows from collar to hem, so 4-row letters don't fit with the boar) |
| Print, front | on his left chest: four `shirt print` letter blocks ("HOGG") over a kit red and a Hogg red line ("SQUASH TEAM") |
| Shorts, socks, shoes | black kit, white, as everyone's |

**His `kit` swap (in `characters.json`, replacing the standard one):** `[["#26252a", "#e6e6ea"], ["#3b3a41", "#ffffff"], ["#dcdce0", "#252429"]]` (A7z wrote `#262529` by mistake; S15b corrected it to the palette's and the sheet's colour): the shirt turns white (shirt black → white kit shade, its highlight → white) and the print black; the reds (the boar, the chest lines, the racket, the shoe trim) stay red and the shorts stay black.

**His sheet (A8z, 2026-11-08):** `public/hogg-squash/assets/zain-100.png` + `.json`, from `art/character/zain.aseprite` (built by `art/tools/a8z-build.lua`, exported by `art/tools/a8z-export.sh`, previews by `art/tools/a8z-preview.lua`): 81 frames of 150 × 150 px in rows of 8, the nine tags, frame counts, timings and contact frames of §3, plus `front_ready` (8 × 125 ms, loops, from the front, squeezed to 90% width). The source frames for each tag are in `art/spritecook-manifest.md`.
**Since A19z (2026-11-17)** it also has `trophy` (frames 81–88, §3's optional tag), built by the same script from `art/spritecook/a19z/trophy.png`, so 89 frames (1200 × 1800, 75 KB). Frames 0–80 are unchanged pixel for pixel. Previews: `art/mockups/a19z-trophy.png` (beside A12's trophy as the champion screen draws it, and every frame in both kits), `a19z-trophy-p1.gif`, `-p2.gif` (`art/tools/a19z-preview.lua`).

| Racket slice | Frame pixels | |
|---|---|---|
| `racket serve` | 58, 74 | on his left, at chest height |
| `racket forehand` | 117, 75 | out to the right at shoulder height |
| `racket backhand` | 39, 75 | out to the left at shoulder height |
| `racket overhead` | 97, 53 | up on the right, beside his head (the racket's top is level with his crown), lower than `player-100`'s 79, 15, which is straight up. How it looks in play: `plan-v2.md`, S15b's Session log entry |
| `racket dive` | 118, 130 | on the floor at the end of the right arm |

**Mr. Sells (A13, 2026-11-23), the second finalized character** (`plan-v3.md`, A13): his own body and art, replacing Ben in A14. The concept is `art/character/sells.aseprite` (built by `art/tools/a13-build.lua` from SpriteCook back concept 4 and front concept 2, `art/spritecook-manifest.md`), 150 × 150 frames with the `feet` pivot at 73, 148 like `player-100`: frame 1 `ready` (from the back), frame 2 `front_ready` (from the front). Previews: `art/mockups/a13-print.png` (the tee at 4×, both colours), `art/mockups/a13-sells.png` (beside Coach Zain on the court, both kits).

| | |
|---|---|
| Height | 96 px head to soles (the others 100), heavy: 68 px wide from the back, 66 from the front |
| Skin | skin 4, 5, 6, 7 (fair), drawn in; no recolour |
| Hair, beard and glasses | hair dark, hair, grey 1 and 2 (short, going grey; short full beard; dark rectangular glasses, seen from the front) |
| P1 shirt | the red Hogg Middle School spirit tee in its own entries: `shirt red shade` `#960e1e`, `shirt red` `#d21a28`, `shirt red light` `#f04842` (unused so far), used nowhere else |
| Print, back | SELLS in white 3 × 5 capitals with an outline ring across the shoulders, over a small boar's head (red 2, red 1, a white tusk) ringed in white |
| Print, front | centred on the chest: a side-on boar (red 2, red 1) ringed in white, HOGG in red 2 3 × 4 capitals ringed in white, and MIDDLE SCHOOL as a broken white line |
| Shorts, socks, shoes | black kit, white, as everyone's |

**His `kit` swap (in `characters.json` since A14, replacing the standard one):** the tee turns black, as the store's black tee; the print stays: `[["#960e1e", "#252429"], ["#d21a28", "#3a3940"], ["#f04842", "#5a5962"]]`. **Name:** "Mr. Sells" is 80 px in `large-white`, wider than the 62 px name slot, so his entry uses the short name "Sells" (48 px; the owner's call, 2026-11-23).

**His sheet (A14, 2026-11-23), with a trombone:** the owner's call, after the racket version was made: **he plays with a brass trombone instead of a racket**, swung like one. `public/hogg-squash/assets/sells-100.png` + `.json`, from `art/character/sells.aseprite` (built by `art/tools/a14-build.lua`, exported by `art/tools/a14-export.sh`, previews by `art/tools/a14-preview.lua`): 81 frames of 150 × 150 px in rows of 8 (1200 × 1650, 86 KB), the nine tags, frame counts, timings and contact frames of §3, plus `front_ready` (8 × 125 ms, loops, from the front). In the roster since A14, in Ben's place. Previews: `art/mockups/a14-strips.png`, `a14-<tag>-p1.gif`, `-p2.gif`, `a14-review.html`.

**Since A19 (2026-12-01)** it also has `trophy` (frames 81–88, §3's optional tag), from `art/spritecook/a19/sells-trophy.png` by the same script, so 89 frames (1200 × 1800, 95 KB). Frames 0–80 are unchanged pixel for pixel. He is scaled head to soles from his head's top in the source pose (row 81: the trophy is above it), frame 1's trophy and hands are stamped into every frame lined up on the tee's anchor, and the trophy is quantized to A12's gold above his head. Previews: `art/mockups/a19-trophy.png` (with Mr. Alvarado and Coach Zain, beside A12's trophy as the champion screen draws it, and every frame in both kits), `a19-sells-trophy-p1.gif`, `-p2.gif` (`art/tools/a19-preview.lua`).
- **The trombone's colours** are A12's trophy gold (flash, hair blond, flash shade, hair blond dark, hair auburn dark, plus outline), so no new palette entries. The animator squeezes each file into about 22 colours and draws most of the brass in his skin's colours; the build finds it from the one dark brass brown each file has only on the trombone (and, in the front view, only left of his chest, where it always is), and puts it on the gold ramp by brightness.
- **The prints** are A13's, stamped afresh in every frame at the tee's top centre (`art/tools/a14-print.lua`); the dive keeps the generator's. Seen from the back he is 96 px head to soles, as in A13.

| Racket slice (the trombone's centre) | Frame pixels | |
|---|---|---|
| `racket serve` | 96, 51 | the trombone up over his right shoulder |
| `racket forehand` | 115, 58 | out on his right (the contact frame is `backhand.png` 9's) |
| `racket backhand` | 25, 72 | out to the left at shoulder height |
| `racket overhead` | 74, 45 | across above his head |
| `racket dive` | 112, 119 | on the floor at the end of the right arm |

**Mr. Alvarado (A17, 2026-11-25), the third finalized character** (`plan-v3.md`, A17): his own body and art, replacing Ronin in A18. The concept is `art/character/alvarado.aseprite` (built by `art/tools/a17-build.lua` from SpriteCook back concept 1 and front concept 2, `art/spritecook-manifest.md`), 150 × 150 frames with the `feet` pivot at 73, 148 like `player-100`: frame 1 `ready` (from the back), frame 2 `front_ready` (from the front). **He holds an American football from the concept on**, swung like a racket in A18. Previews: `art/mockups/a17-print.png` (the top half at 4×, both polos), `art/mockups/a17-alvarado.png` (beside Coach Zain and Mr. Sells on the court, both kits).

| | |
|---|---|
| Height | 96 px head to soles (the others 100), average build: 56 px wide from the back, 61 from the front |
| Skin | skin 2, 3, 4, 5, 6 (light-medium tan), drawn in; no recolour |
| Hair, beard and glasses | hair dark, hair (short black hair under the cap; a moustache joining a goatee, a beard shadow); glasses like Mr. Sells's (the owner's call): a grey 1 bar across the face, black kit light lens sides, hair dark pupils |
| Cap | a Hogg cap worn forwards: black crown (black kit, hair dark), red brim (Hogg red, tin), a small razorback on the front (red 2, red 1, tin); the standard reds, so it's the same in both kits. From the back only the black crown shows |
| P1 shirt | his red Hogg football coach's polo, in Mr. Sells's three shirt entries (`shirt red shade`, `shirt red`, `shirt red light`), used nowhere else on his sprite |
| Print, back | COACH in white 3 × 5 capitals ringed in outline across the shoulders (as SELLS); no number |
| Print, front | on his left chest: a small boar (red 2, red 1) ringed in white, over a white line for HOGG FOOTBALL |
| Football | hair auburn, hair auburn dark (Ronin's tones, free once he leaves), hair dark, with white, grey and white kit shade laces and stripes; drawn about the size of a racket head |
| Shorts, socks, shoes | black kit, white, as everyone's |

**His `kit` swap (in `characters.json` since A18):** Mr. Sells's, so the polo turns black and the prints and cap stay: `[["#960e1e", "#252429"], ["#d21a28", "#3a3940"], ["#f04842", "#5a5962"]]`. **Name:** "Mr. Alvarado" is 120 px in `large-white` ("Alvarado" alone 88), wider than the 62 px name slot. **The owner's call (A18): no short name; his name goes on two lines** ("Mr." over "Alvarado"), which only fits in the `small` font (12 and 43 px; "Mr. Alvarado" on one line is 60). **As built (S19b, 2.19.1):** the score panel draws it so (white on P1's red header, red on P2's white one), and so does his characters-screen card (two lines under the card, inside a picked card's 54 px frame); the big figure, the wall's notes, the result line, the bracket and the champion screen show "Mr. Alvarado" on one line. The round title card shows a bot as "BOT 4 Alvarado" (the whole line is too wide there) and a person as "P1 Mr. Alvarado". Any later name with a space and no short name gets the same treatment.

**His sheet (A18, 2026-11-30), with his football:** `public/hogg-squash/assets/alvarado-100.png` + `.json`, from `art/character/alvarado.aseprite` (built by `art/tools/a18-build.lua`, exported by `art/tools/a18-export.sh`, previews by `art/tools/a18-preview.lua`): 81 frames of 150 × 150 px in rows of 8 (1200 × 1650, 67 KB), the nine tags, frame counts, timings and contact frames of §3, plus `front_ready` (8 × 125 ms, loops, from the front). In the roster since A18, in Ronin's place. One round of animations from A17's two concepts as they are. Previews: `art/mockups/a18-strips.png`, `a18-<tag>-p1.gif`, `-p2.gif`, `a18-review.html`.

**Since A19 (2026-12-01)** it also has `trophy` (frames 81–88, §3's optional tag), from `art/spritecook/a19/alvarado-trophy.png` by the same script, so 89 frames (1200 × 1800, 74 KB). Frames 0–80 are unchanged pixel for pixel. As Mr. Sells's: scaled from the top of his cap in the source pose (row 76; the plinth touches the cap in some frames, so A19z's gap search can't find it), the trophy and hands of frame 1 stamped on the polo's anchor, his glasses stamped as in his other front frames; the cap's reds stay standard. Previews: `art/mockups/a19-trophy.png`, `a19-alvarado-trophy-p1.gif`, `-p2.gif`.
- **The football** is found in each frame from its leather. Each file has its own palette of about 24 colours, and the leather's darkest browns are also the polo's shadows, so the build takes each file's ball colours from its frame 1 (the concept's pose, the ball beside his right shoulder): the leather-like colours with most of their pixels there. Inside the ball's box, leather and lace pixels go onto hair auburn, auburn dark, hair dark and the whites (as A17), except his hand's lighter skin.
- **The prints and glasses** are A17's, stamped afresh in every frame at the polo's anchor (`art/tools/a18-print.lua`); the glasses go on the row under the cap's brim, found in each frame. The dive keeps the generator's print. The cap's reds stay the standard reds (a red patch in the top 14 rows of the figure isn't the polo).

| Racket slice (the football's centre) | Frame pixels | |
|---|---|---|
| `racket serve` | 67, 85 | swung up in front of his chest |
| `racket forehand` | 110, 90 | out on his right, arm extended |
| `racket backhand` | 43, 88 | out on his left, arm extended |
| `racket overhead` | 81, 58 | coming over his right shoulder beside his head |
| `racket dive` | 101, 121 | on the floor at the end of the right arm |

**Mr. Canales (A15, 2026-12-04), the fourth finalized character** (`plan-v3.md`, A15): his own body and art, replacing Adam in A16. The concept is `art/character/canales.aseprite` (built by `art/tools/a15-build.lua` from SpriteCook still edits back-edit-5 and front-edit-4, `art/spritecook-manifest.md`), 150 × 150 frames with the `feet` pivot at 73, 148 like `player-100`: frame 1 `ready` (from the back), frame 2 `front_ready` (from the front). **He holds a computer keyboard instead of a racket**, his hand around its lower end (no stick or handle), held up beside his shoulder. The owner's changes from his photo: short dark hair instead of the shaved head, CODING on the back, a closed smile (no teeth), the keyboard held high, small round ears. Previews: `art/mockups/a15-closeup.png` (the top half at 4×, both kits), `art/mockups/a15-canales.png` (beside Coach Zain, Mr. Alvarado and Mr. Sells on the court, both kits).

| | |
|---|---|
| Height | 100 px head to soles, a broad, wide stance: 78 px wide from the back, 88 from the front (keyboard included; the owner approved it) |
| Skin | skin 2, 3, 4, 5, 6 (warm light-medium tan, like Mr. Alvarado's), drawn in; no recolour |
| Hair and beard | hair dark, hair (short dark hair; a full short beard and moustache, seen from the front) |
| P1 shirt | the **standard kit**: a plain red Hogg tee in the kit reds, so no `kit` entry: the standard swap turns it white for P2 / CPU |
| Print, back | CODING in black kit 3 × 5 capitals across the shoulders (the I one column, the N four wide so it doesn't read as M); black kit isn't in the swap, so it reads on the red shirt and the white one, with no ring |
| Print, front | none |
| Keyboard | redrawn by hand: an outline edge, a black kit frame, grey 3 keys on black kit light every other pixel; none of these are in the swap, so it's the same in both kits |
| Shorts, socks, shoes | black kit, white, as everyone's |

**Name:** "Mr. Canales" is 110 px in `large-white` ("Canales" 78), wider than the 62 px name slot. **The owner's call (A15): no short name, on two lines like Mr. Alvarado's** ("Mr." over "Canales" in `small`, 12 and 38 px), which S19b's code already does for any name with a space and no short name.

**For A16:** animate back-edit-5 (`7c31ff74-…`, 232 px) for the nine back tags and front-edit-4 (`55b479d8-…`, 246 px) for `front_ready`, as they are (both under 256 px). CODING (at the shirt's top centre) and the keyboard are redrawn in every frame, as A18 stamped COACH; the back view's ears go from dark brown to skin. The closed smile is in the source, so nothing to stamp. His roster entry: `{ "id": "canales", "name": "Mr. Canales", "sheet": "canales-100" }` in Adam's place, no `kit`, no `short`.

**As built (A16, 2026-12-05):** his full sheet `canales-100` (`art/tools/a16-build.lua` → `art/character/canales.aseprite`, exported by `a16-export.sh`): 89 frames, the nine contract tags plus `front_ready` and `trophy` (frames 81–88), the `feet` pivot at 73, 148. **The owner's calls after the first build: a little skinnier and a little shorter**, so he is **95 px head to soles** (not 100; the sheet keeps its `canales-100` name) and squeezed to **85% width** (`HEIGHT` and `SLIM` in the build). The keyboard is found in each frame (its light keys among dark neutrals) and redrawn there in outline, black kit, black kit light and grey 3 (none in the swap, so it's the same in both kits); the `racket <tag>` slices sit on its centre (serve 95, 66; forehand 107, 72; backhand 47, 74; overhead 79, 49; dive 114, 131). CODING is restamped below his shoulder line in every back frame after the generator's lettering is cleared; his ears are recoloured to skin. His trophy's reds are Mr. Sells's shirt entries (outside the standard swap), so it stays red on the white kit. **In the roster in Adam's place**: the roster is Mr. Alvarado, Mr. Canales, Mr. Sells, Coach Zain. Previews: `art/mockups/a16-strips.png`, `a16-<tag>-p1.gif` and `-p2.gif`.

A new sheet must keep player-100's contract (§3; `SHEET_CONTRACT` in `js/render/roster.js`), or the game leaves its characters out with a console warning.

## 5. Still to settle (in the build)
- (Decided: character height 70–100 px on the smooth curve, art at 100 px, scaled smoothly; see §3.)
- (Decided: no back wall and no crowd drawn in v1.)
