/* URL fragment encoding/decoding (UTF-8 -> deflate-raw CompressionStream -> Base64URL) and validation. */
(function (global) {
  'use strict';

  var CFG = global.BQ_CONFIG;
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
      .catch(function () {});
    var readPromise = new Response(stream.readable).arrayBuffer();
    return Promise.all([readPromise, writePromise]).then(function (res) {
      return new Uint8Array(res[0]);
    });
  }

  function trimGraphemes(text, maxLen) {
    var arr = global.BQ_LETTER && global.BQ_LETTER.splitGraphemes
      ? global.BQ_LETTER.splitGraphemes(text)
      : Array.from(text);
    if (arr.length <= maxLen) return text;
    return arr.slice(0, maxLen).join('');
  }

  function inRange(n, min, max) {
    return typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
  }

  function validatePayload(obj, allowEmptyFlowers) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      throw new Error('Invalid payload object');
    }
    if (obj.v !== 1 && obj.v !== 2) {
      throw new Error('Unsupported version');
    }
    if (typeof obj.to !== 'string' || typeof obj.from !== 'string' || typeof obj.msg !== 'string') {
      throw new Error('Invalid text fields');
    }
    if (obj.to.length > LIMITS.MAX_NAME_LEN * 4 || obj.from.length > LIMITS.MAX_NAME_LEN * 4 || obj.msg.length > LIMITS.MAX_MSG_LEN * 4) {
      throw new Error('Text exceeds bounds');
    }

    var trackId = 'none';
    if (obj.v === 1 && obj.m === undefined) {
      trackId = 'none';
    } else if (typeof obj.m === 'string' && CFG.TRACK_MAP[obj.m]) {
      trackId = obj.m;
    } else {
      throw new Error('Unknown music track');
    }

    if (!Array.isArray(obj.f)) {
      throw new Error('Invalid flowers array');
    }
    if ((!allowEmptyFlowers && obj.f.length === 0) || obj.f.length > LIMITS.MAX_FLOWERS) {
      throw new Error('Invalid flower count');
    }

    var flowers = [];
    for (var i = 0; i < obj.f.length; i++) {
      var row = obj.f[i];
      if (!Array.isArray(row) || row.length < 8) {
        throw new Error('Invalid flower entry');
      }
      var type = row[0];
      var ci = row[1];
      var x = row[2];
      var y = row[3];
      var sh = row[4];
      var sz = row[5];
      var rot = row[6];
      var bend = row[7];

      if (typeof type !== 'string' || !CFG.TYPE_MAP[type]) {
        throw new Error('Unknown flower type');
      }
      if (typeof ci !== 'number' || !Number.isInteger(ci) || ci < 0 || ci >= CFG.PAL.length) {
        throw new Error('Invalid colour index');
      }
      if (
        !inRange(x, -LIMITS.SHARE_FX_ABS_MAX, LIMITS.SHARE_FX_ABS_MAX) ||
        !inRange(y, -LIMITS.SHARE_FY_ABS_MAX, LIMITS.SHARE_FY_ABS_MAX) ||
        !inRange(sh, LIMITS.SHRINK_MIN, LIMITS.SHRINK_MAX) ||
        !inRange(sz, LIMITS.SIZE_MIN, LIMITS.SIZE_MAX) ||
        !inRange(rot, -LIMITS.ROT_ABS_MAX, LIMITS.ROT_ABS_MAX) ||
        !inRange(bend, -LIMITS.BEND_ABS_MAX, LIMITS.BEND_ABS_MAX)
      ) {
        throw new Error('Flower numeric field out of range');
      }

      flowers.push([type, ci, x, y, sh, sz, rot, bend]);
    }

    return {
      v: obj.v,
      to: trimGraphemes(obj.to.trim(), LIMITS.MAX_NAME_LEN) || CFG.DEFAULT_LETTER.to,
      from: trimGraphemes(obj.from.trim(), LIMITS.MAX_NAME_LEN) || CFG.DEFAULT_LETTER.from,
      msg: trimGraphemes(obj.msg.trim(), LIMITS.MAX_MSG_LEN) || CFG.DEFAULT_LETTER.msg,
      m: trackId,
      f: flowers
    };
  }

  async function encode(payload) {
    var clean = validatePayload(payload, false);
    clean.v = 2;
    var json = JSON.stringify(clean);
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

  global.BQ_SHARE = {
    encode: encode,
    decode: decode,
    validatePayload: validatePayload,
    parseHash: parseHash,
    buildShareUrl: buildShareUrl
  };
})(window);
