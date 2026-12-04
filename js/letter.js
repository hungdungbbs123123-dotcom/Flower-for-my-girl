/* Envelope animation, grapheme-safe typewriter effect, letter viewer, and direct editor. */
(function (global) {
  'use strict';

  var CFG = global.BQ_CONFIG;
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

    var data = Object.assign({}, CFG.DEFAULT_LETTER);
    var timer = null;
    var openTimer = null;
    var isView = false;

    ito.maxLength = LIMITS.MAX_NAME_LEN;
    ifrom.maxLength = LIMITS.MAX_NAME_LEN;
    imsg.maxLength = LIMITS.MAX_MSG_LEN;

    function stopTyping() {
      if (timer) {
        clearInterval(timer);
        timer = null;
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
      }, 38);

      msgEl.onclick = finish;
    }

    function populateInputs() {
      ito.value = data.to;
      imsg.value = data.msg;
      ifrom.value = data.from;
    }

    function openEnvelope() {
      stopTyping();
      ov.hidden = false;
      env.hidden = false;
      env.className = 'env';
      letter.className = 'letter';
      edEl.hidden = true;
      editBtn.hidden = isView;
    }

    function openEditorDirect() {
      if (isView) return;
      stopTyping();
      ov.hidden = false;
      env.className = 'env open done';
      env.hidden = true;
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
    }

    env.onclick = function () {
      if (env.classList.contains('open')) return;
      env.classList.add('open');
      if (opts.onEnvelopeOpen) opts.onEnvelopeOpen();

      var delay = prefersReducedMotion() ? 50 : 900;
      openTimer = setTimeout(function () {
        env.classList.add('done');
        letter.classList.add('show');
        typeIt();
        if (opts.onLetterShown) opts.onLetterShown();
      }, delay);
    };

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

    saveBtn.onclick = function () {
      if (isView) return;
      var to = trimGraphemes(ito.value.trim(), LIMITS.MAX_NAME_LEN) || CFG.DEFAULT_LETTER.to;
      var msg = trimGraphemes(imsg.value.trim(), LIMITS.MAX_MSG_LEN) || CFG.DEFAULT_LETTER.msg;
      var from = trimGraphemes(ifrom.value.trim(), LIMITS.MAX_NAME_LEN) || CFG.DEFAULT_LETTER.from;

      data = { to: to, msg: msg, from: from };
      edEl.hidden = true;
      renderInstant();
      if (opts.onSave) opts.onSave(Object.assign({}, data));
    };

    return {
      setData: function (next) {
        data = {
          to: trimGraphemes(next && next.to ? String(next.to) : CFG.DEFAULT_LETTER.to, LIMITS.MAX_NAME_LEN),
          from: trimGraphemes(next && next.from ? String(next.from) : CFG.DEFAULT_LETTER.from, LIMITS.MAX_NAME_LEN),
          msg: trimGraphemes(next && next.msg ? String(next.msg) : CFG.DEFAULT_LETTER.msg, LIMITS.MAX_MSG_LEN)
        };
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
        editBtn.hidden = isView;
        if (isView) edEl.hidden = true;
      },
      openEnvelope: openEnvelope,
      openEditorDirect: openEditorDirect,
      close: close
    };
  }

  global.BQ_LETTER = {
    create: createLetterController,
    splitGraphemes: splitGraphemes
  };
})(window);
