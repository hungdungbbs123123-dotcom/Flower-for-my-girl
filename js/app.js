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
    var mbtn = $('mbtn');
    var tbtn = $('tbtn');
    var emptyHint = $('empty-hint');
    var toastEl = $('toast');

    var typeListEl = $('types');
    var colorListEl = $('sw');
    var colorNameEl = $('color-name');
    var musicListEl = $('tracks');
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
    var shUrl = $('sh-url');
    var shWarn = $('sh-warn');
    var shHint = $('sh-hint');
    var cpBtn = $('cp');
    var shNativeBtn = $('sh-native');
    var shCloseBtn = $('shc');

    var errModal = $('err');
    var errMsg = $('err-msg');
    var errNewBtn = $('err-new');

    var tabButtons = Array.prototype.slice.call(document.querySelectorAll('.tab-btn'));
    var tabPanels = Array.prototype.slice.call(document.querySelectorAll('.tab-panel'));

    function showToast(msg) {
      toastEl.textContent = msg;
      toastEl.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.hidden = true;
      }, 2400);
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
      } catch (_) {}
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
      } catch (_) {}
      updateThemeButton();
    };

    var scene = global.BQ_SCENE.create($('c'), {
      onIntroDone: function () {
        if (mode !== 'error') {
          lbtn.classList.add('show');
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
      }
    });

    function updateMuteButton(st) {
      var hasTrack = st.trackId !== 'none';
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
      if (music.getTrackId() === 'none') {
        if (mode === 'creator') {
          setActiveTab('music');
          showToast('Hãy chọn một bản nhạc bên dưới nhé 🎵');
        } else {
          showToast('Bó hoa này không kèm nhạc nền');
        }
        return;
      }
      music.toggleMute();
    };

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
          music.setTrack(curTrack, true);
          markPickers();
          if (mode === 'creator') {
            saveDraft();
          }
        };
        musicListEl.appendChild(btn);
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
      Array.prototype.forEach.call(musicListEl.children, function (b) {
        b.classList.toggle('on', b.dataset.m === curTrack);
      });
    }

    function buildPayload() {
      var l = letter.getData();
      return {
        v: 2,
        to: l.to,
        from: l.from,
        msg: l.msg,
        m: curTrack,
        f: scene.exportFlowers()
      };
    }

    function saveDraft() {
      if (mode !== 'creator') return;
      try {
        localStorage.setItem(CFG.STORAGE_KEY, JSON.stringify(buildPayload()));
      } catch (_) {}
    }

    function loadDraftFromStorage() {
      try {
        var raw = localStorage.getItem(CFG.STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          var valid = SHARE.validatePayload(parsed, true);
          return valid;
        }
      } catch (_) {}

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
      } catch (_) {}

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
      shHint.textContent = '';
      cpBtn.textContent = 'Sao chép liên kết';
      try {
        var url = await SHARE.buildShareUrl(buildPayload());
        shUrl.value = url;
        shWarn.hidden = url.length <= 2000;
        shNativeBtn.hidden = typeof navigator.share !== 'function';
        shModal.hidden = false;
      } catch (_) {
        showToast('Không thể tạo liên kết chia sẻ. Vui lòng thử lại.');
      }
    };

    cpBtn.onclick = async function () {
      var val = shUrl.value;
      shUrl.focus();
      shUrl.select();
      var copied = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(val);
          copied = true;
        } catch (_) {}
      }
      if (!copied && typeof document.execCommand === 'function') {
        try {
          copied = document.execCommand('copy');
        } catch (_) {}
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
      letter.close();

      var parsedHash = SHARE.parseHash(global.location.hash);
      if (parsedHash.hasData) {
        try {
          var payload = await SHARE.decode(parsedHash.raw);
          if (seq !== routeSeq) return;

          letter.setData(payload);
          curTrack = payload.m;
          music.stop();
          music.setMuted(false);
          music.setTrack(curTrack, false);
          scene.loadFlowers(payload.f, false);
          setMode('viewer');
          if (curTrack !== 'none') {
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
        curTrack = draft.m || 'none';
        music.setTrack(curTrack, false);
        if (Array.isArray(draft.f)) {
          scene.loadFlowers(draft.f, false);
        } else {
          scene.loadDefaults();
        }
      } else {
        letter.setData(CFG.DEFAULT_LETTER);
        curTrack = 'none';
        music.setTrack('none', false);
        scene.loadDefaults();
      }
      markPickers();
      setMode('creator');
    }

    initTheme();
    renderColorPicker();
    renderFlowerPicker();
    renderMusicPicker();
    markPickers();
    setActiveTab('flowers');

    global.addEventListener('hashchange', applyRoute);
    applyRoute();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
