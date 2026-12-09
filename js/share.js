/* URL fragment encoding/decoding (UTF-8 -> deflate-raw CompressionStream -> Base64URL) and v3 schema validation. */
(function (global) {
  'use strict';

  var CFG = global.XT_CONFIG;
  var LIMITS = CFG.LIMITS;

  function bytesToBase64Url(bytes) {
    var chunks = [];
    var chunkSize = 8192;
    for (var i = 0; i < bytes.length; i += chunkSize) {
      var slice = bytes.subarray(i, i + chunkSize);
      chunks.push(String.fromCharCode.apply(null, slice));
    }
    return btoa(chunks.join(''))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    if (typeof str !== 'string' || !str || !/^[A-Za-z0-9\-_]+$/.test(str)) {
      throw new Error('Invalid Base64URL');
    }
    var b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) {
      b64 += '=';
    }
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }

  function runStream(bytes, stream) {
    var writer = stream.writable.getWriter();
    var writePromise = writer
      .write(bytes)
      .then(function () {
        return writer.close();
      })
      .catch(function () { });
    var readPromise = new Response(stream.readable).arrayBuffer();
    return Promise.all([readPromise, writePromise]).then(function (res) {
      return new Uint8Array(res[0]);
    });
  }

  function trimGraphemes(text, maxLen) {
    var arr = global.XT_LETTER && global.XT_LETTER.splitGraphemes
      ? global.XT_LETTER.splitGraphemes(text)
      : Array.from(text);
    if (arr.length <= maxLen) return text;
    return arr.slice(0, maxLen).join('');
  }

  /* Validates http(s) URLs or safe relative asset paths like assets/img/photo.jpg. */
  function isValidImageSrc(src) {
    if (typeof src !== 'string') return false;
    var v = src.trim();
    if (!v || v.length > LIMITS.MAX_NOTE_IMG_LEN) return false;
    if (/^https?:\/\//i.test(v)) {
      try {
        var u = new URL(v);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch (_) {
        return false;
      }
    }
    if (v.indexOf('..') !== -1 || v.charAt(0) === '/' || /^[a-z][a-z0-9+.-]*:/i.test(v)) return false;
    return /^[A-Za-z0-9_\-.\/ %]+\.(jpe?g|png|gif|webp|avif|svg)$/i.test(v);
  }

  /* Sanitizes an ornament note: text `t`, image `i`, and optional secret question/hash (`qq`, `qh`). */
  function sanitizeNote(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var out = {};
    if (typeof raw.t === 'string' && raw.t.length <= LIMITS.MAX_NOTE_LEN * 4) {
      var t = trimGraphemes(raw.t.trim(), LIMITS.MAX_NOTE_LEN);
      if (t) out.t = t;
    }
    if (isValidImageSrc(raw.i)) {
      out.i = raw.i.trim();
    }
    if (typeof raw.qh === 'string' && /^[a-fA-F0-9]{8,64}$/.test(raw.qh)) {
      out.qh = raw.qh.toLowerCase();
      if (typeof raw.qq === 'string' && raw.qq.length <= LIMITS.MAX_QUESTION_LEN * 4) {
        var qq = trimGraphemes(raw.qq.trim(), LIMITS.MAX_QUESTION_LEN);
        if (qq) out.qq = qq;
      }
    }
    return out.t || out.i ? out : null;
  }

  function inRange(n, min, max) {
    return typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
  }

  function normalizeAnswer(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function fallbackHash(str) {
    var h1 = 0x811c9dc5;
    var h2 = 0x9e3779b9;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= ch + i;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }

  async function hashPassphrase(answer) {
    var norm = normalizeAnswer(answer);
    if (!norm) return '';
    if (global.crypto && global.crypto.subtle && typeof global.crypto.subtle.digest === 'function') {
      try {
        var data = new TextEncoder().encode('xt_v3:' + norm);
        var buf = await global.crypto.subtle.digest('SHA-256', data);
        var bytes = new Uint8Array(buf);
        var hex = '';
        for (var i = 0; i < 8; i++) {
          hex += bytes[i].toString(16).padStart(2, '0');
        }
        return hex;
      } catch (_) { }
    }
    return fallbackHash('xt_v3:' + norm);
  }

  function isValidAudioSrc(src) {
    if (typeof src !== 'string') return false;
    var trimmed = src.trim();
    if (!trimmed || trimmed.length > LIMITS.MAX_AUDIO_URL_LEN) return false;
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        var parsed = new URL(trimmed);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch (_) {
        return false;
      }
    }
    if (trimmed.indexOf('..') !== -1 || trimmed.charAt(0) === '/' || /^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return false;
    return /^[A-Za-z0-9_\-.\/ %]+\.(mp3|m4a|aac|ogg|wav|opus|flac|webm)$/i.test(trimmed);
  }

  function validatePayload(obj, allowEmptyOrnaments) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      throw new Error('Invalid payload object');
    }
    if (obj.v !== 3) {
      throw new Error('Legacy or unsupported version');
    }
    if (typeof obj.to !== 'string' || typeof obj.from !== 'string' || typeof obj.msg !== 'string') {
      throw new Error('Invalid text fields');
    }
    if (
      obj.to.length > LIMITS.MAX_NAME_LEN * 4 ||
      obj.from.length > LIMITS.MAX_NAME_LEN * 4 ||
      obj.msg.length > LIMITS.MAX_MSG_LEN * 4
    ) {
      throw new Error('Text exceeds bounds');
    }

    var trackId = 'none';
    if (obj.m !== undefined) {
      if (typeof obj.m === 'string' && CFG.TRACK_MAP[obj.m]) {
        trackId = obj.m;
      } else {
        throw new Error('Unknown music track');
      }
    }

    var musicUrl = '';
    var clipStart = 0;
    var clipEnd = 0;
    if (trackId === 'custom') {
      if (isValidAudioSrc(obj.mu)) {
        musicUrl = obj.mu.trim();
        if (obj.ms !== undefined) {
          if (!inRange(obj.ms, 0, 3600)) throw new Error('Invalid music start');
          clipStart = Math.round(obj.ms);
        }
        if (obj.me !== undefined) {
          if (!inRange(obj.me, 0, 3600)) throw new Error('Invalid music end');
          clipEnd = Math.round(obj.me);
          if (clipEnd > 0 && clipEnd <= clipStart) clipEnd = 0;
        }
      } else if (allowEmptyOrnaments) {
        trackId = 'none';
      } else {
        throw new Error('Invalid custom audio URL');
      }
    }

    var treeId = 'pine';
    if (obj.tr !== undefined) {
      if (typeof obj.tr === 'string' && CFG.TREE_MAP[obj.tr]) {
        treeId = obj.tr;
      } else {
        throw new Error('Unknown tree style');
      }
    }

    var lightId = 'warm';
    if (obj.lt !== undefined) {
      if (typeof obj.lt === 'string' && CFG.LIGHT_MAP[obj.lt]) {
        lightId = obj.lt;
      } else {
        throw new Error('Unknown light mode');
      }
    }

    var starGuard = 1;
    if (obj.sg !== undefined) {
      if (obj.sg === 0 || obj.sg === 1) {
        starGuard = obj.sg;
      } else {
        throw new Error('Invalid star guard flag');
      }
    }

    var question = '';
    if (obj.qq !== undefined) {
      if (typeof obj.qq !== 'string' || obj.qq.length > LIMITS.MAX_QUESTION_LEN * 4) {
        throw new Error('Invalid question field');
      }
      question = trimGraphemes(obj.qq.trim(), LIMITS.MAX_QUESTION_LEN);
    }

    var passHash = '';
    if (obj.qh !== undefined && obj.qh !== '') {
      if (typeof obj.qh !== 'string' || !/^[a-fA-F0-9]{8,64}$/.test(obj.qh)) {
        throw new Error('Invalid passphrase hash');
      }
      passHash = obj.qh.toLowerCase();
    }

    if (!Array.isArray(obj.o)) {
      throw new Error('Invalid ornaments array');
    }
    if ((!allowEmptyOrnaments && obj.o.length === 0) || obj.o.length > LIMITS.MAX_ORNAMENTS) {
      throw new Error('Invalid ornament count');
    }

    var ornaments = [];
    var usedSlots = Object.create(null);
    var photoCount = 0;

    for (var i = 0; i < obj.o.length; i++) {
      var row = obj.o[i];
      if (!Array.isArray(row) || row.length < 4) {
        throw new Error('Invalid ornament entry');
      }
      var type = row[0];
      var ci = row[1];
      var slot = row[2];
      var scale = row[3];

      var typeDef = typeof type === 'string' ? CFG.TYPE_MAP[type] : null;
      if (!typeDef) {
        throw new Error('Unknown ornament type');
      }
      if (typeof ci !== 'number' || !Number.isInteger(ci) || ci < 0 || ci >= CFG.PAL.length) {
        throw new Error('Invalid colour index');
      }
      if (typeof slot !== 'number' || !Number.isInteger(slot)) {
        throw new Error('Invalid slot index');
      }
      if (typeDef.baseOnly) {
        if (slot < CFG.CANOPY_COUNT || slot >= CFG.TOTAL_SLOTS) {
          throw new Error('Gift slot out of base range');
        }
      } else {
        if (slot < 0 || slot >= CFG.CANOPY_COUNT) {
          throw new Error('Ornament slot out of canopy range');
        }
      }
      if (usedSlots[slot]) {
        throw new Error('Duplicate ornament slot');
      }
      usedSlots[slot] = true;

      if (!inRange(scale, LIMITS.SCALE_MIN, LIMITS.SCALE_MAX)) {
        throw new Error('Ornament scale out of range');
      }

      var entry = [type, ci, slot, +scale.toFixed(2)];
      var note = sanitizeNote(row[4]);
      if (note) {
        if (note.i) {
          photoCount++;
          if (photoCount > LIMITS.MAX_PHOTO_NOTES) {
            throw new Error('Too many photo notes');
          }
        }
        entry.push(note);
      }
      ornaments.push(entry);
    }

    var out = {
      v: 3,
      to: trimGraphemes(obj.to.trim(), LIMITS.MAX_NAME_LEN) || CFG.DEFAULT_LETTER.to,
      from: trimGraphemes(obj.from.trim(), LIMITS.MAX_NAME_LEN) || CFG.DEFAULT_LETTER.from,
      msg: trimGraphemes(obj.msg.trim(), LIMITS.MAX_MSG_LEN) || CFG.DEFAULT_LETTER.msg,
      m: trackId,
      tr: treeId,
      lt: lightId,
      sg: starGuard,
      o: ornaments
    };
    if (musicUrl) {
      out.mu = musicUrl;
      if (clipStart > 0) out.ms = clipStart;
      if (clipEnd > clipStart) out.me = clipEnd;
    }
    if (passHash) {
      out.qh = passHash;
      if (question) out.qq = question;
    }
    return out;
  }

  async function encode(payload) {
    var clean = validatePayload(payload, false);
    var compact = {
      v: 3,
      to: clean.to,
      from: clean.from,
      msg: clean.msg,
      m: clean.m,
      o: clean.o
    };
    if (clean.tr !== 'pine') compact.tr = clean.tr;
    if (clean.lt !== 'warm') compact.lt = clean.lt;
    if (clean.sg !== 1) compact.sg = clean.sg;
    if (clean.mu) {
      compact.mu = clean.mu;
      if (clean.ms > 0) compact.ms = clean.ms;
      if (clean.me > clean.ms) compact.me = clean.me;
    }
    if (clean.qh) {
      compact.qh = clean.qh;
      if (clean.qq) compact.qq = clean.qq;
    }

    var json = JSON.stringify(compact);
    var utf8 = new TextEncoder().encode(json);

    if (typeof global.CompressionStream === 'function') {
      try {
        var compressed = await runStream(utf8, new global.CompressionStream('deflate-raw'));
        return 'z' + bytesToBase64Url(compressed);
      } catch (_) {
        /* Fall back to uncompressed UTF-8 Base64URL below. */
      }
    }
    return 'u' + bytesToBase64Url(utf8);
  }

  async function decode(encoded) {
    if (typeof encoded !== 'string' || encoded.length < 2) {
      throw new Error('Empty or truncated link data');
    }
    var prefix = encoded.charAt(0);
    var body = encoded.slice(1);
    var rawBytes = base64UrlToBytes(body);
    var jsonBytes;

    if (prefix === 'z') {
      if (typeof global.DecompressionStream !== 'function') {
        throw new Error('DecompressionStream unavailable');
      }
      jsonBytes = await runStream(rawBytes, new global.DecompressionStream('deflate-raw'));
    } else if (prefix === 'u') {
      jsonBytes = rawBytes;
    } else {
      throw new Error('Unknown payload prefix');
    }

    var jsonStr = new TextDecoder('utf-8', { fatal: true }).decode(jsonBytes);
    var parsed = JSON.parse(jsonStr);
    return validatePayload(parsed, false);
  }

  function parseHash(hashStr) {
    var raw = typeof hashStr === 'string' ? hashStr : global.location.hash;
    if (!raw || raw === '#') {
      return { hasData: false, raw: '' };
    }
    var trimmed = raw.charAt(0) === '#' ? raw.slice(1) : raw;
    if (!trimmed) {
      return { hasData: false, raw: '' };
    }
    if (trimmed === 'd' || trimmed.indexOf('d=') === 0) {
      return { hasData: true, raw: trimmed.indexOf('d=') === 0 ? trimmed.slice(2) : '' };
    }
    var parts = trimmed.split('&');
    for (var i = 0; i < parts.length; i++) {
      if (parts[i] === 'd' || parts[i].indexOf('d=') === 0) {
        return { hasData: true, raw: parts[i].indexOf('d=') === 0 ? parts[i].slice(2) : '' };
      }
    }
    return { hasData: false, raw: '' };
  }

  async function buildShareUrl(payload) {
    var encoded = await encode(payload);
    var base = global.location.href.split('#')[0];
    return base + '#d=' + encoded;
  }

  global.XT_SHARE = {
    encode: encode,
    decode: decode,
    validatePayload: validatePayload,
    parseHash: parseHash,
    buildShareUrl: buildShareUrl,
    hashPassphrase: hashPassphrase,
    isValidAudioSrc: isValidAudioSrc,
    isValidExternalAudioUrl: isValidAudioSrc,
    isValidImageSrc: isValidImageSrc,
    sanitizeNote: sanitizeNote
  };
})(window);
