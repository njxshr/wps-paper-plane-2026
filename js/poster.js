(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  function wrapLines(ctx, text, maxWidth) {
    // 保持连续英文单词和数字（如 2026、WPS、Ctrl+S）不断行拆分，中文逐字自然换行
    var tokens = String(text || '').match(/[A-Za-z0-9._+-]+|[\s\S]/g) || [];
    var lines = [];
    var line = '';
    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i];
      if (tok === '\n') {
        lines.push(line);
        line = '';
        continue;
      }
      var test = line + tok;
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        lines.push(line);
        line = tok === ' ' ? '' : tok;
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
    var aircraft = WPSPlane.DATA.getAircraftForPlane(plane);
    var fromVenue = WPSPlane.DATA.getVenueById(plane.venueId);
    var targetLabel =
      !plane.targetVenueId || plane.targetVenueId === 'all'
        ? '全公司跨会场云端'
        : WPSPlane.DATA.getVenueById(plane.targetVenueId).shortName;

    // 背景：优先铺满极光星河夜空背景图 + 暗蓝压层，未加载时平滑降级为星空渐变
    var bgImg = WPSPlane.Assets.getLoadedImage(WPSPlane.DATA.SKY_BG);
    if (bgImg) {
      var bgScale = Math.max(width / bgImg.naturalWidth, height / bgImg.naturalHeight);
      var bdw = bgImg.naturalWidth * bgScale;
      var bdh = bgImg.naturalHeight * bgScale;
      ctx.drawImage(bgImg, (width - bdw) / 2, (height - bdh) / 2, bdw, bdh);
      var overlay = ctx.createLinearGradient(0, 0, 0, height);
      overlay.addColorStop(0, 'rgba(6, 10, 25, 0.45)');
      overlay.addColorStop(0.45, 'rgba(7, 12, 30, 0.32)');
      overlay.addColorStop(1, 'rgba(5, 9, 22, 0.72)');
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, width, height);
    } else {
      var bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#070C1E');
      bg.addColorStop(0.5, '#101B3E');
      bg.addColorStop(1, '#060916');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
    }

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

    // 顶部品牌标与徽章图
    var brandImg = WPSPlane.Assets.getLoadedImage(WPSPlane.DATA.UI_ICONS.brand);
    if (brandImg) {
      ctx.drawImage(brandImg, 60, 58, 86, 86);
    }

    ctx.fillStyle = '#93C5FD';
    ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('KINGSOFT OFFICE · 2026 跨会场年会', brandImg ? 164 : 60, 88);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 44px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('纸飞机隔空干杯', brandImg ? 164 : 60, 142);

    // 中央立体 3D 纸飞机插画（采用 bankTop 宽翼俯角帧呈现强烈立体感）
    var heroSrc = (aircraft.frames && aircraft.frames.bankTop) ? aircraft.frames.bankTop : aircraft.src;
    var planeImg = WPSPlane.Assets.getLoadedImage(heroSrc) || WPSPlane.Assets.getLoadedImage(aircraft.src);
    ctx.save();
    ctx.translate(width / 2, 286);
    ctx.rotate(-0.1);
    ctx.shadowColor = aircraft.color || cat.color;
    ctx.shadowBlur = 32;
    if (planeImg) {
      var pw = 310;
      var ph = pw * (planeImg.naturalHeight / planeImg.naturalWidth);
      ctx.drawImage(planeImg, -pw / 2, -ph / 2, pw, ph);
    }
    ctx.restore();

    // 卡片正文区
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 48, 0.86)';
    ctx.strokeStyle = cat.color;
    ctx.lineWidth = 2.5;
    roundRect(ctx, 56, 412, width - 112, 468, 28);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 分类胶囊
    ctx.save();
    ctx.fillStyle = cat.color;
    roundRect(ctx, 92, 448, 152, 42, 21);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(cat.label, 128, 476);
    ctx.restore();

    // 时空邮戳
    ctx.fillStyle = '#FDE047';
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText((actionLabel || '跨会场留念') + ' · ' + fromVenue.date, 266, 476);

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
    ctx.font = '600 23px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('机型：' + aircraft.name + '  |  ' + fromVenue.shortName + ' → ' + targetLabel, 92, 832);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('放飞人：' + plane.author + '    |    已隔空干杯 ' + (plane.cheers || 0) + ' 次', 92, 866);

    // 底部印章与定制香槟插画
    var cheersImg = WPSPlane.Assets.getLoadedImage(WPSPlane.DATA.UI_ICONS.cheers);
    if (cheersImg) {
      ctx.drawImage(cheersImg, 58, 944, 72, 72);
    }

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('分头办年会 · 隔空一起玩 · 2026 金山办公', cheersImg ? 142 : 60, 974);

    ctx.fillStyle = '#FDE047';
    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('隔空干杯！愿来年灵感常伴、文档永存', cheersImg ? 142 : 60, 1014);

    return canvas.toDataURL('image/png');
  }

  WPSPlane.Poster = {
    generate: generate
  };
})(window);
