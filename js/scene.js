/* Scene management: Christmas tree layout, slot snapping, lighting intro, snow, shooting stars, and pointer handling. */
(function (global) {
  'use strict';

  var CFG = global.XT_CONFIG;
  var TREE = global.XT_TREE;
  var LIMITS = CFG.LIMITS;
  var PAL = CFG.PAL;
  var TAU = Math.PI * 2;

  function ease(t) {
    return t * t * (3 - 2 * t);
  }

  function cl(v, a, b) {
    if (a === undefined) a = 0;
    if (b === undefined) b = 1;
    return Math.max(a, Math.min(b, v));
  }

  function easeOutBack(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
  }

  function createScene(canvas, callbacks) {
    var ctx = canvas.getContext('2d');
    var cb = callbacks || {};

    var ORN = [];
    var P = [];
    var SNOW = [];
    var SHOOT = null;
    var W = 0;
    var H = 0;
    var D = 1;
    var S = 320;
    var cx = 0;
    var cy = 0;
    var starX = 0;
    var starY = 0;
    var starR = 22;

    var treeId = 'pine';
    var lightId = 'warm';
    var snowEnabled = true;
    var starState = 'ready'; /* 'locked' | 'ready' | 'opened' */
    var VIEW = false;
    var suppressed = false;
    var selectedOrn = null;

    var introState = 'lit'; /* 'waiting' | 'lighting' | 'lit' */
    var litProgress = 1;
    var litStart = 0;
    var celebrationBoost = 0;
    var nextShootAt = 4;

    var last = performance.now();
    var T0 = last;
    var avgDt = 0.016;
    var snowTarget = 75;

    var motionQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var reducedMotion = motionQuery ? motionQuery.matches : false;
    if (motionQuery) {
      var onMotionChange = function (e) {
        reducedMotion = e.matches;
        if (reducedMotion && introState === 'lighting') {
          litProgress = 1;
          introState = 'lit';
          if (cb.onIntroDone) cb.onIntroDone();
        }
      };
      if (motionQuery.addEventListener) {
        motionQuery.addEventListener('change', onMotionChange);
      } else if (motionQuery.addListener) {
        motionQuery.addListener(onMotionChange);
      }
    }

    /* Warm distant bokeh lights. */
    var bok = Array.from({ length: 16 }, function () {
      return {
        x: Math.random(),
        y: Math.random() * 0.85,
        r: 14 + Math.random() * 44,
        p: Math.random() * TAU,
        s: 0.05 + Math.random() * 0.1
      };
    });

    function initSnowFlake(randomY) {
      var layer = Math.random();
      return {
        x: Math.random() * (W || 400),
        y: randomY ? Math.random() * (H || 700) : -10 - Math.random() * 60,
        r: 1.1 + layer * 2.4,
        vy: 18 + layer * 36,
        vx: (Math.random() - 0.5) * 14,
        ph: Math.random() * TAU,
        a: 0.35 + layer * 0.52
      };
    }

    function syncSnowPool(desired) {
      while (SNOW.length < desired) {
        SNOW.push(initSnowFlake(true));
      }
      if (SNOW.length > desired) {
        SNOW.length = desired;
      }
    }

    function layout() {
      W = global.innerWidth;
      H = global.innerHeight;
      D = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = W * D;
      canvas.height = H * D;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';

      var compactH = H < 500;
      var narrowW = W <= 540;
      var dockEl = document.getElementById('dock');
      var dockH = !VIEW && dockEl && !dockEl.hidden ? dockEl.offsetHeight : 0;

      var topMargin = compactH ? 42 : Math.max(narrowW ? 92 : 78, Math.min(114, H * 0.15));
      var bottomReserved = VIEW
        ? (compactH ? 48 : 78)
        : Math.max(dockH ? dockH + 18 : 0, compactH ? 124 : Math.min(220, Math.max(158, H * 0.28)));
      var availH = Math.max(140, H - topMargin - bottomReserved);

      /* Tree spans roughly 0.99 * S vertically (-0.54 star top .. +0.45 snow/gifts) and 0.92 * S wide. */
      S = Math.min(W * 0.94, availH * 0.96);
      S = Math.max(130, S);

      cx = W / 2;
      var minCy = topMargin + S * 0.54;
      var maxCy = H - bottomReserved - S * 0.44;
      cy = cl(topMargin + availH * 0.53, minCy, Math.max(minCy, maxCy));

      starX = cx;
      starY = cy - S * 0.485;
      starR = Math.max(15, S * 0.068);

      ORN.forEach(function (o) {
        var coords = CFG.getSlotCoords(o.slot);
        if (coords) {
          o.x = cx + coords.fx * S;
          o.y = cy + coords.fy * S;
        }
      });

      if (cb.onStarLayout) {
        cb.onStarLayout({ x: starX, y: starY, r: starR });
      }
    }

    function mkOrnament(raw, idx) {
      var type = raw[0];
      var ci = raw[1];
      var slot = raw[2];
      var scale = raw[3] || 1;
      var note = raw[4] ? Object.assign({}, raw[4]) : null;
      var coords = CFG.getSlotCoords(slot) || { fx: 0, fy: 0 };
      return {
        type: type,
        ci: ci,
        c: PAL[ci] || PAL[0],
        slot: slot,
        scale: scale,
        note: note,
        read: false,
        x: cx + coords.fx * S,
        y: cy + coords.fy * S,
        ph: (idx * 1.37) % TAU,
        bump: 0,
        kick: 0,
        appear: 1
      };
    }

    function loadOrnaments(list, startDimmed) {
      ORN.length = 0;
      P.length = 0;
      selectedOrn = null;
      var count = Math.min(list.length, LIMITS.MAX_ORNAMENTS);
      for (var i = 0; i < count; i++) {
        ORN.push(mkOrnament(list[i], i));
      }

      if (startDimmed && !reducedMotion) {
        introState = 'waiting';
        litProgress = 0;
      } else {
        introState = 'lit';
        litProgress = 1;
      }

      layout();
      notifyChange(false);
    }

    function loadDefaults(startDimmed) {
      loadOrnaments(CFG.DEFAULT_ORNAMENTS, startDimmed);
    }

    function igniteTree() {
      if (introState !== 'waiting') return;
      if (reducedMotion) {
        introState = 'lit';
        litProgress = 1;
        if (cb.onIgnite) cb.onIgnite();
        if (cb.onIntroDone) cb.onIntroDone();
        return;
      }
      introState = 'lighting';
      litStart = performance.now();
      spark(cx, cy - S * 0.1, 22);
      if (cb.onIgnite) cb.onIgnite();
    }

    function exportOrnaments() {
      return ORN.map(function (o) {
        var row = [o.type, o.ci, o.slot, +o.scale.toFixed(2)];
        if (o.note && (o.note.t || o.note.i)) {
          row.push(Object.assign({}, o.note));
        }
        return row;
      });
    }

    function findFreeSlot(isGift) {
      var used = Object.create(null);
      ORN.forEach(function (o) {
        used[o.slot] = true;
      });
      var start = isGift ? CFG.CANOPY_COUNT : 0;
      var end = isGift ? CFG.TOTAL_SLOTS : CFG.CANOPY_COUNT;
      for (var s = start; s < end; s++) {
        if (!used[s]) return s;
      }
      return -1;
    }

    function addOrnament(typeId, colorIndex) {
      if (ORN.length >= LIMITS.MAX_ORNAMENTS) return { ok: false, reason: 'max' };
      var typeDef = CFG.TYPE_MAP[typeId];
      if (!typeDef) return { ok: false, reason: 'type' };

      var slot = findFreeSlot(!!typeDef.baseOnly);
      if (slot === -1) {
        return { ok: false, reason: typeDef.baseOnly ? 'base_full' : 'canopy_full' };
      }

      var item = mkOrnament([typeId, colorIndex, slot, 1.0], ORN.length);
      if (!reducedMotion) item.bump = 0.25;
      ORN.push(item);
      selectedOrn = item;
      layout();
      spark(item.x, item.y, 12);
      notifyChange(true);
      return { ok: true };
    }

    function removeSelected() {
      if (!selectedOrn) return false;
      var idx = ORN.indexOf(selectedOrn);
      if (idx === -1) {
        selectedOrn = null;
        notifyChange(false);
        return false;
      }
      var x = selectedOrn.x;
      var y = selectedOrn.y;
      ORN.splice(idx, 1);
      selectedOrn = ORN.length ? ORN[Math.min(idx, ORN.length - 1)] : null;
      spark(x, y, 14);
      notifyChange(true);
      return true;
    }

    function clearAll() {
      if (ORN.length === 0) return;
      ORN.length = 0;
      selectedOrn = null;
      notifyChange(true);
    }

    function rearrange() {
      if (ORN.length === 0) return;
      var canopySlots = [];
      for (var c = 0; c < CFG.CANOPY_COUNT; c++) canopySlots.push(c);
      canopySlots.sort(function () { return Math.random() - 0.5; });

      var baseSlots = [];
      for (var b = CFG.CANOPY_COUNT; b < CFG.TOTAL_SLOTS; b++) baseSlots.push(b);
      baseSlots.sort(function () { return Math.random() - 0.5; });

      var ci = 0;
      var bi = 0;
      ORN.forEach(function (o) {
        var isGift = o.type === 'gift';
        o.slot = isGift ? baseSlots[bi++] : canopySlots[ci++];
        if (!reducedMotion) {
          o.bump = 0.2;
          o.kick = 0.8;
        }
      });
      layout();
      if (!reducedMotion) {
        ORN.forEach(function (o) {
          spark(o.x, o.y, 3);
        });
      }
      notifyChange(true);
    }

    function spark(x, y, n) {
      if (reducedMotion && n > 6) n = 4;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * TAU;
        var spd = reducedMotion ? 10 + Math.random() * 20 : 28 + Math.random() * 110;
        P.push({
          t: 's',
          x: x,
          y: y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0.55 + Math.random() * 0.55,
          s: 2 + Math.random() * 3.2
        });
      }
    }

    function snowShower() {
      if (reducedMotion) return;
      for (var i = 0; i < 38; i++) {
        var fl = initSnowFlake(false);
        fl.y = -10 - Math.random() * H * 0.25;
        fl.vy *= 1.45;
        SNOW.push(fl);
      }
      spark(starX, starY, 18);
    }

    function triggerCelebration() {
      if (reducedMotion) return;
      celebrationBoost = 1;
      spark(starX, starY, 34);
      spark(cx, cy, 24);
      snowShower();
    }

    function sparkleRandom() {
      if (reducedMotion) return;
      for (var i = 0; i < 3; i++) {
        setTimeout(function () {
          spark(cx + (Math.random() - 0.5) * S * 0.6, cy + (Math.random() - 0.5) * S * 0.6, 10);
        }, i * 240);
      }
    }

    function ornamentRadius(o) {
      return Math.max(12, S * 0.044 * o.scale);
    }

    /* Drag & slot snapping state. */
    var drag = null;
    var moved = 0;
    var sx0 = 0;
    var sy0 = 0;
    var dragX = 0;
    var dragY = 0;
    var hoverSlot = -1;

    function findNearestFreeSlot(px, py, isGift, currentSlot) {
      var used = Object.create(null);
      ORN.forEach(function (o) {
        if (o.slot !== currentSlot) used[o.slot] = true;
      });
      var start = isGift ? CFG.CANOPY_COUNT : 0;
      var end = isGift ? CFG.TOTAL_SLOTS : CFG.CANOPY_COUNT;
      var best = currentSlot;
      var bestDist = Infinity;
      for (var s = start; s < end; s++) {
        if (used[s]) continue;
        var coords = CFG.getSlotCoords(s);
        var sx = cx + coords.fx * S;
        var sy = cy + coords.fy * S;
        var d = Math.hypot(px - sx, py - sy);
        if (d < bestDist) {
          bestDist = d;
          best = s;
        }
      }
      return best;
    }

    function drawSlotHints(ctxRef) {
      if (VIEW || !drag || !moved) return;
      var isGift = drag.type === 'gift';
      var used = Object.create(null);
      ORN.forEach(function (o) {
        if (o !== drag) used[o.slot] = true;
      });
      var start = isGift ? CFG.CANOPY_COUNT : 0;
      var end = isGift ? CFG.TOTAL_SLOTS : CFG.CANOPY_COUNT;

      ctxRef.save();
      for (var s = start; s < end; s++) {
        if (used[s]) continue;
        var coords = CFG.getSlotCoords(s);
        var sx = cx + coords.fx * S;
        var sy = cy + coords.fy * S;
        var isHover = s === hoverSlot;
        ctxRef.beginPath();
        ctxRef.arc(sx, sy, isHover ? S * 0.036 : S * 0.02, 0, TAU);
        ctxRef.fillStyle = isHover ? 'rgba(255, 226, 130, 0.36)' : 'rgba(255, 255, 255, 0.16)';
        ctxRef.fill();
        ctxRef.strokeStyle = isHover ? '#ffe48a' : 'rgba(255, 255, 255, 0.45)';
        ctxRef.lineWidth = isHover ? 2 : 1;
        ctxRef.stroke();
      }
      ctxRef.restore();
    }

    function frame(now) {
      var t = (now - T0) / 1000;
      var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      /* Adaptive snow throttle when device drops below ~30 fps. */
      avgDt = avgDt * 0.92 + dt * 0.08;
      if (avgDt > 0.036 && snowTarget > 28) {
        snowTarget = Math.max(28, snowTarget - 2);
      } else if (avgDt < 0.024 && snowTarget < 78) {
        snowTarget = Math.min(78, snowTarget + 1);
      }

      if (introState === 'lighting') {
        litProgress = cl((now - litStart) / 2100);
        if (litProgress >= 1) {
          introState = 'lit';
          if (cb.onIntroDone) cb.onIntroDone();
        }
      }

      if (celebrationBoost > 0) {
        celebrationBoost = Math.max(0, celebrationBoost - dt * 0.25);
      }

      ctx.setTransform(D, 0, 0, D, 0, 0);
      ctx.clearRect(0, 0, W, H);

      /* Ambient warm bokeh. */
      bok.forEach(function (b) {
        var bx = (b.x + (reducedMotion ? 0 : Math.sin(t * b.s + b.p) * 0.035)) * W;
        var by = (b.y + (reducedMotion ? 0 : Math.cos(t * b.s * 0.8 + b.p) * 0.035)) * H;
        ctx.fillStyle = 'rgba(255, 236, 188, 0.075)';
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, TAU);
        ctx.fill();
      });

      /* Occasional shooting star across the winter sky. */
      if (!reducedMotion && !suppressed) {
        if (!SHOOT && t > nextShootAt) {
          SHOOT = {
            x: W * (0.15 + Math.random() * 0.55),
            y: H * (0.06 + Math.random() * 0.2),
            vx: 280 + Math.random() * 140,
            vy: 95 + Math.random() * 65,
            life: 0.75
          };
          nextShootAt = t + 7 + Math.random() * 9;
        }
        if (SHOOT) {
          SHOOT.x += SHOOT.vx * dt;
          SHOOT.y += SHOOT.vy * dt;
          SHOOT.life -= dt;
          if (SHOOT.life <= 0) {
            SHOOT = null;
          } else {
            ctx.save();
            ctx.globalAlpha = cl(SHOOT.life * 1.6);
            var sg = ctx.createLinearGradient(SHOOT.x, SHOOT.y, SHOOT.x - SHOOT.vx * 0.16, SHOOT.y - SHOOT.vy * 0.16);
            sg.addColorStop(0, '#fffdf0');
            sg.addColorStop(1, 'rgba(255, 240, 190, 0)');
            ctx.strokeStyle = sg;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(SHOOT.x, SHOOT.y);
            ctx.lineTo(SHOOT.x - SHOOT.vx * 0.16, SHOOT.y - SHOOT.vy * 0.16);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      if (!suppressed) {
        var litEase = ease(litProgress);
        TREE.drawTree(ctx, treeId, cx, cy, S, D, litEase, celebrationBoost);
        TREE.drawFairyLights(ctx, cx, cy, S, lightId, t, litEase, celebrationBoost, reducedMotion);

        drawSlotHints(ctx);

        var ornState = {
          showProgress: VIEW,
          litDone: introState === 'lit'
        };

        /* Draw ornaments sorted top-to-bottom (dragged item last). */
        var ordered = ORN.slice().sort(function (a, b) {
          if (a === drag && moved) return 1;
          if (b === drag && moved) return -1;
          return a.y - b.y;
        });

        ordered.forEach(function (o, idx) {
          o.bump *= Math.pow(0.02, dt);
          o.kick *= Math.pow(0.01, dt);

          if (introState === 'waiting') {
            o.appear = 0;
          } else if (introState === 'lighting') {
            var stagger = (idx / Math.max(1, ORN.length)) * 0.55;
            o.appear = easeOutBack(cl((litProgress - stagger) / 0.42));
          } else {
            o.appear = 1;
          }

          var ox = o === drag && moved ? dragX : o.x;
          var oy = o === drag && moved ? dragY : o.y;
          var r = ornamentRadius(o);
          TREE.drawOrnament(ctx, o, ox, oy, r, t, ornState, !VIEW && o === selectedOrn, reducedMotion);
        });

        /* Draw top star above tree apex. */
        var effectiveStarState = introState === 'waiting' ? 'locked' : starState;
        TREE.drawTopStar(ctx, starX, starY, starR, effectiveStarState, t, litEase, reducedMotion);
      }

      /* Multi-layer snow. */
      if (snowEnabled && !suppressed && !reducedMotion) {
        var activeCount = introState === 'waiting' ? Math.round(snowTarget * 0.35) : snowTarget;
        if (celebrationBoost > 0.1) activeCount = Math.min(115, activeCount + 28);
        syncSnowPool(activeCount);
        for (var si = 0; si < SNOW.length; si++) {
          var fl = SNOW[si];
          fl.y += fl.vy * dt;
          fl.x += fl.vx * dt + Math.sin(t * 1.4 + fl.ph) * 8 * dt;
          if (fl.y > H + 12) {
            SNOW[si] = initSnowFlake(false);
            continue;
          }
          if (fl.x < -12) fl.x = W + 10;
          if (fl.x > W + 12) fl.x = -10;
          ctx.fillStyle = 'rgba(255, 255, 255, ' + fl.a.toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(fl.x, fl.y, fl.r, 0, TAU);
          ctx.fill();
        }
      } else if (SNOW.length > 0) {
        SNOW.length = 0;
      }

      /* Sparkle particles. */
      for (var pi = P.length - 1; pi >= 0; pi--) {
        var p = P[pi];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) {
          P.splice(pi, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = cl(p.life * 1.4);
        ctx.strokeStyle = '#fff3b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x - p.s, p.y);
        ctx.lineTo(p.x + p.s, p.y);
        ctx.moveTo(p.x, p.y - p.s);
        ctx.lineTo(p.x, p.y + p.s);
        ctx.stroke();
        ctx.restore();
      }

      global.requestAnimationFrame(frame);
    }

    function hitStar(p) {
      return Math.hypot(p.x - starX, p.y - starY) <= Math.max(24, starR * 1.45);
    }

    function hitTestOrnament(p) {
      for (var i = ORN.length - 1; i >= 0; i--) {
        var o = ORN[i];
        if (o.appear < 0.3) continue;
        var hitR = Math.max(22, ornamentRadius(o) * 1.32);
        if (Math.hypot(p.x - o.x, p.y - o.y) <= hitR) {
          return o;
        }
      }
      return null;
    }

    canvas.addEventListener('pointerdown', function (e) {
      if (suppressed) return;
      var p = { x: e.clientX, y: e.clientY };

      if (introState === 'waiting') {
        igniteTree();
        return;
      }

      if (hitStar(p)) {
        if (cb.onStarTap) cb.onStarTap();
        return;
      }

      drag = hitTestOrnament(p);
      moved = 0;
      sx0 = p.x;
      sy0 = p.y;
      dragX = p.x;
      dragY = p.y;
      hoverSlot = drag ? drag.slot : -1;

      if (drag) {
        if (!VIEW) {
          selectedOrn = drag;
          notifyChange(false);
        }
        if (canvas.setPointerCapture) {
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch (_) { }
        }
      } else if (!VIEW && selectedOrn) {
        selectedOrn = null;
        notifyChange(false);
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (suppressed) return;
      var p = { x: e.clientX, y: e.clientY };

      if (introState === 'waiting') {
        canvas.style.cursor = 'pointer';
        return;
      }

      if (drag) {
        if (!VIEW && Math.hypot(p.x - sx0, p.y - sy0) > 8) moved = 1;
        if (moved) {
          dragX = p.x;
          dragY = p.y;
          hoverSlot = findNearestFreeSlot(p.x, p.y, drag.type === 'gift', drag.slot);
          canvas.style.cursor = 'grabbing';
        }
      } else {
        var overInteractive = hitStar(p) || hitTestOrnament(p);
        canvas.style.cursor = overInteractive ? (VIEW ? 'pointer' : 'grab') : 'default';
      }
    });

    function endDrag() {
      if (drag) {
        if (moved && !VIEW) {
          if (hoverSlot >= 0 && hoverSlot !== drag.slot) {
            drag.slot = hoverSlot;
            layout();
          }
          if (!reducedMotion) drag.bump = 0.22;
          notifyChange(true);
        } else {
          spark(drag.x, drag.y, 12);
          if (!reducedMotion) {
            drag.bump = 0.28;
            drag.kick = 1;
          }
          if (cb.onOrnamentTap) {
            cb.onOrnamentTap(drag);
          }
        }
      }
      drag = null;
      moved = 0;
      hoverSlot = -1;
      canvas.style.cursor = 'default';
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    var relayoutTimer = null;
    function scheduleLayout() {
      layout();
      clearTimeout(relayoutTimer);
      relayoutTimer = setTimeout(layout, 240);
    }
    global.addEventListener('resize', scheduleLayout);
    global.addEventListener('orientationchange', scheduleLayout);

    function notifyChange(persist) {
      if (cb.onChange) {
        cb.onChange({
          count: ORN.length,
          hasSelection: !!selectedOrn,
          persist: !!persist
        });
      }
    }

    function getProgress() {
      var totalNotes = 0;
      var readNotes = 0;
      ORN.forEach(function (o) {
        if (o.note) {
          totalNotes++;
          if (o.read) readNotes++;
        }
      });
      return { totalNotes: totalNotes, readNotes: readNotes };
    }

    layout();
    global.requestAnimationFrame(frame);

    return {
      loadDefaults: loadDefaults,
      loadOrnaments: loadOrnaments,
      exportOrnaments: exportOrnaments,
      addOrnament: addOrnament,
      removeSelected: removeSelected,
      clearAll: clearAll,
      rearrange: rearrange,
      snowShower: snowShower,
      sparkleRandom: sparkleRandom,
      triggerCelebration: triggerCelebration,
      igniteTree: igniteTree,
      isWaitingForLight: function () {
        return introState === 'waiting';
      },
      isIntroDone: function () {
        return introState === 'lit';
      },
      setView: function (v) {
        VIEW = !!v;
        if (VIEW) selectedOrn = null;
        scheduleLayout();
        notifyChange(false);
      },
      setSuppressed: function (s) {
        suppressed = !!s;
        canvas.style.cursor = 'default';
      },
      setStyle: function (style) {
        if (!style) return;
        if (style.tree && CFG.TREE_MAP[style.tree]) treeId = style.tree;
        if (style.light && CFG.LIGHT_MAP[style.light]) lightId = style.light;
      },
      getStyle: function () {
        return { tree: treeId, light: lightId };
      },
      setSnow: function (enabled) {
        snowEnabled = !!enabled;
        if (!snowEnabled) SNOW.length = 0;
      },
      isSnowEnabled: function () {
        return snowEnabled;
      },
      setStarState: function (nextState) {
        starState = nextState;
      },
      getStarState: function () {
        return starState;
      },
      getCount: function () {
        return ORN.length;
      },
      getPhotoNoteCount: function () {
        var n = 0;
        ORN.forEach(function (o) {
          if (o.note && o.note.i) n++;
        });
        return n;
      },
      hasSelection: function () {
        return !!selectedOrn;
      },
      getSelectedNote: function () {
        return selectedOrn && selectedOrn.note ? Object.assign({}, selectedOrn.note) : null;
      },
      setSelectedNote: function (note) {
        if (!selectedOrn) return false;
        selectedOrn.note = note || null;
        selectedOrn.read = false;
        notifyChange(true);
        return true;
      },
      markRead: function (orn) {
        if (!orn || !orn.note || orn.read) return false;
        orn.read = true;
        return true;
      },
      resetReadProgress: function () {
        ORN.forEach(function (o) {
          o.read = false;
        });
      },
      getProgress: getProgress,
      relayout: layout
    };
  }

  global.XT_SCENE = {
    create: createScene
  };
})(window);
