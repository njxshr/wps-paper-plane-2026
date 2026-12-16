(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  // Version 1..10 at ECC Level M (ISO/IEC 18004)
  // [version, totalCodewords, eccPerBlock, [[blocks, dataPerBlock], ...], alignmentCoords]
  var VERSION_TABLE_M = [
    null,
    [1, 26, 10, [[1, 16]], []],
    [2, 44, 16, [[1, 28]], [6, 18]],
    [3, 70, 26, [[1, 44]], [6, 22]],
    [4, 100, 18, [[2, 32]], [6, 26]],
    [5, 134, 24, [[2, 43]], [6, 30]],
    [6, 172, 16, [[4, 27]], [6, 34]],
    [7, 196, 18, [[4, 31]], [6, 22, 38]],
    [8, 242, 22, [[2, 38], [2, 39]], [6, 24, 42]],
    [9, 292, 22, [[3, 36], [2, 37]], [6, 26, 46]],
    [10, 346, 26, [[4, 43], [1, 44]], [6, 28, 50]]
  ];

  // GF(256) with primitive polynomial 0x11d (285)
  var EXP = new Array(512);
  var LOG = new Array(256);
  (function initGF() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) {
      EXP[j] = EXP[j - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1);
      for (var k = 0; k < next.length; k++) next[k] = 0;
      var root = EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, eccCount) {
    var gen = rsGeneratorPoly(eccCount);
    var res = new Array(data.length + eccCount);
    for (var i = 0; i < res.length; i++) res[i] = i < data.length ? data[i] : 0;
    for (var j = 0; j < data.length; j++) {
      var factor = res[j];
      if (factor !== 0) {
        for (var k = 0; k < gen.length; k++) {
          res[j + k] ^= gfMul(gen[k], factor);
        }
      }
    }
    return res.slice(data.length);
  }

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.prototype.slice.call(new TextEncoder().encode(str));
    }
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) {
        bytes.push(code);
      } else if (code < 0x800) {
        bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else if (code < 0xd800 || code >= 0xe000) {
        bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      } else {
        i++;
        code = 0x10000 + (((code & 0x3ff) << 10) | (str.charCodeAt(i) & 0x3ff));
        bytes.push(
          0xf0 | (code >> 18),
          0x80 | ((code >> 12) & 0x3f),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      }
    }
    return bytes;
  }

  function selectVersion(byteLen) {
    for (var v = 1; v <= 10; v++) {
      var info = VERSION_TABLE_M[v];
      var dataCap = 0;
      for (var i = 0; i < info[3].length; i++) {
        dataCap += info[3][i][0] * info[3][i][1];
      }
      var countBits = v <= 9 ? 8 : 16;
      var neededBits = 4 + countBits + byteLen * 8;
      if (neededBits <= dataCap * 8) {
        return { version: v, info: info, dataCap: dataCap, countBits: countBits };
      }
    }
    throw new Error('QR text exceeds version 10 capacity');
  }

  function buildCodewords(bytes, spec) {
    var bits = [];
    function pushBits(val, len) {
      for (var i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    }

    // Byte mode indicator 0100
    pushBits(4, 4);
    pushBits(bytes.length, spec.countBits);
    for (var i = 0; i < bytes.length; i++) {
      pushBits(bytes[i], 8);
    }

    var totalDataBits = spec.dataCap * 8;
    var terminator = Math.min(4, totalDataBits - bits.length);
    pushBits(0, terminator);

    while (bits.length % 8 !== 0) {
      bits.push(0);
    }

    var dataCodewords = [];
    for (var j = 0; j < bits.length; j += 8) {
      var b = 0;
      for (var k = 0; k < 8; k++) b = (b << 1) | bits[j + k];
      dataCodewords.push(b);
    }

    var padBytes = [0xec, 0x11];
    var padIdx = 0;
    while (dataCodewords.length < spec.dataCap) {
      dataCodewords.push(padBytes[padIdx % 2]);
      padIdx++;
    }

    // Split into blocks & interleave
    var eccPerBlock = spec.info[2];
    var groups = spec.info[3];
    var dataBlocks = [];
    var eccBlocks = [];
    var offset = 0;
    var maxDataLen = 0;

    for (var g = 0; g < groups.length; g++) {
      var count = groups[g][0];
      var len = groups[g][1];
      if (len > maxDataLen) maxDataLen = len;
      for (var c = 0; c < count; c++) {
        var block = dataCodewords.slice(offset, offset + len);
        offset += len;
        dataBlocks.push(block);
        eccBlocks.push(rsEncode(block, eccPerBlock));
      }
    }

    var finalCodewords = [];
    for (var d = 0; d < maxDataLen; d++) {
      for (var bi = 0; bi < dataBlocks.length; bi++) {
        if (d < dataBlocks[bi].length) finalCodewords.push(dataBlocks[bi][d]);
      }
    }
    for (var e = 0; e < eccPerBlock; e++) {
      for (var bj = 0; bj < eccBlocks.length; bj++) {
        finalCodewords.push(eccBlocks[bj][e]);
      }
    }

    return finalCodewords;
  }

  function createMatrix(size) {
    var modules = new Array(size);
    var isFunc = new Array(size);
    for (var r = 0; r < size; r++) {
      modules[r] = new Array(size);
      isFunc[r] = new Array(size);
      for (var c = 0; c < size; c++) {
        modules[r][c] = false;
        isFunc[r][c] = false;
      }
    }
    return { size: size, modules: modules, isFunc: isFunc };
  }

  function setFunc(mat, r, c, dark) {
    if (r < 0 || c < 0 || r >= mat.size || c >= mat.size) return;
    mat.modules[r][c] = !!dark;
    mat.isFunc[r][c] = true;
  }

  function drawFinder(mat, top, left) {
    for (var dr = -1; dr <= 7; dr++) {
      for (var dc = -1; dc <= 7; dc++) {
        var r = top + dr;
        var c = left + dc;
        if (r < 0 || c < 0 || r >= mat.size || c >= mat.size) continue;
        var inBorder = dr === -1 || dr === 7 || dc === -1 || dc === 7;
        var outerRing = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        var innerCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(mat, r, c, !inBorder && (outerRing || innerCore));
      }
    }
  }

  function drawAlignment(mat, cr, cc) {
    for (var dr = -2; dr <= 2; dr++) {
      for (var dc = -2; dc <= 2; dc++) {
        var dist = Math.max(Math.abs(dr), Math.abs(dc));
        setFunc(mat, cr + dr, cc + dc, dist === 2 || dist === 0);
      }
    }
  }

  function bchFormatInfo(mask) {
    // ECC M = 00 -> 5-bit data: (0 << 3) | mask
    var data = mask & 7;
    var rem = data << 10;
    var poly = 0x537;
    for (var i = 4; i >= 0; i--) {
      if ((rem >>> (i + 10)) & 1) {
        rem ^= poly << i;
      }
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function bchVersionInfo(version) {
    var rem = version << 12;
    var poly = 0x1f25;
    for (var i = 5; i >= 0; i--) {
      if ((rem >>> (i + 12)) & 1) {
        rem ^= poly << i;
      }
    }
    return (version << 12) | rem;
  }

  function drawFormatInfo(mat, mask) {
    var bits = bchFormatInfo(mask);
    var size = mat.size;
    for (var i = 0; i < 15; i++) {
      var dark = ((bits >>> i) & 1) === 1;
      if (i < 6) {
        setFunc(mat, 8, i, dark);
      } else if (i < 8) {
        setFunc(mat, 8, i + 1, dark);
      } else if (i === 8) {
        setFunc(mat, 7, 8, dark);
      } else {
        setFunc(mat, 14 - i, 8, dark);
      }

      if (i < 7) {
        setFunc(mat, size - 1 - i, 8, dark);
      } else {
        setFunc(mat, 8, size - 15 + i, dark);
      }
    }
  }

  function drawVersionInfo(mat, version) {
    if (version < 7) return;
    var bits = bchVersionInfo(version);
    var size = mat.size;
    for (var i = 0; i < 18; i++) {
      var dark = ((bits >>> i) & 1) === 1;
      var r = Math.floor(i / 3);
      var c = (i % 3) + size - 11;
      setFunc(mat, r, c, dark);
      setFunc(mat, c, r, dark);
    }
  }

  function placeDataBits(mat, codewords) {
    var size = mat.size;
    var bitIdx = 0;
    var totalBits = codewords.length * 8;
    var up = true;

    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var step = 0; step < size; step++) {
        var r = up ? size - 1 - step : step;
        for (var dx = 0; dx < 2; dx++) {
          var c = right - dx;
          if (!mat.isFunc[r][c]) {
            var bit = false;
            if (bitIdx < totalBits) {
              var byte = codewords[bitIdx >>> 3];
              bit = ((byte >>> (7 - (bitIdx & 7))) & 1) === 1;
              bitIdx++;
            }
            mat.modules[r][c] = bit;
          }
        }
      }
      up = !up;
    }
  }

  function maskCondition(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2 + (r * c) % 3) === 0;
      case 6: return (((r * c) % 2 + (r * c) % 3) % 2) === 0;
      case 7: return (((r + c) % 2 + (r * c) % 3) % 2) === 0;
      default: return false;
    }
  }

  function applyMask(mat, mask) {
    var size = mat.size;
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        if (!mat.isFunc[r][c] && maskCondition(mask, r, c)) {
          mat.modules[r][c] = !mat.modules[r][c];
        }
      }
    }
  }

  function penaltyScore(mat) {
    var size = mat.size;
    var score = 0;

    // Rule 1: horizontal & vertical runs >= 5
    for (var r = 0; r < size; r++) {
      var runColorH = mat.modules[r][0];
      var runLenH = 1;
      var runColorV = mat.modules[0][r];
      var runLenV = 1;
      for (var c = 1; c < size; c++) {
        if (mat.modules[r][c] === runColorH) {
          runLenH++;
        } else {
          if (runLenH >= 5) score += 3 + (runLenH - 5);
          runColorH = mat.modules[r][c];
          runLenH = 1;
        }
        if (mat.modules[c][r] === runColorV) {
          runLenV++;
        } else {
          if (runLenV >= 5) score += 3 + (runLenV - 5);
          runColorV = mat.modules[c][r];
          runLenV = 1;
        }
      }
      if (runLenH >= 5) score += 3 + (runLenH - 5);
      if (runLenV >= 5) score += 3 + (runLenV - 5);
    }

    // Rule 2: 2x2 blocks
    for (var r2 = 0; r2 < size - 1; r2++) {
      for (var c2 = 0; c2 < size - 1; c2++) {
        var b = mat.modules[r2][c2];
        if (
          b === mat.modules[r2][c2 + 1] &&
          b === mat.modules[r2 + 1][c2] &&
          b === mat.modules[r2 + 1][c2 + 1]
        ) {
          score += 3;
        }
      }
    }

    // Rule 4: dark ratio
    var darkCount = 0;
    for (var r4 = 0; r4 < size; r4++) {
      for (var c4 = 0; c4 < size; c4++) {
        if (mat.modules[r4][c4]) darkCount++;
      }
    }
    var ratio = (darkCount * 100) / (size * size);
    score += Math.floor(Math.abs(ratio - 50) / 5) * 10;

    return score;
  }

  function generateMatrix(text) {
    var bytes = toUtf8Bytes(String(text || ''));
    var spec = selectVersion(bytes.length);
    var version = spec.version;
    var size = 17 + 4 * version;
    var codewords = buildCodewords(bytes, spec);

    var bestMat = null;
    var bestScore = Infinity;

    for (var mask = 0; mask < 8; mask++) {
      var mat = createMatrix(size);

      // Finder patterns
      drawFinder(mat, 0, 0);
      drawFinder(mat, 0, size - 7);
      drawFinder(mat, size - 7, 0);

      // Timing patterns
      for (var i = 8; i < size - 8; i++) {
        setFunc(mat, 6, i, i % 2 === 0);
        setFunc(mat, i, 6, i % 2 === 0);
      }

      // Alignment patterns
      var coords = spec.info[4];
      for (var a = 0; a < coords.length; a++) {
        for (var b = 0; b < coords.length; b++) {
          var ar = coords[a];
          var ac = coords[b];
          var overlapsFinder =
            (ar < 9 && ac < 9) ||
            (ar < 9 && ac > size - 9) ||
            (ar > size - 9 && ac < 9);
          if (!overlapsFinder) {
            drawAlignment(mat, ar, ac);
          }
        }
      }

      // Dark module
      setFunc(mat, 4 * version + 9, 8, true);

      drawFormatInfo(mat, mask);
      drawVersionInfo(mat, version);
      placeDataBits(mat, codewords);
      applyMask(mat, mask);

      var sc = penaltyScore(mat);
      if (sc < bestScore) {
        bestScore = sc;
        bestMat = mat;
      }
    }

    return {
      version: version,
      size: size,
      modules: bestMat.modules
    };
  }

  function renderToCanvas(canvas, text, options) {
    if (!canvas) return null;
    var opts = options || {};
    var quietZone = typeof opts.quietZone === 'number' ? opts.quietZone : 2;
    var fg = opts.fg || '#0B1226';
    var bg = opts.bg || '#FFFFFF';

    var qr = generateMatrix(text);
    var totalModules = qr.size + quietZone * 2;
    var width = canvas.width || 200;
    var height = canvas.height || 200;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    var cell = Math.floor(Math.min(width, height) / totalModules);
    if (cell < 1) cell = 1;
    var drawSize = cell * totalModules;
    var offsetX = Math.floor((width - drawSize) / 2);
    var offsetY = Math.floor((height - drawSize) / 2);

    ctx.fillStyle = fg;
    for (var r = 0; r < qr.size; r++) {
      for (var c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect(
            offsetX + (c + quietZone) * cell,
            offsetY + (r + quietZone) * cell,
            cell,
            cell
          );
        }
      }
    }
    return qr;
  }

  WPSPlane.QRCode = {
    generateMatrix: generateMatrix,
    renderToCanvas: renderToCanvas
  };
})(window);
