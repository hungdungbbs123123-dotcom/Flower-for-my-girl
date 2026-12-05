/* Application state, tabbed toolbar, creator/viewer/error modes, draft persistence, and startup. */
(function (global) {
  'use strict';

  var CFG = global.BQ_CONFIG;
  var FLW = global.BQ_FLOWERS;
  var SHARE = global.BQ_SHARE;

  function $(id) {
    return document.getElementById(id);
  }

  function init() {
    var curType = 'rose';
    var curColor = 0;
    var curTrack = 'none';
    var curWrap = 'kraft';
    var curRibbon = 'rose';
    var curAccent = 'eucalyptus';
    var curMusicUrl = '';
    var localAudioBlobUrl = null;
    var activeTab = 'flowers';
    var mode = 'creator'; /* 'creator' | 'preview' | 'viewer' | 'error' */
    var routeSeq = 0;
    var toastTimer = null;

    var titleH1 = $('title-h1');
    var titleSub = $('title-sub');
    var titleBox = $('title-box');
    var lbtn = $('lbtn');
    var exv = $('exv');
    var dock = $('dock');
    var sbtn = $('sbtn');
    var mbtn = $('mbtn');
    var tbtn = $('tbtn');
    var emptyHint = $('empty-hint');
    var toastEl = $('toast');

    var typeListEl = $('types');
    var colorListEl = $('sw');
    var colorNameEl = $('color-name');
    var wrapListEl = $('wraps');
    var ribbonListEl = $('ribbons');
    var accentListEl = $('accents');
    var musicListEl = $('tracks');
    var customMusicBox = $('custom-music-box');
    var musicUrlInput = $('music-url');
    var musicApplyBtn = $('music-apply');
    var musicFileInput = $('music-file');
    var countBadgeEl = $('flower-count');

    var addBtns = [document.getElementById('add-flw'), document.getElementById('add-clr'), document.getElementById('add-act')];
    var delBtn = $('del-flw');
    var clrBtn = $('clr-flw');
    var rstBtn = $('rst');
    var scatBtn = $('scat');
    var shwBtn = $('shw');
    var writeBtn = $('wrt');
    var prvBtn = $('prv');
    var shrBtn = $('shr');

    var shModal = $('sh');
    var noteBtn = $('note-flw');
    var ntModal = $('nt');
    var ntText = $('nt-text');
    var ntImg = $('nt-img');
    var ntFile = $('nt-file');
    var ntPreview = $('nt-preview');
    var ntPhotoMsg = $('nt-photo-msg');
    var shPhotoWarn = $('sh-photo-warn');
    var ntErr = $('nt-err');
    var nvModal = $('nv');
    var nvImg = $('nv-img');
    var nvText = $('nv-text');
    var shUrl = $('sh-url');
    var shWarn = $('sh-warn');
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
      }, durationMs || 2400);
    }

    function updateThemeButton() {
      var explicit = document.documentElement.getAttribute('data-theme');
      var isDark = explicit
        ? explicit === 'dark'
        : global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
      tbtn.textContent = isDark ? '☀️' : '🌙';
      tbtn.title = isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
      tbtn.setAttribute('aria-label', tbtn.title);
    }

    function initTheme() {
      try {
        var saved = localStorage.getItem('bq_theme');
        if (saved === 'light' || saved === 'dark') {
          document.documentElement.setAttribute('data-theme', saved);
        }
      } catch (_) { }
      updateThemeButton();
      if (global.matchMedia) {
        var mq = global.matchMedia('(prefers-color-scheme: dark)');
        if (mq.addEventListener) mq.addEventListener('change', updateThemeButton);
      }
    }

    tbtn.onclick = function () {
      var explicit = document.documentElement.getAttribute('data-theme');
      var isDark = explicit
        ? explicit === 'dark'
        : global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
      var next = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('bq_theme', next);
      } catch (_) { }
      updateThemeButton();
    };

    var scene = global.BQ_SCENE.create($('c'), {
      onIntroDone: function () {
        if (mode !== 'error') {
          lbtn.classList.add('show');
        }
      },
      onFlowerTap: function (fl) {
        if (mode !== 'viewer' && mode !== 'preview') return;
        if (fl.note) {
          openNoteView(fl.note);
          return;
        }
        var info = CFG.TYPE_MAP[fl.type];
        if (info && info.meaning) {
          var prefix = info.emoji ? info.emoji + ' ' : '🌸 ';
          showToast(prefix + info.name + ': ' + info.meaning, 3600);
        }
      },
      onChange: function (info) {
        updateSceneControls(info.count, info.hasSelection);
        if (info.persist && mode === 'creator') {
          saveDraft();
        }
      }
    });

    var letter = global.BQ_LETTER.create({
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

    var music = global.BQ_MUSIC.create({
      onStateChange: function (st) {
        updateMuteButton(st);
      },
      onError: function (msg) {
        showToast(msg, 3800);
      }
    });

    function updateMuteButton(st) {
      var hasTrack = st.trackId !== 'none' && (st.trackId !== 'custom' || !!music.getCustomUrl());
      if (!hasTrack) {
        mbtn.textContent = '🔇 Không nhạc';
        mbtn.setAttribute('aria-label', 'Bó hoa chưa chọn nhạc');
        mbtn.classList.add('muted');
      } else if (st.muted) {
        mbtn.textContent = '🔇 Đã tắt nhạc';
        mbtn.setAttribute('aria-label', 'Bật lại nhạc');
        mbtn.classList.add('muted');
      } else {
        mbtn.textContent = st.playing ? '🔊 Đang phát' : '🔈 Bật nhạc';
        mbtn.setAttribute('aria-label', 'Tắt nhạc');
        mbtn.classList.remove('muted');
      }
    }

    mbtn.onclick = function () {
      if (!music.hasPlayableTrack()) {
        if (mode === 'creator') {
          setActiveTab('music');
          showToast('Hãy chọn bản nhạc hoặc dán link nhạc bên dưới nhé 🎵');
        } else {
          showToast('Bó hoa này không kèm nhạc nền');
        }
        return;
      }
      music.toggleMute();
    };

    if (sbtn) {
      sbtn.onclick = function () {
        var srcCanvas = $('c');
        var outCanvas = document.createElement('canvas');
        outCanvas.width = srcCanvas.width;
        outCanvas.height = srcCanvas.height;
        var octx = outCanvas.getContext('2d');
        var cs = getComputedStyle(document.documentElement);
        var bg1 = cs.getPropertyValue('--bg1').trim() || '#fff5f7';
        var bg2 = cs.getPropertyValue('--bg2').trim() || '#ffdbe6';
        var bg3 = cs.getPropertyValue('--bg3').trim() || '#f5b9cf';
        var ink = cs.getPropertyValue('--ink').trim() || '#6a2a42';

        var g = octx.createLinearGradient(0, 0, outCanvas.width * 0.2, outCanvas.height);
        g.addColorStop(0, bg1);
        g.addColorStop(0.55, bg2);
        g.addColorStop(1, bg3);
        octx.fillStyle = g;
        octx.fillRect(0, 0, outCanvas.width, outCanvas.height);
        octx.drawImage(srcCanvas, 0, 0);

        var dpr = Math.min(global.devicePixelRatio || 1, 2);
        var d = letter.getData();
        var fontSize = Math.round(Math.max(22, Math.min(38, srcCanvas.width / dpr * 0.06)) * dpr);
        octx.save();
        octx.fillStyle = ink;
        octx.textAlign = 'center';
        octx.font = '600 ' + fontSize + 'px "Dancing Script", Georgia, serif';
        octx.fillText('Một bó hoa nhỏ, gửi riêng ' + d.to, outCanvas.width / 2, fontSize * 1.45);
        octx.restore();

        var fname = 'bo-hoa-gui-' + (d.to || 'ban').toLowerCase().replace(/[^a-z0-9]+/gi, '-') + '.png';
        savePng(outCanvas, fname).then(function (ok) {
          showToast(ok ? 'Đã lưu ảnh bó hoa 📸' : 'Không lưu được ảnh, thử lại nhé.');
        });
      };
    }


    /* Save a canvas as PNG: share sheet on phones (iOS blocks plain downloads), download elsewhere. */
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
            if (isIOS) { global.open(url, '_blank'); }
            setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
            done();
          };
          try {
            var file = new File([blob], filename, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] }) && global.matchMedia('(pointer: coarse)').matches) {
              navigator.share({ files: [file] }).then(done).catch(function (e) {
                if (e && e.name === 'AbortError') { done(); } else { fallback(); }
              });
              return;
            }
          } catch (_) { }
          fallback();
        }, 'image/png');
      });
    }



    /* Save any Blob: share sheet on phones, normal download elsewhere. */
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
          if (isIOS) { global.open(url, '_blank'); }
          setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
          done();
        };
        try {
          var file = new File([blob], filename, { type: mime });
          if (navigator.canShare && navigator.canShare({ files: [file] }) && global.matchMedia('(pointer: coarse)').matches) {
            navigator.share({ files: [file] }).then(done).catch(function (e) {
              if (e && e.name === 'AbortError') { done(); } else { fallback(); }
            });
            return;
          }
        } catch (_) { }
        fallback();
      });
    }

    /* Photos picked from the device: shrunk to JPEG, named assets/img/<name>.jpg, previewed locally this session. */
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
        var name = 'hoa-' + Date.now().toString(36) + '.jpg';
        var path = 'assets/img/' + name;
        sessionImages[path] = URL.createObjectURL(blob);
        pendingPhoto = { blob: blob, name: name };
        ntImg.value = path;
        updateNotePreview();
        ntPhotoMsg.textContent = 'Đã thu nhỏ ảnh còn khoảng ' + Math.max(1, Math.round(blob.size / 1024)) +
          ' KB. Bấm nút bên dưới để lưu file "' + name + '" về máy, rồi tải nó vào thư mục assets/img/ trên GitHub — nếu không người nhận sẽ không thấy ảnh.';
        if (savePhotoBtn) savePhotoBtn.hidden = false;
      } catch (_) {
        ntPhotoMsg.textContent = 'Không đọc được ảnh này. Hãy thử ảnh .jpg hoặc .png khác nhé.';
      }
    }

    /* ---- Flower notes: popup for viewers, editor for the creator ---- */
    function openNoteView(note) {
      if (!nvModal) return;
      nvText.textContent = note.t || '';
      nvText.hidden = !note.t;
      nvImg.hidden = true;
      nvImg.onload = function () {
        nvImg.hidden = false;
      };
      nvImg.onerror = function () {
        nvImg.hidden = true;
        if (!note.t) nvText.textContent = 'Không tải được ảnh 🌸';
        nvText.hidden = false;
      };
      if (note.i && SHARE.isValidImageSrc(note.i)) {
        nvImg.src = resolveImgSrc(note.i);
      } else {
        nvImg.removeAttribute('src');
      }
      nvModal.hidden = false;
    }

    function closeNoteView() {
      if (nvModal) nvModal.hidden = true;
      if (nvImg) nvImg.removeAttribute('src');
    }

    function closeNoteEditor() {
      if (ntModal) ntModal.hidden = true;
    }

    if (noteBtn && ntModal) {
      noteBtn.onclick = function () {
        if (!scene.hasSelection()) {
          showToast('Hãy chạm vào một bông hoa để chọn trước nhé 🌸');
          return;
        }
        var cur = scene.getSelectedNote() || {};
        ntText.value = cur.t || '';
        ntImg.value = cur.i || '';
        ntErr.hidden = true;
        resetPhotoUi();
        updateNotePreview();
        ntModal.hidden = false;
        ntText.focus();
      };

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
        showToast('Đã gỡ ghi chú khỏi bông hoa');
      };
      $('nt-save').onclick = function () {
        var imgVal = ntImg.value.trim();
        if (imgVal && !SHARE.isValidImageSrc(imgVal)) {
          ntErr.textContent = 'Link ảnh chưa hợp lệ. Dùng link https://... kết thúc bằng .jpg/.png/.webp hoặc đường dẫn như assets/img/anh1.jpg nhé.';
          ntErr.hidden = false;
          return;
        }
        var note = SHARE.sanitizeNote({ t: ntText.value, i: imgVal });
        scene.setSelectedNote(note);
        closeNoteEditor();
        showToast(note ? 'Đã lưu ghi chú — bông hoa có chấm ♥ nhỏ 💗' : 'Đã gỡ ghi chú khỏi bông hoa');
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
      titleH1.textContent = 'Một bó hoa nhỏ, gửi riêng ' + d.to;
      if (mode === 'viewer' || mode === 'preview') {
        titleSub.textContent = 'chạm vào hoa · mở thư để đọc lời chúc';
      } else {
        titleSub.textContent = 'chạm để chọn hoa · kéo để sắp xếp · tùy chỉnh bên dưới';
      }
    }

    function updateSceneControls(count, hasSelection) {
      var isEmpty = count === 0;
      var atMax = count >= CFG.LIMITS.MAX_FLOWERS;
      countBadgeEl.textContent = count + '/' + CFG.LIMITS.MAX_FLOWERS;
      emptyHint.hidden = !(mode === 'creator' && isEmpty);

      addBtns.forEach(function (btn) {
        if (btn) btn.disabled = atMax;
      });
      delBtn.disabled = !hasSelection;
      if (noteBtn) noteBtn.disabled = !hasSelection;
      clrBtn.disabled = isEmpty;
      rstBtn.disabled = isEmpty;
      scatBtn.disabled = isEmpty;
      shrBtn.disabled = isEmpty;
    }

    function setActiveTab(tab) {
      activeTab = tab;
      tabButtons.forEach(function (b) {
        var on = b.dataset.tab === tab;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      tabPanels.forEach(function (p) {
        p.hidden = p.dataset.panel !== tab;
      });
    }

    tabButtons.forEach(function (b) {
      b.onclick = function () {
        setActiveTab(b.dataset.tab);
      };
    });

    function renderFlowerPicker() {
      typeListEl.textContent = '';
      CFG.TYPES.forEach(function (t) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip';
        btn.title = t.name;
        btn.setAttribute('aria-label', t.name);
        btn.dataset.k = t.id;

        var iconWrap = document.createElement('span');
        iconWrap.className = 'chip-ico';
        if (t.emoji) {
          iconWrap.textContent = t.emoji;
        } else {
          iconWrap.appendChild(FLW.createIconCanvas(t.id, curColor));
        }

        var label = document.createElement('span');
        label.className = 'chip-lbl';
        label.textContent = t.name;

        btn.appendChild(iconWrap);
        btn.appendChild(label);
        btn.onclick = function () {
          curType = t.id;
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
          renderFlowerPicker();
          markPickers();
        };
        colorListEl.appendChild(b);
      });
    }

    function renderDecorPickers() {
      if (wrapListEl) {
        wrapListEl.textContent = '';
        CFG.WRAPS.forEach(function (w) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'sw';
          b.title = w.name;
          b.setAttribute('aria-label', 'Giấy gói ' + w.name);
          b.dataset.w = w.id;
          b.style.background = 'linear-gradient(135deg,' + w.c1 + ',' + w.c2 + ')';
          var swUrl = global.BQ_FLOWERS && global.BQ_FLOWERS.wrapSwatchURL ? global.BQ_FLOWERS.wrapSwatchURL(w) : '';
          if (swUrl) {
            b.style.backgroundImage = 'url(' + swUrl + ')';
            b.style.backgroundSize = 'cover';
            b.style.backgroundPosition = 'center';
          }
          b.onclick = function () {
            curWrap = w.id;
            showToast('Giấy gói: ' + w.name, 1400);
            scene.setStyle({ wrap: curWrap });
            markPickers();
            saveDraft();
          };
          wrapListEl.appendChild(b);
        });
      }

      if (ribbonListEl) {
        ribbonListEl.textContent = '';
        CFG.RIBBONS.forEach(function (r) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'sw';
          b.title = r.name;
          b.setAttribute('aria-label', 'Nơ ' + r.name);
          b.dataset.r = r.id;
          b.style.background = 'linear-gradient(135deg,' + r.band + ',' + r.knot + ')';
          b.onclick = function () {
            curRibbon = r.id;
            scene.setStyle({ ribbon: curRibbon });
            markPickers();
            saveDraft();
          };
          ribbonListEl.appendChild(b);
        });
      }

      if (accentListEl) {
        accentListEl.textContent = '';
        CFG.ACCENTS.forEach(function (a) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mchip';
          btn.dataset.a = a.id;
          btn.setAttribute('aria-label', a.name);
          var ico = document.createElement('span');
          ico.textContent = a.icon;
          var lbl = document.createElement('span');
          lbl.textContent = a.name;
          btn.appendChild(ico);
          btn.appendChild(lbl);
          btn.onclick = function () {
            curAccent = a.id;
            scene.setStyle({ accent: curAccent });
            markPickers();
            saveDraft();
          };
          accentListEl.appendChild(btn);
        });
      }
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

    if (musicApplyBtn) {
      musicApplyBtn.onclick = applyCustomMusicUrl;
    }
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

    function markPickers() {
      Array.prototype.forEach.call(typeListEl.children, function (b) {
        b.classList.toggle('on', b.dataset.k === curType);
      });
      Array.prototype.forEach.call(colorListEl.children, function (b, i) {
        b.classList.toggle('on', i === curColor);
      });
      colorNameEl.textContent = CFG.PAL_NAMES[curColor] || '';
      if (wrapListEl) {
        Array.prototype.forEach.call(wrapListEl.children, function (b) {
          b.classList.toggle('on', b.dataset.w === curWrap);
        });
      }
      if (ribbonListEl) {
        Array.prototype.forEach.call(ribbonListEl.children, function (b) {
          b.classList.toggle('on', b.dataset.r === curRibbon);
        });
      }
      if (accentListEl) {
        Array.prototype.forEach.call(accentListEl.children, function (b) {
          b.classList.toggle('on', b.dataset.a === curAccent);
        });
      }
      Array.prototype.forEach.call(musicListEl.children, function (b) {
        b.classList.toggle('on', b.dataset.m === curTrack);
      });
      if (customMusicBox) {
        customMusicBox.hidden = curTrack !== 'custom';
      }
    }

    function buildPayload(forShare) {
      var l = letter.getData();
      var trackToSave = curTrack;
      var urlToSave = curMusicUrl;
      if (forShare && trackToSave === 'custom' && !SHARE.isValidExternalAudioUrl(urlToSave)) {
        trackToSave = 'none';
        urlToSave = '';
      }
      var p = {
        v: 2,
        to: l.to,
        from: l.from,
        msg: l.msg,
        m: trackToSave,
        w: curWrap,
        r: curRibbon,
        a: curAccent,
        f: scene.exportFlowers()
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
        localStorage.setItem(CFG.STORAGE_KEY, JSON.stringify(buildPayload()));
      } catch (_) { }
    }

    function loadDraftFromStorage() {
      try {
        var raw = localStorage.getItem(CFG.STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          var valid = SHARE.validatePayload(parsed, true);
          return valid;
        }
      } catch (_) { }

      /* Migrate legacy letter-only draft if present. */
      try {
        var legacyRaw = localStorage.getItem(CFG.LEGACY_STORAGE_KEY);
        if (legacyRaw) {
          var legacy = JSON.parse(legacyRaw);
          if (legacy && typeof legacy === 'object') {
            return {
              v: 2,
              to: typeof legacy.to === 'string' ? legacy.to : CFG.DEFAULT_LETTER.to,
              from: typeof legacy.from === 'string' ? legacy.from : CFG.DEFAULT_LETTER.from,
              msg: typeof legacy.msg === 'string' ? legacy.msg : CFG.DEFAULT_LETTER.msg,
              m: 'none',
              f: null
            };
          }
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

      if (isErr) {
        lbtn.classList.remove('show');
        lbtn.hidden = true;
      } else {
        lbtn.hidden = false;
        lbtn.classList.toggle('show', scene.isIntroDone());
      }

      updateTitle();
      updateSceneControls(scene.getCount(), scene.hasSelection());
    }

    function handleAddFlower() {
      if (scene.getCount() >= CFG.LIMITS.MAX_FLOWERS) {
        showToast('Bó hoa đã đạt tối đa ' + CFG.LIMITS.MAX_FLOWERS + ' bông 🌸');
        return;
      }
      scene.addFlower(curType, curColor);
    }

    addBtns.forEach(function (btn) {
      if (btn) btn.onclick = handleAddFlower;
    });

    delBtn.onclick = function () {
      if (!scene.removeSelected()) {
        showToast('Hãy chạm vào một bông hoa để chọn trước khi xóa');
      }
    };

    clrBtn.onclick = function () {
      scene.clearAll();
      showToast('Đã xóa hết hoa — bạn có thể tự kết bó hoa mới 🌸');
    };

    rstBtn.onclick = function () {
      scene.rearrange();
    };
    scatBtn.onclick = function () {
      scene.scatter();
    };
    shwBtn.onclick = function () {
      scene.shower();
    };
    writeBtn.onclick = function () {
      letter.openEditorDirect();
    };
    lbtn.onclick = function () {
      if (mode === 'viewer') {
        music.unlockFromUserAction();
      }
      letter.openEnvelope();
    };

    prvBtn.onclick = function () {
      letter.close();
      setMode('preview');
    };
    exv.onclick = function () {
      setMode('creator');
    };

    shrBtn.onclick = async function () {
      if (scene.getCount() === 0) {
        showToast('Hãy thêm ít nhất 1 bông hoa trước khi chia sẻ nhé 🌸');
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
          scene.exportFlowers().forEach(function (r) {
            var n = r[8];
            if (n && n.i && !/^https?:\/\//i.test(n.i) && repoImgs.indexOf(n.i) === -1) repoImgs.push(n.i);
          });
          if (repoImgs.length) {
            shPhotoWarn.textContent = 'Bó hoa có ' + repoImgs.length + ' ảnh lấy từ trang của bạn (' + repoImgs.join(', ') +
              '). Hãy chắc chắn các file này đã được tải lên GitHub, nếu chưa người nhận sẽ không thấy ảnh.';
            shPhotoWarn.hidden = false;
          } else {
            shPhotoWarn.hidden = true;
          }
        }
        shNativeBtn.hidden = typeof navigator.share !== 'function';
        if (global.BQ_QR && shQrCanvas && shQrWrap && shQrErr) {
          var qrOk = global.BQ_QR.renderToCanvas(shQrCanvas, url, { size: 220 });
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
        savePng(shQrCanvas, 'ma-qr-bo-hoa.png');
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
          title: 'Một bó hoa nhỏ, gửi riêng ' + l.to,
          text: 'Mình gửi bạn một bó hoa nhỏ kèm lời nhắn 💐',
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

      var parsedHash = SHARE.parseHash(global.location.hash);
      if (parsedHash.hasData) {
        try {
          var payload = await SHARE.decode(parsedHash.raw);
          if (seq !== routeSeq) return;

          letter.setData(payload);
          curWrap = payload.w || 'kraft';
          curRibbon = payload.r || 'rose';
          curAccent = payload.a || 'none';
          scene.setStyle({ wrap: curWrap, ribbon: curRibbon, accent: curAccent });

          curTrack = payload.m;
          curMusicUrl = payload.mu || '';
          music.stop();
          music.setMuted(false);
          music.setCustomUrl(curMusicUrl, false);
          music.setTrack(curTrack, false);
          scene.loadFlowers(payload.f, false);
          setMode('viewer');
          if (music.hasPlayableTrack()) {
            music.armFirstTapAutoplay();
          }
        } catch (_) {
          if (seq !== routeSeq) return;
          music.stop();
          errMsg.textContent = 'Liên kết bó hoa này bị hỏng, thiếu ký tự hoặc không đúng định dạng. Bạn hãy kiểm tra lại toàn bộ đường dẫn hoặc tự tạo một bó hoa mới nhé.';
          setMode('error');
        }
        return;
      }

      /* Creator mode: load saved localStorage draft without ever letting a shared link overwrite it. */
      var draft = loadDraftFromStorage();
      if (draft) {
        letter.setData(draft);
        curWrap = draft.w || 'kraft';
        curRibbon = draft.r || 'rose';
        curAccent = draft.a || 'eucalyptus';
        scene.setStyle({ wrap: curWrap, ribbon: curRibbon, accent: curAccent });

        curTrack = draft.m || 'none';
        curMusicUrl = draft.mu || '';
        if (musicUrlInput) musicUrlInput.value = curMusicUrl;
        music.setCustomUrl(curMusicUrl, false);
        music.setTrack(curTrack, false);
        if (Array.isArray(draft.f)) {
          scene.loadFlowers(draft.f, false);
        } else {
          scene.loadDefaults();
        }
      } else {
        letter.setData(CFG.DEFAULT_LETTER);
        curWrap = 'kraft';
        curRibbon = 'rose';
        curAccent = 'eucalyptus';
        scene.setStyle({ wrap: curWrap, ribbon: curRibbon, accent: curAccent });
        curTrack = 'none';
        curMusicUrl = '';
        if (musicUrlInput) musicUrlInput.value = '';
        music.setCustomUrl('', false);
        music.setTrack('none', false);
        scene.loadDefaults();
      }
      markPickers();
      setMode('creator');
    }

    initTheme();
    renderColorPicker();
    renderFlowerPicker();
    renderDecorPickers();
    renderMusicPicker();
    markPickers();
    setActiveTab('flowers');

    global.addEventListener('hashchange', applyRoute);
    applyRoute();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);