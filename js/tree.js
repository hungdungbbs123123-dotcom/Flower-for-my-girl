/* Canvas drawing helpers for realistic layered Christmas tree, fairy lights, 3D faceted star, artisanal ornaments, sprite cache, and chip icons. */
(function (global) {
  'use strict';

  var CFG = global.XT_CONFIG;
  var TAU = Math.PI * 2;

  /* Offscreen sprite cache for the static tree silhouette so 60fps frames stay lightweight. */
  var treeSpriteCache = { key: '', canvas: null, padX: 0, padTop: 0, padBot: 0, logicalW: 0, logicalH: 0 };

  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawStarPath(ctx, cx, cy, outerR, innerR, points) {
    ctx.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var a = (i * Math.PI) / points - Math.PI / 2;
      var x = cx + Math.cos(a) * r;
      var y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  /* Draws a 3D faceted 5-point star with alternating lit and shadowed triangular facets. */
  function drawFacetedStar(ctx, cx, cy, outerR, innerR, litPalette, dimPalette) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var a = (i * Math.PI) / 5 - Math.PI / 2;
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }

    for (var f = 0; f < 10; f++) {
      var p1 = pts[f];
      var p2 = pts[(f + 1) % 10];
      /* Alternate facet brightness based on light from top-left (-0.7, -0.7). */
      var mx = (p1.x + p2.x) * 0.5 - cx;
      var my = (p1.y + p2.y) * 0.5 - cy;
      var dotLight = (-mx * 0.65 - my * 0.75) / Math.max(1, outerR);
      var isEven = f % 2 === 0;
      var bright = isEven ? dotLight > -0.25 : dotLight > 0.25;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.fillStyle = bright ? litPalette[0] : (isEven ? litPalette[1] : dimPalette[1]);
      ctx.fill();
    }

    drawStarPath(ctx, cx, cy, outerR, innerR, 5);
    ctx.strokeStyle = dimPalette[0];
    ctx.lineWidth = Math.max(0.8, outerR * 0.045);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function drawHeartPath(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.74);
    ctx.bezierCurveTo(cx - r * 1.18, cy + r * 0.06, cx - r * 0.86, cy - r * 0.92, cx, cy - r * 0.24);
    ctx.bezierCurveTo(cx + r * 0.86, cy - r * 0.92, cx + r * 1.18, cy + r * 0.06, cx, cy + r * 0.74);
    ctx.closePath();
  }

  /* Paints one feathery evergreen branch spray with layered pine needles and optional upper-needle snow frosting. */
  function drawPineSpray(ctx, x0, y0, angle, len, spread, colorDark, colorMid, colorTip, needleLen, frost, rng) {
    var x1 = x0 + Math.cos(angle) * len;
    var y1 = y0 + Math.sin(angle) * len;

    /* Subtle woody twig spine inside the foliage. */
    ctx.strokeStyle = colorDark;
    ctx.lineWidth = Math.max(1.2, needleLen * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    var steps = Math.max(9, Math.round(len / Math.max(3, needleLen * 0.34)));
    for (var s = 0; s <= steps; s++) {
      var u = s / steps;
      var bx = x0 + (x1 - x0) * u;
      var by = y0 + (y1 - y0) * u;
      var nl = needleLen * (0.65 + 0.48 * Math.sin(u * Math.PI * 0.85));

      /* Darker under-needles first, brighter lit needles on top. */
      for (var side = -1; side <= 1; side += 2) {
        var na = angle + side * (spread * (0.65 + 0.45 * rng()));
        var nx = bx + Math.cos(na) * nl;
        var ny = by + Math.sin(na) * nl;
        var isUpper = Math.sin(na) < 0.25;
        var frosted = frost > 0.2 && isUpper && u > 0.38 && rng() < frost * 0.55;
        ctx.strokeStyle = frosted
          ? (rng() > 0.4 ? 'rgba(242, 248, 255, 0.88)' : 'rgba(202, 222, 242, 0.78)')
          : (u < 0.32 ? colorDark : (u > 0.72 && rng() > 0.35 ? colorTip : colorMid));
        ctx.lineWidth = Math.max(0.9, needleLen * (frosted ? 0.16 : 0.14));
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
      if (u > 0.45) {
        var tipA = angle + (rng() - 0.5) * 0.38;
        ctx.strokeStyle = u > 0.76 ? colorTip : colorMid;
        ctx.lineWidth = Math.max(0.85, needleLen * 0.12);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(tipA) * nl * 0.9, by + Math.sin(tipA) * nl * 0.9);
        ctx.stroke();
      }
    }
  }

  /* Draws an organic, scalloped powder-snow drift clinging onto a pine bough. */
  function drawBoughSnowDrift(ctx, x0, y0, x1, y1, thickness, frost, rng) {
    var segs = Math.max(5, Math.round(Math.hypot(x1 - x0, y1 - y0) / Math.max(6, thickness * 1.4)));
    var pts = [];
    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      var taper = Math.sin(u * Math.PI);
      var bx = x0 + (x1 - x0) * u;
      var by = y0 + (y1 - y0) * u;
      var h = thickness * (0.35 + 0.85 * taper) * (0.72 + rng() * 0.5);
      pts.push({ x: bx, y: by, h: h });
    }

    ctx.save();
    /* Cool winter shadow layer underneath the snow drift. */
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y + pts[0].h * 0.35);
    for (var i2 = 1; i2 < pts.length; i2++) {
      var pPrev = pts[i2 - 1];
      var pCur = pts[i2];
      var mx = (pPrev.x + pCur.x) * 0.5;
      var my = (pPrev.y + pCur.y) * 0.5 + (pPrev.h + pCur.h) * 0.18;
      ctx.quadraticCurveTo(pPrev.x, pPrev.y + pPrev.h * 0.42, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    for (var j = pts.length - 1; j >= 1; j--) {
      var qCur = pts[j];
      var qPrev = pts[j - 1];
      var qmx = (qCur.x + qPrev.x) * 0.5;
      var qmy = (qCur.y + qPrev.y) * 0.5 - (qCur.h + qPrev.h) * 0.52;
      ctx.quadraticCurveTo(qCur.x, qCur.y - qCur.h * 0.9, qmx, qmy);
    }
    ctx.closePath();

    var sg = ctx.createLinearGradient(x0, y0 - thickness, x0, y0 + thickness * 0.6);
    sg.addColorStop(0, 'rgba(255, 255, 255, ' + Math.min(0.96, 0.72 + frost * 0.24).toFixed(2) + ')');
    sg.addColorStop(0.62, 'rgba(235, 244, 254, ' + Math.min(0.92, 0.62 + frost * 0.24).toFixed(2) + ')');
    sg.addColorStop(1, 'rgba(166, 192, 224, ' + (0.55 * frost).toFixed(2) + ')');
    ctx.fillStyle = sg;
    ctx.fill();

    /* Crisp powdery crest highlight + tiny snow crystal specks. */
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.68 * frost).toFixed(2) + ')';
    ctx.lineWidth = Math.max(0.8, thickness * 0.18);
    ctx.stroke();

    for (var sp = 0; sp < segs; sp++) {
      if (rng() > 0.55) continue;
      var p = pts[sp];
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(p.x + (rng() - 0.5) * thickness, p.y - p.h * (0.2 + rng() * 0.7), Math.max(0.7, thickness * 0.14), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintTreeBody(ctx, tree, cx, cy, S) {
    var rng = makeRng(1225 + tree.id.length * 97);

    /* Snow mound beneath tree with ambient occlusion and warm reflected glow. */
    var moundY = cy + S * 0.388;
    ctx.save();
    var mg = ctx.createRadialGradient(cx, moundY - S * 0.01, S * 0.04, cx, moundY, S * 0.50);
    mg.addColorStop(0, 'rgba(248, 251, 255, 0.96)');
    mg.addColorStop(0.55, 'rgba(226, 236, 248, 0.76)');
    mg.addColorStop(1, 'rgba(210, 224, 242, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(cx, moundY, S * 0.49, S * 0.11, 0, 0, TAU);
    ctx.fill();

    /* Soft cast shadow directly beneath the tree canopy and trunk. */
    var sh = ctx.createRadialGradient(cx, cy + S * 0.365, S * 0.02, cx, cy + S * 0.365, S * 0.36);
    sh.addColorStop(0, 'rgba(12, 22, 42, 0.38)');
    sh.addColorStop(0.6, 'rgba(18, 32, 58, 0.16)');
    sh.addColorStop(1, 'rgba(18, 32, 58, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(cx, cy + S * 0.365, S * 0.36, S * 0.068, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    /* Bark-textured wooden trunk. */
    var tw = S * 0.07;
    var trunkTop = cy + S * 0.22;
    var trunkBot = cy + S * 0.378;
    var tg = ctx.createLinearGradient(cx - tw, trunkTop, cx + tw, trunkTop);
    tg.addColorStop(0, tree.trunk[1]);
    tg.addColorStop(0.32, tree.trunk[0]);
    tg.addColorStop(0.75, tree.trunk[1]);
    tg.addColorStop(1, '#26140a');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(cx - tw * 0.72, trunkTop);
    ctx.lineTo(cx + tw * 0.72, trunkTop);
    ctx.lineTo(cx + tw * 0.98, trunkBot);
    ctx.quadraticCurveTo(cx, trunkBot + S * 0.022, cx - tw * 0.98, trunkBot);
    ctx.closePath();
    ctx.fill();

    /* Subtle bark ridges + foliage shadow under skirt. */
    ctx.save();
    ctx.strokeStyle = 'rgba(20, 10, 4, 0.35)';
    ctx.lineWidth = Math.max(1, S * 0.005);
    for (var bk = -2; bk <= 2; bk++) {
      var bx = cx + bk * tw * 0.28;
      ctx.beginPath();
      ctx.moveTo(bx, trunkTop + S * 0.02);
      ctx.quadraticCurveTo(bx + (rng() - 0.5) * tw * 0.2, (trunkTop + trunkBot) * 0.5, bx * 1.001, trunkBot - S * 0.01);
      ctx.stroke();
    }
    var trunkSh = ctx.createLinearGradient(0, trunkTop, 0, trunkTop + S * 0.06);
    trunkSh.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    trunkSh.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = trunkSh;
    ctx.fillRect(cx - tw, trunkTop, tw * 2, S * 0.06);
    ctx.restore();

    /* 6 overlapping evergreen branch tiers from bottom to apex. */
    var tiers = [
      { yTop: 0.06, yBot: 0.28, halfW: 0.425, boughs: 15 },
      { yTop: -0.05, yBot: 0.175, halfW: 0.365, boughs: 13 },
      { yTop: -0.15, yBot: 0.065, halfW: 0.30, boughs: 11 },
      { yTop: -0.25, yBot: -0.04, halfW: 0.235, boughs: 9 },
      { yTop: -0.34, yBot: -0.145, halfW: 0.165, boughs: 7 },
      { yTop: -0.445, yBot: -0.245, halfW: 0.105, boughs: 5 }
    ];

    var needleBase = Math.max(5.5, S * 0.033);

    for (var ti = 0; ti < tiers.length; ti++) {
      var tr = tiers[ti];
      var ty0 = cy + tr.yTop * S;
      var ty1 = cy + tr.yBot * S;
      var hw = tr.halfW * S;

      /* Deep dark interior cone silhouette behind the needles so no gaps show through. */
      ctx.save();
      ctx.shadowColor = 'rgba(4, 10, 20, 0.38)';
      ctx.shadowBlur = S * 0.025;
      ctx.shadowOffsetY = S * 0.01;
      var coreGrad = ctx.createLinearGradient(cx - hw * 0.5, ty0, cx + hw * 0.5, ty1);
      coreGrad.addColorStop(0, tree.tiers[1]);
      coreGrad.addColorStop(1, tree.core);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(cx, ty0);
      ctx.quadraticCurveTo(cx + hw * 0.55, ty0 + (ty1 - ty0) * 0.58, cx + hw * 0.92, ty1 - S * 0.01);
      ctx.quadraticCurveTo(cx, ty1 + S * 0.028, cx - hw * 0.92, ty1 - S * 0.01);
      ctx.quadraticCurveTo(cx - hw * 0.55, ty0 + (ty1 - ty0) * 0.58, cx, ty0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      /* Radiating feathery pine branch sprays across the tier. */
      var bCount = tr.boughs;
      for (var bi = 0; bi < bCount; bi++) {
        var frac = bCount === 1 ? 0 : (bi / (bCount - 1)) * 2 - 1; /* -1..+1 */
        var arch = 1 - Math.abs(frac) * 0.22;
        var sx = cx + frac * hw * 0.24;
        var sy = ty0 + (ty1 - ty0) * (0.24 + (1 - Math.abs(frac)) * 0.24);
        var bLen = (ty1 - ty0) * (0.72 + 0.25 * Math.abs(frac)) * (0.9 + rng() * 0.18);
        var bAng = Math.PI * 0.5 - frac * 0.92 + (rng() - 0.5) * 0.14;
        var nLen = needleBase * (0.78 + 0.32 * (1 - ti / tiers.length)) * arch;

        drawPineSpray(
          ctx,
          sx,
          sy,
          bAng,
          bLen,
          0.62,
          tree.core,
          Math.abs(frac) < 0.45 ? tree.tiers[0] : tree.tiers[1],
          tree.tip,
          nLen,
          tree.frost,
          rng
        );
      }

      /* Extra fuller center-front sprays for 3D depth. */
      var frontCount = Math.max(2, Math.floor(bCount * 0.45));
      for (var fi = 0; fi < frontCount; fi++) {
        var fFrac = frontCount === 1 ? 0 : (fi / (frontCount - 1)) * 1.4 - 0.7;
        var fsx = cx + fFrac * hw * 0.22;
        var fsy = ty0 + (ty1 - ty0) * 0.36;
        var fbLen = (ty1 - ty0) * 0.58;
        var fbAng = Math.PI * 0.5 - fFrac * 0.72 + (rng() - 0.5) * 0.12;
        drawPineSpray(ctx, fsx, fsy, fbAng, fbLen, 0.58, tree.tiers[1], tree.tiers[0], tree.tip, needleBase * 0.9, tree.frost, rng);
      }

      /* Organic powder-snow drifts settled naturally along branch shelves. */
      if (tree.frost > 0.16) {
        var patches = Math.max(2, Math.round(bCount * (0.38 + tree.frost * 0.28)));
        for (var sc = 0; sc < patches; sc++) {
          var pFrac = (sc / Math.max(1, patches - 1)) * 1.68 - 0.84;
          var px0 = cx + pFrac * hw * 0.85 - S * (0.025 + rng() * 0.025);
          var px1 = px0 + S * (0.045 + rng() * 0.045);
          var pyBase = ty1 - S * (0.02 + (1 - Math.abs(pFrac)) * 0.025) + (rng() - 0.5) * S * 0.015;
          var tilt = pFrac * S * 0.012;
          drawBoughSnowDrift(ctx, px0, pyBase - tilt, px1, pyBase + tilt, Math.max(3, S * 0.014 * tree.frost), tree.frost, rng);
        }
      }
    }

    /* Subtle antique-gold beaded garland draped softly across the tree. */
    var garlands = [
      { y0: -0.25, y1: -0.20, x0: -0.11, x1: 0.12, sag: 0.036 },
      { y0: -0.12, y1: -0.06, x0: -0.20, x1: 0.21, sag: 0.05 },
      { y0: 0.03, y1: 0.09, x0: -0.28, x1: 0.29, sag: 0.062 },
      { y0: 0.16, y1: 0.22, x0: -0.35, x1: 0.36, sag: 0.07 }
    ];
    ctx.save();
    garlands.forEach(function (gl) {
      var gx0 = cx + gl.x0 * S;
      var gy0 = cy + gl.y0 * S;
      var gx1 = cx + gl.x1 * S;
      var gy1 = cy + gl.y1 * S;
      var gmx = (gx0 + gx1) * 0.5;
      var gmy = (gy0 + gy1) * 0.5 + gl.sag * S;

      ctx.strokeStyle = 'rgba(218, 178, 92, 0.34)';
      ctx.lineWidth = Math.max(0.9, S * 0.0038);
      ctx.beginPath();
      ctx.moveTo(gx0, gy0);
      ctx.quadraticCurveTo(gmx, gmy, gx1, gy1);
      ctx.stroke();

      var beads = Math.max(12, Math.round((gx1 - gx0) / Math.max(4, S * 0.018)));
      for (var bi = 0; bi <= beads; bi++) {
        var u = bi / beads;
        var v = 1 - u;
        var bx = v * v * gx0 + 2 * u * v * gmx + u * u * gx1;
        var by = v * v * gy0 + 2 * u * v * gmy + u * u * gy1;
        ctx.fillStyle = bi % 2 === 0 ? 'rgba(242, 208, 122, 0.72)' : 'rgba(194, 146, 56, 0.65)';
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(1.1, S * 0.0046), 0, TAU);
        ctx.fill();
      }
    });
    ctx.restore();
  }

  function getTreeSprite(treeId, S, dpr) {
    var tree = CFG.TREE_MAP[treeId] || CFG.TREES[0];
    var roundedS = Math.round(S);
    var key = tree.id + '|' + roundedS + '|' + dpr;
    if (treeSpriteCache.key === key && treeSpriteCache.canvas) {
      return treeSpriteCache;
    }

    var padX = Math.ceil(roundedS * 0.56);
    var padTop = Math.ceil(roundedS * 0.52);
    var padBot = Math.ceil(roundedS * 0.52);
    var logicalW = padX * 2;
    var logicalH = padTop + padBot;

    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(logicalW * dpr));
    cv.height = Math.max(1, Math.round(logicalH * dpr));
    var c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    paintTreeBody(c, tree, padX, padTop, roundedS);

    treeSpriteCache = {
      key: key,
      canvas: cv,
      padX: padX,
      padTop: padTop,
      padBot: padBot,
      logicalW: logicalW,
      logicalH: logicalH
    };
    return treeSpriteCache;
  }

  function drawTree(ctx, treeId, cx, cy, S, dpr, litFactor, boost) {
    var tree = CFG.TREE_MAP[treeId] || CFG.TREES[0];
    var sprite = getTreeSprite(treeId, S, dpr);

    /* Warm radial aura behind the tree once lit. */
    if (litFactor > 0.01) {
      ctx.save();
      ctx.globalAlpha = litFactor * (0.85 + boost * 0.45);
      var auraR = S * (0.66 + boost * 0.14);
      var ag = ctx.createRadialGradient(cx, cy - S * 0.05, S * 0.04, cx, cy - S * 0.05, auraR);
      ag.addColorStop(0, tree.glow);
      ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(cx, cy - S * 0.05, auraR, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    if (litFactor < 0.99) {
      ctx.globalAlpha = 0.36 + 0.64 * litFactor;
    }
    ctx.drawImage(
      sprite.canvas,
      cx - sprite.padX,
      cy - sprite.padTop,
      sprite.logicalW,
      sprite.logicalH
    );
    ctx.restore();
  }

  /* Drapes 4 curved fairy-light garlands across the tree silhouette. */
  var GARLAND_ROWS = [
    { y0: -0.29, y1: -0.24, x0: -0.10, x1: 0.11, sag: 0.036, bulbs: 5 },
    { y0: -0.17, y1: -0.11, x0: -0.18, x1: 0.19, sag: 0.05, bulbs: 7 },
    { y0: -0.03, y1: 0.03, x0: -0.26, x1: 0.27, sag: 0.062, bulbs: 9 },
    { y0: 0.12, y1: 0.18, x0: -0.34, x1: 0.35, sag: 0.072, bulbs: 11 }
  ];

  function drawFairyLights(ctx, cx, cy, S, lightId, t, litFactor, boost, reducedMotion) {
    var light = CFG.LIGHT_MAP[lightId] || CFG.LIGHTS[0];
    if (light.id === 'off' || litFactor <= 0.01) return;

    var colors = light.colors;
    var bulbIdx = 0;

    ctx.save();
    GARLAND_ROWS.forEach(function (row) {
      var sx = cx + row.x0 * S;
      var sy = cy + row.y0 * S;
      var ex = cx + row.x1 * S;
      var ey = cy + row.y1 * S;
      var mx = (sx + ex) * 0.5;
      var my = (sy + ey) * 0.5 + row.sag * S;

      ctx.strokeStyle = 'rgba(20, 32, 24, ' + (0.45 * litFactor).toFixed(2) + ')';
      ctx.lineWidth = Math.max(0.9, S * 0.0032);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();

      for (var i = 0; i < row.bulbs; i++) {
        var u = (i + 0.5) / row.bulbs;
        var v = 1 - u;
        var bx = v * v * sx + 2 * u * v * mx + u * u * ex;
        var by = v * v * sy + 2 * u * v * my + u * u * ey;

        var stagger = bulbIdx * 0.022;
        var bulbAppear = Math.max(0, Math.min(1, (litFactor - stagger) / 0.25));
        if (bulbAppear <= 0) {
          bulbIdx++;
          continue;
        }

        var col = colors[bulbIdx % colors.length];
        var twinkle = reducedMotion
          ? 0.86
          : 0.55 + 0.45 * Math.sin(t * (2.4 + boost * 1.4) + bulbIdx * 1.37);
        var alpha = bulbAppear * (0.68 + 0.32 * twinkle);
        var haloR = S * (0.028 + boost * 0.013) * (0.8 + 0.25 * twinkle);

        ctx.globalAlpha = alpha * 0.76;
        var g = ctx.createRadialGradient(bx, by, 0, bx, by, haloR);
        g.addColorStop(0, '#fffef6');
        g.addColorStop(0.32, col);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, haloR, 0, TAU);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fffdf0';
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(1.6, S * 0.0075), 0, TAU);
        ctx.fill();

        bulbIdx++;
      }
    });
    ctx.restore();
  }

  /* Draws the 3D faceted tree-top star in 3 states: 'locked' | 'ready' | 'opened'. */
  function drawTopStar(ctx, x, y, R, state, t, litFactor, reducedMotion) {
    ctx.save();
    var isLocked = state === 'locked';
    var isReady = state === 'ready';
    var beat = reducedMotion ? 0.5 : (Math.sin(t * 2.6) + 1) * 0.5;

    /* Brass coiled mount attaching the star to the tree apex. */
    ctx.strokeStyle = isLocked ? 'rgba(175, 165, 145, 0.65)' : '#c7932e';
    ctx.lineWidth = Math.max(1.6, R * 0.11);
    ctx.beginPath();
    ctx.moveTo(x, y + R * 0.52);
    ctx.lineTo(x, y + R * 1.25);
    ctx.stroke();

    if (!isLocked && litFactor > 0.1) {
      var glowR = R * (isReady ? 2.6 + beat * 0.45 : 1.95);
      var sg = ctx.createRadialGradient(x, y, R * 0.15, x, y, glowR);
      sg.addColorStop(0, 'rgba(255, 246, 198, ' + (isReady ? 0.9 : 0.62) + ')');
      sg.addColorStop(0.45, 'rgba(244, 192, 72, ' + (isReady ? 0.48 : 0.24) + ')');
      sg.addColorStop(1, 'rgba(244, 180, 50, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(x, y, glowR, 0, TAU);
      ctx.fill();

      if (isReady && !reducedMotion) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 0.3);
        ctx.strokeStyle = 'rgba(255, 232, 150, ' + (0.32 + beat * 0.32).toFixed(2) + ')';
        ctx.lineWidth = Math.max(1.1, R * 0.06);
        for (var r = 0; r < 4; r++) {
          var ang = (r * Math.PI) / 4;
          var len = R * (1.55 + beat * 0.35);
          ctx.beginPath();
          ctx.moveTo(-Math.cos(ang) * len, -Math.sin(ang) * len);
          ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    var scale = isReady && !reducedMotion ? 1 + beat * 0.05 : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (isLocked) {
      drawFacetedStar(ctx, 0, 0, R, R * 0.42, ['#ded5c4', '#9e9587'], ['rgba(255,255,255,0.28)', '#6d665c']);
    } else {
      drawFacetedStar(ctx, 0, 0, R, R * 0.42, ['#fff4ba', '#dfa52e'], ['#fff8dc', '#9c6711']);
    }

    ctx.restore();
    ctx.restore();
  }

  /* Draws fine brushed-brass ornament crown cap + hanging wire hook. */
  function drawOrnamentCap(ctx, yTop, R) {
    ctx.strokeStyle = 'rgba(235, 206, 138, 0.88)';
    ctx.lineWidth = Math.max(1, R * 0.07);
    ctx.beginPath();
    ctx.arc(0, yTop - R * 0.14, R * 0.15, Math.PI * 0.85, TAU + Math.PI * 0.15);
    ctx.stroke();

    var cg = ctx.createLinearGradient(-R * 0.24, yTop, R * 0.24, yTop);
    cg.addColorStop(0, '#8d6319');
    cg.addColorStop(0.35, '#f4d988');
    cg.addColorStop(0.7, '#cfa03c');
    cg.addColorStop(1, '#6b470c');
    ctx.fillStyle = cg;
    roundRectPath(ctx, -R * 0.22, yTop - R * 0.04, R * 0.44, R * 0.2, Math.max(1, R * 0.04));
    ctx.fill();
  }

  /* Draws one artisanal ornament shape at (0, 0) with radius R and jewel palette c = [light, deep]. */
  function drawOrnamentBody(ctx, typeId, c, R, skipCastShadow) {
    var c1 = c[0];
    var c2 = c[1];

    if (!skipCastShadow && typeId !== 'gift') {
      ctx.save();
      ctx.fillStyle = 'rgba(4, 10, 18, 0.34)';
      ctx.beginPath();
      ctx.ellipse(R * 0.14, R * 0.2, R * 0.94, R * 0.96, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    if (typeId === 'ball') {
      drawOrnamentCap(ctx, -R * 1.02, R);

      /* Blown-glass / satin-velvet sphere with realistic depth & bounce reflection. */
      var bg = ctx.createRadialGradient(-R * 0.32, -R * 0.32, R * 0.06, 0, 0, R * 1.04);
      bg.addColorStop(0, '#fff7eb');
      bg.addColorStop(0.14, c1);
      bg.addColorStop(0.72, c2);
      bg.addColorStop(1, '#1d0e14');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TAU);
      ctx.fill();

      /* Warm rim bounce light on lower-right edge. */
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TAU);
      ctx.clip();

      var rim = ctx.createRadialGradient(R * 0.55, R * 0.55, R * 0.1, R * 0.35, R * 0.35, R * 0.9);
      rim.addColorStop(0, 'rgba(255, 224, 158, 0.34)');
      rim.addColorStop(1, 'rgba(255, 224, 158, 0)');
      ctx.fillStyle = rim;
      ctx.fillRect(-R, -R, R * 2, R * 2);

      /* Delicate antique-gold filigree star & band etched on the glass. */
      ctx.strokeStyle = 'rgba(248, 222, 152, 0.52)';
      ctx.lineWidth = Math.max(0.8, R * 0.05);
      ctx.beginPath();
      ctx.moveTo(-R * 0.98, R * 0.06);
      ctx.quadraticCurveTo(0, R * 0.24, R * 0.98, R * 0.06);
      ctx.stroke();

      /* Soft curved studio window highlight (replaces harsh round plastic dot). */
      ctx.strokeStyle = 'rgba(255, 250, 238, 0.55)';
      ctx.lineWidth = Math.max(1.4, R * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.72, -Math.PI * 0.86, -Math.PI * 0.56);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TAU);
      ctx.stroke();
    } else if (typeId === 'photo') {
      /* Hanging twine cord + wooden clothespin. */
      ctx.strokeStyle = '#d4b37f';
      ctx.lineWidth = Math.max(1, R * 0.07);
      ctx.beginPath();
      ctx.moveTo(0, -R * 1.38);
      ctx.lineTo(0, -R * 0.9);
      ctx.stroke();

      var fw = R * 1.56;
      var fh = R * 1.84;

      /* Textured warm-ivory Polaroid card. */
      var cardG = ctx.createLinearGradient(-fw / 2, -fh / 2, fw / 2, fh / 2);
      cardG.addColorStop(0, '#fcf8ef');
      cardG.addColorStop(1, '#eadfce');
      ctx.fillStyle = cardG;
      roundRectPath(ctx, -fw / 2, -fh / 2, fw, fh, Math.max(2, R * 0.1));
      ctx.fill();
      ctx.strokeStyle = 'rgba(85, 62, 42, 0.22)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      /* Inner picture window with winter evening landscape. */
      var pw = fw * 0.81;
      var ph = fh * 0.62;
      var px = -pw / 2;
      var py = -fh * 0.4;
      var skyG = ctx.createLinearGradient(px, py, px, py + ph);
      skyG.addColorStop(0, c2);
      skyG.addColorStop(0.6, c1);
      skyG.addColorStop(1, '#f4d9be');
      ctx.fillStyle = skyG;
      ctx.fillRect(px, py, pw, ph);

      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      /* Moon */
      ctx.fillStyle = 'rgba(255, 250, 232, 0.9)';
      ctx.beginPath();
      ctx.arc(px + pw * 0.74, py + ph * 0.28, R * 0.13, 0, TAU);
      ctx.fill();
      /* Distant pine silhouettes */
      ctx.fillStyle = 'rgba(18, 32, 42, 0.55)';
      ctx.beginPath();
      ctx.moveTo(px, py + ph);
      ctx.lineTo(px + pw * 0.22, py + ph * 0.52);
      ctx.lineTo(px + pw * 0.44, py + ph);
      ctx.lineTo(px + pw * 0.65, py + ph * 0.48);
      ctx.lineTo(px + pw * 0.92, py + ph);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(px, py, pw, ph);

      /* Wooden mini clothespin holding top edge. */
      ctx.fillStyle = '#b98956';
      roundRectPath(ctx, -R * 0.14, -fh / 2 - R * 0.2, R * 0.28, R * 0.42, Math.max(1, R * 0.05));
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 235, 200, 0.4)';
      ctx.fillRect(-R * 0.08, -fh / 2 - R * 0.16, R * 0.07, R * 0.34);
    } else if (typeId === 'gift') {
      var gw = R * 1.72;
      var gh = R * 1.44;
      var gx = -gw / 2;
      var gy = -gh * 0.46;

      /* Ambient occlusion shadow on snow mound. */
      ctx.save();
      ctx.fillStyle = 'rgba(10, 18, 36, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, gy + gh + R * 0.04, gw * 0.58, R * 0.22, 0, 0, TAU);
      ctx.fill();
      ctx.restore();

      /* Matte textured wrapping paper box. */
      var boxG = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
      boxG.addColorStop(0, c1);
      boxG.addColorStop(0.65, c2);
      boxG.addColorStop(1, '#261419');
      ctx.fillStyle = boxG;
      roundRectPath(ctx, gx, gy, gw, gh, Math.max(2, R * 0.1));
      ctx.fill();

      /* Shadow cast beneath lid overhang. */
      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.fillRect(gx, gy + R * 0.18, gw, R * 0.11);

      /* Beveled box lid. */
      var lidG = ctx.createLinearGradient(gx - R * 0.08, gy - R * 0.18, gx + gw, gy + R * 0.2);
      lidG.addColorStop(0, c1);
      lidG.addColorStop(1, c2);
      ctx.fillStyle = lidG;
      roundRectPath(ctx, gx - R * 0.07, gy - R * 0.18, gw + R * 0.14, R * 0.38, Math.max(2, R * 0.08));
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      /* Satin cross-ribbon with soft sheen gradient. */
      var isGoldBox = c2 === '#9e6b14';
      var ribA = isGoldBox ? '#b81d38' : '#f2d076';
      var ribB = isGoldBox ? '#6e0e1e' : '#b88320';
      var rVert = ctx.createLinearGradient(-R * 0.16, 0, R * 0.16, 0);
      rVert.addColorStop(0, ribB);
      rVert.addColorStop(0.45, ribA);
      rVert.addColorStop(1, ribB);
      ctx.fillStyle = rVert;
      ctx.fillRect(-R * 0.15, gy - R * 0.18, R * 0.3, gh + R * 0.18);

      var rHoriz = ctx.createLinearGradient(0, gy + gh * 0.4, 0, gy + gh * 0.64);
      rHoriz.addColorStop(0, ribB);
      rHoriz.addColorStop(0.5, ribA);
      rHoriz.addColorStop(1, ribB);
      ctx.fillStyle = rHoriz;
      ctx.fillRect(gx, gy + gh * 0.42, gw, R * 0.24);

      /* Sculpted multi-loop silk bow on top. */
      ctx.save();
      ctx.translate(0, gy - R * 0.19);
      [-1, 1].forEach(function (s) {
        ctx.fillStyle = ribB;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(s * R * 0.38, R * 0.22);
        ctx.lineTo(s * R * 0.2, R * 0.26);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = ribA;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(s * R * 0.46, -R * 0.48, s * R * 0.68, R * 0.1, 0, R * 0.04);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      });
      ctx.fillStyle = ribA;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.13, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else if (typeId === 'bell') {
      /* Hanging loop. */
      ctx.strokeStyle = '#e7c46a';
      ctx.lineWidth = Math.max(1.1, R * 0.08);
      ctx.beginPath();
      ctx.arc(0, -R * 0.96, R * 0.17, Math.PI, TAU);
      ctx.stroke();

      /* Dark inner cavity of the bell mouth + metallic clapper. */
      ctx.fillStyle = '#382208';
      ctx.beginPath();
      ctx.ellipse(0, R * 0.64, R * 0.84, R * 0.22, 0, 0, TAU);
      ctx.fill();

      var clapperG = ctx.createRadialGradient(-R * 0.05, R * 0.68, R * 0.02, 0, R * 0.72, R * 0.22);
      clapperG.addColorStop(0, '#f5d98a');
      clapperG.addColorStop(1, '#5a3a0c');
      ctx.fillStyle = clapperG;
      ctx.beginPath();
      ctx.arc(0, R * 0.72, R * 0.2, 0, TAU);
      ctx.fill();

      /* Brushed brass bell body. */
      var bellG = ctx.createLinearGradient(-R * 0.88, -R * 0.5, R * 0.88, R * 0.5);
      bellG.addColorStop(0, '#6e4710');
      bellG.addColorStop(0.28, '#fff2bc');
      bellG.addColorStop(0.52, c1);
      bellG.addColorStop(0.82, c2);
      bellG.addColorStop(1, '#4c3008');
      ctx.fillStyle = bellG;
      ctx.beginPath();
      ctx.moveTo(-R * 0.4, -R * 0.52);
      ctx.quadraticCurveTo(0, -R * 1.02, R * 0.4, -R * 0.52);
      ctx.bezierCurveTo(R * 0.56, R * 0.18, R * 0.88, R * 0.42, R * 0.92, R * 0.64);
      ctx.quadraticCurveTo(0, R * 0.8, -R * 0.92, R * 0.64);
      ctx.bezierCurveTo(-R * 0.88, R * 0.42, -R * 0.56, R * 0.18, -R * 0.4, -R * 0.52);
      ctx.closePath();
      ctx.fill();

      /* Engraved rim band & velvet holly bow at the top. */
      ctx.strokeStyle = 'rgba(255, 245, 200, 0.45)';
      ctx.lineWidth = Math.max(0.9, R * 0.06);
      ctx.beginPath();
      ctx.moveTo(-R * 0.82, R * 0.53);
      ctx.quadraticCurveTo(0, R * 0.66, R * 0.82, R * 0.53);
      ctx.stroke();

      ctx.fillStyle = '#a81d34';
      [-1, 1].forEach(function (s) {
        ctx.beginPath();
        ctx.moveTo(0, -R * 0.78);
        ctx.bezierCurveTo(s * R * 0.36, -R * 1.04, s * R * 0.42, -R * 0.62, 0, -R * 0.74);
        ctx.fill();
      });
      ctx.fillStyle = '#d6364a';
      ctx.beginPath();
      ctx.arc(0, -R * 0.76, R * 0.1, 0, TAU);
      ctx.fill();
    } else if (typeId === 'candy') {
      ctx.save();
      ctx.rotate(-0.18);

      var canePath = function () {
        ctx.beginPath();
        ctx.moveTo(R * 0.18, R * 0.85);
        ctx.lineTo(R * 0.18, -R * 0.34);
        ctx.arc(-R * 0.14, -R * 0.34, R * 0.32, 0, Math.PI, true);
      };

      /* Outer soft shadow + cream peppermint base. */
      ctx.lineCap = 'round';
      ctx.lineWidth = R * 0.42;
      ctx.strokeStyle = '#efe5d8';
      canePath();
      ctx.stroke();

      /* Diagonal peppermint stripes. */
      ctx.strokeStyle = c2;
      ctx.lineWidth = R * 0.40;
      ctx.setLineDash([R * 0.28, R * 0.32]);
      canePath();
      ctx.stroke();
      ctx.setLineDash([]);

      /* Cylindrical shaded edge + glossy glaze ridge for 3D volume. */
      ctx.strokeStyle = 'rgba(40, 12, 16, 0.22)';
      ctx.lineWidth = R * 0.14;
      ctx.beginPath();
      ctx.moveTo(R * 0.32, R * 0.84);
      ctx.lineTo(R * 0.32, -R * 0.32);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.56)';
      ctx.lineWidth = Math.max(1, R * 0.08);
      ctx.beginPath();
      ctx.moveTo(R * 0.08, R * 0.76);
      ctx.lineTo(R * 0.08, -R * 0.34);
      ctx.stroke();

      /* Tiny satin ribbon tie on the straight stem. */
      ctx.fillStyle = '#e7bd56';
      ctx.fillRect(R * 0.0, R * 0.16, R * 0.36, R * 0.12);
      ctx.restore();
    } else if (typeId === 'heart') {
      drawOrnamentCap(ctx, -R * 0.62, R * 0.86);

      var hg = ctx.createRadialGradient(-R * 0.28, -R * 0.24, R * 0.06, 0, 0, R * 1.06);
      hg.addColorStop(0, '#fff7ed');
      hg.addColorStop(0.18, c1);
      hg.addColorStop(0.74, c2);
      hg.addColorStop(1, '#260c14');
      ctx.fillStyle = hg;
      drawHeartPath(ctx, 0, R * 0.1, R * 0.92);
      ctx.fill();

      /* Gold bezel rim & curved glass highlight. */
      ctx.strokeStyle = 'rgba(244, 214, 140, 0.45)';
      ctx.lineWidth = Math.max(0.9, R * 0.05);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 252, 245, 0.52)';
      ctx.lineWidth = Math.max(1.2, R * 0.11);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-R * 0.35, -R * 0.1, R * 0.34, -Math.PI * 0.92, -Math.PI * 0.42);
      ctx.stroke();
    } else if (typeId === 'star_small') {
      ctx.strokeStyle = 'rgba(235, 206, 138, 0.88)';
      ctx.lineWidth = Math.max(0.9, R * 0.07);
      ctx.beginPath();
      ctx.moveTo(0, -R * 1.15);
      ctx.lineTo(0, -R * 0.78);
      ctx.stroke();

      drawFacetedStar(ctx, 0, 0, R * 0.96, R * 0.41, ['#fff6cc', c1], ['rgba(255, 250, 225, 0.6)', c2]);
    }
  }

  function drawOrnament(ctx, o, x, y, R, t, state, isSelected, reducedMotion) {
    var c = o.c || CFG.PAL[0];
    var appear = o.appear === undefined ? 1 : o.appear;
    if (appear <= 0.01 || R < 1) return;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(appear, appear);

    if (!reducedMotion && o.type !== 'gift') {
      var sway = Math.sin(t * 1.5 + o.ph) * 0.04 + o.kick * Math.sin(t * 18) * 0.2;
      ctx.rotate(sway);
    } else if (!reducedMotion && o.kick > 0.01) {
      ctx.rotate(o.kick * Math.sin(t * 18) * 0.12);
    }

    var bumpScale = 1 + (o.bump || 0);
    ctx.scale(bumpScale, bumpScale);

    /* Unread note halo in viewer/preview mode. */
    if (o.note && state.showProgress && !o.read && state.litDone) {
      var beat = reducedMotion ? 0.5 : (Math.sin(t * 2.6 + o.ph) + 1) * 0.5;
      var hr = R * (1.55 + beat * 0.35);
      var hg = ctx.createRadialGradient(0, 0, R * 0.4, 0, 0, hr);
      hg.addColorStop(0, 'rgba(255, 238, 165, 0)');
      hg.addColorStop(0.55, 'rgba(255, 214, 102, ' + (0.4 + beat * 0.3).toFixed(2) + ')');
      hg.addColorStop(1, 'rgba(255, 200, 80, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, hr, 0, TAU);
      ctx.fill();
    }

    if (isSelected) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.92)';
      ctx.lineWidth = 2.1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.32, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    if (o.note && state.showProgress && o.read) {
      ctx.globalAlpha = 0.84;
    }

    drawOrnamentBody(ctx, o.type, c, R, false);
    ctx.globalAlpha = 1;

    /* Refined wax-seal style note badge at top-right corner of the ornament. */
    if (o.note) {
      var bx = R * 0.78;
      var by = -R * 0.78;
      var isRead = state.showProgress && o.read;
      var badgeBg = isRead
        ? 'rgba(56, 114, 78, 0.94)'
        : o.note.qh
          ? '#6f3eb5'
          : o.note.i
            ? '#c98218'
            : '#a8223a';
      var glyph = isRead ? '✓' : o.note.qh ? '🔒' : o.note.i ? '📷' : '♥';

      if (!isRead && state.litDone && !reducedMotion) {
        var pulse = (Math.sin(t * 2.8 + o.ph) + 1) * 0.5;
        ctx.strokeStyle = 'rgba(255, 232, 150, ' + (0.5 - pulse * 0.35).toFixed(2) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, 7.2 + pulse * 3.8, 0, TAU);
        ctx.stroke();
      }

      ctx.fillStyle = badgeBg;
      ctx.beginPath();
      ctx.arc(bx, by, 7.2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.9)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = '#fff9ee';
      ctx.font = o.note.qh && !isRead ? '8.5px sans-serif' : o.note.i && !isRead ? '8px sans-serif' : '9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, bx, by + 0.5);
    }

    ctx.restore();
  }

  /* Renders a miniature ornament canvas icon for toolbar chips. */
  function createIconCanvas(typeId, colorIndex) {
    var size = 28;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var c = document.createElement('canvas');
    c.width = size * dpr;
    c.height = size * dpr;
    c.className = 'chip-cv';
    c.setAttribute('aria-hidden', 'true');

    var ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(size / 2, size / 2 + (typeId === 'gift' ? 1 : 0));

    var pal = CFG.PAL[colorIndex] || CFG.PAL[0];
    drawOrnamentBody(ctx, typeId, pal, 9.2, true);
    return c;
  }

  global.XT_TREE = {
    drawTree: drawTree,
    drawFairyLights: drawFairyLights,
    drawTopStar: drawTopStar,
    drawOrnament: drawOrnament,
    createIconCanvas: createIconCanvas
  };
})(window);
