/* Application state, tabbed dock, creator/viewer/preview/error modes, note progress, star unlock, and draft persistence. */
(function (global) {
  'use strict';

  var CFG = global.XT_CONFIG;
  var TREE = global.XT_TREE;
  var SHARE = global.XT_SHARE;

  function $(id) {
    return document.getElementById(id);
  }

  function init() {
    var curType = 'ball';
    var curColor = 0;
    var curTrack = 'none';
    var curTree = 'pine';
    var curLight = 'warm';
    var curStarGuard = 1;
    var curMusicUrl = '';
    var localAudioBlobUrl = null;
    var mode = 'creator'; /* 'creator' | 'preview' | 'viewer' | 'error' */
    var routeSeq = 0;
    var toastTimer = null;
    var starOpened = false;
    var lastReadCount = 0;
    var pendingStarCelebration = false;
    var activeNoteOrn = null;
    var editingPassHash = '';

    var titleH1 = $('title-h1');
    var titleSub = $('title-sub');
    var titleBox = $('title-box');
    var starBtn = $('star-btn');
    var lightCue = $('light-cue');
    var progBadge = $('prog-badge');
    var exv = $('exv');
    var dock = $('dock');
    var snowBtn = $('snow-btn');
    var sbtn = $('sbtn');
    var mbtn = $('mbtn');
    var tbtn = $('tbtn');
    var emptyHint = $('empty-hint');
    var toastEl = $('toast');

    var treeStyleListEl = $('tree-styles');
    var lightStyleListEl = $('light-styles');
    var sgToggle = $('sg-toggle');
    var typeListEl = $('types');
    var colorListEl = $('sw');
    var colorNameEl = $('color-name');
    var musicListEl = $('tracks');
    var customMusicBox = $('custom-music-box');
    var musicUrlInput = $('music-url');
    var musicApplyBtn = $('music-apply');
    var musicFileInput = $('music-file');
    var countBadgeEl = $('orn-count');

    var addBtns = [$('add-orn'), $('add-clr'), $('add-act')];
    var delBtn = $('del-orn');
    var clrBtn = $('clr-orn');
    var rstBtn = $('rst');
    var shwBtn = $('shw');
    var noteBtn = $('note-orn');
    var writeBtn = $('wrt');
    var prvBtn = $('prv');
    var shrBtn = $('shr');

    var ntModal = $('nt');
    var ntText = $('nt-text');
    var ntImg = $('nt-img');
    var ntFile = $('nt-file');
    var ntPreview = $('nt-preview');
    var ntPhotoMsg = $('nt-photo-msg');
    var ntQq = $('nt-qq');
    var ntPass = $('nt-pass');
    var ntClrPass = $('nt-clr-pass');
    var ntPassHint = $('nt-pass-hint');
    var ntErr = $('nt-err');

    var nvModal = $('nv');
    var nvRarity = $('nv-rarity');
    var nvLock = $('nv-lock');
    var nvLockQ = $('nv-lock-q');
    var nvLockForm = $('nv-lock-form');
    var nvLockIn = $('nv-lock-in');
    var nvLockErr = $('nv-lock-err');
    var nvLockCls = $('nv-lock-cls');
    var nvContent = $('nv-content');
    var nvFrame = $('nv-frame');
    var nvImg = $('nv-img');
    var nvText = $('nv-text');

    var shModal = $('sh');
    var shUrl = $('sh-url');
    var shWarn = $('sh-warn');
    var shPhotoWarn = $('sh-photo-warn');
    var shHint = $('sh-hint');
    var shQrWrap = $('sh-qr-wrap');
    var shQrCanvas = $('sh-qr');
    var shQrDlBtn = $('sh-qr-dl');
    var shQrErr = $('sh-qr-err');
    var cpBtn = $('cp');
    var shNativeBtn = $('sh-native');
    var shCloseBtn = $('shc');

    var errModal = $('err');
    var errMsg = $('err-msg');
    var errNewBtn = $('err-new');

    var tabButtons = Array.prototype.slice.call(document.querySelectorAll('.tab-btn'));
    var tabPanels = Array.prototype.slice.call(document.querySelectorAll('.tab-panel'));

    function showToast(msg, durationMs) {
      toastEl.textContent = msg;
      toastEl.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.hidden = true;
      }, durationMs || 2600);
    }

    function updateThemeButton() {
      var explicit = document.documentElement.getAttribute('data-theme');
      var isLight = explicit === 'light';
      tbtn.textContent = isLight ? '🌙' : '☀️';
      tbtn.title = isLight ? 'Chuyển sang giao diện đêm' : 'Chuyển sang giao diện sáng';
      tbtn.setAttribute('aria-label', tbtn.title);
    }

    function initTheme() {
      try {
        var saved = localStorage.getItem('xt_theme');
        if (saved === 'light' || saved === 'dark') {
          document.documentElement.setAttribute('data-theme', saved);
        }
      } catch (_) { }
      updateThemeButton();
    }

    tbtn.onclick = function () {
      var explicit = document.documentElement.getAttribute('data-theme');
      var next = explicit === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('xt_theme', next);
      } catch (_) { }
      updateThemeButton();
    };

    function getNeededReadCount(totalNotes) {
      if (curStarGuard === 0 || totalNotes === 0) return 0;
      if (totalNotes <= 10) return totalNotes;
      return Math.ceil(totalNotes * 0.7);
    }

    function updateProgressAndStar(allowCelebrate) {
      var isViewerLike = mode === 'viewer' || mode === 'preview';
      var isErr = mode === 'error';
      var waiting = scene.isWaitingForLight();
      var prog = scene.getProgress();
      var needed = getNeededReadCount(prog.totalNotes);
      var prevState = scene.getStarState();
      var nextState = 'ready';

      if (isViewerLike) {
        if (waiting) {
          nextState = 'locked';
        } else if (prog.readNotes >= needed) {
          nextState = starOpened ? 'opened' : 'ready';
        } else {
          nextState = 'locked';
        }
      }

      scene.setStarState(nextState);

      if (starBtn) {
        starBtn.hidden = isErr || (isViewerLike && waiting);
        starBtn.dataset.state = nextState;
        if (isViewerLike) {
          if (nextState === 'locked') {
            var left = Math.max(1, needed - prog.readNotes);
            starBtn.setAttribute('aria-label', 'Ngôi sao đang khóa, còn ' + left + ' lời nhắn chưa đọc');
          } else {
            starBtn.setAttribute('aria-label', 'Ngôi sao đã sáng, chạm để mở thư Giáng sinh');
          }
        } else {
          starBtn.setAttribute('aria-label', 'Ngôi sao trên đỉnh cây, chạm để viết thư');
        }
      }

      if (progBadge) {
        var showProg = isViewerLike && !waiting && prog.totalNotes > 0;
        progBadge.hidden = !showProg;
        if (showProg) {
          progBadge.textContent = '💌 ' + prog.readNotes + '/' + prog.totalNotes;
          if (prog.readNotes > lastReadCount) {
            progBadge.classList.remove('bump');
            void progBadge.offsetWidth;
            progBadge.classList.add('bump');
          }
        }
      }
      lastReadCount = prog.readNotes;

      if (lightCue) {
        lightCue.hidden = !(isViewerLike && waiting);
      }

      if (allowCelebrate && isViewerLike && prevState === 'locked' && nextState === 'ready') {
        if (nvModal && !nvModal.hidden) {
          pendingStarCelebration = true;
        } else {
          scene.triggerCelebration();
          showToast('🌟 Ngôi sao đã bừng sáng! Chạm vào ngôi sao trên đỉnh cây để mở thư nhé', 3800);
        }
      }

      updateTitle();
    }

    function handleStarTap() {
      if (mode === 'error') return;
      if (scene.isWaitingForLight()) {
        scene.igniteTree();
        return;
      }
      if (mode === 'creator') {
        letter.openEditorDirect();
        return;
      }

      var prog = scene.getProgress();
      var needed = getNeededReadCount(prog.totalNotes);
      if (prog.readNotes < needed) {
        var remaining = needed - prog.readNotes;
        showToast('Còn ' + remaining + ' lời nhắn chưa đọc nữa nhé 💫', 2800);
        return;
      }

      starOpened = true;
      updateProgressAndStar(false);
      if (mode === 'viewer') {
        music.unlockFromUserAction();
      }
      letter.openEnvelope();
    }

    if (starBtn) {
      starBtn.onclick = handleStarTap;
    }
    if (lightCue) {
      lightCue.onclick = function () {
        scene.igniteTree();
      };
    }

    var scene = global.XT_SCENE.create($('c'), {
      onStarLayout: function (pos) {
        if (!starBtn) return;
        var hitSize = Math.max(46, Math.round(pos.r * 2.5));
        starBtn.style.left = Math.round(pos.x) + 'px';
        starBtn.style.top = Math.round(pos.y) + 'px';
        starBtn.style.width = hitSize + 'px';
        starBtn.style.height = hitSize + 'px';
      },
      onIgnite: function () {
        if (mode === 'viewer' || mode === 'preview') {
          if (music.hasPlayableTrack() && !music.isMuted()) {
            music.unlockFromUserAction();
            music.play();
          }
          updateProgressAndStar(false);
        }
      },
      onIntroDone: function () {
        updateProgressAndStar(true);
      },
      onStarTap: handleStarTap,
      onOrnamentTap: function (orn) {
        if (mode !== 'viewer' && mode !== 'preview') return;
        if (orn.note) {
          openNoteView(orn);
          return;
        }
        var info = CFG.TYPE_MAP[orn.type];
        if (info) {
          showToast('✨ ' + info.name + ' lung linh trên cành thông', 2200);
        }
      },
      onChange: function (info) {
        updateSceneControls(info.count, info.hasSelection);
        updateProgressAndStar(false);
        if (info.persist && mode === 'creator') {
          saveDraft();
        }
      }
    });

    var letter = global.XT_LETTER.create({
      onEnvelopeOpen: function () {
        if (mode === 'viewer') {
          music.unlockFromUserAction();
        }
      },
      onLetterShown: function () {
        scene.sparkleRandom();
      },
      onSave: function () {
        updateTitle();
        if (mode === 'creator') {
          saveDraft();
        }
      }
    });

    var music = global.XT_MUSIC.create({
      onStateChange: function (st) {
        updateMuteButton(st);
      },
      onError: function (msg) {
        showToast(msg, 3800);
      }
    });

    function setPillLabel(btn, icon, label) {
      if (!btn) return;
      var ico = btn.querySelector('.btn-ico');
      var txt = btn.querySelector('.btn-txt');
      if (ico && txt) {
        ico.textContent = icon;
        txt.textContent = ' ' + label;
      } else {
        btn.textContent = icon + ' ' + label;
      }
    }

    function updateMuteButton(st) {
      var hasTrack = st.trackId !== 'none' && (st.trackId !== 'custom' || !!music.getCustomUrl());
      if (!hasTrack) {
        setPillLabel(mbtn, '🔇', 'Không nhạc');
        mbtn.setAttribute('aria-label', 'Cây thông chưa chọn nhạc');
        mbtn.classList.add('is-off');
      } else if (st.muted) {
        setPillLabel(mbtn, '🔇', 'Đã tắt nhạc');
        mbtn.setAttribute('aria-label', 'Bật lại nhạc');
        mbtn.classList.add('is-off');
      } else {
        setPillLabel(mbtn, st.playing ? '🔊' : '🔈', st.playing ? 'Đang phát' : 'Bật nhạc');
        mbtn.setAttribute('aria-label', 'Tắt nhạc');
        mbtn.classList.remove('is-off');
      }
    }

    mbtn.onclick = function () {
      if (!music.hasPlayableTrack()) {
        if (mode === 'creator') {
          setActiveTab('music');
          showToast('Hãy chọn bản nhạc Giáng sinh hoặc dán link nhạc bên dưới nhé 🎵');
        } else {
          showToast('Cây thông này không kèm nhạc nền');
        }
        return;
      }
      music.toggleMute();
    };

    function updateSnowButton() {
      if (!snowBtn) return;
      var on = scene.isSnowEnabled();
      setPillLabel(snowBtn, on ? '❄️' : '🌨️', on ? 'Tuyết' : 'Tắt tuyết');
      snowBtn.classList.toggle('is-off', !on);
      snowBtn.setAttribute('aria-label', on ? 'Tắt hiệu ứng tuyết rơi' : 'Bật hiệu ứng tuyết rơi');
    }

    if (snowBtn) {
      snowBtn.onclick = function () {
        scene.setSnow(!scene.isSnowEnabled());
        updateSnowButton();
      };
    }

    /* Save a canvas as PNG (share sheet on mobile, download on desktop). */
    function savePng(canvas, filename) {
      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) {
          if (!blob) { resolve(false); return; }
          var done = function () { resolve(true); };
          var fallback = function () {
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            var isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
            if (isIOS) global.open(url, '_blank');
            setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
            done();
          };
          try {
            var file = new File([blob], filename, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] }) && global.matchMedia('(pointer: coarse)').matches) {
              navigator.share({ files: [file] }).then(done).catch(function (e) {
                if (e && e.name === 'AbortError') done(); else fallback();
              });
              return;
            }
          } catch (_) { }
          fallback();
        }, 'image/png');
      });
    }

    function saveBlob(blob, filename, mime) {
      return new Promise(function (resolve) {
        var done = function () { resolve(true); };
        var fallback = function () {
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          var isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
          if (isIOS) global.open(url, '_blank');
          setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
          done();
        };
        try {
          var file = new File([blob], filename, { type: mime });
          if (navigator.canShare && navigator.canShare({ files: [file] }) && global.matchMedia('(pointer: coarse)').matches) {
            navigator.share({ files: [file] }).then(done).catch(function (e) {
              if (e && e.name === 'AbortError') done(); else fallback();
            });
            return;
          }
        } catch (_) { }
        fallback();
      });
    }

    if (sbtn) {
      sbtn.onclick = function () {
        var srcCanvas = $('c');
        var outCanvas = document.createElement('canvas');
        outCanvas.width = srcCanvas.width;
        outCanvas.height = srcCanvas.height;
        var octx = outCanvas.getContext('2d');
        var cs = getComputedStyle(document.documentElement);
        var bg1 = cs.getPropertyValue('--bg-top').trim() || '#091124';
        var bg2 = cs.getPropertyValue('--bg-mid').trim() || '#131b35';
        var bg3 = cs.getPropertyValue('--bg-bot').trim() || '#23162f';
        var ink = cs.getPropertyValue('--ink').trim() || '#faf3e6';

        var g = octx.createLinearGradient(0, 0, outCanvas.width * 0.2, outCanvas.height);
        g.addColorStop(0, bg1);
        g.addColorStop(0.55, bg2);
        g.addColorStop(1, bg3);
        octx.fillStyle = g;
        octx.fillRect(0, 0, outCanvas.width, outCanvas.height);
        octx.drawImage(srcCanvas, 0, 0);

        var dpr = Math.min(global.devicePixelRatio || 1, 2);
        var d = letter.getData();
        var fontSize = Math.round(Math.max(22, Math.min(38, (srcCanvas.width / dpr) * 0.06)) * dpr);
        octx.save();
        octx.fillStyle = ink;
        octx.textAlign = 'center';
        octx.font = '700 ' + fontSize + 'px "Dancing Script", Georgia, serif';
        octx.fillText('Một cây thông nhỏ, gửi riêng ' + d.to, outCanvas.width / 2, fontSize * 1.45);
        octx.restore();

        var fname = 'cay-thong-gui-' + (d.to || 'ban').toLowerCase().replace(/[^a-z0-9]+/gi, '-') + '.png';
        savePng(outCanvas, fname).then(function (ok) {
          showToast(ok ? 'Đã lưu ảnh cây thông 📸' : 'Không lưu được ảnh, thử lại nhé.');
        });
      };
    }

    /* Photos picked from device: shrunk to JPEG, named assets/img/<name>.jpg, previewed locally this session. */
    var sessionImages = Object.create(null);
    var pendingPhoto = null;
    var savePhotoBtn = null;

    function resolveImgSrc(src) {
      return sessionImages[src] || src;
    }

    function decodeViaImg(file) {
      return new Promise(function (resolve, reject) {
        var url = URL.createObjectURL(file);
        var im = new Image();
        im.onload = function () { URL.revokeObjectURL(url); resolve(im); };
        im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
        im.src = url;
      });
    }

    function decodeImageFile(file) {
      if (typeof global.createImageBitmap === 'function') {
        return global.createImageBitmap(file, { imageOrientation: 'from-image' })
          .catch(function () { return global.createImageBitmap(file); })
          .catch(function () { return decodeViaImg(file); });
      }
      return decodeViaImg(file);
    }

    function canvasToJpeg(canvas, quality) {
      return new Promise(function (resolve) {
        canvas.toBlob(function (b) { resolve(b); }, 'image/jpeg', quality);
      });
    }

    async function shrinkPhoto(file) {
      var src = await decodeImageFile(file);
      var w0 = src.naturalWidth || src.width;
      var h0 = src.naturalHeight || src.height;
      if (!w0 || !h0) throw new Error('empty');
      var steps = [[1100, 0.82], [900, 0.72], [720, 0.65]];
      var blob = null;
      for (var i = 0; i < steps.length; i++) {
        var k = Math.min(1, steps[i][0] / Math.max(w0, h0));
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(w0 * k));
        cv.height = Math.max(1, Math.round(h0 * k));
        var c = cv.getContext('2d');
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, cv.width, cv.height);
        c.drawImage(src, 0, 0, cv.width, cv.height);
        blob = await canvasToJpeg(cv, steps[i][1]);
        if (blob && blob.size <= 350 * 1024) break;
      }
      if (src.close) src.close();
      if (!blob) throw new Error('encode');
      return blob;
    }

    function updateNotePreview() {
      if (!ntPreview) return;
      var val = ntImg.value.trim();
      ntPreview.hidden = true;
      ntPreview.onload = null;
      ntPreview.onerror = null;
      if (!val || !SHARE.isValidImageSrc(val)) {
        ntPreview.removeAttribute('src');
        return;
      }
      ntPreview.onload = function () { ntPreview.hidden = false; };
      ntPreview.onerror = function () { ntPreview.hidden = true; };
      ntPreview.src = resolveImgSrc(val);
    }

    function resetPhotoUi() {
      pendingPhoto = null;
      if (ntPhotoMsg) {
        ntPhotoMsg.hidden = true;
        ntPhotoMsg.textContent = '';
      }
      if (savePhotoBtn) savePhotoBtn.hidden = true;
      if (ntFile) ntFile.value = '';
    }

    function ensureSavePhotoBtn() {
      if (savePhotoBtn || !ntPhotoMsg) return;
      savePhotoBtn = document.createElement('button');
      savePhotoBtn.type = 'button';
      savePhotoBtn.className = 'act main nt-save-photo';
      savePhotoBtn.textContent = '⬇ Lưu ảnh đã thu nhỏ về máy';
      savePhotoBtn.hidden = true;
      savePhotoBtn.onclick = function () {
        if (!pendingPhoto) return;
        saveBlob(pendingPhoto.blob, pendingPhoto.name, 'image/jpeg').then(function () {
          showToast('Đã lưu ' + pendingPhoto.name + ' — nhớ tải file này lên assets/img/ trên GitHub nhé 📁', 3800);
        });
      };
      ntPhotoMsg.parentNode.insertBefore(savePhotoBtn, ntPhotoMsg.nextSibling);
    }

    async function handlePickedPhoto(file) {
      ensureSavePhotoBtn();
      ntErr.hidden = true;
      if (!file) return;
      if (!/^image\//i.test(file.type) && !/\.(jpe?g|png|gif|webp|avif|heic|heif)$/i.test(file.name || '')) {
        ntPhotoMsg.textContent = 'File này không phải ảnh. Hãy chọn ảnh .jpg, .png hoặc .webp nhé.';
        ntPhotoMsg.hidden = false;
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        ntPhotoMsg.textContent = 'Ảnh quá lớn (trên 25 MB). Hãy chọn ảnh nhỏ hơn nhé.';
        ntPhotoMsg.hidden = false;
        return;
      }
      ntPhotoMsg.textContent = 'Đang thu nhỏ ảnh...';
      ntPhotoMsg.hidden = false;
      if (savePhotoBtn) savePhotoBtn.hidden = true;
      try {
        var blob = await shrinkPhoto(file);
        var name = 'noel-' + Date.now().toString(36) + '.jpg';
        var path = 'assets/img/' + name;
        sessionImages[path] = URL.createObjectURL(blob);
        pendingPhoto = { blob: blob, name: name };
        ntImg.value = path;
        updateNotePreview();
        ntPhotoMsg.textContent = 'Đã thu nhỏ ảnh còn khoảng ' + Math.max(1, Math.round(blob.size / 1024)) +
          ' KB. Bấm nút bên dưới để lưu file "' + name + '" về máy, rồi tải nó vào thư mục assets/img/ trên GitHub để người nhận xem được.';
        if (savePhotoBtn) savePhotoBtn.hidden = false;
      } catch (_) {
        ntPhotoMsg.textContent = 'Không đọc được ảnh này. Hãy thử ảnh .jpg hoặc .png khác nhé.';
      }
    }

    /* ---- Ornament notes: polaroid viewer (with optional secret lock) & creator editor ---- */
    function revealNoteContent(orn) {
      var note = orn.note;
      if (nvLock) nvLock.hidden = true;
      if (nvContent) nvContent.hidden = false;
      nvText.textContent = note.t || '';
      nvText.hidden = !note.t;
      if (nvFrame) nvFrame.hidden = true;
      nvImg.onload = function () {
        if (nvFrame) nvFrame.hidden = false;
      };
      nvImg.onerror = function () {
        if (nvFrame) nvFrame.hidden = true;
        if (!note.t) nvText.textContent = 'Không tải được ảnh kỷ niệm 🎄';
        nvText.hidden = false;
      };
      if (note.i && SHARE.isValidImageSrc(note.i)) {
        nvImg.src = resolveImgSrc(note.i);
      } else {
        nvImg.removeAttribute('src');
      }

      if (scene.markRead(orn)) {
        updateProgressAndStar(true);
      }
    }

    function openNoteView(orn) {
      if (!nvModal || !orn || !orn.note) return;
      activeNoteOrn = orn;
      var note = orn.note;

      if (nvRarity) {
        if (note.qh) nvRarity.textContent = '🔒 Quả bí mật';
        else if (note.i) nvRarity.textContent = '📷 Kỷ niệm đặc biệt';
        else nvRarity.textContent = '💌 Lời nhắn nhỏ';
      }

      if (note.qh && !orn.noteUnlocked) {
        if (nvLock) nvLock.hidden = false;
        if (nvContent) nvContent.hidden = true;
        if (nvLockQ) nvLockQ.textContent = note.qq || 'Nhập câu trả lời bí mật để mở món đồ này';
        if (nvLockIn) nvLockIn.value = '';
        if (nvLockErr) nvLockErr.textContent = '';
        nvModal.classList.remove('shake');
        nvModal.hidden = false;
        if (nvLockIn) nvLockIn.focus();
      } else {
        revealNoteContent(orn);
        nvModal.hidden = false;
      }
    }

    function closeNoteView() {
      if (nvModal) nvModal.hidden = true;
      if (nvImg) nvImg.removeAttribute('src');
      activeNoteOrn = null;
      if (pendingStarCelebration) {
        pendingStarCelebration = false;
        scene.triggerCelebration();
        showToast('🌟 Ngôi sao đã bừng sáng! Chạm vào ngôi sao trên đỉnh cây để mở thư nhé', 3800);
      }
    }

    function closeNoteEditor() {
      if (ntModal) ntModal.hidden = true;
    }

    if (nvLockForm) {
      nvLockForm.onsubmit = async function (e) {
        e.preventDefault();
        if (!activeNoteOrn || !activeNoteOrn.note || !activeNoteOrn.note.qh) return;
        var h = await SHARE.hashPassphrase(nvLockIn ? nvLockIn.value : '');
        if (h && h === activeNoteOrn.note.qh) {
          activeNoteOrn.noteUnlocked = true;
          revealNoteContent(activeNoteOrn);
        } else {
          if (nvLockErr) nvLockErr.textContent = 'Chưa đúng rồi, thử lại nhé ❄️';
          var box = nvModal.querySelector('.nv-box');
          if (box) {
            box.classList.remove('shake');
            void box.offsetWidth;
            box.classList.add('shake');
          }
          if (nvLockIn) nvLockIn.select();
        }
      };
    }

    if (nvLockCls) {
      nvLockCls.onclick = closeNoteView;
    }

    if (noteBtn && ntModal) {
      noteBtn.onclick = function () {
        if (!scene.hasSelection()) {
          showToast('Hãy chạm vào một món đồ trên cây để chọn trước nhé 🎁');
          return;
        }
        var cur = scene.getSelectedNote() || {};
        ntText.value = cur.t || '';
        ntImg.value = cur.i || '';
        editingPassHash = cur.qh || '';
        if (ntQq) ntQq.value = cur.qq || '';
        if (ntPass) ntPass.value = '';
        if (ntClrPass) ntClrPass.hidden = !editingPassHash;
        if (ntPassHint) {
          ntPassHint.textContent = editingPassHash
            ? 'Món đồ này đang có mật khẩu (nhập mới để đổi hoặc bấm Xóa khóa).'
            : 'Để trống nếu muốn mở tự do.';
        }
        ntErr.hidden = true;
        resetPhotoUi();
        updateNotePreview();
        ntModal.hidden = false;
        ntText.focus();
      };

      if (ntClrPass) {
        ntClrPass.onclick = function () {
          editingPassHash = '';
          if (ntQq) ntQq.value = '';
          if (ntPass) ntPass.value = '';
          ntClrPass.hidden = true;
          if (ntPassHint) ntPassHint.textContent = 'Đã gỡ khóa bí mật — bấm Lưu để áp dụng.';
        };
      }

      if (ntFile) {
        ntFile.onchange = function () {
          handlePickedPhoto(ntFile.files && ntFile.files[0]);
        };
      }
      ntImg.addEventListener('input', function () {
        if (pendingPhoto && ntImg.value.trim() !== 'assets/img/' + pendingPhoto.name) {
          resetPhotoUi();
        }
        updateNotePreview();
      });

      $('nt-cls').onclick = closeNoteEditor;
      $('nt-del').onclick = function () {
        scene.setSelectedNote(null);
        closeNoteEditor();
        showToast('Đã gỡ lời nhắn khỏi món đồ');
      };
      $('nt-save').onclick = async function () {
        var imgVal = ntImg.value.trim();
        if (imgVal && !SHARE.isValidImageSrc(imgVal)) {
          ntErr.textContent = 'Link ảnh chưa hợp lệ. Dùng link https://... kết thúc bằng .jpg/.png/.webp hoặc đường dẫn như assets/img/anh1.jpg nhé.';
          ntErr.hidden = false;
          return;
        }
        var cur = scene.getSelectedNote();
        var hadImg = !!(cur && cur.i);
        if (imgVal && !hadImg && scene.getPhotoNoteCount() >= CFG.LIMITS.MAX_PHOTO_NOTES) {
          ntErr.textContent = 'Mỗi cây chỉ gắn tối đa ' + CFG.LIMITS.MAX_PHOTO_NOTES + ' ghi chú có ảnh thôi nhé.';
          ntErr.hidden = false;
          return;
        }

        var nextHash = editingPassHash;
        var rawPass = ntPass ? ntPass.value : '';
        if (rawPass.trim()) {
          nextHash = await SHARE.hashPassphrase(rawPass);
        }
        var qqVal = ntQq ? ntQq.value.trim() : '';

        var note = SHARE.sanitizeNote({
          t: ntText.value,
          i: imgVal,
          qq: nextHash ? qqVal : '',
          qh: nextHash
        });
        scene.setSelectedNote(note);
        closeNoteEditor();
        showToast(note ? 'Đã lưu lời nhắn lên món đồ ✨' : 'Đã gỡ lời nhắn khỏi món đồ');
      };
      ntModal.addEventListener('click', function (e) {
        if (e.target === ntModal) closeNoteEditor();
      });
    }

    if (nvModal) {
      $('nv-cls').onclick = closeNoteView;
      nvModal.addEventListener('click', function (e) {
        if (e.target === nvModal) closeNoteView();
      });
    }

    function updateTitle() {
      var d = letter.getData();
      titleH1.textContent = 'Một cây thông nhỏ, gửi riêng ' + d.to;
      if (mode === 'viewer' || mode === 'preview') {
        if (scene.isWaitingForLight()) {
          titleSub.textContent = 'chạm vào cây thông để thắp sáng đêm Giáng sinh';
        } else {
          var st = scene.getStarState();
          if (st === 'locked') {
            titleSub.textContent = 'chạm các món đồ phát sáng để đọc lời nhắn · mở khóa ngôi sao';
          } else {
            titleSub.textContent = 'ngôi sao đã sáng · chạm vào ngôi sao trên đỉnh cây để mở thư 🌟';
          }
        }
      } else {
        titleSub.textContent = 'chạm để chọn đồ · kéo vào điểm sáng · chạm ngôi sao để viết thư';
      }
    }

    function updateSceneControls(count, hasSelection) {
      var isEmpty = count === 0;
      var atMax = count >= CFG.LIMITS.MAX_ORNAMENTS;
      countBadgeEl.textContent = count + '/' + CFG.LIMITS.MAX_ORNAMENTS;
      emptyHint.hidden = !(mode === 'creator' && isEmpty);

      addBtns.forEach(function (btn) {
        if (btn) btn.disabled = atMax;
      });
      delBtn.disabled = !hasSelection;
      if (noteBtn) noteBtn.disabled = !hasSelection;
      clrBtn.disabled = isEmpty;
      rstBtn.disabled = isEmpty;
      shrBtn.disabled = isEmpty;
    }

    function setActiveTab(tab) {
      tabButtons.forEach(function (b) {
        var on = b.dataset.tab === tab;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      tabPanels.forEach(function (p) {
        p.hidden = p.dataset.panel !== tab;
      });
      if (scene && scene.relayout) {
        scene.relayout();
      }
    }

    tabButtons.forEach(function (b) {
      b.onclick = function () {
        setActiveTab(b.dataset.tab);
      };
    });

    function renderTreeAndLightPickers() {
      if (treeStyleListEl) {
        treeStyleListEl.textContent = '';
        CFG.TREES.forEach(function (tr) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mchip';
          btn.dataset.tr = tr.id;
          btn.setAttribute('aria-label', tr.name);
          var ico = document.createElement('span');
          ico.textContent = tr.icon;
          var lbl = document.createElement('span');
          lbl.textContent = tr.name;
          btn.appendChild(ico);
          btn.appendChild(lbl);
          btn.onclick = function () {
            curTree = tr.id;
            scene.setStyle({ tree: curTree });
            markPickers();
            saveDraft();
          };
          treeStyleListEl.appendChild(btn);
        });
      }

      if (lightStyleListEl) {
        lightStyleListEl.textContent = '';
        CFG.LIGHTS.forEach(function (lt) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mchip';
          btn.dataset.lt = lt.id;
          btn.setAttribute('aria-label', lt.name);
          var ico = document.createElement('span');
          ico.textContent = lt.icon;
          var lbl = document.createElement('span');
          lbl.textContent = lt.name;
          btn.appendChild(ico);
          btn.appendChild(lbl);
          btn.onclick = function () {
            curLight = lt.id;
            scene.setStyle({ light: curLight });
            markPickers();
            saveDraft();
          };
          lightStyleListEl.appendChild(btn);
        });
      }
    }

    function renderOrnamentPicker() {
      typeListEl.textContent = '';
      CFG.ORNAMENTS.forEach(function (o) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip';
        btn.title = o.name;
        btn.setAttribute('aria-label', o.name);
        btn.dataset.k = o.id;

        var iconWrap = document.createElement('span');
        iconWrap.className = 'chip-ico';
        iconWrap.appendChild(TREE.createIconCanvas(o.id, curColor));

        var label = document.createElement('span');
        label.className = 'chip-lbl';
        label.textContent = o.name;

        btn.appendChild(iconWrap);
        btn.appendChild(label);
        btn.onclick = function () {
          curType = o.id;
          markPickers();
        };
        typeListEl.appendChild(btn);
      });
    }

    function renderColorPicker() {
      colorListEl.textContent = '';
      CFG.PAL.forEach(function (p, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'sw';
        b.title = CFG.PAL_NAMES[i];
        b.setAttribute('aria-label', CFG.PAL_NAMES[i]);
        b.style.background = 'linear-gradient(135deg,' + p[0] + ',' + p[1] + ')';
        b.onclick = function () {
          curColor = i;
          renderOrnamentPicker();
          markPickers();
        };
        colorListEl.appendChild(b);
      });
    }

    function renderMusicPicker() {
      musicListEl.textContent = '';
      CFG.TRACKS.forEach(function (tr) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mchip';
        btn.dataset.m = tr.id;
        btn.setAttribute('aria-label', tr.name);

        var ico = document.createElement('span');
        ico.textContent = tr.icon;
        var lbl = document.createElement('span');
        lbl.textContent = tr.name;

        btn.appendChild(ico);
        btn.appendChild(lbl);
        btn.onclick = function () {
          curTrack = tr.id;
          if (curTrack === 'custom' && curMusicUrl) {
            music.setCustomUrl(curMusicUrl, false);
          }
          music.setTrack(curTrack, curTrack !== 'custom' || !!music.getCustomUrl());
          markPickers();
          if (mode === 'creator') {
            saveDraft();
          }
        };
        musicListEl.appendChild(btn);
      });
    }

    function applyCustomMusicUrl() {
      if (!musicUrlInput) return;
      var val = musicUrlInput.value.trim();
      if (!val) {
        curMusicUrl = '';
        music.setCustomUrl('', false);
        showToast('Hãy dán link nhạc trực tiếp (https://...) nhé 🎵');
        return;
      }
      if (!SHARE.isValidExternalAudioUrl(val)) {
        showToast('Link cần bắt đầu bằng https:// hoặc http:// và tối đa 500 ký tự.');
        return;
      }
      if (localAudioBlobUrl) {
        URL.revokeObjectURL(localAudioBlobUrl);
        localAudioBlobUrl = null;
      }
      curTrack = 'custom';
      curMusicUrl = val;
      music.setTrack('custom', false);
      music.setCustomUrl(curMusicUrl, true);
      markPickers();
      saveDraft();
      showToast('Đang thử phát nhạc từ link của bạn 🎵');
    }

    if (musicApplyBtn) musicApplyBtn.onclick = applyCustomMusicUrl;
    if (musicUrlInput) {
      musicUrlInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          applyCustomMusicUrl();
        }
      });
    }
    if (musicFileInput) {
      musicFileInput.addEventListener('change', function () {
        var file = musicFileInput.files && musicFileInput.files[0];
        if (!file) return;
        if (localAudioBlobUrl) URL.revokeObjectURL(localAudioBlobUrl);
        localAudioBlobUrl = URL.createObjectURL(file);
        curTrack = 'custom';
        curMusicUrl = '';
        if (musicUrlInput) musicUrlInput.value = '';
        music.setTrack('custom', false);
        music.setCustomUrl(localAudioBlobUrl, true);
        markPickers();
        showToast('Đang nghe thử file từ máy (lưu ý: cần link online để chia sẻ) 🎧', 3400);
      });
    }

    if (sgToggle) {
      sgToggle.onchange = function () {
        curStarGuard = sgToggle.checked ? 1 : 0;
        updateProgressAndStar(false);
        saveDraft();
      };
    }

    function markPickers() {
      if (treeStyleListEl) {
        Array.prototype.forEach.call(treeStyleListEl.children, function (b) {
          b.classList.toggle('on', b.dataset.tr === curTree);
        });
      }
      if (lightStyleListEl) {
        Array.prototype.forEach.call(lightStyleListEl.children, function (b) {
          b.classList.toggle('on', b.dataset.lt === curLight);
        });
      }
      if (sgToggle) sgToggle.checked = curStarGuard === 1;
      Array.prototype.forEach.call(typeListEl.children, function (b) {
        b.classList.toggle('on', b.dataset.k === curType);
      });
      Array.prototype.forEach.call(colorListEl.children, function (b, i) {
        b.classList.toggle('on', i === curColor);
      });
      colorNameEl.textContent = CFG.PAL_NAMES[curColor] || '';
      Array.prototype.forEach.call(musicListEl.children, function (b) {
        b.classList.toggle('on', b.dataset.m === curTrack);
      });
      if (customMusicBox) {
        customMusicBox.hidden = curTrack !== 'custom';
      }
    }

    /* Enable horizontal mouse-wheel scrolling on horizontal picker strips. */
    Array.prototype.forEach.call(
      document.querySelectorAll('.tabs, .chips-scroll, .sw-wrap, .decor-row'),
      function (el) {
        el.addEventListener('wheel', function (e) {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) {
            el.scrollLeft += e.deltaY;
            e.preventDefault();
          }
        }, { passive: false });
      }
    );

    function buildPayload(forShare) {
      var l = letter.getData();
      var trackToSave = curTrack;
      var urlToSave = curMusicUrl;
      if (forShare && trackToSave === 'custom' && !SHARE.isValidExternalAudioUrl(urlToSave)) {
        trackToSave = 'none';
        urlToSave = '';
      }
      var p = {
        v: 3,
        to: l.to,
        from: l.from,
        msg: l.msg,
        m: trackToSave,
        tr: curTree,
        lt: curLight,
        sg: curStarGuard,
        o: scene.exportOrnaments()
      };
      if (trackToSave === 'custom' && urlToSave) {
        p.mu = urlToSave;
      }
      if (l.qh) {
        p.qh = l.qh;
        if (l.qq) p.qq = l.qq;
      }
      return p;
    }

    function saveDraft() {
      if (mode !== 'creator') return;
      try {
        localStorage.setItem(CFG.STORAGE_KEY, JSON.stringify(buildPayload(false)));
      } catch (_) { }
    }

    function loadDraftFromStorage() {
      try {
        var raw = localStorage.getItem(CFG.STORAGE_KEY);
        if (raw) {
          return SHARE.validatePayload(JSON.parse(raw), true);
        }
      } catch (_) { }
      return null;
    }

    function setMode(nextMode) {
      mode = nextMode;
      var isViewerLike = mode === 'viewer' || mode === 'preview';
      var isErr = mode === 'error';

      document.body.classList.toggle('view', isViewerLike);
      document.body.classList.toggle('err-state', isErr);

      dock.hidden = isViewerLike || isErr;
      exv.hidden = mode !== 'preview';
      titleBox.hidden = isErr;
      errModal.hidden = !isErr;
      scene.setSuppressed(isErr);
      scene.setView(isViewerLike);
      letter.setView(isViewerLike);

      updateSceneControls(scene.getCount(), scene.hasSelection());
      updateProgressAndStar(false);
    }

    function handleAddOrnament() {
      var res = scene.addOrnament(curType, curColor);
      if (!res.ok) {
        if (res.reason === 'max') {
          showToast('Cây đã đạt tối đa ' + CFG.LIMITS.MAX_ORNAMENTS + ' món đồ trang trí 🎄');
        } else if (res.reason === 'base_full') {
          showToast('Gốc cây chỉ đặt được tối đa ' + CFG.BASE_SLOTS.length + ' hộp quà 🎁');
        } else if (res.reason === 'canopy_full') {
          showToast('Các vị trí trên tán cây đã kín rồi ✨');
        }
      }
    }

    addBtns.forEach(function (btn) {
      if (btn) btn.onclick = handleAddOrnament;
    });

    delBtn.onclick = function () {
      if (!scene.removeSelected()) {
        showToast('Hãy chạm vào một món đồ trên cây để chọn trước khi xóa');
      }
    };

    clrBtn.onclick = function () {
      scene.clearAll();
      showToast('Đã dọn trống cây thông — bạn có thể tự trang trí lại từ đầu 🎄');
    };

    rstBtn.onclick = function () {
      scene.rearrange();
    };
    shwBtn.onclick = function () {
      scene.snowShower();
    };
    writeBtn.onclick = function () {
      letter.openEditorDirect();
    };

    prvBtn.onclick = function () {
      letter.close();
      closeNoteView();
      closeNoteEditor();
      starOpened = false;
      pendingStarCelebration = false;
      lastReadCount = 0;
      scene.resetReadProgress();
      scene.loadOrnaments(scene.exportOrnaments(), true);
      setMode('preview');
    };

    exv.onclick = function () {
      starOpened = false;
      pendingStarCelebration = false;
      scene.loadOrnaments(scene.exportOrnaments(), false);
      setMode('creator');
    };

    shrBtn.onclick = async function () {
      if (scene.getCount() === 0) {
        showToast('Hãy treo ít nhất 1 món đồ lên cây trước khi chia sẻ nhé 🎄');
        return;
      }
      if (curTrack === 'custom' && !SHARE.isValidExternalAudioUrl(curMusicUrl)) {
        showToast('Nhạc từ file máy không gửi kèm link được — link sẽ bỏ qua nhạc hoặc hãy dán URL trực tiếp.', 3600);
      }
      shHint.textContent = '';
      cpBtn.textContent = 'Sao chép liên kết';
      try {
        var url = await SHARE.buildShareUrl(buildPayload(true));
        shUrl.value = url;
        shWarn.hidden = url.length <= 2000;
        if (shPhotoWarn) {
          var repoImgs = [];
          scene.exportOrnaments().forEach(function (r) {
            var n = r[4];
            if (n && n.i && !/^https?:\/\//i.test(n.i) && repoImgs.indexOf(n.i) === -1) repoImgs.push(n.i);
          });
          if (repoImgs.length) {
            shPhotoWarn.textContent = 'Cây thông có ' + repoImgs.length + ' ảnh lấy từ thư mục trang của bạn (' + repoImgs.join(', ') +
              '). Hãy chắc chắn các file này đã được tải lên GitHub, nếu chưa người nhận sẽ không thấy ảnh.';
            shPhotoWarn.hidden = false;
          } else {
            shPhotoWarn.hidden = true;
          }
        }
        shNativeBtn.hidden = typeof navigator.share !== 'function';
        if (global.BQ_QR && shQrCanvas && shQrWrap && shQrErr) {
          var qrOk = global.BQ_QR.renderToCanvas(shQrCanvas, url, { size: 220, fg: '#131b35', bg: '#ffffff' });
          shQrWrap.hidden = !qrOk;
          shQrErr.hidden = qrOk;
        }
        shModal.hidden = false;
      } catch (_) {
        showToast('Không thể tạo liên kết chia sẻ. Vui lòng thử lại.');
      }
    };

    if (shQrDlBtn && shQrCanvas) {
      shQrDlBtn.onclick = function () {
        savePng(shQrCanvas, 'ma-qr-cay-thong.png');
      };
    }

    cpBtn.onclick = async function () {
      var val = shUrl.value;
      shUrl.focus();
      shUrl.select();
      var copied = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(val);
          copied = true;
        } catch (_) { }
      }
      if (!copied && typeof document.execCommand === 'function') {
        try {
          copied = document.execCommand('copy');
        } catch (_) { }
      }
      if (copied) {
        cpBtn.textContent = 'Đã sao chép ✓';
        shHint.textContent = 'Liên kết đã sẵn sàng để gửi cho người nhận.';
        setTimeout(function () {
          cpBtn.textContent = 'Sao chép liên kết';
        }, 2000);
      } else {
        shHint.textContent = 'Không thể tự động sao chép — bạn hãy nhấn giữ hoặc bấm Ctrl+C / Cmd+C để sao chép liên kết ở trên nhé.';
      }
    };

    shNativeBtn.onclick = async function () {
      if (typeof navigator.share !== 'function') return;
      try {
        var l = letter.getData();
        await navigator.share({
          title: 'Một cây thông nhỏ, gửi riêng ' + l.to,
          text: 'Mình gửi bạn một cây thông Giáng sinh kèm lời nhắn và bản nhạc riêng 🎄',
          url: shUrl.value
        });
      } catch (e) {
        if (e && e.name === 'AbortError') return;
        shHint.textContent = 'Không thể mở hộp thoại chia sẻ — hãy dùng nút Sao chép liên kết ở trên.';
      }
    };

    shCloseBtn.onclick = function () {
      shModal.hidden = true;
    };
    shModal.addEventListener('click', function (e) {
      if (e.target === shModal) shModal.hidden = true;
    });

    errNewBtn.onclick = function () {
      if (global.location.hash) {
        global.location.hash = '';
      } else {
        applyRoute();
      }
    };

    async function applyRoute() {
      var seq = ++routeSeq;
      shModal.hidden = true;
      closeNoteView();
      closeNoteEditor();
      letter.close();
      starOpened = false;
      pendingStarCelebration = false;
      lastReadCount = 0;

      var parsedHash = SHARE.parseHash(global.location.hash);
      if (parsedHash.hasData) {
        try {
          var payload = await SHARE.decode(parsedHash.raw);
          if (seq !== routeSeq) return;

          letter.setData(payload);
          curTree = payload.tr || 'pine';
          curLight = payload.lt || 'warm';
          curStarGuard = payload.sg === 0 ? 0 : 1;
          scene.setStyle({ tree: curTree, light: curLight });

          curTrack = payload.m;
          curMusicUrl = payload.mu || '';
          music.stop();
          music.setMuted(false);
          music.setCustomUrl(curMusicUrl, false);
          music.setTrack(curTrack, false);

          scene.loadOrnaments(payload.o, true);
          setMode('viewer');
          if (music.hasPlayableTrack()) {
            music.armFirstTapAutoplay();
          }
        } catch (_) {
          if (seq !== routeSeq) return;
          music.stop();
          errMsg.textContent = 'Liên kết cây thông này bị hỏng, thiếu ký tự hoặc thuộc phiên bản cũ không còn hỗ trợ. Bạn hãy kiểm tra lại toàn bộ đường dẫn hoặc tự trang trí một cây thông mới nhé.';
          setMode('error');
        }
        return;
      }

      /* Creator mode: load saved localStorage draft without ever letting a shared link overwrite it. */
      var draft = loadDraftFromStorage();
      if (draft) {
        letter.setData(draft);
        curTree = draft.tr || 'pine';
        curLight = draft.lt || 'warm';
        curStarGuard = draft.sg === 0 ? 0 : 1;
        scene.setStyle({ tree: curTree, light: curLight });

        curTrack = draft.m || 'none';
        curMusicUrl = draft.mu || '';
        if (musicUrlInput) musicUrlInput.value = curMusicUrl;
        music.setCustomUrl(curMusicUrl, false);
        music.setTrack(curTrack, false);
        if (Array.isArray(draft.o)) {
          scene.loadOrnaments(draft.o, false);
        } else {
          scene.loadDefaults(false);
        }
      } else {
        letter.setData(CFG.DEFAULT_LETTER);
        curTree = 'pine';
        curLight = 'warm';
        curStarGuard = 1;
        scene.setStyle({ tree: curTree, light: curLight });
        curTrack = 'none';
        curMusicUrl = '';
        if (musicUrlInput) musicUrlInput.value = '';
        music.setCustomUrl('', false);
        music.setTrack('none', false);
        scene.loadDefaults(false);
      }
      markPickers();
      setMode('creator');
    }

    initTheme();
    updateSnowButton();
    renderTreeAndLightPickers();
    renderColorPicker();
    renderOrnamentPicker();
    renderMusicPicker();
    markPickers();
    setActiveTab('tree');

    global.addEventListener('hashchange', applyRoute);
    applyRoute();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
