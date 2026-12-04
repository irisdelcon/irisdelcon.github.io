# Iris Delcon — portfolio (v2)

Static site: plain HTML / CSS / vanilla JS. No build step, no dependencies.
Layout and scroll choreography modeled on alter.framer.photos (see SPEC-sample-study.md); all text and images are original placeholders.

Scroll effects: pinned hero "suit up" (scan line wipes images/hero.webp into images/hero-alter.webp, names scramble IRIS DELCON → MODEL TRAINER, meter 000→100%), pinned origin word-reveal, pinned model-files tunnel (covers fly toward you), radar power profile, parallax results columns, dithered blob on the contact section. With the OS "reduce motion" setting on, everything shows statically.

## Preview locally
- **Easiest:** double-click `index.html`.
- **Or a local server** (from this folder): `python -m http.server 8000` then open http://localhost:8000
- Google Fonts (Anton, JetBrains Mono, Space Grotesk) load from the web; offline it falls back to system fonts.

## Structure
```
index.html            page markup (bio, origin story text, contact links live here)
css/style.css         all styling (colors are CSS variables at the top: --pink, --bg ...)
js/main.js            rendering + interactions (you shouldn't need to touch it)
data/models.js        MODELS, GALLERY and POWERS data  <- edit this to add content
images/
  hero.webp, hero-alter.webp   (before / after for the hero scan transform)
  models/<slug>/cover.webp, 01.webp, 02.webp ...
  gallery/01.webp, 02.webp ...
tools/make_placeholders.py   regenerates placeholder images (needs Pillow; never overwrites existing files)
```

## Images
Real images are in place (WebP, ~896x1152 portraits, about 100 KB each). The hero images are real transparent cutouts (`images/hero.webp` realistic, `images/hero-alter.webp` illustrated). Originals are in `images/source/`; `tools/cutout_hero.py` + `tools/align_hero.py` rebuild them.

| Image | Path |
|---|---|
| Hero before / after | `images/hero.webp`, `images/hero-alter.webp` (same size and framing) |
| Model cover (always SFW) | `images/models/<slug>/cover.webp` (portrait) |
| Model gallery, safe | `images/models/<slug>/01.webp`, `02.webp` ... (shown first in the popup) |
| Model gallery, explicit | `images/models/<slug>/nsfw-01.webp`, `nsfw-02.webp` ... (popup only, after the safe set) |
| Results grid (always SFW) | `images/gallery/01.webp` ... `12.webp` |

Slugs now: `felicia`, `leslie`, `queen-kami`, `syx`, `veronika-red`.
Model and gallery images must all use the same extension, set by `window.IMG_EXT` at the top of `data/models.js` ("webp", "jpg" or "png"). Hard-refresh (Ctrl/Cmd+Shift+R) if you don't see a swapped image.
Covers and gallery files can be the same picture; there is no separate thumbnail folder.

## Explicit images (18+ gate)
Explicit results are **not** used on the main page (hero, model-files tunnel covers, or the Results grid). They only appear inside a model's gallery popup, after the safe images.

In `data/models.js`, set `results` to the number of safe files (`01.webp` …) and `nsfw` to the number of `nsfw-01.webp` … files. Leave `nsfw` as `0` or omit it if a model has none.

The popup starts on the safe set. A **Show 18+ results** button (or stepping past the last safe image with arrows) opens a confirm overlay: "I'm 18+ / show". Until you confirm, the explicit files are not requested (thumbnails are locked 18+ placeholders with no `src`). The choice is stored in `localStorage` under `iris-delcon-18plus` so later visits on the same browser skip the prompt. "Stay with the safe set" returns to the last safe image.
Optimizing a new batch: resize so the long edge is <= 1600px and save as WebP quality ~84 (e.g. with Pillow: `im.save(path, "WEBP", quality=84)`).
`tools/make_placeholders.py` only fills in *missing* files with pink/black placeholders (edit its MODELS list first).

## Add a model
Open `data/models.js`, copy a block in `MODELS`, change `slug`/`name`/`source`/`base`/`trigger`/`epochs`/`steps`/`description`/`civitai`, and set `results` to the number of images in its folder. Create `images/models/<new-slug>/` with `cover.webp`, `01.webp`, ... Leave a field `""` and the site shows **TBD**. The record count updates automatically; the model-files scroll length adapts to the number of models.

## Add to the results grid
Add an entry to `GALLERY` in `data/models.js` (`src`, `w`, `h`, optional `model` slug); the 12 grid images are copies of picks from the model folders.

## Edit text
- Bio, origin story (marked PLACEHOLDER), coordinates, contact email, social links: `index.html` (search for `[placeholder]` tags and `data-placeholder` links).
- Abilities and stat bars: `POWERS` in `data/models.js`.
- Hero names before/after: `data-a` / `data-b` on `.n1` / `.n2` in `index.html` (also the file tag).

Tip for hero images: keep the subject centered with its head in the top third, same position in both files, so the wipe lines up.

Content note: the main page is SFW. Explicit images live in `nsfw-*.webp` and are only shown in a model popup after an 18+ confirm.

Not pushed to GitHub yet — preview first.

## Interactive effects (v8)
- **Hero brush (edge-aware):** move the mouse over the figure (or tap / drag on touch) to paint a soft, blobby trail that shows the *other* layer: the cartoon where the realistic one is showing, or the realistic one after the scroll wipe. It heals back in about 2 s. The trail mask is modulated by a low-res guide built from both cutouts: the union alpha clips it to the silhouette, and a blurred luminance-edge map lets the reveal run ahead along features (eyes, lips, hair, seams, tattoos). Drawn on `#figBrush`. Off with reduced motion. (If a browser blocks canvas pixel reads, e.g. opening the file directly in some browsers, it falls back to the plain brush.)
- **Contour warp:** the hero's topographic lines bulge and ripple around the cursor and turn hot pink, fading with distance and over time. It shares the brush's pointer smoothing and fade. Off with reduced motion.
- **Light speed:** `#warp` canvas in the model-files tunnel: 360 pink/white streaks in 3D along the tunnel walls. Their length and opacity grow with scroll speed, and they ease back when idle. Cards blur a little at high speed (toned down in v8). Off with reduced motion.
- **Signal orb:** the soft dithered pink blob (screen-blended) that trails the pointer in "Send the signal". Its light centre is a simple pixel heart in one flat light pink, on the same pixel grid, with a one-pixel heartbeat.

## Hero images (v8)
- `images/hero.webp` = realistic layer, generated from the cartoon so the two line up (`images/source/hero-realistic-v2-source.png`, raw generation `realistic-v2-generated-raw.jpg`).
- `images/hero-alter.webp` = cartoon (scroll-reveal layer).
- Previous realistic hero kept as `images/source/realistic-v1-hero.webp` and `realistic-v1-source.png`.
- Rebuild: `python tools/cutout_hero.py` (needs rembg mattes in /tmp/hero, see the script), then `python3 tools/align_hero.py` (same transform for both layers).
