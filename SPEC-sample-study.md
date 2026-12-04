# Visual study: alter.framer.photos (what v2 emulates)

Captured with headless Chrome at 1440x900 and 390x844, every 300px of scroll, plus DOM and computed-style inspection.
Frames: /workspace/iris-delcon-shots/sample/ · side-by-sides: /workspace/iris-delcon-shots/v2/compare/

## Hero ("Suit Up")
- Section 1980px (220vh) tall with a `position: sticky; top: 0` 100vh "Stage", so the hero stays **pinned for about 1080px** of scroll and then scrolls away.
- Layers, back to front:
  1. bg #07080a
  2. full-screen `<canvas>` drawing faint topographic contour lines
  3. a portrait PNG centered and bottom-anchored, about 90vh tall, with a bottom mask fade
  4. a "Fade" gradient over the bottom 38%
  5. names
  6. HUD
- Names: Big Shoulders at 22vw (316px), line-height .8.
  - Line 1 is outline-only (`-webkit-text-stroke: 2px rgba(237,237,240,.33)`), left-aligned, top at 22%.
  - Line 2 is solid accent, right-aligned, top at 50%, overlapping the portrait.
  - The column is inset 3vw.
- HUD:
  - viewfinder with 18px accent corner brackets, inset 3vw, starting 16px under the 72px fixed nav
  - "● FILE 001 / …" top-left and coordinates top-right (mono 11px, .14em tracking)
  - intro text bottom-left (300px wide) and a centered "Scroll to …" hint with a 36px animated line
  - 220px meter bottom-right: label + 000%, a 2px bar, then status
- Scroll choreography (0 → 1 over the pin):
  - a glowing horizontal **scan line** with a jagged "burn" edge across the portrait sweeps from the top of the head down
  - above the line the "suited" image is revealed (wipe); contour lines near the line light up in the accent color
  - both names **scramble** through glyphs (>, 7, Y, N, _, /) with horizontal glitch offsets, then resolve to the alter-ego words
  - meter counts 000 → 100%; status Civilian → Transforming → Suited
  - file tag switches to "FILE 001 / ALTER EGO"; the hint fades
- Mobile: same composition, names smaller and around the middle, portrait full width, meter and intro stacked at the bottom.

## Origin story
- 1620px section with a sticky stage. A large statement (about 64px, 1.1 line-height) lights up **word by word** from 20% opacity to white as you scroll, and accent phrases are italic in the accent color.
- Under it: a 1px progress line fills, and 4 location stops light up. The header counter goes 000 → 100%.

## Mission files (the "gallery")
- 4590px section (about 5.1 viewports) with a sticky 100vh "Pin" and a full-screen canvas.
- A **tunnel** of nested concentric rectangles (some in the accent color) recedes to a vanishing point and flows as you scroll.
- Each project image starts small deep in the tunnel (the *next* item is always visible small behind the current one).
- It scales up to a featured position, offset to one side. Then it keeps scaling past the camera with an **RGB-split / blur / scanline** look before it fades.
- Text per project: a big outlined index number (01), a huge uppercase title, and mono meta. The text alternates left and right with the image side.
- A vertical tick progress indicator sits on the right edge with the active tick highlighted.

## Power profile
- Not pinned. Left: list rows "PWR-0X | NAME | Active"; the active row is bright and nudged right, the others 50% dim.
- Right: a panel with "SCAN / PWR-0X · LIVE", a **pentagon radar** (5 stats) with a rotating sweep, then name, description and abbreviated stats ("CLA 092 SPE 070 …").

## Send the signal
- Dotted grid background. A huge staggered title: "SEND THE" on the left, "SIGNAL" pushed right.
- A **dithered glowing blob** (canvas) drifts and follows the pointer over the type.
- An availability tag top-right; small intro + large email bottom-left; social links bottom-right.
