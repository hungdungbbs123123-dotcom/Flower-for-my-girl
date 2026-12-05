/* Scene management: layout, animation loop, particles, flower selection, and dragging. */
(function (global) {
  'use strict';

  var CFG = global.BQ_CONFIG;
  var FLW = global.BQ_FLOWERS;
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

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function eob(t) {
    return 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
  }

  function createScene(canvas, callbacks) {
    var ctx = canvas.getContext('2d');
    var cb = callbacks || {};

    var FL = [];
    var P = [];
    var ORD = [];
    var W = 0;
    var H = 0;
    var D = 1;
    var S = 300;
    var cx = 0;
    var cy = 0;
    var B = { x: 0, y: 0 };
    var G = 0;

    var tn = 0;
    var wind = 0;
    var mxs = 0.5;
    var wrapDone = 0;
    var SC = null;
    var sAvg = 0;
    var VIEW = false;
    var suppressed = false;
    var selectedFlower = null;
    var wrapId = 'kraft';
    var ribbonId = 'rose';
    var accentId = 'eucalyptus';

    var last = performance.now();
    var T0 = last;

    var motionQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var reducedMotion = motionQuery ? motionQuery.matches : false;
    if (motionQuery) {
      var onMotionChange = function (e) {
        reducedMotion = e.matches;
        if (reducedMotion) {
          jumpToBloomed();
        }
      };
      if (motionQuery.addEventListener) {
        motionQuery.addEventListener('change', onMotionChange);
      } else if (motionQuery.addListener) {
        motionQuery.addListener(onMotionChange);
      }
    }

    var bok = Array.from({ length: 14 }, function () {
      return {
        x: Math.random(),
        y: Math.random(),
        r: 20 + Math.random() * 60,
        p: Math.random() * TAU,
        s: 0.05 + Math.random() * 0.1
      };
    });

    function slotOffset(k, sh) {
      var a = k * 2.39996;
      var r = 0.088 * Math.sqrt(k) * sh;
      return {
        fx: r * Math.cos(a),
        fy: r * Math.sin(a) * 0.8
      };
    }

    function slot(k, sh) {
      var off = slotOffset(k, sh);
      return {
        x: cx + off.fx * S,
        y: cy + off.fy * S
      };
    }

    function mk(o) {
      return Object.assign(
        {
          bump: 0,
          kick: 0,
          rot: (Math.random() - 0.5) * 0.5,
          ph: Math.random() * TAU,
          bend: (Math.random() - 0.5) * 2,
          sz: 0.9 + Math.random() * 0.25,
          sh: 1,
          gs: -99,
          d: 0,
          u: 0.5,
          v: 0.3,
          moved: 0
        },
        o
      );
    }

    function getFlowerNormOffset(f) {
      if (f.fx !== undefined && f.fy !== undefined) {
        return { fx: f.fx, fy: f.fy };
      }
      return slotOffset(f.k, f.sh);
    }

    function layout(snap) {
      W = global.innerWidth;
      H = global.innerHeight;
      D = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = W * D;
      canvas.height = H * D;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';

      var topMargin = Math.max(76, Math.min(104, H * 0.14));
      var bottomReserved = VIEW ? 78 : Math.min(180, Math.max(134, H * 0.24));
      var availH = Math.max(110, H - topMargin - bottomReserved);

      S = Math.min(W * 0.92, availH * 0.82);

      /* Ensure even wide-screen arrangements fit comfortably inside narrow viewports. */
      var maxAbsFx = 0.36;
      var minFy = -0.32;
      var maxFy = 0.22;
      for (var i = 0; i < FL.length; i++) {
        var f = FL[i];
        var off = getFlowerNormOffset(f);
        var pad = 0.125 * f.sz * f.sh;
        maxAbsFx = Math.max(maxAbsFx, Math.abs(off.fx) + pad);
        minFy = Math.min(minFy, off.fy - pad);
        maxFy = Math.max(maxFy, off.fy + pad);
      }

      if (maxAbsFx * S > W * 0.47) {
        S = Math.max(90, (W * 0.47) / maxAbsFx);
      }
      var neededV = (maxFy - minFy) * S + S * 0.42;
      if (neededV > availH) {
        S = Math.max(90, (availH / neededV) * S);
      }

      cx = W / 2;
      var minCy = topMargin + (-minFy) * S + 6;
      var maxCy = H - bottomReserved - S * 0.56;
      cy = cl(topMargin + availH * 0.42, minCy, Math.max(minCy, maxCy));
      B = {
        x: cx,
        y: Math.min(H - bottomReserved - S * 0.14, cy + Math.max(S * 0.54, maxFy * S + S * 0.2))
      };
      G = H * 0.92;

      FL.forEach(function (fl) {
        var target;
        if (fl.moved || fl.fx !== undefined) {
          fl.tx = cx + fl.fx * S;
          fl.ty = cy + fl.fy * S;
        } else {
          target = slot(fl.k, fl.sh);
          fl.tx = target.x;
          fl.ty = target.y;
        }
        if (snap || fl.ax === undefined) {
          fl.ax = fl.tx;
          fl.ay = fl.ty;
        }
      });
    }

    function jumpToBloomed() {
      T0 = performance.now() - 10000;
      tn = 10;
      wrapDone = 1;
      if (cb.onIntroDone) cb.onIntroDone();
    }

    function loadDefaults() {
      FL.length = 0;
      P.length = 0;
      SC = null;
      selectedFlower = null;
      CFG.DEFAULT_BOUQUET.forEach(function (s, i) {
        FL.push(
          mk({
            type: s[0],
            c: PAL[s[1]],
            ci: s[1],
            k: i,
            u: 0.08 + 0.84 * ((i * 0.618) % 1),
            v: 0.2 + Math.random() * 0.25,
            d: 0.3 + i * 0.32,
            gs: 5.2
          })
        );
      });
      resetIntro();
      layout(true);
      notifyChange();
    }

    function loadFlowers(list, instant) {
      FL.length = 0;
      P.length = 0;
      SC = null;
      selectedFlower = null;
      var count = Math.min(list.length, LIMITS.MAX_FLOWERS);
      for (var i = 0; i < count; i++) {
        var a = list[i];
        var type = a[0];
        var ci = a[1];
        FL.push(
          mk({
            type: type,
            ci: ci,
            c: PAL[ci] || PAL[0],
            k: i,
            fx: a[2],
            fy: a[3],
            moved: 1,
            sh: a[4],
            sz: a[5],
            rot: a[6],
            bend: a[7],
            note: a[8] || null,
            u: 0.08 + 0.84 * ((i * 0.618) % 1),
            v: 0.2 + Math.random() * 0.25,
            d: instant ? -10 : 0.3 + i * Math.min(0.32, 4 / Math.max(1, count)),
            gs: instant ? -10 : 5.2
          })
        );
      }
      if (instant || reducedMotion) {
        jumpToBloomed();
      } else {
        resetIntro();
      }
      layout(true);
      notifyChange();
    }

    function resetIntro() {
      wrapDone = 0;
      if (reducedMotion) {
        jumpToBloomed();
      } else {
        T0 = performance.now();
        tn = 0;
      }
    }

    function exportFlowers() {
      return FL.map(function (f) {
        var off = getFlowerNormOffset(f);
        var row = [
          f.type,
          f.ci,
          +off.fx.toFixed(3),
          +off.fy.toFixed(3),
          +f.sh.toFixed(2),
          +f.sz.toFixed(2),
          +f.rot.toFixed(2),
          +f.bend.toFixed(2)
        ];
        if (f.note) row.push(Object.assign({}, f.note));
        return row;
      });
    }

    function burst(x, y, c, n) {
      if (reducedMotion) {
        spark(x, y, Math.min(4, n));
        return;
      }
      for (var i = 0; i < n; i++) {
        var a = Math.random() * TAU;
        var s = 80 + Math.random() * 180;
        P.push({
          t: 'p',
          x: x,
          y: y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 60,
          r: Math.random() * 6,
          vr: (Math.random() - 0.5) * 8,
          s: 5 + Math.random() * 6,
          life: 1.6 + Math.random(),
          g: 200,
          col: Math.random() < 0.5 ? c[0] : c[1]
        });
      }
      spark(x, y, 10);
    }

    function spark(x, y, n) {
      if (reducedMotion && n > 6) n = 4;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * TAU;
        var s = reducedMotion ? 10 + Math.random() * 25 : 30 + Math.random() * 120;
        P.push({
          t: 's',
          x: x,
          y: y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: 0.6 + Math.random() * 0.6,
          l0: 1.2,
          s: 2 + Math.random() * 3,
          g: 0,
          r: 0,
          vr: 0
        });
      }
    }

    function shower() {
      if (reducedMotion) return;
      for (var i = 0; i < 46; i++) {
        var c = PAL[i % PAL.length];
        P.push({
          t: 'p',
          x: Math.random() * W,
          y: -20 - Math.random() * H * 0.4,
          vx: (Math.random() - 0.5) * 40,
          vy: 60 + Math.random() * 80,
          r: Math.random() * 6,
          vr: (Math.random() - 0.5) * 4,
          s: 5 + Math.random() * 6,
          life: 9,
          g: 6,
          col: c[Math.random() < 0.5 ? 0 : 1]
        });
      }
    }

    function nextSlotIndex() {
      var used = Object.create(null);
      FL.forEach(function (f) {
        if (!f.moved) used[f.k] = true;
      });
      var k = 0;
      while (used[k]) k++;
      return k;
    }

    function addFlower(type, ci) {
      if (FL.length >= LIMITS.MAX_FLOWERS) return false;
      var k = nextSlotIndex();
      var sh = Math.min(1, Math.pow(12 / (FL.length + 1), 0.35));
      var off = slotOffset(k, sh);
      var f = mk({
        type: type,
        c: PAL[ci] || PAL[0],
        ci: ci,
        k: k,
        sh: sh,
        fx: off.fx,
        fy: off.fy,
        moved: 0,
        d: reducedMotion ? -10 : tn,
        u: 0.08 + 0.84 * Math.random(),
        v: 0.2 + Math.random() * 0.25
      });
      FL.push(f);
      selectedFlower = f;
      layout(false);
      f.ax = f.tx;
      f.ay = f.ty;
      if (!reducedMotion) {
        setTimeout(function () {
          if (FL.indexOf(f) !== -1) {
            spark(f.tx, f.ty, 14);
          }
        }, 1200);
      }
      notifyChange(true);
      return true;
    }

    function removeSelected() {
      if (!selectedFlower) return false;
      var idx = FL.indexOf(selectedFlower);
      if (idx === -1) {
        selectedFlower = null;
        notifyChange();
        return false;
      }
      var hx = selectedFlower.hx || cx;
      var hy = selectedFlower.hy || cy;
      var col = selectedFlower.c;
      FL.splice(idx, 1);
      selectedFlower = FL.length ? FL[Math.min(idx, FL.length - 1)] : null;
      burst(hx, hy, col, 10);
      layout(false);
      notifyChange(true);
      return true;
    }

    function clearAll() {
      if (FL.length === 0) return;
      FL.length = 0;
      P.length = 0;
      SC = null;
      selectedFlower = null;
      layout(true);
      notifyChange(true);
    }

    function rearrange() {
      if (FL.length === 0) return;
      var ks = FL.map(function (_, idx) {
        return idx;
      }).sort(function () {
        return Math.random() - 0.5;
      });
      FL.forEach(function (f, i) {
        f.k = ks[i];
        f.sh = Math.min(1, Math.pow(12 / Math.max(1, FL.length), 0.35));
        var off = slotOffset(f.k, f.sh);
        f.fx = off.fx;
        f.fy = off.fy;
        f.moved = 0;
        if (!reducedMotion) {
          f.kick = 1;
          f.bump = 0.2;
        }
      });
      layout(false);
      if (!reducedMotion) {
        setTimeout(function () {
          FL.forEach(function (f) {
            spark(f.tx, f.ty, 3);
          });
        }, 350);
      }
      notifyChange(true);
    }

    function scatter() {
      if (FL.length === 0) return;
      if (reducedMotion) {
        rearrange();
        return;
      }
      if (SC || !wrapDone) return;
      SC = { t0: tn };
      FL.forEach(function (f) {
        f.u = 0.06 + 0.88 * Math.random();
        f.v = 0.15 + Math.random() * 0.3;
        f.kick = 0.8;
        f.bump = 0.15;
        spark(f.hx, f.hy, 3);
      });
    }

    function sval(f, t) {
      if (!SC) return 0;
      var e = t - SC.t0;
      var st = f.k * 0.04;
      return ease(cl((e - st) / 1.4)) * (1 - ease(cl((e - 3.4 - st) / 1.7)));
    }

    function comp(f, t, dt) {
      var gr = reducedMotion ? 1 : ease(cl((t - f.d) / 1.8));
      f.s = reducedMotion ? 0 : sval(f, t);
      var g = reducedMotion ? 1 : ease(cl((t - f.gs) / 2.4)) * (1 - f.s);

      if (f.ax === undefined) {
        f.ax = f.tx;
        f.ay = f.ty;
      }
      var lerpRate = reducedMotion ? 1 : cl(dt * 6);
      f.ax += (f.tx - f.ax) * lerpRate;
      f.ay += (f.ty - f.ay) * lerpRate;

      var sx = f.u * W;
      var sy = G - f.v * H;
      var bx = lerp(sx, B.x, g);
      var by = lerp(G, B.y, g);
      var hx = lerp(sx, f.ax, g);
      var hy = lerp(sy, f.ay, g);

      if (!reducedMotion) {
        hx += (Math.sin(t * 1.3 + f.ph) * 5 + wind * 14) * gr;
        var fa = Math.sin(f.s * Math.PI);
        hx += fa * Math.cos(f.ph) * S * 0.18;
        hy -= fa * S * 0.14;
      }

      f.gr = gr;
      f.bx = bx;
      f.by = by;
      f.hx = bx + (hx - bx) * gr;
      f.hy = by + (hy - by) * gr;
      f.bl = reducedMotion ? 1 : eob(cl((gr - 0.65) / 0.35));
      f.bump *= Math.pow(0.02, dt);
      f.kick *= Math.pow(0.01, dt);
      f.R = S * 0.105 * f.sz * f.sh * Math.max(f.bl, 0) * (1 + f.bump);
    }

    function frame(now) {
      var t = (now - T0) / 1000;
      var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      tn = t;

      if (SC && t - SC.t0 > 7) {
        SC = null;
        spark(cx, cy, 30);
      }
      wind += ((mxs - 0.5) * 2 - wind) * dt * 2;

      ctx.setTransform(D, 0, 0, D, 0, 0);
      ctx.clearRect(0, 0, W, H);

      /* Ambient soft bokeh circles. */
      bok.forEach(function (b) {
        var bx = (b.x + (reducedMotion ? 0 : Math.sin(t * b.s + b.p) * 0.04)) * W;
        var by = (b.y + (reducedMotion ? 0 : Math.cos(t * b.s * 0.8 + b.p) * 0.04)) * H;
        ctx.fillStyle = 'rgba(255,255,255,.16)';
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, TAU);
        ctx.fill();
      });

      if (!suppressed) {
        if (FL.length > 0) {
          var g0 = reducedMotion ? 0 : Math.max(1 - ease(cl((t - 5.2) / 2.4)), sAvg);
          if (g0 > 0) {
            var gg = ctx.createRadialGradient(cx, G, 0, cx, G, W * 0.6);
            gg.addColorStop(0, 'rgba(120,190,120,' + 0.35 * g0 + ')');
            gg.addColorStop(1, 'rgba(120,190,120,0)');
            ctx.fillStyle = gg;
            ctx.fillRect(0, G - W * 0.2, W, W * 0.6);
          }

          FL.forEach(function (f) {
            comp(f, t, dt);
          });
          ORD = FL.slice().sort(function (a, b) {
            return a.hy - b.hy;
          });
          var wa = reducedMotion ? 1 : ease(cl((t - 6.4) / 1.2));
          sAvg = FL.reduce(function (acc, f) {
            return acc + f.s;
          }, 0) / FL.length;
          var wrapAlpha = wa * (1 - cl(sAvg * 2.2));
          var greeneryAccent = accentId === 'full' ? 'eucalyptus' : accentId;
          FLW.drawGreenery(ctx, greeneryAccent, wrapAlpha, cx, cy, B, S, t);

          ORD.forEach(function (f) {
            FLW.drawStem(ctx, f, S);
          });

          FLW.drawWrap(ctx, wrapAlpha, cx, B, S, wrapId, ribbonId);

          if (wa >= 1 && !wrapDone) {
            wrapDone = 1;
            if (!reducedMotion) spark(cx, cy, 30);
            if (cb.onIntroDone) cb.onIntroDone();
          }

          ORD.forEach(function (f) {
            if (f.R < 1) return;
            ctx.save();
            ctx.translate(f.hx, f.hy);
            var wobble = reducedMotion
              ? 0
              : Math.sin(t * 1.1 + f.ph) * 0.05 +
              f.kick * Math.sin(t * 18) * 0.25 +
              Math.sin(f.s * Math.PI) * Math.sin(f.ph) * 1.4;
            ctx.rotate(f.rot + wobble);

            if (!VIEW && f === selectedFlower) {
              ctx.save();
              var selY = f.type === 'tulip' || f.type === 'lavender' ? -f.R * 0.28 : 0;
              ctx.strokeStyle = 'rgba(224,87,125,0.75)';
              ctx.lineWidth = 2.2;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.arc(0, selY, f.R * 1.22, 0, TAU);
              ctx.stroke();
              ctx.restore();
            }

            FLW.drawHead(ctx, f, f.R, f.bl, false);
            ctx.restore();
          });

          /* Marks are drawn after all heads so neighbouring flowers never cover them. */
          ORD.forEach(function (f) {
            /* Noted flowers glow as soon as the bouquet has come together. */
            if (f.R < 1 || !f.note) return;
            if (wrapDone) {
              var beat = reducedMotion ? 0.5 : (Math.sin(t * 2.6 + f.ph) + 1) * 0.5;
              var gr1 = f.R * (1.7 + beat * 0.35);
              var halo = ctx.createRadialGradient(f.hx, f.hy, f.R * 0.3, f.hx, f.hy, gr1);
              halo.addColorStop(0, 'rgba(255,236,150,0)');
              halo.addColorStop(0.5, 'rgba(255,222,110,' + (0.5 + beat * 0.35).toFixed(2) + ')');
              halo.addColorStop(1, 'rgba(255,210,90,0)');
              ctx.save();
              ctx.fillStyle = halo;
              ctx.beginPath();
              ctx.arc(f.hx, f.hy, gr1, 0, TAU);
              ctx.fill();
              ctx.strokeStyle = 'rgba(255,248,205,' + (0.65 + beat * 0.35).toFixed(2) + ')';
              ctx.lineWidth = 2.5;
              ctx.shadowColor = '#ffcf4a';
              ctx.shadowBlur = 14;
              ctx.beginPath();
              ctx.arc(f.hx, f.hy, f.R * 1.15, 0, TAU);
              ctx.stroke();
              ctx.restore();
              if (!reducedMotion && Math.random() < dt * 2) {
                spark(f.hx + (Math.random() - 0.5) * f.R * 2, f.hy + (Math.random() - 0.5) * f.R * 2, 1);
              }
            }

            /* Small pulsing heart badge marks flowers that hide a note or photo. */
            var mx = f.hx + f.R * 0.82;
            var my = f.hy - f.R * 0.95;
            var pulse = reducedMotion ? 0 : (Math.sin(t * 3 + f.ph) + 1) * 0.5;
            ctx.save();
            ctx.strokeStyle = 'rgba(224,87,125,' + (0.5 - pulse * 0.35).toFixed(2) + ')';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(mx, my, 10 + pulse * 5, 0, TAU);
            ctx.stroke();
            ctx.fillStyle = '#e0577d';
            ctx.beginPath();
            ctx.arc(mx, my, 10, 0, TAU);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('♥', mx, my + 0.5);
            ctx.restore();
          });
        } else {
          ORD = [];
          if (!wrapDone) {
            wrapDone = 1;
            if (cb.onIntroDone) cb.onIntroDone();
          }
          FLW.drawWrap(ctx, 1, cx, B, S, wrapId, ribbonId);
        }

        if (!reducedMotion && t > 0.5 && Math.random() < dt * 2.2) {
          var pc = PAL[Math.floor(Math.random() * PAL.length)];
          P.push({
            t: 'p',
            x: Math.random() * W,
            y: -12,
            vx: (Math.random() - 0.5) * 30,
            vy: 25 + Math.random() * 40,
            r: Math.random() * 6,
            vr: (Math.random() - 0.5) * 3,
            s: 4 + Math.random() * 5,
            life: 14,
            g: 2,
            col: pc[0],
            a: 0.75
          });
        }

        if (!reducedMotion && (accentId === 'glow' || accentId === 'full') && t > 0.4 && Math.random() < dt * 2.8) {
          var isHeart = Math.random() < 0.35;
          P.push({
            t: isHeart ? 'h' : 'f',
            x: cx + (Math.random() - 0.5) * Math.min(W * 0.78, S * 1.4),
            y: B.y - Math.random() * S * 0.75,
            vx: (Math.random() - 0.5) * 20,
            vy: -(16 + Math.random() * 28),
            r: Math.random() * TAU,
            vr: (Math.random() - 0.5) * 1.5,
            s: isHeart ? 5 + Math.random() * 4 : 3 + Math.random() * 3.5,
            life: 3.4 + Math.random() * 2.4,
            g: -3,
            col: isHeart ? '#ff7ea5' : '#ffe896',
            a: 0.85
          });
        }
      }

      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i];
        p.life -= dt;
        p.vy += p.g * dt;
        p.vx *= 0.995;
        p.x += p.vx * dt + (p.t === 'p' ? Math.sin(t * 2 + p.r) * 0.4 : p.t === 'f' || p.t === 'h' ? Math.sin(t * 2.4 + p.r) * 0.5 : 0);
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        if (p.life <= 0 || p.y > H + 30 || p.y < -40) {
          P.splice(i, 1);
          continue;
        }
        var al = Math.min(1, p.life * 1.2) * (p.a || 1);
        ctx.globalAlpha = al;
        if (p.t === 'p') {
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.s, p.s * 0.55, p.r, 0, TAU);
          ctx.fill();
        } else if (p.t === 'f') {
          var fg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 2.6);
          fg.addColorStop(0, '#fff7c2');
          fg.addColorStop(0.45, 'rgba(255,232,150,0.55)');
          fg.addColorStop(1, 'rgba(255,232,150,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.s * 2.6, 0, TAU);
          ctx.fill();
        } else if (p.t === 'h') {
          ctx.save();
          ctx.translate(p.x, p.y);
          var hs = p.s;
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.moveTo(0, hs * 0.35);
          ctx.bezierCurveTo(-hs * 0.9, -hs * 0.35, -hs * 0.5, -hs * 1.05, 0, -hs * 0.4);
          ctx.bezierCurveTo(hs * 0.5, -hs * 1.05, hs * 0.9, -hs * 0.35, 0, hs * 0.35);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.strokeStyle = '#fff2b8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p.x - p.s, p.y);
          ctx.lineTo(p.x + p.s, p.y);
          ctx.moveTo(p.x, p.y - p.s);
          ctx.lineTo(p.x, p.y + p.s);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      global.requestAnimationFrame(frame);
    }

    function hitTest(p) {
      /* A glowing flower wins over any flower overlapping it. */
      if (VIEW && wrapDone) {
        for (var n = ORD.length - 1; n >= 0; n--) {
          var nf = ORD[n];
          if (nf.note && nf.R > 4 && Math.hypot(p.x - nf.hx, p.y - nf.hy) < nf.R * 1.15) return nf;
        }
      }
      for (var i = ORD.length - 1; i >= 0; i--) {
        var f = ORD[i];
        var offY = f.type === 'tulip' ? f.R * 0.2 : f.type === 'lavender' ? f.R * 0.35 : 0;
        if (f.R > 4 && Math.hypot(p.x - f.hx, p.y - (f.hy - offY)) < f.R * 1.08) {
          return f;
        }
      }
      return null;
    }

    var drag = null;
    var moved = 0;
    var sx0 = 0;
    var sy0 = 0;

    canvas.addEventListener('pointerdown', function (e) {
      if (suppressed) return;
      var p = { x: e.clientX, y: e.clientY };
      drag = hitTest(p);
      moved = 0;
      sx0 = p.x;
      sy0 = p.y;
      if (drag) {
        if (!VIEW) {
          selectedFlower = drag;
          notifyChange();
        }
        if (canvas.setPointerCapture) {
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch (_) { }
        }
      } else if (!VIEW && selectedFlower) {
        selectedFlower = null;
        notifyChange();
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (suppressed) return;
      var p = { x: e.clientX, y: e.clientY };
      mxs = W ? p.x / W : 0.5;
      if (drag) {
        if (!VIEW && Math.hypot(p.x - sx0, p.y - sy0) > 8) moved = 1;
        if (moved) {
          var fx = cl((p.x - cx) / S, LIMITS.DRAG_FX_MIN, LIMITS.DRAG_FX_MAX);
          var fy = cl((p.y - cy) / S, LIMITS.DRAG_FY_MIN, LIMITS.DRAG_FY_MAX);
          drag.fx = fx;
          drag.fy = fy;
          drag.moved = 1;
          drag.tx = cx + fx * S;
          drag.ty = cy + fy * S;
          canvas.style.cursor = 'grabbing';
        }
      } else {
        canvas.style.cursor = hitTest(p) ? (VIEW ? 'pointer' : 'grab') : 'default';
      }
    });

    function endDrag() {
      if (drag) {
        if (!moved) {
          burst(drag.hx, drag.hy, drag.c, 16);
          if (!reducedMotion) {
            drag.bump = 0.35;
            drag.kick = 1;
          }
          if (cb.onFlowerTap) {
            cb.onFlowerTap(drag);
          }
        } else if (!VIEW) {
          notifyChange(true);
        }
      }
      drag = null;
      canvas.style.cursor = 'default';
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    var relayoutTimer = null;
    function scheduleLayout() {
      layout(true);
      /* iOS reports stale sizes right after rotation / toolbar changes; re-measure shortly after. */
      clearTimeout(relayoutTimer);
      relayoutTimer = setTimeout(function () {
        layout(true);
      }, 250);
    }
    global.addEventListener('resize', scheduleLayout);
    global.addEventListener('orientationchange', scheduleLayout);

    function notifyChange(persist) {
      if (cb.onChange) {
        cb.onChange({
          count: FL.length,
          hasSelection: !!selectedFlower,
          persist: !!persist
        });
      }
    }

    function setView(v) {
      VIEW = !!v;
      if (VIEW) selectedFlower = null;
      layout(true);
      notifyChange();
    }

    function setSuppressed(s) {
      suppressed = !!s;
      canvas.style.cursor = 'default';
    }

    function sparkleRandom() {
      if (reducedMotion) return;
      for (var i = 0; i < 3; i++) {
        setTimeout(function () {
          spark(Math.random() * W, Math.random() * H * 0.6, 8);
        }, i * 250);
      }
    }

    layout(true);
    global.requestAnimationFrame(frame);

    return {
      loadDefaults: loadDefaults,
      loadFlowers: loadFlowers,
      exportFlowers: exportFlowers,
      addFlower: addFlower,
      removeSelected: removeSelected,
      clearAll: clearAll,
      rearrange: rearrange,
      scatter: scatter,
      shower: shower,
      sparkleRandom: sparkleRandom,
      setView: setView,
      setSuppressed: setSuppressed,
      getNoteCount: function () {
        return FL.filter(function (f) {
          return f.note;
        }).length;
      },
      setStyle: function (style) {
        if (!style) return;
        if (style.wrap && CFG.WRAP_MAP && CFG.WRAP_MAP[style.wrap]) wrapId = style.wrap;
        if (style.ribbon && CFG.RIBBON_MAP && CFG.RIBBON_MAP[style.ribbon]) ribbonId = style.ribbon;
        if (style.accent && CFG.ACCENT_MAP && CFG.ACCENT_MAP[style.accent]) accentId = style.accent;
      },
      getStyle: function () {
        return { wrap: wrapId, ribbon: ribbonId, accent: accentId };
      },
      relayout: function () {
        layout(true);
      },
      getCount: function () {
        return FL.length;
      },
      hasSelection: function () {
        return !!selectedFlower;
      },
      getSelectedNote: function () {
        return selectedFlower && selectedFlower.note ? Object.assign({}, selectedFlower.note) : null;
      },
      setSelectedNote: function (note) {
        if (!selectedFlower) return false;
        selectedFlower.note = note || null;
        notifyChange(true);
        return true;
      },
      isIntroDone: function () {
        return !!wrapDone;
      }
    };
  }

  global.BQ_SCENE = {
    create: createScene
  };
})(window);