(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  function createScreenView(options) {
    var opts = options || {};
    var engine = opts.engine;
    var onToast = opts.onToast || function () {};
    var onOpenPoster = opts.onOpenPoster || function () {};

    var barrageLayer = document.getElementById('barrage-layer');
    var kpiPlanes = document.getElementById('kpi-planes');
    var kpiCheers = document.getElementById('kpi-cheers');
    var kpiVenues = document.getElementById('kpi-venues');

    var miniQrCard = document.getElementById('mini-qr-card');
    var miniQrCanvas = document.getElementById('mini-qr-canvas');
    var copyMobileLinkBtn = document.getElementById('copy-mobile-link-btn');

    var venueStrip = document.getElementById('venue-strip');
    var hostDock = document.getElementById('host-dock');
    var hostDockToggle = document.getElementById('host-dock-toggle');
    var btnOpenLottery = document.getElementById('btn-open-lottery');
    var btnGlobalCheers = document.getElementById('btn-global-cheers');
    var btnGlobalCheersLabel = document.getElementById('btn-global-cheers-label');
    var btnToggleSim = document.getElementById('btn-toggle-sim');
    var btnToggleSimLabel = document.getElementById('btn-toggle-sim-label');
    var btnOpenQr = document.getElementById('btn-open-qr');
    var btnFullscreen = document.getElementById('btn-fullscreen');
    var btnDockSound = document.getElementById('btn-dock-sound');
    var btnDockSoundLabel = document.getElementById('btn-dock-sound-label');
    var btnResetDemo = document.getElementById('btn-reset-demo');

    // Lottery Modal elements
    var lotteryModal = document.getElementById('lottery-modal');
    var closeLotteryBtn = document.getElementById('close-lottery-btn');
    var lotteryScopeSelect = document.getElementById('lottery-scope-select');
    var lotteryCount1 = document.getElementById('lottery-count-1');
    var lotteryCount3 = document.getElementById('lottery-count-3');
    var lotteryStageRolling = document.getElementById('lottery-stage-rolling');
    var lotteryRollingText = document.getElementById('lottery-rolling-text');
    var lotteryWinnersGrid = document.getElementById('lottery-winners-grid');
    var lotteryStartBtn = document.getElementById('lottery-start-btn');
    var lotteryHistoryList = document.getElementById('lottery-history-list');
    var lotteryClearBtn = document.getElementById('lottery-clear-btn');

    // Plane Detail Modal elements
    var detailModal = document.getElementById('plane-detail-modal');
    var closeDetailBtn = document.getElementById('close-plane-detail-btn');
    var detailCatBadge = document.getElementById('detail-cat-badge');
    var detailVenueStamp = document.getElementById('detail-venue-stamp');
    var detailPlaneImg = document.getElementById('detail-plane-img');
    var detailMessage = document.getElementById('detail-message');
    var detailAuthor = document.getElementById('detail-author');
    var detailTime = document.getElementById('detail-time');
    var detailCheersNum = document.getElementById('detail-cheers-num');
    var detailCheersBtn = document.getElementById('detail-cheers-btn');
    var detailCheersBtnLabel = document.getElementById('detail-cheers-btn-label');
    var detailPosterBtn = document.getElementById('detail-poster-btn');

    // QR Modal elements
    var qrModal = document.getElementById('qr-modal');
    var closeQrBtn = document.getElementById('close-qr-btn');
    var largeQrCanvas = document.getElementById('large-qr-canvas');
    var qrUrlText = document.getElementById('qr-url-text');
    var qrCopyBtn = document.getElementById('qr-copy-btn');
    var qrOpenTabBtn = document.getElementById('qr-open-tab-btn');

    var selectedVenueFilter = null;
    var selectedLotteryCount = 1;
    var activeDetailPlaneId = null;
    var detailAutoCloseTimer = null;
    var isRolling = false;
    var lastPlaneCount = 0;
    var lastCheersCount = 0;

    function cancelDetailAutoClose() {
      if (detailAutoCloseTimer) {
        global.clearTimeout(detailAutoCloseTimer);
        detailAutoCloseTimer = null;
      }
    }

    function closeDetailModal() {
      cancelDetailAutoClose();
      detailModal.classList.add('hidden');
    }

    function buildMobileURL() {
      var st = WPSPlane.Store.getState();
      var base = global.location.href.split('?')[0].split('#')[0];
      return base + '?mode=mobile&venue=' + encodeURIComponent(st.currentVenueId || 'wuhan');
    }

    function renderQRs() {
      var url = buildMobileURL();
      try {
        WPSPlane.QRCode.renderToCanvas(miniQrCanvas, url, { quietZone: 2 });
        WPSPlane.QRCode.renderToCanvas(largeQrCanvas, url, { quietZone: 3 });
      } catch (e) {}
      qrUrlText.textContent = url;
    }

    function copyMobileLink(e) {
      if (e) e.stopPropagation();
      var url = buildMobileURL();
      if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(url).then(function () {
          onToast('已复制手机互动端链接，可直接发给现场同事或新标签页打开');
        }).catch(function () {
          onToast('链接：' + url);
        });
      } else {
        onToast('手机端链接：' + url);
      }
    }

    function popNumber(el) {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    }

    function renderKPIs(state) {
      var count = state.planes.length;
      if (count !== lastPlaneCount) {
        kpiPlanes.textContent = String(count);
        if (lastPlaneCount > 0) popNumber(kpiPlanes);
        lastPlaneCount = count;
      }

      if (state.cheersCount !== lastCheersCount) {
        kpiCheers.textContent = String(state.cheersCount);
        if (lastCheersCount > 0) popNumber(kpiCheers);
        lastCheersCount = state.cheersCount;
      }

      var venueSet = {};
      for (var i = 0; i < state.planes.length; i++) {
        venueSet[state.planes[i].venueId] = true;
      }
      kpiVenues.textContent = Object.keys(venueSet).length + ' 场';
    }

    function renderVenueStrip(state) {
      var counts = {};
      for (var i = 0; i < state.planes.length; i++) {
        var vid = state.planes[i].venueId;
        counts[vid] = (counts[vid] || 0) + 1;
      }

      venueStrip.innerHTML = '';
      var venues = WPSPlane.DATA.VENUES;
      for (var j = 0; j < venues.length; j++) {
        (function (v) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'venue-node' + (selectedVenueFilter === v.id ? ' active' : '');
          btn.innerHTML =
            '<div class="venue-node-top">' +
            '<span class="venue-date">' + v.date + '</span>' +
            '<span class="venue-badge-count">' + (counts[v.id] || 0) + ' 架</span>' +
            '</div>' +
            '<div class="venue-node-name">' + v.shortName + '</div>' +
            '<div class="venue-node-status ' + v.status + '">' + v.statusLabel + '</div>';

          btn.addEventListener('click', function () {
            selectedVenueFilter = selectedVenueFilter === v.id ? null : v.id;
            engine.setVenueFilter(selectedVenueFilter);
            renderVenueStrip(WPSPlane.Store.getState());
            if (selectedVenueFilter) {
              onToast('已聚焦显示「' + v.shortName + '」放飞的纸飞机（再点取消）');
            }
          });
          venueStrip.appendChild(btn);
        })(venues[j]);
      }
    }

    function renderLotteryScopeOptions() {
      lotteryScopeSelect.innerHTML = '<option value="all">全部 6 个事业部会场</option>';
      var venues = WPSPlane.DATA.VENUES;
      for (var i = 0; i < venues.length; i++) {
        var opt = document.createElement('option');
        opt.value = venues[i].id;
        opt.textContent = venues[i].name;
        lotteryScopeSelect.appendChild(opt);
      }
    }

    function renderLotteryHistory(state) {
      var winners = state.lotteryWinners || [];
      lotteryHistoryList.innerHTML = '';
      if (winners.length === 0) {
        lotteryHistoryList.innerHTML = '<span style="font-size:11px;color:#64748b;">暂无中奖记录</span>';
        return;
      }
      for (var i = 0; i < winners.length; i++) {
        var w = winners[i];
        var v = WPSPlane.DATA.getVenueById(w.venueId);
        var chip = document.createElement('span');
        chip.className = 'history-chip';
        chip.textContent = v.city + ' · ' + w.author;
        lotteryHistoryList.appendChild(chip);
      }
    }

    function spawnBarrage(text, venueName, isCheers, iconSrc) {
      if (!barrageLayer) return;
      while (barrageLayer.children.length >= 6) {
        barrageLayer.removeChild(barrageLayer.firstChild);
      }

      var pill = document.createElement('div');
      pill.className = 'barrage-pill' + (isCheers ? ' cheers-pill' : '');

      if (iconSrc) {
        var img = document.createElement('img');
        img.className = 'barrage-thumb';
        img.src = iconSrc;
        img.alt = '';
        pill.appendChild(img);
      }

      var tag = document.createElement('span');
      tag.className = 'barrage-venue-tag';
      tag.textContent = venueName;

      var span = document.createElement('span');
      span.className = 'barrage-text';
      span.textContent = text;

      pill.appendChild(tag);
      pill.appendChild(span);

      var lane = Math.floor(Math.random() * 5);
      pill.style.top = (8 + lane * 17) + '%';
      pill.style.animationDuration = (9 + Math.random() * 4).toFixed(1) + 's';

      pill.addEventListener('animationend', function () {
        if (pill.parentNode) pill.parentNode.removeChild(pill);
      });
      barrageLayer.appendChild(pill);
    }

    function openDetailModal(plane) {
      if (!plane) return;
      cancelDetailAutoClose();
      activeDetailPlaneId = plane.id;
      var cat = WPSPlane.DATA.getCategoryById(plane.category);
      var aircraft = WPSPlane.DATA.getAircraftForPlane(plane);
      var fromV = WPSPlane.DATA.getVenueById(plane.venueId);
      var toLabel = !plane.targetVenueId || plane.targetVenueId === 'all'
        ? '全部会场'
        : WPSPlane.DATA.getVenueById(plane.targetVenueId).shortName;

      detailCatBadge.textContent = cat.label + ' · ' + aircraft.name;
      detailCatBadge.style.background = cat.glow;
      detailVenueStamp.textContent = fromV.shortName + ' → ' + toLabel;
      detailPlaneImg.src = aircraft.src;
      detailPlaneImg.alt = aircraft.name;
      detailMessage.textContent = plane.message;
      detailAuthor.textContent = '放飞人：' + plane.author;
      detailTime.textContent = new Date(plane.createdAt || Date.now()).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      detailCheersNum.textContent = String(plane.cheers || 0);
      detailModal.classList.remove('hidden');
      syncDetailCheersCooldown();
    }

    function openLotteryModal() {
      renderLotteryHistory(WPSPlane.Store.getState());
      lotteryModal.classList.remove('hidden');
    }

    function startLotteryDraw() {
      if (isRolling) return;
      var st = WPSPlane.Store.getState();
      var scope = lotteryScopeSelect.value;
      var wonSet = {};
      for (var i = 0; i < st.lotteryWinners.length; i++) wonSet[st.lotteryWinners[i].id] = true;

      var pool = st.planes.filter(function (p) {
        return (scope === 'all' || p.venueId === scope) && !wonSet[p.id];
      });

      if (pool.length === 0) {
        onToast('当前范围内所有飞机都中过奖啦，可点击「清空中奖记录」重新开始');
        return;
      }

      isRolling = true;
      lotteryStartBtn.disabled = true;
      lotteryWinnersGrid.innerHTML = '';
      lotteryStageRolling.classList.remove('hidden');
      engine.setVortexMode(true);

      var ticks = 0;
      var rollTimer = global.setInterval(function () {
        var sample = pool[Math.floor(Math.random() * pool.length)];
        var v = WPSPlane.DATA.getVenueById(sample.venueId);
        lotteryRollingText.textContent = v.shortName + ' · ' + sample.author;
        WPSPlane.Sound.playLotteryTick();
        ticks++;
        if (ticks >= 18) {
          global.clearInterval(rollTimer);
          finishLotteryDraw(scope);
        }
      }, 95);
    }

    function finishLotteryDraw(scope) {
      var winners = WPSPlane.Store.drawLottery(selectedLotteryCount, scope);
      engine.setVortexMode(false);
      engine.triggerConfetti();
      WPSPlane.Sound.playLotteryWin();

      lotteryStageRolling.classList.add('hidden');
      lotteryWinnersGrid.innerHTML = '';

      for (var i = 0; i < winners.length; i++) {
        var w = winners[i];
        var v = WPSPlane.DATA.getVenueById(w.venueId);
        var cat = WPSPlane.DATA.getCategoryById(w.category);
        var aircraft = WPSPlane.DATA.getAircraftForPlane(w);
        var card = document.createElement('div');
        card.className = 'winner-card';
        card.innerHTML =
          '<div class="caught-header">' +
          '<span class="caught-stamp">' + v.shortName + '</span>' +
          '<span class="cat-badge">' + cat.label + '</span>' +
          '</div>' +
          '<div class="winner-author-row">' +
          '<img class="winner-plane-thumb" src="' + aircraft.src + '" alt="" />' +
          '<div class="winner-author">' + w.author + '</div>' +
          '</div>' +
          '<p class="winner-msg">' + w.message + '</p>';
        lotteryWinnersGrid.appendChild(card);
      }

      isRolling = false;
      lotteryStartBtn.disabled = false;
      renderLotteryHistory(WPSPlane.Store.getState());
    }

    function updateDockLabels(state) {
      var simOn = !!state.simulationEnabled;
      btnToggleSimLabel.textContent = simOn ? '仿真热场: 开' : '仿真热场: 关';
      btnToggleSim.classList.toggle('active', simOn);
      btnToggleSim.classList.toggle('sim-off', !simOn);
      btnToggleSim.setAttribute('aria-pressed', String(simOn));
      btnDockSoundLabel.textContent = WPSPlane.Sound.isMuted() ? '已静音' : '音效';
      btnDockSound.classList.toggle('muted', WPSPlane.Sound.isMuted());
    }

    // ==================== 5 秒限频倒计时绑定 ====================
    function syncGlobalCheersCooldown() {
      WPSPlane.RateLimit.watch(
        'globalCheers',
        5000,
        function (sec) {
          btnGlobalCheers.disabled = true;
          btnGlobalCheers.classList.add('cooldown');
          btnGlobalCheersLabel.textContent = '干杯冷却 (' + sec + 's)';
        },
        function () {
          btnGlobalCheers.disabled = false;
          btnGlobalCheers.classList.remove('cooldown');
          btnGlobalCheersLabel.textContent = '全员隔空干杯';
        }
      );
    }

    function syncDetailCheersCooldown() {
      WPSPlane.RateLimit.watch(
        'planeCheers',
        5000,
        function (sec) {
          detailCheersBtn.disabled = true;
          detailCheersBtn.classList.add('cooldown');
          detailCheersBtnLabel.textContent = '干杯冷却 (' + sec + 's)';
        },
        function () {
          detailCheersBtn.disabled = false;
          detailCheersBtn.classList.remove('cooldown');
          detailCheersBtnLabel.textContent = '为这架飞机干杯';
        }
      );
    }

    function triggerGlobalCheersGuarded() {
      var gate = WPSPlane.RateLimit.consume('globalCheers', 5000);
      if (!gate.allowed) {
        onToast('全员隔空干杯限频保护中，请 ' + gate.remainingSec + ' 秒后再试');
        syncGlobalCheersCooldown();
        return false;
      }
      WPSPlane.Store.triggerGlobalCheers(WPSPlane.Store.getState().currentVenueId);
      WPSPlane.Sound.playCheers();
      syncGlobalCheersCooldown();
      return true;
    }

    // Bind events
    hostDockToggle.addEventListener('click', function () {
      hostDock.classList.toggle('collapsed');
    });

    btnOpenLottery.addEventListener('click', openLotteryModal);
    closeLotteryBtn.addEventListener('click', function () {
      lotteryModal.classList.add('hidden');
      engine.setVortexMode(false);
    });

    lotteryCount1.addEventListener('click', function () {
      selectedLotteryCount = 1;
      lotteryCount1.classList.add('active');
      lotteryCount3.classList.remove('active');
    });
    lotteryCount3.addEventListener('click', function () {
      selectedLotteryCount = 3;
      lotteryCount3.classList.add('active');
      lotteryCount1.classList.remove('active');
    });

    lotteryStartBtn.addEventListener('click', startLotteryDraw);
    lotteryClearBtn.addEventListener('click', function () {
      WPSPlane.Store.clearLotteryWinners();
      lotteryWinnersGrid.innerHTML = '<div class="lottery-empty-tip">记录已清空，可重新开启天降神签抽奖</div>';
      onToast('已清空中奖记录');
    });

    btnGlobalCheers.addEventListener('click', triggerGlobalCheersGuarded);

    btnToggleSim.addEventListener('click', function () {
      var nextEnabled = !WPSPlane.Store.getState().simulationEnabled;
      WPSPlane.Store.setSimulationEnabled(nextEnabled);
      onToast(nextEnabled ? '已开启跨会场仿真热场' : '已关闭跨会场仿真热场');
    });

    miniQrCard.addEventListener('click', function () {
      renderQRs();
      qrModal.classList.remove('hidden');
    });
    copyMobileLinkBtn.addEventListener('click', copyMobileLink);
    btnOpenQr.addEventListener('click', function () {
      renderQRs();
      qrModal.classList.remove('hidden');
    });
    closeQrBtn.addEventListener('click', function () {
      qrModal.classList.add('hidden');
    });
    qrCopyBtn.addEventListener('click', copyMobileLink);
    qrOpenTabBtn.addEventListener('click', function () {
      global.open(buildMobileURL(), '_blank', 'noopener');
    });

    btnFullscreen.addEventListener('click', function () {
      var target = document.documentElement;
      if (!document.fullscreenElement && target.requestFullscreen) {
        target.requestFullscreen().catch(function () {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    });

    btnDockSound.addEventListener('click', function () {
      WPSPlane.Sound.toggleMute();
      updateDockLabels(WPSPlane.Store.getState());
      if (opts.onSoundChanged) opts.onSoundChanged();
    });

    btnResetDemo.addEventListener('click', function () {
      WPSPlane.Store.resetDemo();
      syncGlobalCheersCooldown();
      syncDetailCheersCooldown();
      onToast('已恢复 2026 年会初始演示数据');
    });

    closeDetailBtn.addEventListener('click', closeDetailModal);
    detailModal.addEventListener('click', function (e) {
      if (e.target === detailModal) {
        closeDetailModal();
      }
    });
    detailCheersBtn.addEventListener('click', function () {
      if (!activeDetailPlaneId) return;
      var gate = WPSPlane.RateLimit.consume('planeCheers', 5000);
      if (!gate.allowed) {
        onToast('干杯冷却中，请 ' + gate.remainingSec + ' 秒后再试');
        syncDetailCheersCooldown();
        return;
      }
      var planeIdAtClick = activeDetailPlaneId;
      var updated = WPSPlane.Store.cheersPlane(planeIdAtClick, WPSPlane.Store.getState().currentVenueId);
      WPSPlane.Sound.playCheers();
      syncDetailCheersCooldown();
      if (updated) {
        detailCheersNum.textContent = String(updated.cheers);
      }
      cancelDetailAutoClose();
      detailAutoCloseTimer = global.setTimeout(function () {
        detailAutoCloseTimer = null;
        if (activeDetailPlaneId === planeIdAtClick) {
          detailModal.classList.add('hidden');
        }
      }, 900);
    });
    detailPosterBtn.addEventListener('click', function () {
      var p = WPSPlane.Store.getPlaneById(activeDetailPlaneId);
      if (p) {
        closeDetailModal();
        onOpenPoster(p, '云端邂逅纪念');
      }
    });

    function handleStoreEvent(evt) {
      var st = evt.state;
      engine.syncPlanes(st.planes);
      renderKPIs(st);
      renderVenueStrip(st);
      renderLotteryHistory(st);
      updateDockLabels(st);

      if (evt.type === 'plane:launched' && evt.payload && evt.payload.plane) {
        var p = evt.payload.plane;
        var v = WPSPlane.DATA.getVenueById(p.venueId);
        var ac = WPSPlane.DATA.getAircraftForPlane(p);
        engine.spawnPlaneBurst(p);
        spawnBarrage(p.author + '：' + p.message, v.shortName, false, ac.src);
      } else if (evt.type === 'cheers:triggered' && evt.payload) {
        var info = evt.payload;
        var fromV = WPSPlane.DATA.getVenueById(info.fromVenueId);
        engine.triggerCheersBurst(info.fromVenueId, info.toVenueId);
        spawnBarrage((info.fromAuthor || '伙伴') + ' 发起了一次隔空干杯！', fromV.shortName, true, WPSPlane.DATA.UI_ICONS.cheers);
      } else if (evt.type === 'barrage:reply' && evt.payload) {
        var rep = evt.payload;
        var repV = WPSPlane.DATA.getVenueById(rep.fromVenueId);
        spawnBarrage((rep.fromAuthor || '伙伴') + ' 回应：' + rep.text, repV.shortName, true, WPSPlane.DATA.UI_ICONS.sparkle);
      } else if (evt.type === 'identity:updated') {
        renderQRs();
      } else if (evt.type === 'state:reset') {
        syncGlobalCheersCooldown();
        syncDetailCheersCooldown();
      }
    }

    // Initial render
    renderLotteryScopeOptions();
    var initState = WPSPlane.Store.getState();
    engine.syncPlanes(initState.planes);
    renderKPIs(initState);
    renderVenueStrip(initState);
    renderLotteryHistory(initState);
    updateDockLabels(initState);
    renderQRs();
    syncGlobalCheersCooldown();

    return {
      handleStoreEvent: handleStoreEvent,
      openDetailModal: openDetailModal,
      closeDetailModal: closeDetailModal,
      openLotteryModal: openLotteryModal,
      triggerGlobalCheers: triggerGlobalCheersGuarded,
      updateSoundLabel: function () {
        updateDockLabels(WPSPlane.Store.getState());
      }
    };
  }

  WPSPlane.ScreenView = {
    create: createScreenView
  };
})(window);
