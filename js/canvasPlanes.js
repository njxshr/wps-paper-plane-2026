(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  function createEngine(canvas, options) {
    var opts = options || {};
    var ctx = canvas.getContext('2d');
    var width = 800;
    var height = 600;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);

    var stars = [];
    var entities = [];
    var particles = [];
    var shockwaves = [];
    var vortexMode = false;
    var activeVenueFilter = null;
    var rafId = null;
    var lastTime = performance.now();

    function initStars() {
      stars = [];
      for (var i = 0; i < 110; i++) {
        stars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.6 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.8
        });
      }
    }

    function createPlaneEntity(plane, isBurst) {
      var cat = WPSPlane.DATA.getCategoryById(plane.category);
      var fromLeft = Math.random() < 0.5;
      var x = isBurst ? width * (0.42 + Math.random() * 0.16) : (fromLeft ? -40 - Math.random() * 160 : width + 40 + Math.random() * 160);
      var y = isBurst ? height * 0.82 : height * (0.16 + Math.random() * 0.58);
      var speed = isBurst ? 190 + Math.random() * 50 : 48 + Math.random() * 44;
      var angle = isBurst
        ? -Math.PI / 2 + (Math.random() - 0.5) * 0.65
        : (fromLeft ? (Math.random() - 0.5) * 0.36 : Math.PI + (Math.random() - 0.5) * 0.36);

      return {
        plane: plane,
        color: cat.color,
        glow: cat.glow,
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        baseSpeed: speed,
        waveOffset: Math.random() * Math.PI * 2,
        scale: isBurst ? 1.32 : 0.85 + Math.random() * 0.42,
        trail: [],
        spotlightUntil: isBurst ? performance.now() + 6200 : 0,
        vortexAngle: Math.random() * Math.PI * 2,
        vortexRadius: 80 + Math.random() * 160
      };
    }

    function syncPlanes(planesList) {
      var maxCount = 34;
      var desired = (planesList || []).slice(0, maxCount);
      var existingMap = {};
      for (var i = 0; i < entities.length; i++) {
        existingMap[entities[i].plane.id] = entities[i];
      }
      var nextEntities = [];
      for (var j = 0; j < desired.length; j++) {
        var p = desired[j];
        if (existingMap[p.id]) {
          existingMap[p.id].plane = p;
          nextEntities.push(existingMap[p.id]);
        } else {
          var ent = createPlaneEntity(p, false);
          ent.x = Math.random() * width;
          ent.y = height * (0.15 + Math.random() * 0.62);
          nextEntities.push(ent);
        }
      }
      entities = nextEntities;
    }

    function spawnParticles(x, y, color, count, speedScale) {
      var n = count || 18;
      var sc = speedScale || 1;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2;
        var sp = (40 + Math.random() * 170) * sc;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 20,
          life: 1,
          decay: 0.7 + Math.random() * 0.8,
          size: 2 + Math.random() * 3.2,
          color: color
        });
      }
    }

    function spawnPlaneBurst(plane) {
      if (!plane) return;
      var found = null;
      for (var i = 0; i < entities.length; i++) {
        if (entities[i].plane.id === plane.id) {
          found = entities[i];
          break;
        }
      }
      var burstEnt = createPlaneEntity(plane, true);
      if (found) {
        found.x = burstEnt.x;
        found.y = burstEnt.y;
        found.vx = burstEnt.vx;
        found.vy = burstEnt.vy;
        found.scale = 1.35;
        found.trail = [];
        found.spotlightUntil = burstEnt.spotlightUntil;
      } else {
        entities.unshift(burstEnt);
        if (entities.length > 36) entities.pop();
      }
      spawnParticles(burstEnt.x, burstEnt.y, burstEnt.color, 26, 1.15);
      shockwaves.push({
        x: burstEnt.x,
        y: burstEnt.y,
        r: 8,
        maxR: 110,
        alpha: 0.9,
        color: burstEnt.color
      });
    }

    function triggerCheersBurst(fromVenueId, toVenueId) {
      var cx = width * (0.35 + Math.random() * 0.3);
      var cy = height * (0.32 + Math.random() * 0.22);
      var colors = ['#FDE047', '#F59E0B', '#38BDF8', '#FF5A36'];
      for (var i = 0; i < 48; i++) {
        spawnParticles(cx, cy, colors[i % colors.length], 1, 1.45);
      }
      shockwaves.push({
        x: cx,
        y: cy,
        r: 12,
        maxR: 185,
        alpha: 1,
        color: '#FDE047',
        label: '🥂 隔空干杯!'
      });

      // 从底部对应会场位置发射两道礼花弧光粒子
      var venues = WPSPlane.DATA.VENUES;
      for (var v = 0; v < venues.length; v++) {
        if (venues[v].id === fromVenueId || venues[v].id === toVenueId || toVenueId === 'all') {
          var vx = ((v + 0.5) / venues.length) * width;
          var vy = height * 0.84;
          spawnParticles(vx, vy, venues[v].color, 10, 0.9);
        }
      }
    }

    function triggerConfetti() {
      var colors = ['#FDE047', '#2D7FF9', '#10B981', '#FF5A36', '#8B5CF6', '#F472B6'];
      for (var i = 0; i < 72; i++) {
        particles.push({
          x: width * (0.2 + Math.random() * 0.6),
          y: height * (0.2 + Math.random() * 0.25),
          vx: (Math.random() - 0.5) * 280,
          vy: -120 - Math.random() * 180,
          life: 1.5,
          decay: 0.5 + Math.random() * 0.35,
          size: 4 + Math.random() * 4,
          color: colors[i % colors.length],
          gravity: 240
        });
      }
    }

    function setVortexMode(active) {
      vortexMode = !!active;
    }

    function setVenueFilter(venueId) {
      activeVenueFilter = venueId || null;
    }

    function resize() {
      var rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(240, Math.floor(rect.height));
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawBackground(nowSec) {
      // 深空微光渐变
      var grad = ctx.createRadialGradient(width * 0.5, height * 0.32, 30, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
      grad.addColorStop(0, 'rgba(37, 68, 145, 0.38)');
      grad.addColorStop(0.5, 'rgba(13, 21, 46, 0.25)');
      grad.addColorStop(1, 'rgba(4, 7, 17, 0.96)');
      ctx.fillStyle = '#060A17';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // 闪烁星点
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(nowSec * s.speed + s.phase));
        ctx.fillStyle = 'rgba(226, 232, 240, ' + alpha.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 底部跨会场航线弧光
      var venues = WPSPlane.DATA.VENUES;
      var baseY = height * 0.85;
      ctx.save();
      for (var v = 0; v < venues.length - 1; v++) {
        var x1 = ((v + 0.5) / venues.length) * width;
        var x2 = ((v + 1.5) / venues.length) * width;
        var mx = (x1 + x2) / 2;
        var my = baseY - 38 - (v % 2) * 18;
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.18)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(x1, baseY);
        ctx.quadraticCurveTo(mx, my, x2, baseY);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawOrigamiPlane(ent, nowMs) {
      var dim = activeVenueFilter && ent.plane.venueId !== activeVenueFilter;
      var alpha = dim ? 0.22 : 0.96;

      // 拖尾丝带
      if (ent.trail.length > 1) {
        ctx.save();
        for (var t = 1; t < ent.trail.length; t++) {
          var ratio = t / ent.trail.length;
          ctx.strokeStyle = ent.color;
          ctx.globalAlpha = ratio * 0.32 * alpha;
          ctx.lineWidth = 1 + ratio * 2.2;
          ctx.beginPath();
          ctx.moveTo(ent.trail[t - 1].x, ent.trail[t - 1].y);
          ctx.lineTo(ent.trail[t].x, ent.trail[t].y);
          ctx.stroke();
        }
        ctx.restore();
      }

      var angle = Math.atan2(ent.vy, ent.vx);
      var s = 15 * ent.scale;

      ctx.save();
      ctx.translate(ent.x, ent.y);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha;
      ctx.shadowColor = ent.color;
      ctx.shadowBlur = ent.spotlightUntil > nowMs ? 22 : 10;

      // 上翼
      ctx.fillStyle = ent.color;
      ctx.beginPath();
      ctx.moveTo(s * 1.25, 0);
      ctx.lineTo(-s * 0.95, -s * 0.72);
      ctx.lineTo(-s * 0.45, 0);
      ctx.closePath();
      ctx.fill();

      // 下翼
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(s * 1.25, 0);
      ctx.lineTo(-s * 0.45, 0);
      ctx.lineTo(-s * 0.85, s * 0.68);
      ctx.closePath();
      ctx.fill();

      // 中心折痕阴影
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.beginPath();
      ctx.moveTo(s * 1.25, 0);
      ctx.lineTo(-s * 0.45, 0);
      ctx.lineTo(-s * 0.62, s * 0.25);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      // 新起飞聚光气泡
      if (ent.spotlightUntil > nowMs) {
        drawSpotlightTag(ent, nowMs);
      }
    }

    function drawSpotlightTag(ent, nowMs) {
      var venue = WPSPlane.DATA.getVenueById(ent.plane.venueId);
      var preview = ent.plane.message.length > 18 ? ent.plane.message.slice(0, 18) + '…' : ent.plane.message;
      var text = venue.city + ' · ' + ent.plane.author + '：' + preview;

      ctx.save();
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      var textW = ctx.measureText(text).width;
      var padX = 12;
      var boxW = textW + padX * 2;
      var boxH = 26;
      var bx = Math.max(12, Math.min(width - boxW - 12, ent.x - boxW / 2));
      var by = Math.max(76, ent.y - 38);

      var fade = Math.min(1, (ent.spotlightUntil - nowMs) / 1000);
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = 'rgba(13, 21, 46, 0.88)';
      ctx.strokeStyle = ent.color;
      ctx.lineWidth = 1.2;

      roundRect(ctx, bx, by, boxW, boxH, 13);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + padX, by + boxH / 2 + 0.5);
      ctx.restore();
    }

    function roundRect(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.lineTo(x + w - r, y);
      c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r);
      c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    }

    function tick(nowMs) {
      var dt = Math.min(0.05, (nowMs - lastTime) / 1000);
      lastTime = nowMs;
      var nowSec = nowMs / 1000;

      drawBackground(nowSec);

      var cx = width / 2;
      var cy = height * 0.48;

      for (var i = 0; i < entities.length; i++) {
        var ent = entities[i];

        if (vortexMode) {
          ent.vortexAngle += dt * 3.8;
          var targetR = 70 + (i % 6) * 26;
          ent.vortexRadius += (targetR - ent.vortexRadius) * dt * 2.5;
          var tx = cx + Math.cos(ent.vortexAngle) * ent.vortexRadius;
          var ty = cy + Math.sin(ent.vortexAngle) * ent.vortexRadius * 0.62;
          ent.vx = (tx - ent.x) * 6;
          ent.vy = (ty - ent.y) * 6;
          ent.x += ent.vx * dt;
          ent.y += ent.vy * dt;
        } else {
          // 平滑巡航 + 柔和气流起伏
          ent.vy += Math.sin(nowSec * 1.4 + ent.waveOffset) * 14 * dt;
          var speed = Math.hypot(ent.vx, ent.vy) || 1;
          var targetSpeed = ent.spotlightUntil > nowMs ? ent.baseSpeed * 1.15 : ent.baseSpeed;
          var factor = 1 + ((targetSpeed - speed) / speed) * dt * 1.6;
          ent.vx *= factor;
          ent.vy *= factor;

          ent.x += ent.vx * dt;
          ent.y += ent.vy * dt;

          // 上下安全回弹
          if (ent.y < height * 0.14) ent.vy = Math.abs(ent.vy) + 12;
          if (ent.y > height * 0.78) ent.vy = -Math.abs(ent.vy) - 12;

          // 左右环绕
          if (ent.x > width + 80) ent.x = -70;
          if (ent.x < -80) ent.x = width + 70;
        }

        ent.trail.push({ x: ent.x, y: ent.y });
        if (ent.trail.length > 14) ent.trail.shift();

        drawOrigamiPlane(ent, nowMs);
      }

      // 更新与绘制粒子
      for (var p = particles.length - 1; p >= 0; p--) {
        var pt = particles[p];
        pt.life -= pt.decay * dt;
        if (pt.life <= 0) {
          particles.splice(p, 1);
          continue;
        }
        if (pt.gravity) pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 更新与绘制冲击波
      for (var w = shockwaves.length - 1; w >= 0; w--) {
        var sw = shockwaves[w];
        sw.r += (sw.maxR - sw.r) * dt * 3.4 + 28 * dt;
        sw.alpha -= dt * 0.85;
        if (sw.alpha <= 0) {
          shockwaves.splice(w, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();

        if (sw.label) {
          ctx.font = '800 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillStyle = '#FDE047';
          ctx.textAlign = 'center';
          ctx.fillText(sw.label, sw.x, sw.y - 10);
        }
        ctx.restore();
      }

      rafId = global.requestAnimationFrame(tick);
    }

    canvas.addEventListener('click', function (e) {
      if (typeof opts.onPlaneClick !== 'function') return;
      var rect = canvas.getBoundingClientRect();
      var cx = e.clientX - rect.left;
      var cy = e.clientY - rect.top;

      var best = null;
      var bestDist = 34;
      for (var i = entities.length - 1; i >= 0; i--) {
        var d = Math.hypot(entities[i].x - cx, entities[i].y - cy);
        if (d < bestDist) {
          bestDist = d;
          best = entities[i].plane;
        }
      }
      if (best) {
        opts.onPlaneClick(best);
      }
    });

    initStars();
    resize();

    if (typeof global.ResizeObserver === 'function' && canvas.parentElement) {
      var ro = new global.ResizeObserver(resize);
      ro.observe(canvas.parentElement);
    } else {
      global.addEventListener('resize', resize);
    }

    rafId = global.requestAnimationFrame(tick);

    return {
      syncPlanes: syncPlanes,
      spawnPlaneBurst: spawnPlaneBurst,
      triggerCheersBurst: triggerCheersBurst,
      triggerConfetti: triggerConfetti,
      setVortexMode: setVortexMode,
      setVenueFilter: setVenueFilter,
      resize: resize,
      destroy: function () {
        if (rafId) global.cancelAnimationFrame(rafId);
      }
    };
  }

  WPSPlane.CanvasEngine = {
    create: createEngine
  };
})(window);
