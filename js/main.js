/* IRIS DELCON v2 — vanilla JS, no build step.
   Data: data/models.js (window.MODELS / GALLERY / POWERS).
   Scroll choreography: sticky stages + one requestAnimationFrame loop that reads
   each section's scroll progress and writes transforms. Reduced motion = static. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b == null ? 1 : b, Math.max(a == null ? 0 : a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  var pad = function (n, l) { return String(n).padStart(l || 2, '0'); };
  var RM = document.documentElement.classList.contains('rm');
  var MODELS = window.MODELS || [], GALLERY = window.GALLERY || [], POWERS = window.POWERS || [];
  var vw = innerWidth, vh = innerHeight, mobile = vw <= 600;

  function el(tag, attrs, html) { var n = document.createElement(tag); for (var k in (attrs || {})) if (attrs[k] != null) n.setAttribute(k, attrs[k]); if (html != null) n.innerHTML = html; return n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function val(v) { return (v === '' || v == null) ? null : v; }
  function fmt(v) { return typeof v === 'number' ? v.toLocaleString('en-US') : v; }
  function tbd(v) { var x = val(v); return x == null ? 'TBD' : fmt(x); }
  function cell(v) { var x = val(v); return x == null ? '<dd class="tbd">TBD</dd>' : '<dd>' + esc(fmt(x)) + '</dd>'; }
  function missing(img) { img.addEventListener('error', function () { img.classList.add('img-missing'); }, { once: true }); }
  var EXT = window.IMG_EXT || 'webp';
  function modelImgs(m) {
    var o = [];
    for (var i = 1; i <= (m.results || 0); i++) o.push({ src: 'images/models/' + m.slug + '/' + pad(i) + '.' + EXT, nsfw: false });
    for (i = 1; i <= (m.nsfw || 0); i++) o.push({ src: 'images/models/' + m.slug + '/nsfw-' + pad(i) + '.' + EXT, nsfw: true });
    return o;
  }
  function asItem(x) { return typeof x === 'string' ? { src: x, nsfw: false } : x; }
  function bySlug(s) { return MODELS.filter(function (m) { return m.slug === s; })[0]; }
  // progress of a tall section with a sticky 100vh child: 0 when its top hits the viewport top, 1 when the pin releases
  function pinProgress(sec) { var r = sec.getBoundingClientRect(); var span = r.height - vh; return span > 0 ? clamp(-r.top / span) : 0; }
  function onScreen(sec) { var r = sec.getBoundingClientRect(); return r.bottom > 0 && r.top < vh; }

  /* =====================================================================
     1. HERO — topographic canvas + scan-line "suit up" transform
     ===================================================================== */
  var hero = $('.hero'), topo = $('#topo'), tctx = topo.getContext('2d');
  var topoGrey = document.createElement('canvas'), topoPink = document.createElement('canvas'), topoHot = document.createElement('canvas');
  var TG = null;   // topo grid state: { w, h, dpr, cs, cols, rows, base, heat, disp }
  var SEGS = { 1: [3, 2], 2: [2, 1], 3: [3, 1], 4: [0, 1], 5: [3, 0, 2, 1], 6: [0, 2], 7: [3, 0], 8: [3, 0], 9: [0, 2], 10: [3, 2, 0, 1], 11: [0, 1], 12: [3, 1], 13: [2, 1], 14: [3, 2] };
  // marching squares over `grid`; returns { all: Path2D, hot: [Path2D x4] } (hot buckets only when `hot` is given)
  function contour(grid, hot) {
    var cs = TG.cs, cols = TG.cols, rows = TG.rows, all = new Path2D(), hb = hot ? [new Path2D(), new Path2D(), new Path2D(), new Path2D()] : null, pt = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (var y = 0; y < rows - 1; y++) for (var x = 0; x < cols - 1; x++) {
      var i0 = y * cols + x, a = grid[i0], b = grid[i0 + 1], c2 = grid[i0 + cols + 1], d = grid[i0 + cols];
      var lo = Math.min(a, b, c2, d), hi = Math.max(a, b, c2, d);
      var Lmin = Math.max(-3.2, -3.2 + Math.ceil((lo + 3.2) / .38 - 1e-9) * .38); if (Lmin > hi) continue;
      var X = x * cs, Y = y * cs, bk = -1;
      if (hb) { var hv = (hot[i0] + hot[i0 + 1] + hot[i0 + cols] + hot[i0 + cols + 1]) * .25; bk = hv > .08 ? Math.min(3, (hv * 4) | 0) : -1; }
      for (var L = Lmin; L <= hi && L <= 3.21; L += .38) {
        var idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c2 > L ? 2 : 0) | (d > L ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        pt[0][0] = X + cs * (L - a) / (b - a); pt[0][1] = Y;
        pt[1][0] = X + cs; pt[1][1] = Y + cs * (L - b) / (c2 - b);
        pt[2][0] = X + cs * (L - d) / (c2 - d); pt[2][1] = Y + cs;
        pt[3][0] = X; pt[3][1] = Y + cs * (L - a) / (d - a);
        var sg = SEGS[idx];
        for (var k = 0; k < sg.length; k += 2) {
          var p0 = pt[sg[k]], p1 = pt[sg[k + 1]];
          all.moveTo(p0[0], p0[1]); all.lineTo(p1[0], p1[1]);
          if (bk >= 0) { hb[bk].moveTo(p0[0], p0[1]); hb[bk].lineTo(p1[0], p1[1]); }
        }
      }
    }
    return { all: all, hot: hb };
  }
  function strokeTo(c, path, color) { var g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (!path) return; g.setTransform(TG.dpr, 0, 0, TG.dpr, 0, 0); g.strokeStyle = color; g.lineWidth = 1; g.stroke(path); }
  var HOT_A = [.3, .5, .72, .95];
  function renderTopo(grid, hot) {
    var r = contour(grid, hot);
    strokeTo(topoGrey, r.all, 'rgba(242,237,239,0.085)');
    strokeTo(topoPink, r.all, 'rgba(255,45,149,0.75)');
    var g = topoHot.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, topoHot.width, topoHot.height);
    if (r.hot) { g.setTransform(TG.dpr, 0, 0, TG.dpr, 0, 0); g.lineWidth = 1.15; r.hot.forEach(function (pth, i) { g.strokeStyle = 'rgba(255,45,149,' + HOT_A[i] + ')'; g.stroke(pth); }); }
  }
  function buildTopo() {
    var dpr = Math.min(devicePixelRatio || 1, 2), w = topo.clientWidth, h = topo.clientHeight;
    [topo, topoGrey, topoPink, topoHot].forEach(function (c) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); });
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(1337);
    var waves = []; for (var i = 0; i < 6; i++) waves.push([lerp(.002, .008, rnd()) * (rnd() < .5 ? -1 : 1), lerp(.002, .008, rnd()) * (rnd() < .5 ? -1 : 1), rnd() * 6.28, lerp(.5, 1, rnd())]);
    var field = function (x, y) { var v = 0; for (var i = 0; i < waves.length; i++) { var q = waves[i]; v += Math.sin(x * q[0] + y * q[1] + q[2] + Math.sin(y * .004 + i) * 1.3) * q[3]; } return v; };
    var cs = mobile ? 10 : 12, cols = Math.ceil(w / cs) + 1, rows = Math.ceil(h / cs) + 1, grid = new Float32Array(cols * rows);
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) grid[y * cols + x] = field(x * cs, y * cs);
    TG = { w: w, h: h, dpr: dpr, cs: cs, cols: cols, rows: rows, base: grid, heat: new Float32Array(cols * rows), disp: new Float32Array(cols * rows), hotv: new Float32Array(cols * rows), warped: false };
    renderTopo(grid, null);
  }
  function paintTopo(scanY, strength) {
    tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, topo.width, topo.height); tctx.drawImage(topoGrey, 0, 0);
    if (TG && TG.warped) tctx.drawImage(topoHot, 0, 0);
    if (strength <= 0) return;
    var k = topo.height / topo.clientHeight, bands = [[260, .25], [150, .45], [70, .8]];
    bands.forEach(function (b) { tctx.save(); tctx.globalAlpha = b[1] * strength; tctx.beginPath(); tctx.rect(0, (scanY - b[0]) * k, topo.width, b[0] * 2 * k); tctx.clip(); tctx.drawImage(topoPink, 0, 0); tctx.restore(); });
  }

  var heroStage = $('.hero-stage'), fig = $('#heroFigure'), figAlt = $('#figAlt'), figCiv = $('.hero-figure .civ'), scan = $('#heroScan'), burn = $('#burnPath'), burnSvg = $('.scan-burn');
  var n1 = $('.n1'), n2 = $('.n2'), fileLabel = $('#fileLabel'), hint = $('.hud-hint');
  var meterPct = $('#meterPct'), meterFill = $('#meterFill'), meterBar = $('#meterBar'), statusVal = $('#statusVal');
  $('#heroName').setAttribute('aria-label', 'Iris Delcon');
  [n1, n2].forEach(function (n) { n.setAttribute('aria-hidden', 'true'); });
  /* ---------------------------------------------------------------------
     1a. CONTOUR WARP — like the reference hero: near the pointer the topo lines
     bulge/ripple and turn hot pink. A per-node heat grid is painted along the
     smoothed pointer path (same smoothing + fade as the figure brush: .82 / .94
     per 60fps frame), plus a live gaussian at the cursor. field' = field + bump,
     re-contoured each frame while anything is warm; heat buckets draw in pink.
     --------------------------------------------------------------------- */
  var topoFx = (function () {
    if (RM) return { frame: function () {} };
    var ptr = { x: 0, y: 0 }, sm = null, over = false, lastMove = -1e9, on = 0, prevT = 0;
    function point(e) { var r = topo.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; over = true; lastMove = performance.now(); if (!sm) sm = { x: ptr.x, y: ptr.y }; }
    heroStage.addEventListener('pointermove', point, { passive: true });
    heroStage.addEventListener('pointerdown', point, { passive: true });
    heroStage.addEventListener('pointerleave', function () { over = false; });
    function deposit(px, py, amp, sig) {
      var cs = TG.cs, cols = TG.cols, rows = TG.rows, heat = TG.heat, R = Math.ceil(sig * 2.6 / cs), cx = px / cs, cy = py / cs, inv = 1 / (2 * sig * sig);
      var x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(cols - 1, Math.ceil(cx + R)), y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(rows - 1, Math.ceil(cy + R));
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
        var dx = x * cs - px, dy = y * cs - py, i = y * cols + x, v = heat[i] + amp * Math.exp(-(dx * dx + dy * dy) * inv);
        heat[i] = v > 1.2 ? 1.2 : v;
      }
    }
    function frame(now) {
      if (!TG || !onScreen(hero)) return;
      var dt = Math.min(.05, (now - (prevT || now)) / 1000) || .016; prevT = now;
      var live = over && now - lastMove < 2200;
      on += ((live ? 1 : 0) - on) * Math.min(1, dt * 6);
      var heat = TG.heat, n = heat.length, fade = Math.pow(.94, dt * 60), mx = 0;
      for (var i = 0; i < n; i++) { var hv = heat[i] * fade; heat[i] = hv < .002 ? 0 : hv; if (hv > mx) mx = hv; }
      var sig = Math.max(60, Math.min(TG.w, TG.h) * .085);
      if (live && sm) {
        var h = 1 - Math.pow(.82, dt * 60), lx = sm.x, ly = sm.y;
        sm.x += (ptr.x - sm.x) * h; sm.y += (ptr.y - sm.y) * h;
        var dx = sm.x - lx, dy = sm.y - ly, dist = Math.hypot(dx, dy), v = dist / dt, steps = Math.max(1, Math.ceil(dist / (sig * .35)));
        var amp = (.05 + Math.min(v / 2600, .12)) / steps * 2;
        for (var s2 = 1; s2 <= steps; s2++) deposit(lx + dx * s2 / steps, ly + dy * s2 / steps, amp, sig);
        mx = Math.max(mx, .1);
      }
      if (mx < .01 && on < .01) { if (TG.warped) { TG.warped = false; renderTopo(TG.base, null); } return; }
      // displaced field + hot map
      var cs = TG.cs, cols = TG.cols, rows = TG.rows, base = TG.base, disp = TG.disp, hot = TG.hotv, t = now / 1000;
      var mxp = sm ? sm.x : -1e4, myp = sm ? sm.y : -1e4, ms = sig * 1.35, inv = 1 / (2 * ms * ms);
      for (var y = 0, k = 0; y < rows; y++) for (var x = 0; x < cols; x++, k++) {
        var ddx = x * cs - mxp, ddy = y * cs - myp, d2 = ddx * ddx + ddy * ddy, g = on * Math.exp(-d2 * inv), hv2 = heat[k];
        var ring = g > .002 ? Math.sin(Math.sqrt(d2) * .045 - t * 3.2) * .55 * g : 0;   // soft ripple around the cursor
        disp[k] = base[k] + g * 1.15 + ring + hv2 * 1.1;
        var hh = g * 1.05 + hv2 * 1.4; hot[k] = hh > 1 ? 1 : hh;
      }
      TG.warped = true; renderTopo(disp, hot);
    }
    return { frame: frame };
  })();

  var GLYPHS = '<>/\\_7YNX#';
  function scramble(node, t, seed) {
    var a = node.getAttribute('data-a'), b = node.getAttribute('data-b'), len = Math.max(a.length, b.length), out = '';
    for (var i = 0; i < len; i++) {
      var start = .08 + (((i * 7 + seed) % len) / len) * .55, end = start + .28;
      if (t <= start) out += a[i] || ''; else if (t >= end) out += b[i] || '';
      else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    if (node.textContent !== out) node.textContent = out;
  }
  /* Scan-line "electric trace" — like the reference: the beam is a flat glowing line across the screen, but where it crosses the figure it
     becomes a jagged, crackling line that is confined to the figure's silhouette at the current scan height (left/right extents of
     hero-alter.webp's alpha for that row) and bends to follow the contour (head top / shoulder slope) just ahead of it. Outside: flat, quiet. */
  var SIL = window.IRIS_SIL, burnGlow = $('#burnGlow'), burnW = 0;
  function burnPathD(sw, figL, figW, figH, imgY) {
    var H = 40, d = '', pts = [];
    if (burnW !== sw) { burnW = sw; burnSvg.setAttribute('viewBox', '0 0 ' + sw + ' 80'); }
    var k = figW / 1024, sc = Math.max(.6, figH / 900), r = SIL ? Math.max(0, Math.min(SIL.n - 1, Math.round(imgY / 1024 * SIL.n - .5))) : -1;
    var row = SIL && r >= 0 ? SIL.rows[r] : null, inside = row && row[0] >= 0;
    var L = inside ? figL + row[0] * k : 0, R = inside ? figL + row[1] * k : 0;
    var x0 = inside ? L - 18 * sc : 0, x1 = inside ? R + 18 * sc : sw, step = 5 * sc;
    if (!inside) { pts.push([0, H], [sw, H]); }
    else {
      pts.push([0, H]);
      for (var x = x0; x <= x1; x += step) {
        var edge = Math.min(1, Math.min(x - x0, x1 - x) / (30 * sc)), amp = (4 + Math.random() * 9) * sc * (.35 + .65 * edge) * (Math.random() < .18 ? 1.8 : 1);
        var off = (Math.random() - .5) * 2 * amp;
        // contour pull: where the silhouette's top edge is just below the scan height (head/shoulder slope), the trace sags onto it
        var ci = Math.max(0, Math.min(SIL.n - 1, Math.floor((x - figL) / k / 1024 * SIL.n))), top = SIL.cols[ci];
        if (top >= 0) { var dd = (top - imgY) * figH / 1024; if (dd > 0 && dd < 70 * sc) off += dd * (1 - dd / (70 * sc)) * 1.1; }
        pts.push([x, H + off]);
      }
      pts.push([sw, H]);
    }
    for (var i = 0; i < pts.length; i++) d += (i ? ' L' : 'M') + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1);
    return d;
  }
  var lastHeroP = -1;
  function heroFrame() {
    if (!onScreen(hero)) return;
    var p = pinProgress(hero);
    var fr = fig.getBoundingClientRect(), stageTop = heroStage.getBoundingClientRect().top;
    var figTop = fr.top - stageTop, figH = fr.height;
    var s = clamp((p - .04) / .76), active = s > 0 && s < 1;
    var scanY = figTop + s * figH;
    // one image per region: cartoon above the scan line, realistic below it (exact inverse clips, so nothing peeks out)
    var wipe = clamp((scanY - figTop) / figH) * 100; heroWipe = wipe;
    figAlt.style.clipPath = 'inset(0 0 ' + (100 - wipe).toFixed(2) + '% 0)';
    figCiv.style.clipPath = wipe >= 99.99 ? 'inset(0 0 100% 0)' : 'inset(' + wipe.toFixed(2) + '% 0 0 0)';
    scan.style.transform = 'translateY(' + scanY.toFixed(1) + 'px)';
    scan.style.opacity = active ? Math.min(1, s * 12, (1 - s) * 12) : 0;
    if (active) { var dd0 = burnPathD(scan.clientWidth || heroStage.clientWidth, fr.left - heroStage.getBoundingClientRect().left, fr.width, figH, s * 1024); burn.setAttribute('d', dd0); burnGlow.setAttribute('d', dd0); }
    topoFx.frame(performance.now());
    paintTopo(scanY, active ? Math.min(1, s * 8, (1 - s) * 8) : 0);
    var t = clamp((p - .22) / .55);
    scramble(n1, t, 1); scramble(n2, t, 3);
    var glitch = t > 0 && t < 1 && Math.random() < .35;
    n1.style.transform = glitch ? 'translateX(' + ((Math.random() - .5) * 40).toFixed(0) + 'px)' : 'none';
    n2.style.transform = glitch ? 'translateX(' + ((Math.random() - .5) * 30).toFixed(0) + 'px)' : 'none';
    if (p !== lastHeroP) {
      var pct = Math.round(clamp(p / .82) * 100);
      meterPct.textContent = pad(pct, 3) + '%'; meterFill.style.width = pct + '%'; meterBar.setAttribute('aria-valuenow', pct);
      statusVal.textContent = p < .04 ? 'Idle' : (pct < 100 ? 'Training' : 'Deployed');
      fileLabel.textContent = fileLabel.getAttribute(t >= 1 ? 'data-b' : 'data-a');
      hint.style.opacity = clamp(1 - p * 6);
      lastHeroP = p;
    }
  }


  /* ---------------------------------------------------------------------
     1b. HERO BRUSH — hover/drag paints a soft trail that shows the other layer
     (cartoon where the realistic one is showing, realistic where the cartoon is).
     Like the reference: low-res trail canvas, radial dabs along the pointer path,
     fades ~6%/frame, noisy threshold for a blobby edge. Reveals only inside the
     figure silhouettes (both layers are drawn from the transparent cutouts).
     --------------------------------------------------------------------- */
  var heroWipe = 0;   // % of the figure height showing the cartoon (set by heroFrame)
  var brush = (function () {
    var cv = $('#figBrush'); if (!cv || RM) return { frame: function () {} };
    var out = cv.getContext('2d');
    var cm = document.createElement('canvas'), cmx = cm.getContext('2d');     // cartoon-visible mask
    var rt = document.createElement('canvas'), rtx = rt.getContext('2d');     // realistic part
    var tr = document.createElement('canvas'), trx = tr.getContext('2d');     // trail (low res)
    var mk = document.createElement('canvas'), mkx = mk.getContext('2d');     // thresholded mask (low res)
    var mkImg = null, TS = .25, W = 0, BOX = 0, guide = null;   // guide: per trail-pixel [silhouette, edge] weights
    var ptr = { x: 0, y: 0 }, sm = { x: 0, y: 0 }, last = null, over = false, lastMove = -1e9, active = false, prevT = 0, dabbed = false;
    function size() {
      var r = fig.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5);
      BOX = r.width; W = Math.max(2, Math.round(r.width * dpr));
      [cv, cm, rt].forEach(function (c) { c.width = W; c.height = W; });
      var tw = Math.max(16, Math.round(r.width * TS)); tr.width = tr.height = mk.width = mk.height = tw;
      mkImg = mkx.createImageData(tw, tw);
      buildGuide();
    }
    // Edge-aware guide (low res, same grid as the trail): union alpha of both cutouts
    // (the reveal is clipped to the silhouette) + a blurred luminance-edge map from both
    // layers (eyes, lips, hair strands, hoodie seams, tattoos). Edges lower the reveal
    // threshold so the transformation runs along the features instead of a plain circle.
    function buildGuide() {
      guide = null; var tw = tr.width; if (!tw || !figAlt.naturalWidth || !figCiv.naturalWidth) return;
      try {
        var c = document.createElement('canvas'); c.width = c.height = tw; var g = c.getContext('2d', { willReadFrequently: true });
        var A = new Float32Array(tw * tw), Lm = new Float32Array(tw * tw), E = new Float32Array(tw * tw);
        [figCiv, figAlt].forEach(function (im) {
          g.clearRect(0, 0, tw, tw); g.drawImage(im, 0, 0, tw, tw); var px = g.getImageData(0, 0, tw, tw).data, L = new Float32Array(tw * tw);
          for (var i = 0, o = 0; i < L.length; i++, o += 4) { var a = px[o + 3] / 255; L[i] = (px[o] * .3 + px[o + 1] * .59 + px[o + 2] * .11) / 255 * a; if (a > A[i]) A[i] = a; Lm[i] += L[i] * .5; }
          for (var y = 1; y < tw - 1; y++) for (var x = 1; x < tw - 1; x++) {
            var k = y * tw + x, gx = L[k + 1] - L[k - 1] + .5 * (L[k - tw + 1] - L[k - tw - 1] + L[k + tw + 1] - L[k + tw - 1]), gy = L[k + tw] - L[k - tw] + .5 * (L[k + tw - 1] - L[k - tw - 1] + L[k + tw + 1] - L[k - tw + 1]);
            E[k] += Math.sqrt(gx * gx + gy * gy) * .5;
          }
        });
        // two box-blur passes so the edge field spreads a little around each feature
        for (var pass = 0; pass < 2; pass++) { var T2 = new Float32Array(E.length); for (var y2 = 1; y2 < tw - 1; y2++) for (var x2 = 1; x2 < tw - 1; x2++) { var q = y2 * tw + x2; T2[q] = (E[q] * 2 + E[q - 1] + E[q + 1] + E[q - tw] + E[q + tw]) / 6; } E = T2; }
        var emax = 0; for (var j = 0; j < E.length; j++) if (A[j] > .5 && E[j] > emax) emax = E[j];
        guide = new Float32Array(tw * tw * 3);
        for (var m = 0; m < E.length; m++) { guide[m * 3] = A[m]; guide[m * 3 + 1] = emax ? Math.min(1, E[m] / (emax * .6)) : 0; guide[m * 3 + 2] = Lm[m]; }
      } catch (err) { guide = null; }   // e.g. file:// canvas taint in some browsers -> plain brush
    }
    [figAlt, figCiv].forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { if (tr.width) buildGuide(); }); });
    function point(e) {
      var r = fig.getBoundingClientRect(); if (!r.width) return;
      var x = e.clientX - r.left, y = e.clientY - r.top, m = r.width * .08;
      over = x > -m && y > -m && x < r.width + m && y < r.height + m;
      if (!over) return;
      ptr.x = x; ptr.y = y; lastMove = performance.now();
      if (!last) { sm.x = x; sm.y = y; last = { x: x, y: y }; }
    }
    heroStage.addEventListener('pointermove', point, { passive: true });
    heroStage.addEventListener('pointerdown', function (e) { point(e); dabbed = true; }, { passive: true });
    heroStage.addEventListener('pointerleave', function () { over = false; last = null; });
    function dab(x, y, rad, a) {
      var g = trx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(.55, 'rgba(255,255,255,' + (a * .55) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      trx.fillStyle = g; trx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    function frame(now) {
      if (!W || !onScreen(hero)) return;
      var dt = Math.min(.05, (now - (prevT || now)) / 1000); prevT = now;
      var live = over && now - lastMove < 2200;
      if (!live && !active && !dabbed) return;
      var k = tr.width / BOX;
      // heal: fade the trail
      trx.globalCompositeOperation = 'destination-out';
      trx.fillStyle = 'rgba(0,0,0,' + (1 - Math.pow(.94, dt * 60)).toFixed(4) + ')';
      trx.fillRect(0, 0, tr.width, tr.height);
      trx.globalCompositeOperation = 'lighter';
      if (live || dabbed) {
        var h = 1 - Math.pow(.82, dt * 60);
        sm.x += (ptr.x - sm.x) * h; sm.y += (ptr.y - sm.y) * h;
        if (dabbed) { sm.x = ptr.x; sm.y = ptr.y; last = last || { x: sm.x, y: sm.y }; }
        var dx = sm.x - last.x, dy = sm.y - last.y, dist = Math.hypot(dx, dy), v = dist / Math.max(dt, .001);
        var rad = Math.max(36, BOX * .13) * (.75 + Math.min(v / 1400, .45)) * k;
        var steps = Math.max(1, Math.ceil(dist * k / (rad * .25))), a = .16 + Math.min(v / 2600, .14);
        if (dabbed) { a = .5; steps = 1; }
        for (var s = 1; s <= steps; s++) { var t = s / steps; dab((last.x + dx * t) * k, (last.y + dy * t) * k, rad, a); }
        last = { x: sm.x, y: sm.y }; dabbed = false;
      }
      // threshold with animated noise -> blobby, wobbling edge
      var tw = tr.width, src = trx.getImageData(0, 0, tw, tw).data, d = mkImg.data, T = now / 1000, mx = 0;
      for (var y = 0, o = 0; y < tw; y++) for (var x = 0; x < tw; x++, o += 4) {
        var tv = src[o + 3] / 255; if (tv > mx) mx = tv;
        if (tv < .1) { d[o + 3] = 0; continue; }
        var n = (Math.sin(x * .23 + T * 1.6) + Math.sin(y * .19 - T * 1.2) + Math.sin((x - y) * .11 + T * .8) + Math.sin((x + y) * .31 - T * 2.1)) * .25;
        var q = tv + n * .16;
        if (guide) {
          var gi = (y * tw + x) * 3, ga = guide[gi], ge = guide[gi + 1], gl = guide[gi + 2];
          q += ge * .13 * Math.min(1, tv * 2.2) + (gl - .35) * .05;   // runs ahead along edges / bright features
          q *= ga < .02 ? 0 : ga < .6 ? ga / .6 : 1;                  // clipped to the figure silhouette
        }
        var m = (q - .30) / .045; m = m < 0 ? 0 : m > 1 ? 1 : m * m * (3 - 2 * m);
        d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = m * 255;
      }
      mkx.putImageData(mkImg, 0, 0);
      var was = active; active = mx > .12;
      if (active !== was) fig.classList.toggle('brushing', active);
      if (!active) return;
      // cartoon-visible mask = (scroll region above the seam) XOR (brush)
      var seam = Math.round(W * heroWipe / 100);
      cmx.globalCompositeOperation = 'source-over'; cmx.clearRect(0, 0, W, W);
      cmx.fillStyle = '#fff'; if (seam > 0) cmx.fillRect(0, 0, W, seam);
      cmx.globalCompositeOperation = 'xor'; cmx.imageSmoothingEnabled = true; cmx.drawImage(mk, 0, 0, W, W);
      // cartoon part
      out.globalCompositeOperation = 'source-over'; out.clearRect(0, 0, W, W); out.drawImage(figAlt, 0, 0, W, W);
      out.globalCompositeOperation = 'destination-in'; out.drawImage(cm, 0, 0);
      // realistic part
      rtx.globalCompositeOperation = 'source-over'; rtx.clearRect(0, 0, W, W); rtx.drawImage(figCiv, 0, 0, W, W);
      rtx.globalCompositeOperation = 'destination-out'; rtx.drawImage(cm, 0, 0);
      out.globalCompositeOperation = 'lighter'; out.drawImage(rt, 0, 0);   // complementary weights add up exactly (no see-through seam)
      out.globalCompositeOperation = 'source-over';
    }
    return { frame: frame, size: size };
  })();

  /* =====================================================================
     2. ORIGIN — word-by-word light-up while pinned
     ===================================================================== */
  var origin = $('.origin'), statement = $('#statement'), words = [];
  (function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (c) {
      if (c.nodeType === 3) {
        var frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(function (w) { if (!w) return; if (/^\s+$/.test(w)) frag.appendChild(document.createTextNode(w)); else { var s = el('span', { 'class': 'w' }); s.textContent = w; frag.appendChild(s); words.push(s); } });
        node.replaceChild(frag, c);
      } else if (c.nodeType === 1) split(c);
    });
  })(statement);
  var stops = $$('#stops li'), originFill = $('#originFill'), originPct = $('#originPct');
  function originFrame() {
    if (!onScreen(origin)) return;
    var p = RM ? 1 : pinProgress(origin), lit = Math.round(clamp(p / .85) * words.length);
    words.forEach(function (w, i) { w.classList.toggle('on', i < lit); });
    originFill.style.width = (clamp(p / .85) * 100) + '%';
    originPct.textContent = pad(Math.round(clamp(p / .85) * 100), 3) + '%';
    stops.forEach(function (s, i) { s.classList.toggle('on', clamp(p / .85) >= i / (stops.length - 1) - .001); });
  }

  /* =====================================================================
     3. MODEL FILES — pinned tunnel, cards fly toward the viewer
     ===================================================================== */
  var mission = $('.mission'), tunnel = $('#tunnel'), cardsWrap = $('#mfCards'), textsWrap = $('#mfTexts'), ticksWrap = $('#mfTicks');
  var SEG = 90; // vh of scroll per model
  var N_RECTS = 12, rects = [], cards = [], texts = [], ticks = [];
  $('#modelCount').textContent = pad(MODELS.length) + ' records';
  for (var r = 0; r < N_RECTS; r++) { var ri = el('i', { 'class': r % 4 === 1 ? 'hot' : '' }); tunnel.appendChild(ri); rects.push(ri); }
  MODELS.forEach(function (m, i) {
    var imgs = modelImgs(m);
    var c = el('button', { 'class': 'mf-card', type: 'button', tabindex: RM ? '0' : '-1', 'aria-label': 'Open ' + m.name + ' gallery' });
    c.innerHTML = '<img src="images/models/' + esc(m.slug) + '/cover.' + EXT + '" alt="" loading="' + (i < 2 ? 'eager' : 'lazy') + '"><span class="mf-card-name mono">' + pad(i + 1) + ' / ' + esc(m.name) + '</span>';
    missing($('img', c));
    c.addEventListener('click', function () { openViewer(imgs, 0, m, c); });
    cardsWrap.appendChild(c); cards.push(c);
    var t = el('div', { 'class': 'mf-text' + (i % 2 ? ' right' : '') });
    var civ = val(m.civitai) ? '<a class="mf-civ mono" href="' + esc(m.civitai) + '" target="_blank" rel="noopener">Civitai ↗</a>' : '<span class="mf-civ mono">Civitai link TBD</span>';
    t.innerHTML = '<span class="mf-num">' + pad(i + 1) + '</span><h3 class="mf-title">' + esc(m.name) + '</h3>' + (val(m.source) ? '<p class="mf-src mono">' + esc(m.source) + '</p>' : '') +
      '<p class="mf-meta mono"><span>Base ' + esc(tbd(m.base)) + '</span><span class="sep">/</span><span>Trigger ' + esc(tbd(m.trigger)) + '</span><span class="sep">/</span><span>' + esc(tbd(m.epochs)) + ' ep · ' + esc(tbd(m.steps)) + ' steps</span></p>' +
      '<button class="mf-open" type="button" aria-haspopup="dialog">Open file →</button>' + civ;
    var ob = $('.mf-open', t); ob.addEventListener('click', function () { openViewer(imgs, 0, m, ob); });
    textsWrap.appendChild(t); texts.push(t);
    var tk = el('li'); ticksWrap.appendChild(tk); ticks.push(tk);
  });
  function sizeMission() { if (!RM) mission.style.height = (100 + Math.max(0, MODELS.length - 1) * SEG + 50) + 'vh'; }
  var activeIdx = -1;
  function setActive(i) {
    if (i === activeIdx) return; activeIdx = i;
    texts.forEach(function (t, j) { t.classList.toggle('on', j === i); t.setAttribute('aria-hidden', j === i ? 'false' : 'true'); $('.mf-open', t).tabIndex = j === i ? 0 : -1; var a = $('a', t); if (a) a.tabIndex = j === i ? 0 : -1; });
    ticks.forEach(function (t, j) { t.classList.toggle('on', j === i); });
  }
  function missionFrame() {
    if (RM || !onScreen(mission)) return;
    var r = mission.getBoundingClientRect(), segPx = SEG / 100 * vh;
    var P = clamp(-r.top / segPx, 0, Math.max(0, MODELS.length - 1));
    setActive(Math.round(P));
    var side = function (i) { return mobile ? 0 : (i % 2 ? -1 : 1) * vw * .17; };
    cards.forEach(function (c, i) {
      var t = P - i, x, y, sc, op, ab = 0;
      if (t < -1.6 || t > 1.05) { c.style.opacity = 0; c.style.visibility = 'hidden'; return; }
      c.style.visibility = 'visible';
      if (t <= 0) { var u0 = (t + 1.6) / 1.6, u = ease(u0); sc = lerp(.16, 1, Math.pow(u0, 2.2)); x = lerp(side(i) * -.35, side(i), u); y = lerp(-vh * .02, 0, u); op = clamp((t + 1.6) * 2.2); }
      else { sc = 1 + t * t * 3.4; x = side(i) * (1 + t * 1.2); y = t * vh * .06; op = 1 - clamp((t - .5) / .45); ab = t; }
      c.style.transform = 'translate(-50%,-50%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
      c.style.opacity = op.toFixed(3);
      c.style.zIndex = String(100 + Math.round(t * 10));
      var wb = warpVel > .3 ? Math.min(1.2, (warpVel - .3) * .9) : 0;   // light-speed blur while scrolling fast (toned down in v8)
      c.style.filter = ab > .05 ? 'drop-shadow(' + (-ab * 10).toFixed(1) + 'px 0 0 rgba(255,45,149,.7)) drop-shadow(' + (ab * 10).toFixed(1) + 'px 0 0 rgba(80,200,255,.55)) blur(' + (ab * 1.6 + wb).toFixed(2) + 'px)' : (wb > .05 ? 'blur(' + wb.toFixed(2) + 'px)' : 'none');
      c.style.pointerEvents = Math.abs(t) < .3 ? 'auto' : 'none';
    });
    var cx = -side(Math.round(P)) * .12;
    rects.forEach(function (ri, k) {
      var d = ((k / N_RECTS) + P * .35) % 1, sc = .1 + Math.pow(d, 2.4) * 1.5;
      var op = d < .12 ? d / .12 : d > .8 ? (1 - d) / .2 : 1;
      ri.style.transform = 'translate(-50%,-50%) translateX(' + (cx * (1 - d)).toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
      ri.style.opacity = (op * .85).toFixed(3);
    });
  }


  /* ---------------------------------------------------------------------
     3b. LIGHT SPEED — streaks radiating from the tunnel's vanishing point.
     Like the reference: ~360 short segments hugging the tunnel walls in 3D, the
     camera rides the scroll; segment length and opacity grow with scroll speed
     (len = .15 + v*2.4, alpha = .18 + v*.6) and ease back to calm when idle.
     --------------------------------------------------------------------- */
  var warpVel = 0;
  var warp = (function () {
    var cv = $('#warp'); if (!cv || RM) return { frame: function () {} };
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, N = 360, DEPTH = 34, pts = [];
    var camZ = 0, prevP = null, prevT = 0;
    for (var i = 0; i < N; i++) {
      var x = Math.random() * 2 - 1, y = Math.random() * 2 - 1;
      if (Math.random() < .5) x = (x < 0 ? -1 : 1) * (.7 + Math.random() * .3); else y = (y < 0 ? -1 : 1) * (.6 + Math.random() * .4);
      pts.push({ x: x, y: y, z: Math.random() * DEPTH, white: Math.random() < .22 });
    }
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    function frame(now) {
      if (!W || !onScreen(mission)) { prevP = null; return; }
      var dt = Math.min(.05, (now - (prevT || now)) / 1000) || .016; prevT = now;
      var r = mission.getBoundingClientRect(), segPx = SEG / 100 * vh;
      var P = clamp(-r.top / segPx, 0, Math.max(0, MODELS.length - 1) + .6);
      var target = P * 7;                                   // 7 world units per model, like the reference
      if (prevP == null) { camZ = target; prevP = P; }
      var before = camZ; camZ += (target - camZ) * Math.min(1, dt * 4.5);
      var speed = Math.abs(camZ - before) / dt / 12;        // reference: |dz/dt| / 12, capped 1.4
      warpVel += (Math.min(speed, 1.4) - warpVel) * Math.min(1, dt * 5);
      var dir = camZ - before >= 0 ? 1 : -1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var cx = W / 2, cy = H * (mobile ? .48 : .54), bx = W * .42, by = H * .38;
      var len = .15 + warpVel * 2.4, alpha = .18 + Math.min(warpVel, 1) * .6;
      ctx.lineCap = 'round';
      for (var i = 0; i < N; i++) {
        var p = pts[i], z = ((p.z - camZ) % DEPTH + DEPTH) % DEPTH + .35;   // depth in front of the camera, wrapped
        var z2 = z + len * dir;                                             // tail sits behind the head along the travel direction
        if (z2 < .3) z2 = .3;
        var fog = z < 4 ? 1 : Math.max(0, 1 - (z - 4) / 26), near = Math.min(1, 1.2 / z);
        var a = alpha * fog * (p.white ? .9 : 1); if (a < .01) continue;
        var x1 = cx + p.x * bx / z, y1 = cy + p.y * by / z, x2 = cx + p.x * bx / z2, y2 = cy + p.y * by / z2;
        ctx.strokeStyle = p.white ? 'rgba(255,236,246,' + a.toFixed(3) + ')' : 'rgba(255,45,149,' + a.toFixed(3) + ')';
        ctx.lineWidth = .6 + near * (1.4 + warpVel * 1.6);
        ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x1, y1); ctx.stroke();
      }
    }
    return { frame: frame, size: size };
  })();

  /* =====================================================================
     4. POWER PROFILE — list + radar scan panel
     ===================================================================== */
  (function () {
    var list = $('#powerList'), svg = $('#radar'), btns = [], cur = null, anim = null;
    $('#powerCount').textContent = pad(POWERS.length) + ' abilities';
    if (!POWERS.length) return;
    var axes = POWERS[0].stats.length, R = 110;
    var pt = function (i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / axes; return [Math.cos(a) * R * v, Math.sin(a) * R * v]; };
    var html = '';
    [.25, .5, .75, 1].forEach(function (k) { var pts = []; for (var i = 0; i < axes; i++) pts.push(pt(i, k).join(',')); html += '<polygon class="grid" points="' + pts.join(' ') + '"/>'; });
    for (var i = 0; i < axes; i++) { var e = pt(i, 1); html += '<line class="axis" x1="0" y1="0" x2="' + e[0] + '" y2="' + e[1] + '"/>'; }
    html += '<polygon class="shape" id="rShape"/>';
    for (i = 0; i < axes; i++) html += '<circle class="pt" r="2.5" id="rPt' + i + '"/>';
    for (i = 0; i < axes; i++) { var l = pt(i, 1.2); html += '<text id="rLab' + i + '" x="' + l[0].toFixed(1) + '" y="' + (l[1] + 3).toFixed(1) + '" text-anchor="' + (Math.abs(l[0]) < 5 ? 'middle' : l[0] > 0 ? 'start' : 'end') + '"></text>'; }
    svg.innerHTML = html;
    var shape = $('#rShape', svg);
    function drawShape(vals) {
      shape.setAttribute('points', vals.map(function (v, i) { return pt(i, v).join(','); }).join(' '));
      vals.forEach(function (v, i) { var q = pt(i, v); var c = $('#rPt' + i, svg); c.setAttribute('cx', q[0]); c.setAttribute('cy', q[1]); });
    }
    function select(i) {
      var p = POWERS[i], to = p.stats.map(function (s) { return s[1] / 100; }), from = cur || to.map(function () { return 0; });
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      $('#scanId').textContent = 'Scan / ' + p.id; $('#scanTitle').textContent = p.name; $('#scanDesc').textContent = p.desc;
      $('#scanStats').innerHTML = p.stats.map(function (s) { return esc(s[0].slice(0, 3)) + '<b>' + pad(s[1], 3) + '</b>'; }).join('');
      p.stats.forEach(function (s, k) { var t = $('#rLab' + k, svg); if (t) t.textContent = s[0]; });
      cancelAnimationFrame(anim); var t0 = performance.now();
      (function step(now) { var k = RM ? 1 : ease(clamp((now - t0) / 650)); cur = from.map(function (f, j) { return lerp(f, to[j], k); }); drawShape(cur); if (k < 1) anim = requestAnimationFrame(step); })(t0);
    }
    POWERS.forEach(function (p, i) {
      var li = el('li'), b = el('button', { type: 'button', 'aria-pressed': 'false' }, '<span class="pid">' + esc(p.id) + '</span><span class="pname">' + esc(p.name) + '</span><span class="pstate">Active</span>');
      b.addEventListener('click', function () { select(i); });
      b.addEventListener('mouseenter', function () { if (matchMedia('(hover: hover)').matches) select(i); });
      li.appendChild(b); list.appendChild(li); btns.push(b);
    });
    select(0);
  })();

  /* =====================================================================
     5. RESULTS — parallax columns + clip reveal
     ===================================================================== */
  var results = $('.results'), pcolsWrap = $('#pcols'), pcols = [], colCount = 0;
  $('#resultCount').textContent = pad(GALLERY.length) + ' renders';
  var gallerySrcs = GALLERY.map(function (g) { return g.src; });
  function buildCols() {
    var want = mobile ? 2 : 3; if (want === colCount) return; colCount = want;
    pcolsWrap.innerHTML = ''; pcols = [];
    for (var c = 0; c < want; c++) { var col = el('div', { 'class': 'pcol' }); pcolsWrap.appendChild(col); pcols.push(col); }
    GALLERY.forEach(function (g, i) {
      var m = g.model ? bySlug(g.model) : null;
      var b = el('button', { 'class': 'shot', type: 'button', 'aria-label': 'Open render ' + pad(i + 1) + (m ? ' (' + m.name + ')' : '') });
      b.innerHTML = '<img src="' + esc(g.src) + '" ' + (g.w ? 'width="' + g.w + '" height="' + g.h + '" ' : '') + 'loading="lazy" alt="Render ' + pad(i + 1) + (m ? ' — ' + esc(m.name) : '') + '"><span class="cap">' + pad(i + 1) + (m ? ' / ' + esc(m.name) : '') + '</span>';
      missing($('img', b));
      b.addEventListener('click', function () { openViewer(gallerySrcs, i, null, b); });
      pcols[i % want].appendChild(b);
    });
    observeShots();
  }
  var shotIO = ('IntersectionObserver' in window && !RM) ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); shotIO.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' }) : null;
  function observeShots() { $$('.shot').forEach(function (s) { if (shotIO) shotIO.observe(s); else s.classList.add('in'); }); }
  function resultsFrame() {
    if (RM || !onScreen(results)) return;
    var r = results.getBoundingClientRect(), q = clamp((vh - r.top) / (vh + r.height)) - .5;
    var speeds = mobile ? [-.05, .06] : [-.08, .12, -.04];
    pcols.forEach(function (c, i) { c.style.transform = 'translateY(' + (q * speeds[i] * r.height).toFixed(1) + 'px)'; });
  }

  /* =====================================================================
     6. SIGNAL — soft dithered pink blob (screen-blended) that trails the pointer.
     Its light centre is a simple pixel heart: one flat light-pink fill, no outline
     or shading, drawn on the same low-res pixel grid so it stays crisp. A subtle
     heartbeat grows it by exactly one grid pixel (no scaling blur).
     ===================================================================== */
  var signal = $('.signal'), blob = $('#blob'), bctx = blob.getContext('2d'), SCALE = 5, bImg = null;
  var bPos = { x: .3, y: .45 }, bTarget = null;
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var HEART = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
  var HW = 9, HH = 8;
  function heartAt(cx, cy) { return cx >= 0 && cy >= 0 && cx < HW && cy < HH && HEART[cy].charCodeAt(cx) === 88; }
  function sizeBlob() { blob.width = Math.ceil(signal.clientWidth / SCALE); blob.height = Math.ceil(signal.clientHeight / SCALE); bImg = bctx.createImageData(blob.width, blob.height); }
  function setTarget(e) { var r = signal.getBoundingClientRect(); bTarget = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; }
  signal.addEventListener('pointermove', setTarget, { passive: true });
  signal.addEventListener('pointerdown', setTarget, { passive: true });
  signal.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') bTarget = null; });
  function blobFrame(now) {
    if (!onScreen(signal) || !bImg) return;
    var tx = bTarget ? bTarget.x : .32 + Math.sin(now / 2300) * .12, ty = bTarget ? bTarget.y : .42 + Math.cos(now / 1900) * .1;
    bPos.x += (tx - bPos.x) * (RM ? 1 : .08); bPos.y += (ty - bPos.y) * (RM ? 1 : .08);
    var W = blob.width, H = blob.height, cx = bPos.x * W, cy = bPos.y * H, rad = Math.min(W, H) * .2, d = bImg.data, tt = now / 600;
    // heart: integer grid pixels per heart cell, snapped to the grid
    var hc = Math.max(2, Math.round(rad * .95 / HW)), hx = Math.round(cx - HW * hc / 2), hy = Math.round(cy - HH * hc / 2 + hc * .3);
    var ph = (now % 1100) / 1100, beat = !RM && (ph < .11 || (ph > .22 && ph < .31));   // lub-dub
    function inHeart(x, y) { var u = x - hx, v = y - hy; return heartAt(Math.floor(u / hc), Math.floor(v / hc)); }
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var dx = x - cx, dy = y - cy, ang = Math.atan2(dy, dx), wob = 1 + .18 * Math.sin(ang * 3 + tt) + .1 * Math.sin(ang * 5 - tt * 1.3);
      var v = 1 - Math.sqrt(dx * dx + dy * dy) / (rad * wob), o = (y * W + x) * 4, th = (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
      var heart = v > .2 && (inHeart(x, y) || (beat && (inHeart(x - 1, y) || inHeart(x + 1, y) || inHeart(x, y - 1) || inHeart(x, y + 1))));
      if (heart) { d[o] = 255; d[o + 1] = 190; d[o + 2] = 220; d[o + 3] = 255; }
      else if (v > th) { d[o] = 255; d[o + 1] = 45; d[o + 2] = 149; d[o + 3] = 255; }
      else d[o + 3] = 0;
    }
    bctx.putImageData(bImg, 0, 0);
  }

  /* =====================================================================
     Viewer dialog (model galleries + results)
     Explicit (nsfw) files are never requested until the 18+ confirm.
     ===================================================================== */
  var AGE_KEY = 'iris-delcon-18plus';
  var dlg = $('#viewer'), vImg = $('#vImg'), gate = $('#nsfwGate'), nsfwToggle = $('#nsfwToggle');
  var st = { list: [], i: 0, opener: null, model: null, unlocked: false };
  function readAge() { try { return localStorage.getItem(AGE_KEY) === '1'; } catch (e) { return false; } }
  function writeAge() { try { localStorage.setItem(AGE_KEY, '1'); } catch (e) {} }
  function safeCount() { return st.list.filter(function (x) { return !x.nsfw; }).length; }
  function nsfwCount() { return st.list.length - safeCount(); }
  function current() { return st.list[st.i]; }
  function isGated(item) { return !!(item && item.nsfw && !st.unlocked); }
  function setToggle() {
    var n = nsfwCount();
    if (!n || !st.model) { nsfwToggle.hidden = true; return; }
    nsfwToggle.hidden = false;
    nsfwToggle.textContent = st.unlocked ? ('18+ results on · ' + pad(n)) : ('Show 18+ results · ' + pad(n));
    nsfwToggle.setAttribute('aria-pressed', st.unlocked ? 'true' : 'false');
  }
  function revealNsfwThumbs() {
    $$('#vThumbs button[data-nsfw]').forEach(function (b) {
      b.classList.remove('locked');
      var img = $('img', b);
      if (!img) { img = el('img', { alt: '', loading: 'lazy' }); b.textContent = ''; b.appendChild(img); }
      if (!img.getAttribute('src')) { img.src = b.getAttribute('data-src'); missing(img); }
    });
  }
  function show(i) {
    var n = st.list.length; if (!n) return;
    st.i = (i + n) % n;
    var item = current(), gated = isGated(item);
    var justOpened = gated && gate.hidden;
    if (gated) {
      // Keep the last safe image on screen (blurred). Do not set vImg to an nsfw src.
      vImg.classList.add('is-gated');
      gate.hidden = false;
      gate.setAttribute('aria-hidden', 'false');
      vImg.alt = '';
      var locked = st.i - safeCount() + 1;
      $('#vCounter').textContent = '18+ ' + pad(locked) + ' / ' + pad(nsfwCount()) + ' locked';
      if (justOpened) $('#nsfwYes').focus();
    } else {
      vImg.classList.remove('is-gated', 'img-missing');
      gate.hidden = true;
      gate.setAttribute('aria-hidden', 'true');
      if (vImg.getAttribute('src') !== item.src) vImg.src = item.src;
      missing(vImg);
      vImg.alt = (st.model ? st.model.name + ' — result ' : 'Render ') + pad(st.i + 1);
      var sc = safeCount();
      $('#vCounter').textContent = st.unlocked || !nsfwCount()
        ? (pad(st.i + 1) + ' / ' + pad(n))
        : (pad(st.i + 1) + ' / ' + pad(sc) + ' safe');
    }
    $$('#vThumbs button').forEach(function (b, k) { b.setAttribute('aria-current', k === st.i ? 'true' : 'false'); });
    $('#vPrev').hidden = $('#vNext').hidden = n < 2;
    if (!st.model) { var g = GALLERY[st.i], gm = g && g.model ? bySlug(g.model) : null; $('#viewerTitle').textContent = 'Render ' + pad(st.i + 1); $('#vDesc').textContent = gm ? 'Result from the ' + gm.name + ' model.' : 'Placeholder render.'; }
  }
  function unlockNsfw() {
    st.unlocked = true; writeAge();
    revealNsfwThumbs(); setToggle();
    if (isGated(current()) || (current() && current().nsfw)) show(st.i);
    else show(st.i);
  }
  function staySafe() {
    var last = 0;
    st.list.forEach(function (it, k) { if (!it.nsfw) last = k; });
    show(last);
  }
  function openViewer(list, i, model, opener) {
    st.list = list.map(asItem); st.opener = opener; st.model = model; st.unlocked = readAge();
    var th = $('#vThumbs'); th.innerHTML = '';
    st.list.forEach(function (item, k) {
      var li = el('li'), locked = isGated(item);
      var b = el('button', { type: 'button', 'aria-label': locked ? 'Locked 18+ image ' + pad(k + 1) : 'Show image ' + pad(k + 1) });
      if (item.nsfw) { b.setAttribute('data-nsfw', '1'); b.setAttribute('data-src', item.src); }
      if (locked) { b.className = 'locked'; b.innerHTML = '<span>18+</span>'; }
      else { b.innerHTML = '<img src="' + esc(item.src) + '" alt="" loading="lazy">'; missing($('img', b)); }
      b.addEventListener('click', function () { show(k); });
      li.appendChild(b); th.appendChild(li);
    });
    var specs = $('#vSpecs'), civ = $('#vCiv');
    if (model) {
      $('#vFile').textContent = 'Model file / ' + model.slug; $('#viewerTitle').textContent = model.name;
      $('#vDesc').textContent = model.description + (model.note ? ' ' + model.note : '');
      specs.innerHTML = '<dt>Source</dt>' + cell(model.source) + '<dt>Base</dt>' + cell(model.base) + '<dt>Trigger</dt>' + cell(model.trigger) + '<dt>Epochs</dt>' + cell(model.epochs) + '<dt>Steps</dt>' + cell(model.steps);
      specs.hidden = false; civ.hidden = false;
      if (val(model.civitai)) { civ.href = model.civitai; civ.className = 'btn mono'; civ.textContent = 'View on Civitai ↗'; civ.removeAttribute('aria-disabled'); }
      else { civ.removeAttribute('href'); civ.className = 'btn off mono'; civ.textContent = 'Civitai link TBD'; civ.setAttribute('aria-disabled', 'true'); }
    } else { $('#vFile').textContent = 'Results / render'; specs.hidden = true; civ.hidden = true; }
    setToggle();
    if (!dlg.open) { dlg.showModal(); document.body.classList.add('modal-open'); }
    show(i);
  }
  $('#vPrev').addEventListener('click', function () { show(st.i - 1); });
  $('#vNext').addEventListener('click', function () { show(st.i + 1); });
  $('#viewerClose').addEventListener('click', function () { dlg.close(); });
  $('#nsfwYes').addEventListener('click', function () { unlockNsfw(); });
  $('#nsfwNo').addEventListener('click', function () { staySafe(); });
  nsfwToggle.addEventListener('click', function () {
    if (st.unlocked) { show(safeCount()); return; }
    show(safeCount()); // first explicit slot — opens the gate, still no nsfw request
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () {
    document.body.classList.remove('modal-open');
    gate.hidden = true; vImg.classList.remove('is-gated');
    // Drop nsfw srcs when the dialog closes so a later visit without confirm can't reuse them.
    if (!st.unlocked) {
      $$('#vThumbs button[data-nsfw] img').forEach(function (img) { img.removeAttribute('src'); });
    }
    if (st.opener) st.opener.focus({ preventScroll: true });
  });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { show(st.i - 1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { show(st.i + 1); e.preventDefault(); }
  });
  (function () { var x0 = null, s = $('.viewer-stage'); s.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true }); s.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) show(st.i + (dx < 0 ? 1 : -1)); }); })();

  /* ===================================================================== misc + loop */
  $$('a[data-placeholder]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); }); a.title = 'Placeholder — add your link in index.html'; });
  $$('.hero img').forEach(missing);
  $('#year').textContent = new Date().getFullYear();

  function layout() {
    vw = innerWidth; vh = innerHeight; mobile = vw <= 600;
    buildTopo(); sizeMission(); buildCols(); sizeBlob(); lastHeroP = -1; if (brush.size) brush.size(); if (warp.size) warp.size();
  }
  layout();
  var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(layout, 150); });

  if (RM) {
    // static final states
    figAlt.style.clipPath = 'none'; figCiv.style.clipPath = 'inset(0 0 100% 0)'; paintTopo(0, 0);
    meterPct.textContent = '100%'; meterFill.style.width = '100%'; meterBar.setAttribute('aria-valuenow', 100); statusVal.textContent = 'Deployed';
    originFrame(); setActive(-1); blobFrame(0);
    addEventListener('scroll', function () { originFrame(); }, { passive: true });
    return;
  }
  (function loop(now) {
    heroFrame(); brush.frame(now); originFrame(); missionFrame(); warp.frame(now); resultsFrame(); blobFrame(now);
    requestAnimationFrame(loop);
  })(performance.now());
})();
