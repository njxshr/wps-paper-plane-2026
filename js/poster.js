(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  function wrapLines(ctx, text, maxWidth) {
    var chars = Array.from(String(text || ''));
    var lines = [];
    var line = '';
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (ch === '\n') {
        lines.push(line);
        line = '';
        continue;
      }
      var test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function generate(plane, actionLabel) {
    var width = 750;
    var height = 1080;
    var canvas = global.document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext('2d');

    var cat = WPSPlane.DATA.getCategoryById(plane.category);
    var fromVenue = WPSPlane.DATA.getVenueById(plane.venueId);
    var targetLabel =
      !plane.targetVenueId || plane.targetVenueId === 'all'
        ? '全公司跨会场云端'
        : WPSPlane.DATA.getVenueById(plane.targetVenueId).shortName;

    // 背景星空渐变
    var bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#070C1E');
    bg.addColorStop(0.5, '#101B3E');
    bg.addColorStop(1, '#060916');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // 极光光晕
    var glow = ctx.createRadialGradient(width * 0.72, 240, 20, width * 0.72, 240, 380);
    glow.addColorStop(0, cat.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // 装饰星点
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (var i = 0; i < 65; i++) {
      var sx = ((i * 137) % 710) + 20;
      var sy = ((i * 251) % 1020) + 20;
      var sr = (i % 3) + 1;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 顶部品牌标
    ctx.fillStyle = '#93C5FD';
    ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('KINGSOFT OFFICE · 2026 跨会场年会', 60, 86);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 46px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('纸飞机隔空干杯', 60, 148);

    // 中央折纸插画
    ctx.save();
    ctx.translate(width / 2, 290);
    ctx.rotate(-0.14);
    ctx.shadowColor = cat.color;
    ctx.shadowBlur = 34;

    ctx.fillStyle = cat.color;
    ctx.beginPath();
    ctx.moveTo(130, -20);
    ctx.lineTo(-110, -85);
    ctx.lineTo(-42, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(130, -20);
    ctx.lineTo(-42, 0);
    ctx.lineTo(-92, 74);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.moveTo(130, -20);
    ctx.lineTo(-42, 0);
    ctx.lineTo(-56, 30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 卡片正文区
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 48, 0.84)';
    ctx.strokeStyle = cat.color;
    ctx.lineWidth = 2.5;
    roundRect(ctx, 56, 410, width - 112, 470, 28);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 分类胶囊
    ctx.save();
    ctx.fillStyle = cat.color;
    roundRect(ctx, 92, 448, 178, 42, 21);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(cat.icon + ' ' + cat.label, 114, 476);
    ctx.restore();

    // 时空邮戳
    ctx.fillStyle = '#FDE047';
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText((actionLabel || '跨会场留念') + ' · ' + fromVenue.date, 292, 476);

    // 留言文字换行
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 34px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    var lines = wrapLines(ctx, plane.message, width - 190);
    var textY = 556;
    for (var l = 0; l < Math.min(lines.length, 5); l++) {
      ctx.fillText(lines[l], 92, textY + l * 52);
    }

    // 航线与署名
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(92, 790);
    ctx.lineTo(width - 92, 790);
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('✈️ ' + fromVenue.shortName + '  →  ' + targetLabel, 92, 835);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('放飞人：' + plane.author + '    |    🥂 已干杯 ' + (plane.cheers || 0) + ' 次', 92, 868);

    // 底部印章
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('分头办年会 · 隔空一起玩 · 2026 金山办公', 60, 976);

    ctx.fillStyle = '#FDE047';
    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('🥂 干杯！愿来年灵感常伴、文档永存', 60, 1018);

    return canvas.toDataURL('image/png');
  }

  WPSPlane.Poster = {
    generate: generate
  };
})(window);
