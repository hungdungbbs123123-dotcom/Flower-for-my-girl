/* Envelope animation, grapheme-safe typewriter effect, secret lock prompt, letter viewer, and direct editor. */
(function (global) {
  'use strict';

  var CFG = global.XT_CONFIG;
  var LIMITS = CFG.LIMITS;

  /* Splits text into visual grapheme clusters so emoji and accented Vietnamese characters never flicker. */
  function splitGraphemes(text) {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      var seg = new Intl.Segmenter('vi', { granularity: 'grapheme' });
      var out = [];
      var iter = seg.segment(text)[Symbol.iterator]();
      var step = iter.next();
      while (!step.done) {
        out.push(step.value.segment);
        step = iter.next();
      }
      return out;
    }
    return Array.from(text);
  }

  function trimGraphemes(text, maxLen) {
    var arr = splitGraphemes(text);
    if (arr.length <= maxLen) return text;
    return arr.slice(0, maxLen).join('');
  }

  function prefersReducedMotion() {
    return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function createLetterController(options) {
    var opts = options || {};
    var $ = function (id) {
      return document.getElementById(id);
    };

    var ov = $('ov');
    var env = $('env');
    var letter = $('letter');
    var toEl = $('to');
    var msgEl = $('msg');
    var fromEl = $('from');
    var edEl = $('ed');
    var ito = $('ito');
    var imsg = $('imsg');
    var ifrom = $('ifrom');
    var editBtn = $('edit');
    var saveBtn = $('sv');
    var closeBtn = $('cls');
    var iq = $('iq');
    var ipass = $('ipass');
    var passHintEl = $('pass-hint');
    var clearPassBtn = $('clr-pass');
    var lockBox = $('lock-box');
    var lockQ = $('lock-q');
    var lockForm = $('lock-form');
    var lockIn = $('lock-in');
    var lockErr = $('lock-err');
    var lockCloseBtn = $('lock-cls');

    var data = Object.assign({ qq: '', qh: '' }, CFG.DEFAULT_LETTER);
    var timer = null;
    var pullTimer = null;
    var openTimer = null;
    var isView = false;
    var unlocked = false;

    ito.maxLength = LIMITS.MAX_NAME_LEN;
    ifrom.maxLength = LIMITS.MAX_NAME_LEN;
    imsg.maxLength = LIMITS.MAX_MSG_LEN;
    if (iq) iq.maxLength = LIMITS.MAX_QUESTION_LEN;
    if (ipass) ipass.maxLength = LIMITS.MAX_PASS_LEN;

    function stopTyping() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (pullTimer) {
        clearTimeout(pullTimer);
        pullTimer = null;
      }
      if (openTimer) {
        clearTimeout(openTimer);
        openTimer = null;
      }
    }

    function renderInstant() {
      stopTyping();
      toEl.textContent = data.to;
      msgEl.textContent = data.msg;
      msgEl.classList.remove('typing');
      fromEl.textContent = '— ' + data.from;
      fromEl.classList.add('show');
    }

    function typeIt() {
      stopTyping();
      toEl.textContent = data.to;
      fromEl.textContent = '— ' + data.from;

      if (prefersReducedMotion()) {
        renderInstant();
        return;
      }

      var clusters = splitGraphemes(data.msg);
      var i = 0;
      msgEl.textContent = '';
      msgEl.classList.add('typing');
      fromEl.classList.remove('show');

      var finish = function () {
        renderInstant();
      };

      timer = setInterval(function () {
        i++;
        msgEl.textContent = clusters.slice(0, i).join('');
        if (i >= clusters.length) {
          finish();
        }
      }, 36);

      msgEl.onclick = finish;
    }

    function populateInputs() {
      ito.value = data.to;
      imsg.value = data.msg;
      ifrom.value = data.from;
      if (iq) iq.value = data.qq || '';
      if (ipass) ipass.value = '';
      if (passHintEl) {
        passHintEl.textContent = data.qh
          ? 'Đang có mật khẩu bảo vệ thư (nhập mới để đổi, hoặc bấm Xóa khóa).'
          : 'Để trống nếu muốn mở thư tự do không cần mật khẩu.';
      }
      if (clearPassBtn) {
        clearPassBtn.hidden = !data.qh;
      }
    }

    function showLetterNow() {
      if (lockBox) lockBox.hidden = true;
      letter.classList.add('show');
      typeIt();
      if (opts.onLetterShown) opts.onLetterShown();
    }

    function showLockPrompt() {
      if (!lockBox) {
        showLetterNow();
        return;
      }
      if (lockQ) {
        lockQ.textContent = data.qq || 'Nhập mật khẩu để mở bức thư Giáng sinh 🔒';
      }
      if (lockIn) lockIn.value = '';
      if (lockErr) lockErr.textContent = '';
      lockBox.classList.remove('shake');
      lockBox.hidden = false;
      if (lockIn) lockIn.focus();
    }

    function openEnvelope() {
      stopTyping();
      ov.hidden = false;
      env.hidden = false;
      env.className = 'env';
      letter.className = 'letter';
      if (lockBox) lockBox.hidden = true;
      edEl.hidden = true;
      editBtn.hidden = isView;
    }

    function openEditorDirect() {
      if (isView) return;
      stopTyping();
      ov.hidden = false;
      env.className = 'env open done';
      env.hidden = true;
      if (lockBox) lockBox.hidden = true;
      letter.className = 'letter show';
      renderInstant();
      populateInputs();
      edEl.hidden = false;
      ito.focus();
    }

    function close() {
      stopTyping();
      ov.hidden = true;
      edEl.hidden = true;
      if (lockBox) lockBox.hidden = true;
      if (opts.onClose) opts.onClose();
    }

    env.onclick = function () {
      if (env.classList.contains('open')) return;
      env.classList.add('open');
      if (opts.onEnvelopeOpen) opts.onEnvelopeOpen();

      if (prefersReducedMotion()) {
        openTimer = setTimeout(function () {
          env.classList.add('done');
          if (isView && data.qh && !unlocked) {
            showLockPrompt();
          } else {
            showLetterNow();
          }
        }, 50);
        return;
      }

      pullTimer = setTimeout(function () {
        env.classList.add('pull');
      }, 360);

      openTimer = setTimeout(function () {
        env.classList.add('done');
        if (isView && data.qh && !unlocked) {
          showLockPrompt();
        } else {
          showLetterNow();
        }
      }, 1080);
    };

    if (lockForm) {
      lockForm.onsubmit = async function (e) {
        e.preventDefault();
        if (!data.qh) {
          unlocked = true;
          showLetterNow();
          return;
        }
        var ans = lockIn ? lockIn.value : '';
        var h = await global.XT_SHARE.hashPassphrase(ans);
        if (h && h === data.qh) {
          unlocked = true;
          showLetterNow();
        } else {
          if (lockErr) lockErr.textContent = 'Chưa đúng rồi, thử lại nhé ❄️';
          if (lockBox) {
            lockBox.classList.remove('shake');
            void lockBox.offsetWidth;
            lockBox.classList.add('shake');
          }
          if (lockIn) lockIn.select();
        }
      };
    }

    if (lockCloseBtn) {
      lockCloseBtn.onclick = close;
    }

    if (clearPassBtn) {
      clearPassBtn.onclick = function () {
        data.qq = '';
        data.qh = '';
        if (iq) iq.value = '';
        if (ipass) ipass.value = '';
        clearPassBtn.hidden = true;
        if (passHintEl) {
          passHintEl.textContent = 'Đã gỡ khóa thư — bấm Lưu & xem lại để áp dụng.';
        }
      };
    }

    closeBtn.onclick = close;

    ov.addEventListener('click', function (e) {
      if (e.target === ov) {
        close();
      }
    });

    editBtn.onclick = function () {
      if (isView) return;
      populateInputs();
      edEl.hidden = !edEl.hidden;
      if (!edEl.hidden) ito.focus();
    };

    saveBtn.onclick = async function () {
      if (isView) return;
      var to = trimGraphemes(ito.value.trim(), LIMITS.MAX_NAME_LEN) || CFG.DEFAULT_LETTER.to;
      var msg = trimGraphemes(imsg.value.trim(), LIMITS.MAX_MSG_LEN) || CFG.DEFAULT_LETTER.msg;
      var from = trimGraphemes(ifrom.value.trim(), LIMITS.MAX_NAME_LEN) || CFG.DEFAULT_LETTER.from;
      var qq = iq ? trimGraphemes(iq.value.trim(), LIMITS.MAX_QUESTION_LEN) : '';
      var rawPass = ipass ? ipass.value : '';
      var qh = data.qh || '';
      if (rawPass.trim()) {
        qh = await global.XT_SHARE.hashPassphrase(rawPass);
      } else if (!qh) {
        qq = '';
      }

      data = { to: to, msg: msg, from: from, qq: qq, qh: qh };
      unlocked = false;
      edEl.hidden = true;
      renderInstant();
      if (opts.onSave) opts.onSave(Object.assign({}, data));
    };

    return {
      setData: function (next) {
        data = {
          to: trimGraphemes(next && next.to ? String(next.to) : CFG.DEFAULT_LETTER.to, LIMITS.MAX_NAME_LEN),
          from: trimGraphemes(next && next.from ? String(next.from) : CFG.DEFAULT_LETTER.from, LIMITS.MAX_NAME_LEN),
          msg: trimGraphemes(next && next.msg ? String(next.msg) : CFG.DEFAULT_LETTER.msg, LIMITS.MAX_MSG_LEN),
          qq: next && next.qq ? trimGraphemes(String(next.qq), LIMITS.MAX_QUESTION_LEN) : '',
          qh: next && next.qh ? String(next.qh) : ''
        };
        unlocked = false;
        toEl.textContent = data.to;
        fromEl.textContent = '— ' + data.from;
        if (!ov.hidden && letter.classList.contains('show')) {
          renderInstant();
        }
      },
      getData: function () {
        return Object.assign({}, data);
      },
      setView: function (v) {
        isView = !!v;
        unlocked = false;
        editBtn.hidden = isView;
        if (isView) edEl.hidden = true;
      },
      openEnvelope: openEnvelope,
      openEditorDirect: openEditorDirect,
      close: close
    };
  }

  global.XT_LETTER = {
    create: createLetterController,
    splitGraphemes: splitGraphemes
  };
})(window);
