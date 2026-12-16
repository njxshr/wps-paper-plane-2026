(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  function createMobileView(options) {
    var opts = options || {};
    var onToast = opts.onToast || function () {};
    var onOpenPoster = opts.onOpenPoster || function () {};

    var venueSelect = document.getElementById('mobile-venue-select');
    var nicknameInput = document.getElementById('mobile-nickname-input');
    var randomNameBtn = document.getElementById('mobile-random-name-btn');

    var tabLaunch = document.getElementById('tab-launch');
    var tabCatch = document.getElementById('tab-catch');
    var tabRoutes = document.getElementById('tab-routes');
    var navLaunch = document.getElementById('nav-tab-launch');
    var navCatch = document.getElementById('nav-tab-catch');
    var navRoutes = document.getElementById('nav-tab-routes');

    var categoryGrid = document.getElementById('paper-category-grid');
    var messageInput = document.getElementById('launch-message-input');
    var charCount = document.getElementById('launch-char-count');
    var btnInspiration = document.getElementById('btn-inspiration');
    var targetSelect = document.getElementById('launch-target-select');

    var launchPad = document.getElementById('launch-pad');
    var origamiPreview = document.getElementById('origami-preview');
    var launchBtn = document.getElementById('launch-btn');
    var launchSwipeHint = document.getElementById('launch-swipe-hint');
    var launchSuccessBanner = document.getElementById('launch-success-banner');
    var btnLaunchPoster = document.getElementById('btn-launch-poster');
    var btnLaunchAnother = document.getElementById('btn-launch-another');

    var catchRadarBox = document.getElementById('catch-radar-box');
    var btnCatchPlane = document.getElementById('btn-catch-plane');
    var caughtCard = document.getElementById('caught-card');
    var caughtStamp = document.getElementById('caught-stamp');
    var caughtCatBadge = document.getElementById('caught-cat-badge');
    var caughtMessage = document.getElementById('caught-message');
    var caughtAuthor = document.getElementById('caught-author');
    var caughtCheersCount = document.getElementById('caught-cheers-count');
    var btnCaughtCheers = document.getElementById('btn-caught-cheers');
    var btnCaughtReplyToggle = document.getElementById('btn-caught-reply-toggle');
    var btnCaughtPoster = document.getElementById('btn-caught-poster');
    var btnCatchAgain = document.getElementById('btn-catch-again');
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
    var lastLaunchedPlane = null;
    var activeCaughtPlane = null;
    var activeLogMode = 'launched';
    var inspirationIdx = 0;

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
    }

    function populateSelectors() {
      var st = WPSPlane.Store.getState();
      var venues = WPSPlane.DATA.VENUES;

      venueSelect.innerHTML = '';
      targetSelect.innerHTML = '<option value="all">🎲 随机漂流到全公司任意会场</option>';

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

    function renderCategories() {
      var cats = WPSPlane.DATA.CATEGORIES;
      var order = ['wish', 'meme', 'buddy', 'lucky'];
      categoryGrid.innerHTML = '';
      for (var i = 0; i < order.length; i++) {
        (function (cat) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'category-card' + (selectedCategory === cat.id ? ' selected' : '');
          btn.style.setProperty('--cat-color', cat.color);
          btn.dataset.cat = cat.id;
          btn.innerHTML =
            '<span class="cat-icon">' + cat.icon + '</span>' +
            '<div><div class="cat-title">' + cat.label + '</div>' +
            '<div class="cat-sub">' + cat.subLabel + '</div></div>';
          btn.addEventListener('click', function () {
            selectedCategory = cat.id;
            origamiPreview.setAttribute('data-cat', cat.id);
            WPSPlane.Sound.playFold();
            renderCategories();
          });
          categoryGrid.appendChild(btn);
        })(cats[order[i]]);
      }
    }

    function performLaunch() {
      var text = messageInput.value.trim();
      if (!text) {
        onToast('先写一句祝福或梗吧，也可以点「💡 灵感盲盒」一键填充～');
        messageInput.focus();
        return;
      }

      var st = WPSPlane.Store.getState();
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
        message: text
      });

      lastLaunchedPlane = launched;
      global.setTimeout(function () {
        origamiPreview.classList.remove('launching');
        launchSuccessBanner.classList.remove('hidden');
        messageInput.value = '';
        charCount.textContent = '0/80';
      }, 420);
    }

    function showCaughtPlane(plane, customStamp) {
      if (!plane) return;
      activeCaughtPlane = plane;
      var fromV = WPSPlane.DATA.getVenueById(plane.venueId);
      var cat = WPSPlane.DATA.getCategoryById(plane.category);

      catchRadarBox.classList.add('hidden');
      caughtCard.classList.remove('hidden');
      caughtReplyBox.classList.add('hidden');

      caughtStamp.textContent = customStamp || ('跨越时空 · 来自 ' + fromV.shortName + ' · ' + fromV.date);
      caughtCatBadge.textContent = cat.icon + ' ' + cat.label;
      caughtCatBadge.style.background = cat.glow;
      caughtMessage.textContent = plane.message;
      caughtAuthor.textContent = '放飞人：' + plane.author;
      caughtCheersCount.textContent = '🥂 ' + (plane.cheers || 0) + ' 次干杯';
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
          (activeLogMode === 'launched' ? '你还没有放飞过纸飞机，去第一页折一只吧 ✈️' : '还没有截获其他会场的纸飞机，去「截获盲盒」试试手气 📡') +
          '</div>';
        return;
      }

      for (var k = 0; k < ids.length; k++) {
        var plane = WPSPlane.Store.getPlaneById(ids[k]);
        if (!plane) continue;
        (function (p) {
          var v = WPSPlane.DATA.getVenueById(p.venueId);
          var cat = WPSPlane.DATA.getCategoryById(p.category);
          var item = document.createElement('div');
          item.className = 'log-item';
          item.innerHTML =
            '<div class="log-item-top">' +
            '<span>' + cat.icon + ' ' + v.shortName + ' · ' + p.author + '</span>' +
            '<span>🥂 ' + (p.cheers || 0) + '</span>' +
            '</div>' +
            '<p class="log-item-text">' + p.message + '</p>';

          var actions = document.createElement('div');
          actions.className = 'log-item-actions';

          var posterBtn = document.createElement('button');
          posterBtn.type = 'button';
          posterBtn.className = 'mini-pill-btn';
          posterBtn.textContent = '🖼️ 纪念海报';
          posterBtn.addEventListener('click', function () {
            onOpenPoster(p, activeLogMode === 'launched' ? '我的起飞纪念' : '跨会场截获纪念');
          });

          var shareBtn = document.createElement('button');
          shareBtn.type = 'button';
          shareBtn.className = 'mini-pill-btn ghost';
          shareBtn.textContent = '🔗 复制分享卡片链接';
          shareBtn.addEventListener('click', function () {
            var base = global.location.href.split('?')[0].split('#')[0];
            var shareUrl = base + '?mode=mobile&plane=' + WPSPlane.Store.encodeSharePlane(p);
            if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
              global.navigator.clipboard.writeText(shareUrl).then(function () {
                onToast('已复制单架纸飞机分享链接，好友打开即可拆看！');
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

    // 上滑手势发射支持
    var startY = null;
    launchPad.addEventListener('pointerdown', function (e) {
      if (e.target === launchBtn) return;
      startY = e.clientY;
    });
    launchPad.addEventListener('pointermove', function (e) {
      if (startY === null) return;
      var dy = e.clientY - startY;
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
      } else {
        launchSwipeHint.textContent = '⬆️ 向上滑动纸飞机，或点击下方按钮放飞';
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
      messageInput.focus();
    });

    // Catch Tab
    btnCatchPlane.addEventListener('click', function () {
      var caught = WPSPlane.Store.catchRandomPlane(venueSelect.value);
      WPSPlane.Sound.playCatch();
      showCaughtPlane(caught);
    });

    btnCatchAgain.addEventListener('click', function () {
      var caught = WPSPlane.Store.catchRandomPlane(venueSelect.value);
      WPSPlane.Sound.playCatch();
      showCaughtPlane(caught);
    });

    btnCaughtCheers.addEventListener('click', function () {
      if (!activeCaughtPlane) return;
      var updated = WPSPlane.Store.cheersPlane(activeCaughtPlane.id, venueSelect.value, nicknameInput.value);
      WPSPlane.Sound.playCheers();
      if (updated) {
        activeCaughtPlane = updated;
        caughtCheersCount.textContent = '🥂 ' + updated.cheers + ' 次干杯';
      }
      onToast('🥂 已向大屏与原会场发出隔空干杯！');
    });

    btnCaughtReplyToggle.addEventListener('click', function () {
      caughtReplyBox.classList.toggle('hidden');
      if (!caughtReplyBox.classList.contains('hidden')) {
        caughtReplyInput.focus();
      }
    });

    btnSendReply.addEventListener('click', function () {
      var txt = caughtReplyInput.value.trim();
      if (!txt) return;
      WPSPlane.Store.sendReplyBarrage(txt, venueSelect.value, nicknameInput.value);
      caughtReplyInput.value = '';
      caughtReplyBox.classList.add('hidden');
      WPSPlane.Sound.playLaunch();
      onToast('💬 弹幕已飞入年会大屏！');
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
          onToast('已导入并合并年会纸飞机数据');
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
      showCaughtPlane(sharedPlane, '好友分享的纸飞机 · 跨越山海而来');
    }

    populateSelectors();
    renderCategories();
    renderRoutesAndLogs();

    return {
      handleStoreEvent: function (evt) {
        if (evt.type === 'state:reset' || evt.type === 'state:sync') {
          populateSelectors();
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
