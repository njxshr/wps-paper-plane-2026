(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  // 三次贝塞尔曲线求值 B(t) 与一阶导切线 B'(t)
  function evalCubicBezier(p0, p1, p2, p3, t) {
    var u = 1 - t;
    var tt = t * t;
    var uu = u * u;
    var uuu = uu * u;
    var ttt = tt * t;

    var x = uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x;
    var y = uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y;

    var dx = 3 * uu * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * tt * (p3.x - p2.x);
    var dy = 3 * uu * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * tt * (p3.y - p2.y);

    return { x: x, y: y, dx: dx, dy: dy };
  }

  function estimateBezierLength(p0, p1, p2, p3) {
    var steps = 16;
    var len = 0;
    var prev = p0;
    for (var i = 1; i <= steps; i++) {
      var pt = evalCubicBezier(p0, p1, p2, p3, i / steps);
      len += Math.hypot(pt.x - prev.x, pt.y - prev.y);
      prev = pt;
    }
    return Math.max(120, len);
  }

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
    var customBgImage = WPSPlane.DATA.SKY_BG ? WPSPlane.Assets.preloadImage(WPSPlane.DATA.SKY_BG) : null;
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

    /**
     * 为巡航飞机生成随机曲线航线（4 种有机曲线：大 S 波浪、彩虹抛物弧、斜向俯冲拉升、空中大回环）
     */
    function buildRandomCruiseCurve(startPoint, startDir) {
      var minY = height * 0.14;
      var maxY = height * 0.76;
      var padX = 95;
      var goingRight = typeof startDir === 'boolean' ? startDir : (Math.random() < 0.5);
      var archetype = Math.floor(Math.random() * 4);

      var p0 = startPoint
        ? { x: startPoint.x, y: startPoint.y }
        : {
            x: goingRight ? -padX : width + padX,
            y: rand(minY + 20, maxY - 20)
          };

      var p3 = {
        x: goingRight ? width + padX : -padX,
        y: rand(minY + 15, maxY - 15)
      };

      var spanX = p3.x - p0.x;
      var p1, p2;

      if (archetype === 0) {
        // 1. 优美大 S 曲线
        var swing = rand(height * 0.22, height * 0.36) * (Math.random() < 0.5 ? 1 : -1);
        p1 = {
          x: p0.x + spanX * rand(0.24, 0.38),
          y: Math.max(minY - 40, Math.min(maxY + 40, p0.y + swing))
        };
        p2 = {
          x: p0.x + spanX * rand(0.62, 0.78),
          y: Math.max(minY - 40, Math.min(maxY + 40, p3.y - swing))
        };
      } else if (archetype === 1) {
        // 2. 高空彩虹大拱弧 / 低谷滑翔弧
        var archHigh = Math.random() < 0.55;
        var archY = archHigh ? rand(height * 0.05, height * 0.22) : rand(height * 0.64, height * 0.84);
        p1 = { x: p0.x + spanX * rand(0.25, 0.4), y: archY };
        p2 = { x: p0.x + spanX * rand(0.6, 0.75), y: archY + rand(-40, 40) };
      } else if (archetype === 2) {
        // 3. 俯冲拉升曲线
        p1 = {
          x: p0.x + spanX * rand(0.18, 0.35),
          y: rand(height * 0.55, height * 0.82)
        };
        p2 = {
          x: p0.x + spanX * rand(0.55, 0.82),
          y: rand(height * 0.1, height * 0.32)
        };
      } else {
        // 4. 宽幅盘旋绕弯曲线（中段优雅回弯）
        var midX = width * rand(0.32, 0.68);
        var highY = rand(height * 0.12, height * 0.32);
        var lowY = rand(height * 0.56, height * 0.78);
        p1 = { x: midX + (goingRight ? width * 0.2 : -width * 0.2), y: highY };
        p2 = { x: midX + (goingRight ? -width * 0.18 : width * 0.18), y: lowY };
      }

      return {
        p0: p0,
        p1: p1,
        p2: p2,
        p3: p3,
        t: 0,
        arcLen: estimateBezierLength(p0, p1, p2, p3),
        goingRight: goingRight
      };
    }

    /**
     * 为新起飞飞机生成从底部跑道优雅拐弯升空的随机曲线（告别直上直下）
     */
    function buildLaunchBurstCurve() {
      var startX = width * rand(0.22, 0.78);
      var startY = height * 0.88;
      var flyRight = startX < width * 0.5 ? (Math.random() < 0.75) : (Math.random() < 0.25);

      var p0 = { x: startX, y: startY };
      // 先朝一侧斜向加速爬升，再柔和反向甩出大弧线穿过屏幕中上部
      var bendX = flyRight ? rand(width * 0.14, width * 0.34) : -rand(width * 0.14, width * 0.34);
      var p1 = {
        x: Math.max(40, Math.min(width - 40, startX + bendX * 0.6)),
        y: height * rand(0.45, 0.62)
      };
      var p2 = {
        x: Math.max(40, Math.min(width - 40, startX - bendX * 0.45 + (flyRight ? width * 0.36 : -width * 0.36))),
        y: height * rand(0.14, 0.34)
      };
      var p3 = {
        x: flyRight ? width + 95 : -95,
        y: height * rand(0.22, 0.58)
      };

      return {
        p0: p0,
        p1: p1,
        p2: p2,
        p3: p3,
        t: 0,
        arcLen: estimateBezierLength(p0, p1, p2, p3),
        goingRight: flyRight
      };
    }

    function createPlaneEntity(plane, isBurst) {
      var cat = WPSPlane.DATA.getCategoryById(plane.category);
      var aircraft = WPSPlane.DATA.getAircraftForPlane(plane);
      var curve = isBurst ? buildLaunchBurstCurve() : buildRandomCruiseCurve();
      if (!isBurst) {
        // 初始散落在不同航线进度上
        curve.t = Math.random();
      }
      var pt = evalCubicBezier(curve.p0, curve.p1, curve.p2, curve.p3, curve.t);

      return {
        plane: plane,
        aircraft: aircraft,
        color: aircraft.color || cat.color,
        glow: cat.glow,
        curve: curve,
        x: pt.x,
        y: pt.y,
        vx: pt.dx,
        vy: pt.dy,
        baseSpeed: isBurst ? rand(175, 220) : rand(62, 108),
        cruiseSpeed: rand(64, 108),
        flutterPhase: Math.random() * Math.PI * 2,
        flutterFreq: rand(1.6, 2.7),
        bankPhase: Math.random() * Math.PI * 2,
        bankFreq: rand(0.55, 1.05),
        prevPitch: 0,
        angleKey: 'level',
        prevAngleKey: 'level',
        angleBlend: 1,
        angleLockUntil: 0,
        scale: isBurst ? 1.24 : rand(0.84, 1.12),
        trail: [],
        spotlightUntil: isBurst ? performance.now() + 6500 : 0,
        vortexAngle: Math.random() * Math.PI * 2,
        vortexRadius: 80 + Math.random() * 165
      };
    }

    function syncPlanes(planesList) {
      var maxCount = 26;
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
          existingMap[p.id].aircraft = WPSPlane.DATA.getAircraftForPlane(p);
          nextEntities.push(existingMap[p.id]);
        } else {
          nextEntities.push(createPlaneEntity(p, false));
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
          size: 2 + Math.random() * 3.4,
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
        found.aircraft = burstEnt.aircraft;
        found.color = burstEnt.color;
        found.curve = burstEnt.curve;
        found.x = burstEnt.x;
        found.y = burstEnt.y;
        found.vx = burstEnt.vx;
        found.vy = burstEnt.vy;
        found.baseSpeed = burstEnt.baseSpeed;
        found.scale = 1.22;
        found.trail = [];
        found.spotlightUntil = burstEnt.spotlightUntil;
      } else {
        entities.unshift(burstEnt);
        if (entities.length > 28) entities.pop();
      }
      spawnParticles(burstEnt.x, burstEnt.y, burstEnt.color, 26, 1.15);
      shockwaves.push({
        x: burstEnt.x,
        y: burstEnt.y,
        r: 10,
        maxR: 115,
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
        r: 14,
        maxR: 190,
        alpha: 1,
        color: '#FDE047',
        isCheers: true,
        label: '隔空干杯!'
      });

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
      if (!vortexMode) {
        // 退出抽奖漩涡后，将各架飞机平滑分散到不同随机曲线进度，避免聚集在中心
        for (var i = 0; i < entities.length; i++) {
          var ent = entities[i];
          var cur = { x: ent.x, y: ent.y };
          var spreadDir = (i % 2 === 0);
          var curve = buildRandomCruiseCurve(cur, spreadDir);
          // 赋予较大初始弧度向外优雅散开
          curve.p1.y = height * rand(0.12, 0.78);
          curve.p2.y = height * rand(0.12, 0.78);
          ent.curve = curve;
          ent.baseSpeed = rand(145, 210);
          ent.trail = [];
        }
      }
    }

    function setVenueFilter(venueId) {
      activeVenueFilter = venueId || null;
    }

    function setBackgroundImage(src) {
      if (!src) {
        customBgImage = null;
        return;
      }
      customBgImage = WPSPlane.Assets.preloadImage(src);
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
      if (customBgImage && customBgImage.complete && customBgImage.naturalWidth > 0) {
        // Cover fit 渲染极光星河跨年夜空背景图，叠加柔和暗色压层与闪烁微星以凸显卡通飞机
        var scale = Math.max(width / customBgImage.naturalWidth, height / customBgImage.naturalHeight);
        var dw = customBgImage.naturalWidth * scale;
        var dh = customBgImage.naturalHeight * scale;
        ctx.drawImage(customBgImage, (width - dw) / 2, (height - dh) / 2, dw, dh);

        var veil = ctx.createLinearGradient(0, 0, 0, height);
        veil.addColorStop(0, 'rgba(5, 10, 26, 0.28)');
        veil.addColorStop(0.55, 'rgba(6, 12, 30, 0.14)');
        veil.addColorStop(1, 'rgba(5, 10, 24, 0.48)');
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, width, height);

        // 叠加上空闪烁微星点，让极光夜空更有呼吸感
        for (var k = 0; k < 55; k++) {
          var st = stars[k];
          var sa = 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(nowSec * st.speed + st.phase));
          ctx.fillStyle = 'rgba(248, 250, 252, ' + sa.toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(st.x * width, st.y * height * 0.72, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // 默认深空微光渐变（待用户从 4 张候选中选定后再替换）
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
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(x1, baseY);
        ctx.quadraticCurveTo(mx, my, x2, baseY);
        ctx.stroke();
      }
      ctx.restore();
    }

    /**
     * 根据飞行曲线的实时俯仰角 (pitch) 与拐弯角速度 (turnRate)，
     * 动态选择最贴合立体姿态的 3D 纸飞机角度帧：
     *   climb / dive / bankTop / bankBottom / level
     */
    function pickTargetAngleKey(ent, pitch, turnRate, nowMs, nowSec) {
      if (vortexMode) {
        return Math.sin(nowSec * 3.0 + ent.bankPhase) >= 0 ? 'bankTop' : 'bankBottom';
      }
      // 刚起飞冲刺阶段优先展示立体爬升角
      if (ent.spotlightUntil > nowMs && ent.curve && ent.curve.t < 0.28) {
        return 'climb';
      }
      var absTurn = Math.abs(turnRate);
      if (absTurn > 0.34) {
        return turnRate > 0 ? 'bankBottom' : 'bankTop';
      }
      if (pitch < -0.20) {
        return 'climb';
      }
      if (pitch > 0.20) {
        return 'dive';
      }
      // 平飞巡航时根据柔和相位周期微翻机翼，让立体纸飞机在空中更生动
      var wave = Math.sin(nowSec * ent.bankFreq + ent.bankPhase);
      if (wave > 0.62) return 'bankTop';
      if (wave < -0.68) return 'bankBottom';
      return 'level';
    }

    function drawCartoonPlane(ent, nowMs, nowSec, dt) {
      var dim = activeVenueFilter && ent.plane.venueId !== activeVenueFilter;
      var alpha = dim ? 0.2 : 0.98;

      // 柔光曲线尾迹丝带
      if (ent.trail.length > 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (var t = 1; t < ent.trail.length; t++) {
          var ratio = t / ent.trail.length;
          ctx.strokeStyle = ent.color;
          ctx.globalAlpha = ratio * 0.36 * alpha;
          ctx.lineWidth = 1.2 + ratio * 3.0;
          ctx.beginPath();
          ctx.moveTo(ent.trail[t - 1].x, ent.trail[t - 1].y);
          ctx.lineTo(ent.trail[t].x, ent.trail[t].y);
          ctx.stroke();
        }
        ctx.restore();
      }

      var dx = ent.vx;
      var dy = ent.vy;
      var flyingLeft = dx < 0;
      var pitch = Math.atan2(dy, Math.abs(dx) || 0.001);
      var clampedPitch = Math.max(-0.56, Math.min(0.56, pitch));
      var turnRate = (pitch - ent.prevPitch) / Math.max(0.016, dt || 0.016);
      ent.prevPitch = pitch;

      // 视角切换带轻度防抖锁定（0.45s），避免临界角闪烁；切换时做 0.22s 交叉淡入淡出
      if (nowMs >= ent.angleLockUntil) {
        var desiredKey = pickTargetAngleKey(ent, clampedPitch, turnRate, nowMs, nowSec);
        if (desiredKey !== ent.angleKey) {
          ent.prevAngleKey = ent.angleKey;
          ent.angleKey = desiredKey;
          ent.angleBlend = 0;
          ent.angleLockUntil = nowMs + 480;
        }
      }
      if (ent.angleBlend < 1) {
        ent.angleBlend = Math.min(1, ent.angleBlend + (dt || 0.016) * 4.5);
      }

      // 3D 多角度帧本身已经自带真实俯仰透视，只叠加轻微残差旋转让动作丝滑自然
      var residualRot = clampedPitch * (ent.angleKey === 'climb' || ent.angleKey === 'dive' ? 0.34 : 0.62);
      var bob = Math.sin(nowSec * ent.flutterFreq + ent.flutterPhase) * 2.6;

      var frames = ent.aircraft.frames || {};
      var curSrc = frames[ent.angleKey] || ent.aircraft.src;
      var prevSrc = frames[ent.prevAngleKey] || curSrc;
      var curSprite = WPSPlane.Assets.getLoadedImage(curSrc) || WPSPlane.Assets.getLoadedImage(ent.aircraft.src);
      var prevSprite = WPSPlane.Assets.getLoadedImage(prevSrc);

      var drawW = (ent.aircraft.baseWidth || 74) * ent.scale;

      ctx.save();
      ctx.translate(ent.x, ent.y + bob);
      if (flyingLeft) {
        ctx.scale(-1, 1);
      }
      ctx.rotate(residualRot);
      ctx.shadowColor = ent.color;
      ctx.shadowBlur = ent.spotlightUntil > nowMs ? 22 : 11;

      if (curSprite) {
        var curH = drawW * (curSprite.naturalHeight / curSprite.naturalWidth);
        if (ent.angleBlend < 1 && prevSprite && prevSprite !== curSprite) {
          var prevH = drawW * (prevSprite.naturalHeight / prevSprite.naturalWidth);
          ctx.globalAlpha = alpha * (1 - ent.angleBlend);
          ctx.drawImage(prevSprite, -drawW / 2, -prevH / 2, drawW, prevH);
          ctx.globalAlpha = alpha * ent.angleBlend;
          ctx.drawImage(curSprite, -drawW / 2, -curH / 2, drawW, curH);
        } else {
          ctx.globalAlpha = alpha;
          ctx.drawImage(curSprite, -drawW / 2, -curH / 2, drawW, curH);
        }
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = ent.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, drawW * 0.32, drawW * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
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
      var by = Math.max(76, ent.y - 46);

      var fade = Math.min(1, (ent.spotlightUntil - nowMs) / 1000);
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = 'rgba(13, 21, 46, 0.9)';
      ctx.strokeStyle = ent.color;
      ctx.lineWidth = 1.4;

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
          ent.vortexAngle += dt * 3.6;
          var targetR = 78 + (i % 6) * 28;
          ent.vortexRadius += (targetR - ent.vortexRadius) * dt * 2.5;
          var tx = cx + Math.cos(ent.vortexAngle) * ent.vortexRadius;
          var ty = cy + Math.sin(ent.vortexAngle) * ent.vortexRadius * 0.6;
          ent.vx = (tx - ent.x) * 6;
          ent.vy = (ty - ent.y) * 6;
          ent.x += ent.vx * dt;
          ent.y += ent.vy * dt;
        } else {
          // 沿三次贝塞尔随机曲线按近似恒定弧长速度前进
          var curSpeed = ent.spotlightUntil > nowMs
            ? ent.baseSpeed
            : (ent.baseSpeed += (ent.cruiseSpeed - ent.baseSpeed) * dt * 0.8);
          var c = ent.curve;
          var evalNow = evalCubicBezier(c.p0, c.p1, c.p2, c.p3, c.t);
          var tangentLen = Math.hypot(evalNow.dx, evalNow.dy) || c.arcLen;
          var dtParam = (curSpeed * dt) / Math.max(120, tangentLen);
          c.t += Math.min(0.04, dtParam);

          if (c.t >= 1) {
            // 到达边界后生成一条全新的随机曲线航线
            ent.curve = buildRandomCruiseCurve();
            ent.trail = [];
            ent.scale = rand(0.76, 1.06);
            c = ent.curve;
          }

          var nextPt = evalCubicBezier(c.p0, c.p1, c.p2, c.p3, c.t);
          ent.x = nextPt.x;
          ent.y = nextPt.y;
          ent.vx = nextPt.dx;
          ent.vy = nextPt.dy;
        }

        ent.trail.push({ x: ent.x, y: ent.y });
        if (ent.trail.length > 18) ent.trail.shift();

        drawCartoonPlane(ent, nowMs, nowSec, dt);
      }

      // 第二遍统一绘制聚光气泡，确保气泡始终浮在所有卡通飞机之上不被遮挡
      for (var s = 0; s < entities.length; s++) {
        if (entities[s].spotlightUntil > nowMs) {
          drawSpotlightTag(entities[s], nowMs);
        }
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

      // 更新与绘制冲击波（干杯时搭配定制香槟插画）
      var cheersSprite = WPSPlane.Assets.getLoadedImage(WPSPlane.DATA.UI_ICONS.cheers);
      for (var w = shockwaves.length - 1; w >= 0; w--) {
        var sw = shockwaves[w];
        sw.r += (sw.maxR - sw.r) * dt * 3.4 + 28 * dt;
        sw.alpha -= dt * 0.8;
        if (sw.alpha <= 0) {
          shockwaves.splice(w, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();

        if (sw.isCheers && cheersSprite) {
          ctx.drawImage(cheersSprite, sw.x - 28, sw.y - 54, 56, 56);
        }
        if (sw.label) {
          ctx.font = '800 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillStyle = '#FDE047';
          ctx.textAlign = 'center';
          ctx.fillText(sw.label, sw.x, sw.y + 24);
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
      var bestDist = 44;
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
      setBackgroundImage: setBackgroundImage,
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
