(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  function createMobileView(options) {
    var opts = options || {};
    var onToast = opts.onToast || function () {};
    var onOpenPoster = opts.onOpenPoster || function () {};

    var cheersTicker = document.getElementById('mobile-cheers-ticker');
    var cheersTrack = document.getElementById('mobile-cheers-track');
    var venueSelect = document.getElementById('mobile-venue-select');
    var nicknameInput = document.getElementById('mobile-nickname-input');
    var randomNameBtn = document.getElementById('mobile-random-name-btn');

    var tabLaunch = document.getElementById('tab-launch');
    var tabCatch = document.getElementById('tab-catch');
    var tabRoutes = document.getElementById('tab-routes');
    var navLaunch = document.getElementById('nav-tab-launch');
    var navCatch = document.getElementById('nav-tab-catch');
    var navRoutes = document.getElementById('nav-tab-routes');

    var planeStyleGrid = document.getElementById('plane-style-grid');
    var messageInput = document.getElementById('launch-message-input');
    var charCount = document.getElementById('launch-char-count');
    var btnInspiration = document.getElementById('btn-inspiration');
    var targetSelect = document.getElementById('launch-target-select');

    var launchPad = document.getElementById('launch-pad');
    var origamiPreview = document.getElementById('origami-preview');
    var launchPlaneImg = document.getElementById('launch-plane-img');
    var launchAircraftPill = document.getElementById('launch-aircraft-pill');
    var launchBtn = document.getElementById('launch-btn');
    var launchBtnLabel = document.getElementById('launch-btn-label');
    var launchSwipeHint = document.getElementById('launch-swipe-hint');
    var launchSuccessBanner = document.getElementById('launch-success-banner');
    var btnLaunchPoster = document.getElementById('btn-launch-poster');
    var btnLaunchAnother = document.getElementById('btn-launch-another');

    var catchRadarBox = document.getElementById('catch-radar-box');
    var btnCatchPlane = document.getElementById('btn-catch-plane');
    var btnCatchPlaneLabel = document.getElementById('btn-catch-plane-label');
    var caughtCard = document.getElementById('caught-card');
    var caughtStamp = document.getElementById('caught-stamp');
    var caughtCatBadge = document.getElementById('caught-cat-badge');
    var caughtPlaneImg = document.getElementById('caught-plane-img');
    var caughtMessage = document.getElementById('caught-message');
    var caughtAuthor = document.getElementById('caught-author');
    var caughtCheersNum = document.getElementById('caught-cheers-num');
    var btnCaughtCheers = document.getElementById('btn-caught-cheers');
    var btnCaughtCheersLabel = document.getElementById('btn-caught-cheers-label');
    var btnCaughtReplyToggle = document.getElementById('btn-caught-reply-toggle');
    var btnCaughtPoster = document.getElementById('btn-caught-poster');
    var btnCatchAgain = document.getElementById('btn-catch-again');
    var btnCatchAgainLabel = document.getElementById('btn-catch-again-label');
    var caughtReplyBox = document.getElementById('caught-reply-box');
    var caughtReplyInput = document.getElementById('caught-reply-input');
    var btnSendReply = document.getElementById('btn-send-reply');

    var routesTimeline = document.getElementById('routes-timeline');
    var logLaunchedBtn = document.getElementById('my-log-launched-btn');
    var logCaughtBtn = document.getElementById('my-log-caught-btn');
    var myLogList = document.getElementById('my-log-list');
    var btnExportJson = document.getElementById('btn-export-json');
    var btnImportJson = document.getElementById('btn-import-json');
    var importJsonInput = document.getElementById('import-json-input');

    var selectedCategory = 'wish';
    var selectedAircraftIndex = 0;
    var lastLaunchedPlane = null;
    var activeCaughtPlane = null;
    var activeLogMode = 'launched';
    var inspirationIdx = 0;
    var cheersFeed = [
      '珠海主会场 · 唐家湾追风少年 向 北京会场 隔空干杯！',
      '北京会场 · VLOOKUP 狂魔 为 武汉会场 的纸飞机干杯！',
      '武汉会场 · 灵犀小飞侠 向 广州会场 举杯共庆 2026！',
      '海外会场 · 排版不对齐会死星人 向 全公司跨会场 隔空干杯！'
    ];

    function renderCheersTicker(flash) {
      if (!cheersTrack) return;
      var items = cheersFeed.slice(0, 10);
      cheersTrack.innerHTML = '';
      // 复制两份实现无缝循环滚动（使用 textContent 避免昵称特殊字符导致 HTML 注入）
      for (var pass = 0; pass < 2; pass++) {
        for (var i = 0; i < items.length; i++) {
          var itemEl = document.createElement('span');
          itemEl.className = 'ticker-item';
          var dot = document.createElement('span');
          dot.className = 'ticker-dot';
          var txt = document.createElement('span');
          txt.textContent = items[i];
          itemEl.appendChild(dot);
          itemEl.appendChild(txt);
          cheersTrack.appendChild(itemEl);
        }
      }
      var durationSec = Math.max(18, Math.min(48, items.length * 6.5));
      cheersTrack.style.animationDuration = durationSec + 's';

      if (flash && cheersTicker) {
        cheersTicker.classList.remove('ticker-flash');
        void cheersTicker.offsetWidth;
        cheersTicker.classList.add('ticker-flash');
        global.setTimeout(function () {
          cheersTicker.classList.remove('ticker-flash');
        }, 1200);
      }
    }

    function pushCheersTickerItem(payload) {
      if (!payload) return;
      var fromV = WPSPlane.DATA.getVenueById(payload.fromVenueId);
      var author = payload.fromAuthor || '伙伴';
      var text = '';
      if (payload.global) {
        text = fromV.shortName + ' · ' + author + ' 发起全员隔空干杯！全场共庆 2026！';
      } else if (payload.toVenueId && payload.toVenueId !== 'all') {
        var toV = WPSPlane.DATA.getVenueById(payload.toVenueId);
        text = fromV.shortName + ' · ' + author + ' 向 ' + toV.shortName + ' 隔空干杯！';
      } else {
        text = fromV.shortName + ' · ' + author + ' 发起了一次跨会场隔空干杯！';
      }
      cheersFeed.unshift(text);
      if (cheersFeed.length > 12) cheersFeed.pop();
      renderCheersTicker(true);
    }

    function updateAircraftPreview() {
      var list = WPSPlane.DATA.AIRCRAFT_TYPES;
      var ac = list[selectedAircraftIndex % list.length];
      launchPlaneImg.src = ac.src;
      launchPlaneImg.alt = ac.name;
      launchAircraftPill.textContent = ac.name + ' (' + (selectedAircraftIndex % list.length + 1) + '/' + list.length + ') · 点击切换颜色';
    }

    function selectAircraftById(acId) {
      var list = WPSPlane.DATA.AIRCRAFT_TYPES;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === acId) {
          selectedAircraftIndex = i;
          break;
        }
      }
      updateAircraftPreview();
    }

    function switchTab(tabName) {
      var tabs = { launch: tabLaunch, catch: tabCatch, routes: tabRoutes };
      var navs = { launch: navLaunch, catch: navCatch, routes: navRoutes };
      for (var k in tabs) {
        if (Object.prototype.hasOwnProperty.call(tabs, k)) {
          tabs[k].classList.toggle('active', k === tabName);
          navs[k].classList.toggle('active', k === tabName);
        }
      }
      if (tabName === 'routes') {
        renderRoutesAndLogs();
      }
      if (tabName === 'catch') {
        syncCatchCooldown();
      }
    }

    function populateSelectors() {
      var st = WPSPlane.Store.getState();
      var venues = WPSPlane.DATA.VENUES;

      venueSelect.innerHTML = '';
      targetSelect.innerHTML = '<option value="all">随机漂流到全公司任意会场</option>';

      for (var i = 0; i < venues.length; i++) {
        var v = venues[i];
        var opt1 = document.createElement('option');
        opt1.value = v.id;
        opt1.textContent = v.shortName + ' (' + v.date + ')';
        venueSelect.appendChild(opt1);

        var opt2 = document.createElement('option');
        opt2.value = v.id;
        opt2.textContent = '指定飞往 · ' + v.name;
        targetSelect.appendChild(opt2);
      }

      venueSelect.value = st.currentVenueId;
      nicknameInput.value = st.userNickname;
    }

    function renderPlaneStyles() {
      if (!planeStyleGrid) return;
      var list = WPSPlane.DATA.AIRCRAFT_TYPES;
      var currentIdx = selectedAircraftIndex % list.length;
      planeStyleGrid.innerHTML = '';
      for (var i = 0; i < list.length; i++) {
        (function (ac, idx) {
          var shortName = ac.name.replace('纸飞机', '');
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'plane-swatch' + (idx === currentIdx ? ' selected' : '');
          btn.style.setProperty('--swatch-color', ac.color);
          btn.title = ac.name;
          btn.innerHTML =
            '<img src="' + ac.src + '" alt="' + ac.name + '" />' +
            '<span>' + shortName + '</span>';
          btn.addEventListener('click', function () {
            selectedAircraftIndex = idx;
            if (ac.category) {
              selectedCategory = ac.category;
              origamiPreview.setAttribute('data-cat', ac.category);
            }
            updateAircraftPreview();
            renderPlaneStyles();
            WPSPlane.Sound.playFold();
          });
          planeStyleGrid.appendChild(btn);
        })(list[i], i);
      }
    }

    // ==================== 前端 5 秒限频倒计时控制 ====================
    function syncLaunchCooldown() {
      WPSPlane.RateLimit.watch(
        'launch',
        5000,
        function (sec) {
          launchBtn.disabled = true;
          launchBtn.classList.add('cooldown');
          launchBtnLabel.textContent = '放飞冷却中 (' + sec + 's)';
          launchSwipeHint.textContent = '限频保护中：' + sec + ' 秒后可继续放飞下一架飞机';
        },
        function () {
          launchBtn.disabled = false;
          launchBtn.classList.remove('cooldown');
          launchBtnLabel.textContent = '折好飞机 · 立即放飞';
          launchSwipeHint.textContent = '向上滑动飞机，或点击下方按钮放飞（5秒冷却）';
        }
      );
    }

    function syncCatchCooldown() {
      WPSPlane.RateLimit.watch(
        'catch',
        5000,
        function (sec) {
          btnCatchPlane.disabled = true;
          btnCatchPlane.classList.add('cooldown');
          btnCatchPlaneLabel.textContent = '雷达信号冷却中 (' + sec + 's)';
          btnCatchAgain.disabled = true;
          btnCatchAgain.classList.add('cooldown');
          btnCatchAgainLabel.textContent = '请等待 ' + sec + ' 秒后再截取下一架';
        },
        function () {
          btnCatchPlane.disabled = false;
          btnCatchPlane.classList.remove('cooldown');
          btnCatchPlaneLabel.textContent = '伸手截取一架跨会场飞机';
          btnCatchAgain.disabled = false;
          btnCatchAgain.classList.remove('cooldown');
          btnCatchAgainLabel.textContent = '再截取一架别的会场飞机';
        }
      );
    }

    function syncCaughtCheersCooldown() {
      WPSPlane.RateLimit.watch(
        'planeCheers',
        5000,
        function (sec) {
          btnCaughtCheers.disabled = true;
          btnCaughtCheers.classList.add('cooldown');
          btnCaughtCheersLabel.textContent = '冷却(' + sec + 's)';
        },
        function () {
          btnCaughtCheers.disabled = false;
          btnCaughtCheers.classList.remove('cooldown');
          btnCaughtCheersLabel.textContent = '隔空干杯';
        }
      );
    }

    function syncReplyCooldown() {
      WPSPlane.RateLimit.watch(
        'reply',
        5000,
        function (sec) {
          btnSendReply.disabled = true;
          btnSendReply.textContent = sec + 's';
        },
        function () {
          btnSendReply.disabled = false;
          btnSendReply.textContent = '发射';
        }
      );
    }

    function performLaunch() {
      var preCheck = WPSPlane.RateLimit.check('launch', 5000);
      if (!preCheck.allowed) {
        onToast('放飞太快啦，请等待 ' + preCheck.remainingSec + ' 秒后再折下一架飞机');
        syncLaunchCooldown();
        return;
      }

      var text = messageInput.value.trim();
      if (!text) {
        onToast('先写一句祝福或梗吧，也可以点「灵感盲盒」一键填充～');
        messageInput.focus();
        return;
      }

      var gate = WPSPlane.RateLimit.consume('launch', 5000);
      if (!gate.allowed) {
        onToast('放飞太快啦，请等待 ' + gate.remainingSec + ' 秒后再试');
        syncLaunchCooldown();
        return;
      }

      var st = WPSPlane.Store.getState();
      var currentAircraft = WPSPlane.DATA.AIRCRAFT_TYPES[selectedAircraftIndex % WPSPlane.DATA.AIRCRAFT_TYPES.length];
      WPSPlane.Store.setUserIdentity(venueSelect.value, nicknameInput.value);

      origamiPreview.classList.remove('launching');
      void origamiPreview.offsetWidth;
      origamiPreview.classList.add('launching');
      WPSPlane.Sound.playLaunch();

      var launched = WPSPlane.Store.launchPlane({
        author: nicknameInput.value.trim() || st.userNickname,
        venueId: venueSelect.value,
        targetVenueId: targetSelect.value,
        category: selectedCategory,
        aircraftId: currentAircraft.id,
        message: text
      });

      lastLaunchedPlane = launched;
      syncLaunchCooldown();

      global.setTimeout(function () {
        origamiPreview.classList.remove('launching');
        launchSuccessBanner.classList.remove('hidden');
        messageInput.value = '';
        charCount.textContent = '0/80';
      }, 420);
    }

    function performCatch() {
      var gate = WPSPlane.RateLimit.consume('catch', 5000);
      if (!gate.allowed) {
        onToast('截取飞机限频保护中，请 ' + gate.remainingSec + ' 秒后再截取下一架');
        syncCatchCooldown();
        return;
      }
      var caught = WPSPlane.Store.catchRandomPlane(venueSelect.value);
      WPSPlane.Sound.playCatch();
      showCaughtPlane(caught);
      syncCatchCooldown();
    }

    function showCaughtPlane(plane, customStamp) {
      if (!plane) return;
      activeCaughtPlane = plane;
      var fromV = WPSPlane.DATA.getVenueById(plane.venueId);
      var cat = WPSPlane.DATA.getCategoryById(plane.category);
      var aircraft = WPSPlane.DATA.getAircraftForPlane(plane);

      catchRadarBox.classList.add('hidden');
      caughtCard.classList.remove('hidden');
      caughtReplyBox.classList.add('hidden');

      caughtStamp.textContent = customStamp || ('跨越时空 · 来自 ' + fromV.shortName + ' · ' + fromV.date);
      caughtCatBadge.textContent = cat.label + ' · ' + aircraft.name;
      caughtCatBadge.style.background = cat.glow;
      caughtPlaneImg.src = aircraft.src;
      caughtPlaneImg.alt = aircraft.name;
      caughtMessage.textContent = plane.message;
      caughtAuthor.textContent = '放飞人：' + plane.author;
      caughtCheersNum.textContent = (plane.cheers || 0) + ' 次干杯';
      syncCaughtCheersCooldown();
    }

    function renderRoutesAndLogs() {
      var st = WPSPlane.Store.getState();
      var counts = {};
      for (var i = 0; i < st.planes.length; i++) {
        counts[st.planes[i].venueId] = (counts[st.planes[i].venueId] || 0) + 1;
      }

      routesTimeline.innerHTML = '';
      var venues = WPSPlane.DATA.VENUES;
      for (var j = 0; j < venues.length; j++) {
        var v = venues[j];
        var row = document.createElement('div');
        row.className = 'route-row';
        row.innerHTML =
          '<div class="route-row-left">' +
          '<span class="route-row-name">' + v.name + '</span>' +
          '<span class="route-row-meta">' + v.date + ' · ' + v.statusLabel + '</span>' +
          '</div>' +
          '<span class="route-row-count">' + (counts[v.id] || 0) + ' 架起飞</span>';
        routesTimeline.appendChild(row);
      }

      var ids = activeLogMode === 'launched' ? st.myLaunchedIds : st.myCaughtIds;
      myLogList.innerHTML = '';

      if (!ids || ids.length === 0) {
        myLogList.innerHTML =
          '<div class="log-empty">' +
          (activeLogMode === 'launched' ? '你还没有放飞过纸飞机，去第一页放飞一架吧！' : '还没有截取其他会场的飞机，去「截取飞机」试试手气！') +
          '</div>';
        return;
      }

      for (var k = 0; k < ids.length; k++) {
        var plane = WPSPlane.Store.getPlaneById(ids[k]);
        if (!plane) continue;
        (function (p) {
          var v = WPSPlane.DATA.getVenueById(p.venueId);
          var aircraft = WPSPlane.DATA.getAircraftForPlane(p);
          var item = document.createElement('div');
          item.className = 'log-item';
          item.innerHTML =
            '<div class="log-item-top">' +
            '<span class="log-item-meta"><img class="log-plane-thumb" src="' + aircraft.src + '" alt="" />' + v.shortName + ' · ' + p.author + '</span>' +
            '<span class="inline-icon-stat"><img class="ui-icon xs" src="./assets/ui-cheers.png" alt="" />' + (p.cheers || 0) + '</span>' +
            '</div>' +
            '<p class="log-item-text">' + p.message + '</p>';

          var actions = document.createElement('div');
          actions.className = 'log-item-actions';

          var posterBtn = document.createElement('button');
          posterBtn.type = 'button';
          posterBtn.className = 'mini-pill-btn';
          posterBtn.innerHTML = '<img class="ui-icon xs" src="./assets/ui-poster.png" alt="" /><span>纪念海报</span>';
          posterBtn.addEventListener('click', function () {
            onOpenPoster(p, activeLogMode === 'launched' ? '我的起飞纪念' : '跨会场截获纪念');
          });

          var shareBtn = document.createElement('button');
          shareBtn.type = 'button';
          shareBtn.className = 'mini-pill-btn ghost';
          shareBtn.textContent = '复制分享卡片链接';
          shareBtn.addEventListener('click', function () {
            var base = global.location.href.split('?')[0].split('#')[0];
            var shareUrl = base + '?mode=mobile&plane=' + WPSPlane.Store.encodeSharePlane(p);
            if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
              global.navigator.clipboard.writeText(shareUrl).then(function () {
                onToast('已复制单架飞机分享链接，好友打开即可拆看！');
              }).catch(function () {
                onToast('分享链接已生成：' + shareUrl);
              });
            } else {
              onToast('分享链接：' + shareUrl);
            }
          });

          actions.appendChild(posterBtn);
          actions.appendChild(shareBtn);
          item.appendChild(actions);
          myLogList.appendChild(item);
        })(plane);
      }
    }

    // Bind navigation
    navLaunch.addEventListener('click', function () { switchTab('launch'); });
    navCatch.addEventListener('click', function () { switchTab('catch'); });
    navRoutes.addEventListener('click', function () { switchTab('routes'); });

    venueSelect.addEventListener('change', function () {
      WPSPlane.Store.setUserIdentity(venueSelect.value, nicknameInput.value);
    });
    nicknameInput.addEventListener('change', function () {
      WPSPlane.Store.setUserIdentity(venueSelect.value, nicknameInput.value);
    });
    randomNameBtn.addEventListener('click', function () {
      var name = WPSPlane.Store.pickRandomNickname();
      nicknameInput.value = name;
      WPSPlane.Store.setUserIdentity(venueSelect.value, name);
    });

    messageInput.addEventListener('input', function () {
      charCount.textContent = messageInput.value.length + '/80';
    });

    btnInspiration.addEventListener('click', function () {
      var list = WPSPlane.DATA.INSPIRATIONS[selectedCategory] || WPSPlane.DATA.INSPIRATIONS.wish;
      var pick = list[inspirationIdx % list.length];
      inspirationIdx++;
      messageInput.value = pick;
      charCount.textContent = pick.length + '/80';
      WPSPlane.Sound.playFold();
    });

    launchBtn.addEventListener('click', performLaunch);

    // 上滑手势发射支持 + 点击预览图切换卡通机型
    var startY = null;
    var didDrag = false;
    launchPad.addEventListener('pointerdown', function (e) {
      if (e.target === launchBtn || launchBtn.contains(e.target)) return;
      startY = e.clientY;
      didDrag = false;
    });
    launchPad.addEventListener('pointermove', function (e) {
      if (startY === null) return;
      var dy = e.clientY - startY;
      if (Math.abs(dy) > 8) didDrag = true;
      if (dy < 0) {
        var lift = Math.max(-44, dy * 0.55);
        origamiPreview.style.transform = 'translateY(' + lift + 'px) scale(1.05)';
      }
    });
    launchPad.addEventListener('pointerup', function (e) {
      if (startY === null) return;
      var dy = e.clientY - startY;
      startY = null;
      origamiPreview.style.transform = '';
      if (dy < -42) {
        performLaunch();
      } else if (!didDrag && (e.target === launchPlaneImg || e.target === launchAircraftPill)) {
        selectedAircraftIndex = (selectedAircraftIndex + 1) % WPSPlane.DATA.AIRCRAFT_TYPES.length;
        var nextAc = WPSPlane.DATA.AIRCRAFT_TYPES[selectedAircraftIndex];
        if (nextAc && nextAc.category) {
          selectedCategory = nextAc.category;
          origamiPreview.setAttribute('data-cat', nextAc.category);
        }
        updateAircraftPreview();
        renderPlaneStyles();
        WPSPlane.Sound.playFold();
      }
    });
    launchPad.addEventListener('pointercancel', function () {
      startY = null;
      origamiPreview.style.transform = '';
    });

    btnLaunchPoster.addEventListener('click', function () {
      if (lastLaunchedPlane) {
        onOpenPoster(lastLaunchedPlane, '2026 年会起飞留念');
      }
    });
    btnLaunchAnother.addEventListener('click', function () {
      launchSuccessBanner.classList.add('hidden');
      if (tabLaunch.parentElement) tabLaunch.parentElement.scrollTop = 0;
      messageInput.focus();
    });

    // Catch Tab
    btnCatchPlane.addEventListener('click', performCatch);
    btnCatchAgain.addEventListener('click', performCatch);

    btnCaughtCheers.addEventListener('click', function () {
      if (!activeCaughtPlane) return;
      var gate = WPSPlane.RateLimit.consume('planeCheers', 5000);
      if (!gate.allowed) {
        onToast('隔空干杯冷却中，请 ' + gate.remainingSec + ' 秒后再试');
        syncCaughtCheersCooldown();
        return;
      }
      var updated = WPSPlane.Store.cheersPlane(activeCaughtPlane.id, venueSelect.value, nicknameInput.value);
      WPSPlane.Sound.playCheers();
      syncCaughtCheersCooldown();
      if (updated) {
        activeCaughtPlane = updated;
        caughtCheersNum.textContent = updated.cheers + ' 次干杯';
      }
      onToast('已向大屏与原会场发出隔空干杯！');
    });

    btnCaughtReplyToggle.addEventListener('click', function () {
      caughtReplyBox.classList.toggle('hidden');
      if (!caughtReplyBox.classList.contains('hidden')) {
        caughtReplyInput.focus();
        syncReplyCooldown();
      }
    });

    btnSendReply.addEventListener('click', function () {
      var txt = caughtReplyInput.value.trim();
      if (!txt) return;
      var gate = WPSPlane.RateLimit.consume('reply', 5000);
      if (!gate.allowed) {
        onToast('弹幕发送冷却中，请 ' + gate.remainingSec + ' 秒后再试');
        syncReplyCooldown();
        return;
      }
      WPSPlane.Store.sendReplyBarrage(txt, venueSelect.value, nicknameInput.value);
      caughtReplyInput.value = '';
      caughtReplyBox.classList.add('hidden');
      WPSPlane.Sound.playLaunch();
      syncReplyCooldown();
      onToast('弹幕已飞入年会大屏！');
    });

    btnCaughtPoster.addEventListener('click', function () {
      if (activeCaughtPlane) {
        onOpenPoster(activeCaughtPlane, '跨会场截获纪念');
      }
    });

    // Routes & Logs Tab
    logLaunchedBtn.addEventListener('click', function () {
      activeLogMode = 'launched';
      logLaunchedBtn.classList.add('active');
      logCaughtBtn.classList.remove('active');
      renderRoutesAndLogs();
    });
    logCaughtBtn.addEventListener('click', function () {
      activeLogMode = 'caught';
      logCaughtBtn.classList.add('active');
      logLaunchedBtn.classList.remove('active');
      renderRoutesAndLogs();
    });

    btnExportJson.addEventListener('click', function () {
      var blob = new Blob([WPSPlane.Store.exportJSON()], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'wps-paper-plane-2026-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      onToast('已导出 JSON 备份文件');
    });

    btnImportJson.addEventListener('click', function () {
      importJsonInput.click();
    });

    importJsonInput.addEventListener('change', function () {
      var file = importJsonInput.files && importJsonInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          WPSPlane.Store.importJSON(String(reader.result || ''));
          renderRoutesAndLogs();
          onToast('已导入并合并年会飞机数据');
        } catch (err) {
          onToast('导入失败：' + err.message);
        }
      };
      reader.readAsText(file);
      importJsonInput.value = '';
    });

    // Check URL deep-linked shared plane (?plane=...)
    var sharedPlane = WPSPlane.Store.decodeSharePlaneFromURL();
    if (sharedPlane) {
      switchTab('catch');
      showCaughtPlane(sharedPlane, '好友分享的飞机 · 跨越山海而来');
    }

    populateSelectors();
    renderPlaneStyles();
    updateAircraftPreview();
    renderCheersTicker(false);
    renderRoutesAndLogs();
    syncLaunchCooldown();
    syncCatchCooldown();

    return {
      handleStoreEvent: function (evt) {
        if (evt.type === 'cheers:triggered' && evt.payload) {
          pushCheersTickerItem(evt.payload);
        }
        if (evt.type === 'state:reset' || evt.type === 'state:sync') {
          populateSelectors();
          syncLaunchCooldown();
          syncCatchCooldown();
          syncCaughtCheersCooldown();
          syncReplyCooldown();
        }
        if (tabRoutes.classList.contains('active')) {
          renderRoutesAndLogs();
        }
      }
    };
  }

  WPSPlane.MobileView = {
    create: createMobileView
  };
})(window);
