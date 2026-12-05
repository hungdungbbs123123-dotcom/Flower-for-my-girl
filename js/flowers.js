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

  /* ---------- Wrapping paper textures ---------- */

  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* Small seeded PRNG so a texture looks identical on every redraw and device. */
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function grain(c, w, h, R, amt, u) {
    var n = Math.min(3500, Math.floor((w * h) / Math.max(4, u * 0.9)));
    var sz = Math.max(1, u * 0.12);
    for (var i = 0; i < n; i++) {
      c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,' + amt + ')' : 'rgba(255,255,255,' + amt * 1.4 + ')';
      c.fillRect(R() * w, R() * h, sz, sz);
    }
  }

  function heartPath(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * 0.9);
    c.bezierCurveTo(x - s * 1.3, y + s * 0.1, x - s * 0.7, y - s * 0.8, x, y - s * 0.25);
    c.bezierCurveTo(x + s * 0.7, y - s * 0.8, x + s * 1.3, y + s * 0.1, x, y + s * 0.9);
    c.closePath();
  }

  function bloom(c, x, y, r, petal, center, rot) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.fillStyle = petal;
    for (var k = 0; k < 5; k++) {
      c.save();
      c.rotate((k * TAU) / 5);
      c.beginPath();
      c.ellipse(0, -r * 0.62, r * 0.4, r * 0.62, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    dot(c, 0, 0, r * 0.26, center);
    c.restore();
  }

  /* Paints one full paper sheet (base colour + material) into a w x h area. u = pattern unit in px. */
  function paintPaper(c, wrap, w, h, u) {
    var R = makeRng(hashStr(wrap.id));
    var tex = wrap.tex || 'matte';
    var pat = wrap.pat || wrap.c2;
    var g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, wrap.c1);
    g.addColorStop(1, wrap.c2);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    var x, y, row, n, i;

    if (tex === 'kraft') {
      grain(c, w, h, R, 0.05, u);
      n = Math.min(700, Math.floor((w * h) / (u * u * 2.6)));
      c.strokeStyle = wrap.line;
      c.lineWidth = Math.max(0.6, u * 0.05);
      for (i = 0; i < n; i++) {
        x = R() * w;
        y = R() * h;
        var a = R() * Math.PI;
        var len = u * (0.4 + R() * 1.2);
        c.globalAlpha = 0.25 + R() * 0.45;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
        c.stroke();
      }
      c.globalAlpha = 1;
    } else if (tex === 'news') {
      var rh = u * 0.4;
      c.fillStyle = 'rgba(45,40,32,0.5)';
      for (y = rh; y < h; y += rh * 1.6) {
        x = u * 0.3;
        if (y > h * 0.2 && R() < 0.11) {
          c.fillStyle = 'rgba(30,26,22,0.72)';
          c.fillRect(u * 0.3, y, w * (0.45 + R() * 0.4), rh * 1.5);
          c.fillStyle = 'rgba(45,40,32,0.5)';
          y += rh * 1.2;
          continue;
        }
        while (x < w - u * 0.3) {
          var bl = u * (0.4 + R() * 1.7);
          c.fillRect(x, y, Math.min(bl, w - x - u * 0.3), rh * 0.52);
          x += bl + u * 0.26;
        }
      }
      c.strokeStyle = 'rgba(45,40,32,0.18)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(w * 0.5, 0);
      c.lineTo(w * 0.5, h);
      c.stroke();
      var st = c.createRadialGradient(w * 0.7, h * 0.3, 0, w * 0.7, h * 0.3, w * 0.8);
      st.addColorStop(0, 'rgba(190,150,70,0.18)');
      st.addColorStop(1, 'rgba(190,150,70,0)');
      c.fillStyle = st;
      c.fillRect(0, 0, w, h);
      grain(c, w, h, R, 0.04, u);
    } else if (tex === 'dots') {
      var sp = u * 1.35;
      c.fillStyle = pat;
      for (row = 0, y = sp * 0.5; y < h + sp; y += sp * 0.9, row++) {
        for (x = (row % 2) * sp * 0.5; x < w + sp; x += sp) {
          c.beginPath();
          c.arc(x, y, u * 0.27, 0, TAU);
          c.fill();
        }
      }
      grain(c, w, h, R, 0.025, u);
    } else if (tex === 'stripes') {
      var diag = Math.sqrt(w * w + h * h);
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate(-0.55);
      c.fillStyle = pat;
      for (x = -diag; x < diag; x += u * 1.6) {
        c.fillRect(x, -diag, u * 0.8, diag * 2);
      }
      c.restore();
      grain(c, w, h, R, 0.03, u);
    } else if (tex === 'check') {
      c.fillStyle = pat;
      c.globalAlpha = 0.38;
      for (x = 0; x < w; x += u * 2.3) c.fillRect(x, 0, u * 1.15, h);
      for (y = 0; y < h; y += u * 2.3) c.fillRect(0, y, w, u * 1.15);
      c.globalAlpha = 1;
      grain(c, w, h, R, 0.03, u);
    } else if (tex === 'floral') {
      var fs = u * 2.7;
      var cols = ['#e8789a', '#f2a3b8', '#d9a0e0', '#f5b17a'];
      for (row = 0, y = fs * 0.5; y < h + fs; y += fs * 0.85, row++) {
        for (x = (row % 2) * fs * 0.5; x < w + fs; x += fs) {
          var jx = (R() - 0.5) * u * 0.5;
          var jy = (R() - 0.5) * u * 0.5;
          bloom(c, x + jx, y + jy, u * 0.55, cols[Math.floor(R() * cols.length)], '#ffe9a8', R() * TAU);
          c.fillStyle = 'rgba(122,176,118,0.8)';
          c.beginPath();
          c.ellipse(x + fs * 0.27, y + fs * 0.22, u * 0.32, u * 0.13, 0.7, 0, TAU);
          c.fill();
        }
      }
      grain(c, w, h, R, 0.025, u);
    } else if (tex === 'hearts') {
      var hs = u * 1.9;
      for (row = 0, y = hs * 0.5; y < h + hs; y += hs * 0.9, row++) {
        for (x = (row % 2) * hs * 0.5; x < w + hs; x += hs) {
          c.save();
          c.translate(x, y);
          c.rotate((R() - 0.5) * 0.7);
          c.fillStyle = pat;
          c.globalAlpha = 0.55 + R() * 0.35;
          heartPath(c, 0, 0, u * (0.38 + R() * 0.2));
          c.fill();
          c.restore();
        }
      }
      c.globalAlpha = 1;
      grain(c, w, h, R, 0.025, u);
    } else if (tex === 'lace') {
      var ls = u * 1.9;
      c.strokeStyle = pat;
      c.lineWidth = Math.max(0.7, u * 0.09);
      for (row = 0, y = ls * 0.5; y < h + ls; y += ls * 0.87, row++) {
        for (x = (row % 2) * ls * 0.5; x < w + ls; x += ls) {
          c.globalAlpha = 0.75;
          c.beginPath();
          c.arc(x, y, ls * 0.46, 0, TAU);
          c.stroke();
          for (i = 0; i < 6; i++) {
            var la = (i * TAU) / 6;
            c.beginPath();
            c.arc(x + Math.cos(la) * ls * 0.46, y + Math.sin(la) * ls * 0.46, ls * 0.12, 0, TAU);
            c.stroke();
          }
          dot(c, x, y, ls * 0.07, pat);
        }
      }
      c.globalAlpha = 1;
      grain(c, w, h, R, 0.02, u);
    } else if (tex === 'linen') {
      c.lineWidth = 0.7;
      for (y = 0; y < h; y += Math.max(1.4, u * 0.2)) {
        c.strokeStyle = R() < 0.5 ? 'rgba(80,60,30,' + (0.04 + R() * 0.08) + ')' : 'rgba(255,255,255,' + (0.05 + R() * 0.1) + ')';
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      for (x = 0; x < w; x += Math.max(1.4, u * 0.2)) {
        c.strokeStyle = R() < 0.5 ? 'rgba(80,60,30,' + (0.04 + R() * 0.08) + ')' : 'rgba(255,255,255,' + (0.05 + R() * 0.1) + ')';
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
      c.strokeStyle = 'rgba(90,70,40,0.22)';
      c.lineWidth = Math.max(1, u * 0.08);
      for (i = 0; i < 60; i++) {
        x = R() * w;
        y = R() * h;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (R() < 0.5 ? u * (0.5 + R()) : 0), y + (R() < 0.5 ? 0 : u * (0.5 + R())));
        c.stroke();
      }
    } else if (tex === 'tissue') {
      n = 46;
      for (i = 0; i < n; i++) {
        x = R() * w;
        y = R() * h;
        c.strokeStyle = R() < 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.07)';
        c.lineWidth = u * (0.06 + R() * 0.14);
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + (R() - 0.5) * u * 4, y + (R() - 0.5) * u * 4, x + (R() - 0.5) * u * 7, y + (R() - 0.5) * u * 7);
        c.stroke();
      }
      for (i = 0; i < 7; i++) {
        var bx = R() * w;
        var by2 = R() * h;
        var bg = c.createRadialGradient(bx, by2, 0, bx, by2, u * 3.5);
        bg.addColorStop(0, R() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.06)');
        bg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = bg;
        c.fillRect(bx - u * 4, by2 - u * 4, u * 8, u * 8);
      }
      grain(c, w, h, R, 0.02, u);
    } else if (tex === 'satin') {
      var sg = c.createLinearGradient(0, 0, w, h * 0.7);
      sg.addColorStop(0, 'rgba(255,255,255,0)');
      sg.addColorStop(0.22, 'rgba(255,255,255,0.42)');
      sg.addColorStop(0.38, 'rgba(255,255,255,0)');
      sg.addColorStop(0.6, 'rgba(255,255,255,0.3)');
      sg.addColorStop(0.78, 'rgba(0,0,0,0.1)');
      sg.addColorStop(1, 'rgba(255,255,255,0.14)');
      c.fillStyle = sg;
      c.fillRect(0, 0, w, h);
      grain(c, w, h, R, 0.015, u);
    } else if (tex === 'velvet') {
      grain(c, w, h, R, 0.09, u);
      var vg = c.createRadialGradient(w * 0.35, h * 0.3, 0, w * 0.35, h * 0.3, w * 0.75);
      vg.addColorStop(0, 'rgba(255,255,255,0.2)');
      vg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = vg;
      c.fillRect(0, 0, w, h);
    } else if (tex === 'foil') {
      var fg = c.createLinearGradient(0, 0, w, h);
      fg.addColorStop(0, wrap.c1);
      fg.addColorStop(0.3, '#fff6cf');
      fg.addColorStop(0.52, wrap.c2);
      fg.addColorStop(0.78, wrap.c1);
      fg.addColorStop(1, wrap.c2);
      c.fillStyle = fg;
      c.fillRect(0, 0, w, h);
      n = Math.min(300, Math.floor((w * h) / (u * u * 2.2)));
      for (i = 0; i < n; i++) {
        x = R() * w;
        y = R() * h;
        var sz = u * (0.8 + R() * 1.6);
        c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(95,55,5,0.11)';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + sz * (R() - 0.2), y + sz * (R() - 0.5));
        c.lineTo(x + sz * (R() - 0.5), y + sz * R());
        c.closePath();
        c.fill();
      }
    } else {
      grain(c, w, h, R, 0.045, u);
    }
  }

  var wrapTex = { key: '', canvas: null };

  function getWrapTexture(wrap, w, h, u) {
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var key = wrap.id + '|' + w + 'x' + h + '|' + dpr + '|' + Math.round(u * 10);
    if (wrapTex.key === key && wrapTex.canvas) return wrapTex.canvas;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    var c = cv.getContext('2d');
    c.scale(dpr, dpr);
    paintPaper(c, wrap, w, h, u);
    wrapTex.key = key;
    wrapTex.canvas = cv;
    return cv;
  }

  var swatchCache = Object.create(null);

  /* Small data-URL preview of a paper style, used by the picker swatches. */
  function wrapSwatchURL(wrap) {
    if (!wrap) return '';
    if (swatchCache[wrap.id]) return swatchCache[wrap.id];
    try {
      var size = 56;
      var cv = document.createElement('canvas');
      cv.width = size;
      cv.height = size;
      var c = cv.getContext('2d');
      paintPaper(c, wrap, size, size, 6.5);
      swatchCache[wrap.id] = cv.toDataURL('image/png');
    } catch (_) {
      swatchCache[wrap.id] = '';
    }
    return swatchCache[wrap.id];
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

    /* Soft drop shadow under the cone. */
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = S * 0.035;
    ctx.shadowOffsetY = S * 0.012;
    ctx.fillStyle = wrap.c2;
    ctx.fill(p);
    ctx.restore();

    ctx.save();
    ctx.clip(p);

    /* Paper material (cached texture). */
    var texW = Math.ceil(pw * 2) + 2;
    var texH = Math.ceil(by - ty + S * 0.06);
    var x0 = cx - pw - 1;
    var y0 = ty - S * 0.04;
    ctx.drawImage(getWrapTexture(wrap, texW, texH, Math.max(5, S * 0.04)), x0, y0, texW, texH);

    /* Shading on the left and right of the cone for volume. */
    var shL = ctx.createLinearGradient(cx - pw, 0, cx - pw * 0.15, 0);
    shL.addColorStop(0, 'rgba(0,0,0,0.16)');
    shL.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shL;
    ctx.fillRect(cx - pw, ty - S * 0.05, pw * 0.85, by - ty + S * 0.06);
    var shR = ctx.createLinearGradient(cx + pw, 0, cx + pw * 0.3, 0);
    shR.addColorStop(0, 'rgba(0,0,0,0.11)');
    shR.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shR;
    ctx.fillRect(cx + pw * 0.3, ty - S * 0.05, pw * 0.7, by - ty + S * 0.06);

    /* Front flap highlight and crease. */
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

    /* Light pleats fanning from the tip. */
    [-0.62, -0.34, 0.5].forEach(function (k) {
      ctx.strokeStyle = 'rgba(0,0,0,0.07)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, by);
      ctx.lineTo(cx + pw * k, ty);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.moveTo(cx + 1.5, by);
      ctx.lineTo(cx + pw * k + 1.5, ty);
      ctx.stroke();
    });

    /* Folded-over lining along the opening. */
    ctx.beginPath();
    ctx.moveTo(cx - pw, ty);
    ctx.quadraticCurveTo(cx - pw * 0.5, ty - S * 0.035, cx, ty + S * 0.012);
    ctx.quadraticCurveTo(cx + pw * 0.5, ty - S * 0.035, cx + pw, ty);
    ctx.lineTo(cx + pw, ty + S * 0.03);
    ctx.quadraticCurveTo(cx + pw * 0.5, ty - S * 0.002, cx, ty + S * 0.046);
    ctx.quadraticCurveTo(cx - pw * 0.5, ty - S * 0.002, cx - pw, ty + S * 0.03);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fill();
    ctx.strokeStyle = wrap.line;
    ctx.lineWidth = 1;
    ctx.stroke();

    var yr = ty + (by - ty) * 0.36;
    ctx.fillStyle = ribbon.band;
    ctx.fillRect(cx - pw, yr - S * 0.017, pw * 2, S * 0.034);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(cx - pw, yr - S * 0.017, pw * 2, S * 0.01);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(cx - pw, yr + S * 0.009, pw * 2, S * 0.008);
    ctx.restore();

    /* Fine outline for crisp edges. */
    ctx.strokeStyle = 'rgba(0,0,0,0.09)';
    ctx.lineWidth = 1;
    ctx.stroke(p);

    var yr2 = yr;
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
    wrapSwatchURL: wrapSwatchURL,
    createIconCanvas: createIconCanvas
  };
})(window);