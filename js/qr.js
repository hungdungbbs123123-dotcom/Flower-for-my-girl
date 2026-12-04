/* Pure-JS QR Code generator (ISO/IEC 18004 Byte mode, versions 1-40, ECC L) with Canvas rendering. */
(function (global) {
  'use strict';

  /* Total codewords & ECC codewords per block for ECC Level L (versions 1..40). */
  /* Format: [totalDataCodewords, ecPerBlock, numBlocksGroup1, dataInBlock1, numBlocksGroup2, dataInBlock2] */
  var ECC_L_TABLE = [
    null,
    [19, 7, 1, 19, 0, 0],
    [34, 10, 1, 34, 0, 0],
    [55, 15, 1, 55, 0, 0],
    [80, 20, 1, 80, 0, 0],
    [108, 26, 1, 108, 0, 0],
    [136, 18, 2, 68, 0, 0],
    [156, 20, 2, 78, 0, 0],
    [194, 24, 2, 97, 0, 0],
    [232, 30, 2, 116, 0, 0],
    [274, 18, 2, 68, 2, 69],
    [324, 20, 4, 81, 0, 0],
    [370, 24, 2, 92, 2, 93],
    [428, 26, 4, 107, 0, 0],
    [461, 30, 3, 115, 1, 116],
    [523, 22, 5, 87, 1, 88],
    [589, 24, 5, 98, 1, 99],
    [647, 28, 1, 107, 5, 108],
    [721, 30, 5, 120, 1, 121],
    [795, 28, 3, 113, 4, 114],
    [861, 28, 3, 107, 5, 108],
    [932, 28, 4, 116, 4, 117],
    [1006, 28, 2, 111, 7, 112],
    [1094, 30, 4, 121, 5, 122],
    [1174, 30, 6, 117, 4, 118],
    [1276, 26, 8, 106, 4, 107],
    [1370, 28, 10, 114, 2, 115],
    [1468, 30, 8, 122, 4, 123],
    [1531, 30, 3, 117, 10, 118],
    [1631, 30, 7, 116, 7, 117],
    [1735, 30, 5, 115, 10, 116],
    [1843, 30, 13, 115, 3, 116],
    [1955, 30, 17, 115, 0, 0],
    [2071, 30, 17, 115, 1, 116],
    [2191, 30, 13, 115, 6, 116],
    [2306, 30, 12, 121, 7, 122],
    [2434, 30, 6, 121, 14, 122],
    [2566, 30, 17, 122, 4, 123],
    [2702, 30, 4, 122, 18, 123],
    [2812, 30, 20, 117, 4, 118],
    [2956, 30, 19, 118, 6, 119]
  ];

  var ALIGNMENT_POS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90],
    [6, 28, 50, 72, 94],
    [6, 26, 50, 74, 98],
    [6, 30, 54, 78, 102],
    [6, 28, 54, 80, 106],
    [6, 32, 58, 84, 110],
    [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118],
    [6, 26, 50, 74, 98, 122],
    [6, 30, 54, 78, 102, 126],
    [6, 26, 52, 78, 104, 130],
    [6, 30, 56, 82, 108, 134],
    [6, 34, 60, 86, 112, 138],
    [6, 30, 58, 86, 114, 142],
    [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150],
    [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158],
    [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166],
    [6, 30, 58, 86, 114, 142, 170]
  ];

  /* GF(256) tables with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d). */
  var GF_EXP = new Uint8Array(512);
  var GF_LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) {
      GF_EXP[j] = GF_EXP[j - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGenerator(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1);
      for (var k = 0; k < next.length; k++) next[k] = 0;
      var root = GF_EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    var gen = rsGenerator(ecLen);
    var res = new Uint8Array(ecLen);
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ res[0];
      for (var j = 0; j < ecLen - 1; j++) {
        res[j] = res[j + 1];
      }
      res[ecLen - 1] = 0;
      for (var k = 0; k < ecLen; k++) {
        res[k] ^= gfMul(gen[k + 1], factor);
      }
    }
    return res;
  }

  function chooseVersion(byteLen) {
    for (var v = 1; v <= 40; v++) {
      var info = ECC_L_TABLE[v];
      var countBits = v <= 9 ? 8 : 16;
      var totalBits = info[0] * 8;
      var neededBits = 4 + countBits + byteLen * 8;
      if (neededBits <= totalBits) return v;
    }
    return -1;
  }

  function encodeData(bytes, version) {
    var info = ECC_L_TABLE[version];
    var totalDataBytes = info[0];
    var bits = [];

    function pushBits(val, len) {
      for (var i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    }

    pushBits(0x4, 4); /* Byte mode */
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (var i = 0; i < bytes.length; i++) {
      pushBits(bytes[i], 8);
    }

    var maxBits = totalDataBytes * 8;
    var termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    var dataBytes = new Uint8Array(totalDataBytes);
    for (var b = 0; b < bits.length / 8; b++) {
      var val = 0;
      for (var k = 0; k < 8; k++) {
        val = (val << 1) | bits[b * 8 + k];
      }
      dataBytes[b] = val;
    }
    var padIdx = 0;
    for (var p = bits.length / 8; p < totalDataBytes; p++) {
      dataBytes[p] = padIdx % 2 === 0 ? 0xec : 0x11;
      padIdx++;
    }

    var ecLen = info[1];
    var g1Count = info[2];
    var g1Len = info[3];
    var g2Count = info[4];
    var g2Len = info[5];

    var dataBlocks = [];
    var ecBlocks = [];
    var offset = 0;
    for (var g1 = 0; g1 < g1Count; g1++) {
      var blk1 = dataBytes.subarray(offset, offset + g1Len);
      offset += g1Len;
      dataBlocks.push(blk1);
      ecBlocks.push(rsRemainder(blk1, ecLen));
    }
    for (var g2 = 0; g2 < g2Count; g2++) {
      var blk2 = dataBytes.subarray(offset, offset + g2Len);
      offset += g2Len;
      dataBlocks.push(blk2);
      ecBlocks.push(rsRemainder(blk2, ecLen));
    }

    var out = [];
    var maxDataLen = Math.max(g1Len, g2Len);
    for (var dIdx = 0; dIdx < maxDataLen; dIdx++) {
      for (var bi = 0; bi < dataBlocks.length; bi++) {
        if (dIdx < dataBlocks[bi].length) out.push(dataBlocks[bi][dIdx]);
      }
    }
    for (var eIdx = 0; eIdx < ecLen; eIdx++) {
      for (var eb = 0; eb < ecBlocks.length; eb++) {
        out.push(ecBlocks[eb][eIdx]);
      }
    }
    return new Uint8Array(out);
  }

  function makeMatrix(version) {
    var size = version * 4 + 17;
    var mat = [];
    var isFunc = [];
    for (var r = 0; r < size; r++) {
      mat.push(new Uint8Array(size));
      isFunc.push(new Uint8Array(size));
    }

    function setFunc(r, c, dark) {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      mat[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    }

    function drawFinder(top, left) {
      for (var dr = -1; dr <= 7; dr++) {
        for (var dc = -1; dc <= 7; dc++) {
          var rr = top + dr;
          var cc = left + dc;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          var inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          var onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          var inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(rr, cc, inOuter && (onBorder || inCenter));
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (var i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    var align = ALIGNMENT_POS[version];
    for (var ai = 0; ai < align.length; ai++) {
      for (var aj = 0; aj < align.length; aj++) {
        var ar = align[ai];
        var ac = align[aj];
        if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) {
          continue;
        }
        for (var dr = -2; dr <= 2; dr++) {
          for (var dc = -2; dc <= 2; dc++) {
            var dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setFunc(ar + dr, ac + dc, dark);
          }
        }
      }
    }

    /* Dark module + reserve format areas. */
    setFunc(size - 8, 8, true);
    for (var f = 0; f < 9; f++) {
      if (f !== 6) {
        if (!isFunc[8][f]) setFunc(8, f, false);
        if (!isFunc[f][8]) setFunc(f, 8, false);
      }
    }
    for (var f2 = 0; f2 < 8; f2++) {
      if (!isFunc[8][size - 1 - f2]) setFunc(8, size - 1 - f2, false);
      if (!isFunc[size - 1 - f2][8]) setFunc(size - 1 - f2, 8, false);
    }

    /* Version info for version >= 7. */
    if (version >= 7) {
      var rem = version;
      for (var k = 0; k < 12; k++) {
        rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      }
      var vBits = (version << 12) | rem;
      for (var vi = 0; vi < 18; vi++) {
        var bit = ((vBits >>> vi) & 1) === 1;
        var a = Math.floor(vi / 3);
        var b = (vi % 3) + size - 11;
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    return { size: size, mat: mat, isFunc: isFunc };
  }

  function applyFormat(mat, size, maskId) {
    /* ECC Level L = 01. */
    var data = (1 << 3) | maskId;
    var rem = data;
    for (var i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    }
    var bits = ((data << 10) | rem) ^ 0x5412;

    for (var k = 0; k < 15; k++) {
      var bit = ((bits >>> k) & 1) === 1 ? 1 : 0;
      if (k < 6) {
        mat[8][k] = bit;
      } else if (k < 8) {
        mat[8][k + 1] = bit;
      } else {
        mat[8][size - 15 + k] = bit;
      }

      if (k < 8) {
        mat[size - 1 - k][8] = bit;
      } else if (k < 9) {
        mat[15 - k][8] = bit;
      } else {
        mat[14 - k][8] = bit;
      }
    }
  }

  function maskBit(maskId, r, c) {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  }

  function penaltyScore(mat, size) {
    var score = 0;
    for (var r = 0; r < size; r++) {
      var runColor = mat[r][0];
      var runLen = 1;
      for (var c = 1; c < size; c++) {
        if (mat[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = mat[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (var c2 = 0; c2 < size; c2++) {
      var runColor2 = mat[0][c2];
      var runLen2 = 1;
      for (var r2 = 1; r2 < size; r2++) {
        if (mat[r2][c2] === runColor2) {
          runLen2++;
        } else {
          if (runLen2 >= 5) score += 3 + (runLen2 - 5);
          runColor2 = mat[r2][c2];
          runLen2 = 1;
        }
      }
      if (runLen2 >= 5) score += 3 + (runLen2 - 5);
    }
    for (var r3 = 0; r3 < size - 1; r3++) {
      for (var c3 = 0; c3 < size - 1; c3++) {
        var v = mat[r3][c3];
        if (v === mat[r3][c3 + 1] && v === mat[r3 + 1][c3] && v === mat[r3 + 1][c3 + 1]) {
          score += 3;
        }
      }
    }
    return score;
  }

  function generateMatrix(text) {
    var bytes = new TextEncoder().encode(String(text || ''));
    var version = chooseVersion(bytes.length);
    if (version < 0) return null;

    var codewords = encodeData(bytes, version);
    var grid = makeMatrix(version);
    var size = grid.size;
    var baseMat = grid.mat;
    var isFunc = grid.isFunc;

    var bitIdx = 0;
    var totalBits = codewords.length * 8;
    var upward = true;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var step = 0; step < size; step++) {
        var r = upward ? size - 1 - step : step;
        for (var j = 0; j < 2; j++) {
          var c = right - j;
          if (!isFunc[r][c]) {
            var bit = 0;
            if (bitIdx < totalBits) {
              bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            baseMat[r][c] = bit;
          }
        }
      }
      upward = !upward;
    }

    var bestMask = 0;
    var bestScore = Infinity;
    var bestMat = null;

    for (var m = 0; m < 8; m++) {
      var cand = baseMat.map(function (row) {
        return new Uint8Array(row);
      });
      for (var rr = 0; rr < size; rr++) {
        for (var cc = 0; cc < size; cc++) {
          if (!isFunc[rr][cc] && maskBit(m, rr, cc)) {
            cand[rr][cc] ^= 1;
          }
        }
      }
      applyFormat(cand, size, m);
      var sc = penaltyScore(cand, size);
      if (sc < bestScore) {
        bestScore = sc;
        bestMask = m;
        bestMat = cand;
      }
    }

    return { size: size, mat: bestMat, version: version };
  }

  function renderToCanvas(canvas, text, options) {
    var qr = generateMatrix(text);
    if (!qr) return false;
    var opts = options || {};
    var quiet = opts.quiet === undefined ? 3 : opts.quiet;
    var pxSize = opts.size || 220;
    var fg = opts.fg || '#3d1527';
    var bg = opts.bg || '#ffffff';

    var totalModules = qr.size + quiet * 2;
    var scale = Math.max(2, Math.floor(pxSize / totalModules));
    var actualSize = totalModules * scale;

    canvas.width = actualSize;
    canvas.height = actualSize;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, actualSize, actualSize);
    ctx.fillStyle = fg;
    for (var r = 0; r < qr.size; r++) {
      for (var c = 0; c < qr.size; c++) {
        if (qr.mat[r][c]) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    return true;
  }

  global.BQ_QR = {
    generateMatrix: generateMatrix,
    renderToCanvas: renderToCanvas
  };
})(window);
