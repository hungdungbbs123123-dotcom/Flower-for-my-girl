/* Canvas drawing helpers for petals, flower heads, stems, wrapping paper, ribbon, and mini icons. */
(function (global) {
  'use strict';

  var CFG = global.BQ_CONFIG;
  var TAU = Math.PI * 2;

  function ease(t) {
    return t * t * (3 - 2 * t);
  }

  function dot(ctx, x, y, r, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function pet(ctx, l, w, a, c1, c2) {
    ctx.save();
    ctx.rotate(a);
    var g = ctx.createLinearGradient(0, 0, 0, -l);
    g.addColorStop(0, c2);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(w, -l * 0.25, w * 1.1, -l * 0.85, 0, -l);
    ctx.bezierCurveTo(-w * 1.1, -l * 0.85, -w, -l * 0.25, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  /* Broad ruffled petal for peony. */
  function roundPetal(ctx, l, w, a, c1, c2) {
    ctx.save();
    ctx.rotate(a);
    var g = ctx.createLinearGradient(0, 0, 0, -l);
    g.addColorStop(0, c2);
    g.addColorStop(0.7, c1);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(w * 0.9, -l * 0.2, w * 1.25, -l * 0.78, w * 0.22, -l * 0.96);
    ctx.quadraticCurveTo(0, -l * 1.04, -w * 0.22, -l * 0.96);
    ctx.bezierCurveTo(-w * 1.25, -l * 0.78, -w * 0.9, -l * 0.2, 0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  /* Notched sakura petal for cherry blossom. */
  function sakuraPetal(ctx, l, w, a, c1, c2) {
    ctx.save();
    ctx.rotate(a);
    var g = ctx.createLinearGradient(0, 0, 0, -l);
    g.addColorStop(0, c2);
    g.addColorStop(0.55, c1);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(w * 0.85, -l * 0.28, w * 1.15, -l * 0.82, w * 0.34, -l * 0.98);
    ctx.lineTo(0, -l * 0.84);
    ctx.lineTo(-w * 0.34, -l * 0.98);
    ctx.bezierCurveTo(-w * 1.15, -l * 0.82, -w * 0.85, -l * 0.28, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  /* Frilly fan petal with serrated outer edge for carnation. */
  function frillPetal(ctx, l, w, a, c1, c2) {
    ctx.save();
    ctx.rotate(a);
    var g = ctx.createLinearGradient(0, 0, 0, -l);
    g.addColorStop(0, c2);
    g.addColorStop(0.65, c1);
    g.addColorStop(1, '#fff8fb');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.95, -l * 0.78);
    var teeth = 5;
    for (var t = teeth; t >= 0; t--) {
      var u = t / teeth;
      var x = (u * 2 - 1) * w * 0.95;
      var toothOffset = t % 2 === 0 ? -l * 0.14 : 0;
      var arcLift = Math.cos((u - 0.5) * Math.PI) * l * 0.16;
      ctx.lineTo(x, -l * 0.82 - arcLift + toothOffset);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = c2;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  /* Small 4-petal floret used inside hydrangea clusters. */
  function floret(ctx, x, y, r, rot, c1, c2) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (var i = 0; i < 4; i++) {
      pet(ctx, r, r * 0.58, (i * Math.PI) / 2, c1, c2);
    }
    dot(ctx, 0, 0, r * 0.22, '#fff7dc');
    ctx.restore();
  }

  function drawHead(ctx, f, R, b, skipShadow) {
    var c1 = f.c[0];
    var c2 = f.c[1];
    var T = f.type;
    var i, L, r, n, g, a;

    if (!skipShadow) {
      var sy = T === 'lavender' ? -R * 0.15 : R * 0.12;
      dot(ctx, R * 0.08, sy, R * 0.92, 'rgba(0,0,0,.07)');
    }

    if (T === 'rose') {
      for (L = 0; L < 4; L++) {
        r = R * (1 - L * 0.2);
        n = L < 3 ? 6 : 4;
        for (i = 0; i < n; i++) {
          pet(ctx, r, r * 0.54, (i / n) * TAU + L * 0.9 + (1 - b) * 1.2, L < 2 ? c1 : c2, c2);
        }
      }
      g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.22);
      g.addColorStop(0, c2);
      g.addColorStop(1, c1);
      dot(ctx, 0, 0, R * 0.2, g);
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.1, 0, 4.7);
      ctx.stroke();
    } else if (T === 'daisy') {
      for (i = 0; i < 16; i++) {
        pet(ctx, R, R * 0.17, (i / 16) * TAU + (1 - b), c1, c2);
      }
      g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.3);
      g.addColorStop(0, '#ffd54a');
      g.addColorStop(1, '#f0a000');
      dot(ctx, 0, 0, R * 0.3, g);
    } else if (T === 'tulip') {
      ctx.translate(0, R * 0.6);
      pet(ctx, R * 1.35, R * 0.5, -0.38, c1, c2);
      pet(ctx, R * 1.35, R * 0.5, 0.38, c1, c2);
      pet(ctx, R * 1.45, R * 0.58, 0, c1, c2);
      ctx.strokeStyle = 'rgba(255,255,255,.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.2);
      ctx.lineTo(0, -R * 1.2);
      ctx.stroke();
    } else if (T === 'lily') {
      for (i = 0; i < 6; i++) {
        pet(ctx, R * 1.15, R * 0.34, i * 1.047 + 0.3 + (1 - b), c1, c2);
      }
      for (i = 0; i < 6; i++) {
        pet(ctx, R * 0.85, R * 0.22, i * 1.047 + 0.55, c1, c2);
      }
      ctx.strokeStyle = c2;
      ctx.lineWidth = 1.5;
      for (i = 0; i < 6; i++) {
        a = i * 1.047 + 0.1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.sin(a) * R * 0.55, -Math.cos(a) * R * 0.55);
        ctx.stroke();
        dot(ctx, Math.sin(a) * R * 0.55, -Math.cos(a) * R * 0.55, R * 0.06, '#ffb000');
      }
    } else if (T === 'sunflower') {
      for (i = 0; i < 22; i++) {
        pet(ctx, R * 1.08, R * 0.17, i * 0.2856 + (1 - b), c1, c2);
      }
      for (i = 0; i < 22; i++) {
        pet(ctx, R * 0.85, R * 0.15, i * 0.2856 + 0.14, c1, c2);
      }
      g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.5);
      g.addColorStop(0, '#7a4620');
      g.addColorStop(1, '#2d1708');
      dot(ctx, 0, 0, R * 0.5, g);
      for (var k = 1; k < 46; k++) {
        a = k * 2.4;
        r = R * 0.45 * Math.sqrt(k / 46);
        dot(ctx, Math.cos(a) * r, Math.sin(a) * r, R * 0.03, 'rgba(201,138,69,.7)');
      }
    } else if (T === 'peony') {
      for (i = 0; i < 8; i++) {
        roundPetal(ctx, R * 1.04, R * 0.56, (i / 8) * TAU + (1 - b) * 0.9, c1, c2);
      }
      for (i = 0; i < 7; i++) {
        roundPetal(ctx, R * 0.82, R * 0.48, (i / 7) * TAU + 0.42 + (1 - b) * 0.7, c1, c2);
      }
      for (i = 0; i < 5; i++) {
        roundPetal(ctx, R * 0.56, R * 0.36, (i / 5) * TAU + 0.2, c2, c1);
      }
      dot(ctx, 0, 0, R * 0.2, '#ffe08a');
      for (i = 0; i < 8; i++) {
        a = (i / 8) * TAU;
        dot(ctx, Math.cos(a) * R * 0.16, Math.sin(a) * R * 0.16, R * 0.045, '#f5a623');
      }
    } else if (T === 'cherry_blossom') {
      for (i = 0; i < 5; i++) {
        sakuraPetal(ctx, R * 1.06, R * 0.48, (i / 5) * TAU + (1 - b) * 0.8, c1, c2);
      }
      dot(ctx, 0, 0, R * 0.14, c2);
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(1, R * 0.045);
      for (i = 0; i < 10; i++) {
        a = (i / 10) * TAU + 0.15;
        var sl = R * (i % 2 === 0 ? 0.42 : 0.3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.sin(a) * sl, -Math.cos(a) * sl);
        ctx.stroke();
        dot(ctx, Math.sin(a) * sl, -Math.cos(a) * sl, R * 0.045, '#ffd166');
      }
    } else if (T === 'carnation') {
      for (i = 0; i < 9; i++) {
        frillPetal(ctx, R * 1.02, R * 0.46, (i / 9) * TAU + (1 - b) * 0.8, c1, c2);
      }
      for (i = 0; i < 7; i++) {
        frillPetal(ctx, R * 0.78, R * 0.4, (i / 7) * TAU + 0.35 + (1 - b) * 0.5, c1, c2);
      }
      for (i = 0; i < 5; i++) {
        frillPetal(ctx, R * 0.5, R * 0.3, (i / 5) * TAU + 0.18, c2, c1);
      }
      dot(ctx, 0, 0, R * 0.1, c2);
    } else if (T === 'hydrangea') {
      g = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 0.95);
      g.addColorStop(0, c2);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.globalAlpha = 0.25;
      dot(ctx, 0, 0, R * 0.95, g);
      ctx.restore();
      var count = 13;
      for (i = 0; i < count; i++) {
        var angle = i * 2.39996 + (1 - b) * 0.6;
        var dist = i === 0 ? 0 : R * 0.66 * Math.sqrt(i / count);
        var fx = Math.cos(angle) * dist;
        var fy = Math.sin(angle) * dist;
        var fr = R * (0.34 - (i / count) * 0.06);
        floret(ctx, fx, fy, fr, angle * 0.5, i % 2 === 0 ? c1 : c2, i % 2 === 0 ? c2 : c1);
      }
    } else if (T === 'lavender') {
      ctx.translate(0, R * 0.45);
      ctx.strokeStyle = '#5a8f63';
      ctx.lineWidth = Math.max(1.4, R * 0.08);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, R * 0.2);
      ctx.lineTo(0, -R * 1.45);
      ctx.stroke();

      var tiers = 7;
      for (i = 0; i < tiers; i++) {
        var frac = i / (tiers - 1);
        var ty = -R * (0.12 + frac * 1.25);
        var spread = R * (0.32 - frac * 0.14) * b;
        var budL = R * (0.32 - frac * 0.09);
        var budW = R * (0.15 - frac * 0.03);
        ctx.save();
        ctx.translate(-spread * 0.45, ty);
        pet(ctx, budL, budW, -0.52, c1, c2);
        ctx.restore();
        ctx.save();
        ctx.translate(spread * 0.45, ty);
        pet(ctx, budL, budW, 0.52, c1, c2);
        ctx.restore();
        ctx.save();
        ctx.translate(0, ty - R * 0.05);
        pet(ctx, budL * 0.9, budW * 0.85, (i % 2 === 0 ? -0.14 : 0.14), c2, c1);
        ctx.restore();
      }
    } else if (T === 'babys_breath') {
      ctx.strokeStyle = '#73a67c';
      ctx.lineWidth = Math.max(1, R * 0.055);
      ctx.lineCap = 'round';
      var twigs = [
        [0, 0, -0.7, -0.7],
        [0, 0, 0.72, -0.62],
        [0, 0, -0.82, 0.28],
        [0, 0, 0.8, 0.32],
        [0, 0, 0.08, -0.92],
        [0, 0, -0.32, 0.78],
        [0, 0, 0.36, 0.75],
        [-0.36, -0.35, -0.35, -0.88],
        [0.38, -0.32, 0.38, -0.85],
        [-0.4, 0.15, -0.92, -0.2],
        [0.42, 0.16, 0.92, -0.18],
        [0.04, -0.46, -0.15, -0.78]
      ];
      for (i = 0; i < twigs.length; i++) {
        var tw = twigs[i];
        ctx.beginPath();
        ctx.moveTo(tw[0] * R, tw[1] * R);
        ctx.lineTo(tw[2] * R, tw[3] * R);
        ctx.stroke();
      }
      var buds = [
        [-0.7, -0.7], [0.72, -0.62], [-0.82, 0.28], [0.8, 0.32],
        [0.08, -0.92], [-0.32, 0.78], [0.36, 0.75], [-0.35, -0.88],
        [0.38, -0.85], [-0.92, -0.2], [0.92, -0.18], [-0.15, -0.78],
        [0, -0.15], [-0.46, -0.38], [0.46, -0.34]
      ];
      for (i = 0; i < buds.length; i++) {
        var bx = buds[i][0] * R * (0.65 + 0.35 * b);
        var by = buds[i][1] * R * (0.65 + 0.35 * b);
        var br = R * (i % 3 === 0 ? 0.18 : 0.14);
        ctx.save();
        ctx.translate(bx, by);
        for (var p = 0; p < 5; p++) {
          var pa = (p / 5) * TAU + i;
          dot(ctx, Math.cos(pa) * br * 0.55, Math.sin(pa) * br * 0.55, br * 0.48, i % 2 === 0 ? '#ffffff' : c1);
        }
        dot(ctx, 0, 0, br * 0.35, c2);
        dot(ctx, 0, 0, br * 0.18, '#ffe680');
        ctx.restore();
      }
    }
  }

  function drawStem(ctx, f, S) {
    if (f.gr < 0.001) return;
    var mx = (f.bx + f.hx) / 2;
    var my = (f.by + f.hy) / 2;
    var dx = f.hx - f.bx;
    var dy = f.hy - f.by;
    var L = Math.hypot(dx, dy) || 1;
    var bd = f.bend * L * 0.12;
    var cpx = mx - (dy / L) * bd;
    var cpy = my + (dx / L) * bd;

    ctx.strokeStyle = '#4f9a62';
    ctx.lineWidth = Math.max(2, S * 0.011);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(f.bx, f.by);
    ctx.quadraticCurveTo(cpx, cpy, f.hx, f.hy);
    ctx.stroke();

    if (f.gr > 0.5) {
      var leafScale = S * 0.075 * ease((f.gr - 0.5) * 2);
      var leafW = S * 0.026;
      [0.38, 0.62].forEach(function (u, idx) {
        var v = 1 - u;
        var px = v * v * f.bx + 2 * u * v * cpx + u * u * f.hx;
        var py = v * v * f.by + 2 * u * v * cpy + u * u * f.hy;
        var tx = 2 * v * (cpx - f.bx) + 2 * u * (f.hx - cpx);
        var ty = 2 * v * (cpy - f.by) + 2 * u * (f.hy - cpy);
        var th = Math.atan2(tx, -ty);
        ctx.save();
        ctx.translate(px, py);
        pet(ctx, leafScale, leafW, th + (idx ? 1 : -1) * 1.05, '#8fd09a', '#3f8a54');
        ctx.restore();
      });
    }
  }

  /* Draws decorative foliage behind the flower bouquet (eucalyptus or fern sprigs). */
  function drawGreenery(ctx, accentId, a, cx, cy, B, S, t) {
    if (!accentId || accentId === 'none' || accentId === 'glow' || a <= 0) return;
    var isFerns = accentId === 'ferns';
    var sprigAngles = [-0.88, -0.52, -0.18, 0.18, 0.52, 0.88];
    var originX = cx;
    var originY = B.y - S * 0.12;

    ctx.save();
    ctx.globalAlpha = a * 0.92;

    sprigAngles.forEach(function (baseAng, idx) {
      var sway = Math.sin(t * 1.15 + idx * 1.3) * 0.03;
      var ang = baseAng + sway;
      var len = S * (idx % 2 === 0 ? 0.62 : 0.54);
      var tipX = originX + Math.sin(ang) * len;
      var tipY = originY - Math.cos(ang) * len * 0.92;

      ctx.strokeStyle = isFerns ? '#4c8e58' : '#5f9a78';
      ctx.lineWidth = Math.max(1.4, S * 0.008);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.quadraticCurveTo(
        (originX + tipX) / 2 + Math.cos(ang) * S * 0.04,
        (originY + tipY) / 2,
        tipX,
        tipY
      );
      ctx.stroke();

      var pairs = isFerns ? 6 : 5;
      for (var j = 1; j <= pairs; j++) {
        var frac = 0.36 + (j / (pairs + 0.5)) * 0.6;
        var lx = originX + (tipX - originX) * frac;
        var ly = originY + (tipY - originY) * frac;
        var leafLen = S * (isFerns ? 0.068 : 0.052) * (1.12 - frac * 0.35);
        var leafW = S * (isFerns ? 0.017 : 0.028) * (1.1 - frac * 0.25);

        [-1, 1].forEach(function (side) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(ang + side * (isFerns ? 0.92 : 0.78));
          if (isFerns) {
            pet(ctx, leafLen, leafW, 0, '#9bd69f', '#3d7e4d');
          } else {
            /* Rounded silvery-green eucalyptus leaf. */
            var eg = ctx.createLinearGradient(0, 0, 0, -leafLen);
            eg.addColorStop(0, '#4f8569');
            eg.addColorStop(1, '#98cbb0');
            ctx.fillStyle = eg;
            ctx.beginPath();
            ctx.ellipse(0, -leafLen * 0.52, leafW, leafLen * 0.5, 0, 0, TAU);
            ctx.fill();
          }
          ctx.restore();
        });
      }
    });

    ctx.restore();
  }

  function drawWrap(ctx, a, cx, B, S, wrapId, ribbonId) {
    if (a <= 0) return;
    var wrap = (CFG.WRAP_MAP && CFG.WRAP_MAP[wrapId]) || CFG.WRAPS[0];
    var ribbon = (CFG.RIBBON_MAP && CFG.RIBBON_MAP[ribbonId]) || CFG.RIBBONS[0];
    var pw = S * 0.34;
    var ty = B.y - S * 0.27;
    var by = B.y + S * 0.14;

    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(0, (1 - a) * 50);

    var p = new Path2D();
    p.moveTo(cx - pw, ty);
    p.quadraticCurveTo(cx - pw * 0.7, ty + (by - ty) * 0.72, cx, by);
    p.quadraticCurveTo(cx + pw * 0.7, ty + (by - ty) * 0.72, cx + pw, ty);
    p.quadraticCurveTo(cx + pw * 0.5, ty - S * 0.035, cx, ty + S * 0.012);
    p.quadraticCurveTo(cx - pw * 0.5, ty - S * 0.035, cx - pw, ty);

    var g = ctx.createLinearGradient(cx - pw, ty, cx + pw, by);
    g.addColorStop(0, wrap.c1);
    g.addColorStop(1, wrap.c2);
    ctx.fillStyle = g;
    ctx.fill(p);

    ctx.save();
    ctx.clip(p);
    ctx.fillStyle = wrap.hi;
    ctx.beginPath();
    ctx.moveTo(cx, by);
    ctx.lineTo(cx - pw * 0.1, ty);
    ctx.lineTo(cx + pw, ty);
    ctx.fill();

    ctx.strokeStyle = wrap.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, by);
    ctx.lineTo(cx - pw * 0.1, ty);
    ctx.stroke();

    var yr = ty + (by - ty) * 0.36;
    ctx.fillStyle = ribbon.band;
    ctx.fillRect(cx - pw, yr - S * 0.017, pw * 2, S * 0.034);
    ctx.restore();

    var yr2 = ty + (by - ty) * 0.36;
    ctx.save();
    ctx.translate(cx, yr2);
    var k = S;
    ctx.fillStyle = ribbon.bow;
    [1, -1].forEach(function (s) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * k * 0.1, -k * 0.06, s * k * 0.14, k * 0.03, 0, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(s * k * 0.05, k * 0.1);
      ctx.lineTo(s * k * 0.015, k * 0.09);
      ctx.fill();
    });
    dot(ctx, 0, 0, k * 0.017, ribbon.knot);
    ctx.restore();

    ctx.restore();
  }

  /* Renders a miniature flower canvas icon for toolbar chips where no emoji exists. */
  function createIconCanvas(typeId, colorIndex) {
    var size = 26;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var c = document.createElement('canvas');
    c.width = size * dpr;
    c.height = size * dpr;
    c.className = 'chip-cv';
    c.setAttribute('aria-hidden', 'true');

    var cctx = c.getContext('2d');
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cctx.translate(size / 2, typeId === 'lavender' ? size * 0.62 : size / 2);

    var pal = CFG.PAL[colorIndex] || CFG.PAL[0];
    var r = typeId === 'lavender' ? 8.5 : 10;
    drawHead(cctx, { type: typeId, c: pal }, r, 1, true);
    return c;
  }

  global.BQ_FLOWERS = {
    pet: pet,
    dot: dot,
    drawHead: drawHead,
    drawStem: drawStem,
    drawGreenery: drawGreenery,
    drawWrap: drawWrap,
    createIconCanvas: createIconCanvas
  };
})(window);
