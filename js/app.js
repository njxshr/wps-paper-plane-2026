(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  function bootstrap() {
    WPSPlane.Store.init();

    var appRoot = document.getElementById('app-root');
    var modeButtons = {
      split: document.getElementById('mode-btn-split'),
      screen: document.getElementById('mode-btn-screen'),
      mobile: document.getElementById('mode-btn-mobile')
    };

    var topSoundBtn = document.getElementById('top-sound-btn');
    var topSoundLabel = document.getElementById('top-sound-label');
    var topTutorialBtn = document.getElementById('top-tutorial-btn');
    var tutorialModal = document.getElementById('tutorial-modal');
    var closeTutorialBtn = document.getElementById('close-tutorial-btn');
    var tutorialManualBody = document.getElementById('tutorial-manual-body');
    var tutorialManualTabs = document.getElementById('tutorial-manual-tabs');
    var topHighlightsBtn = document.getElementById('top-highlights-btn');
    var highlightsModal = document.getElementById('highlights-modal');
    var closeHighlightsBtn = document.getElementById('close-highlights-btn');

    var posterModal = document.getElementById('poster-modal');
    var closePosterBtn = document.getElementById('close-poster-btn');
    var posterPreviewImg = document.getElementById('poster-preview-img');
    var btnDownloadPoster = document.getElementById('btn-download-poster');

    var toastContainer = document.getElementById('toast-container');
    var skyCanvas = document.getElementById('sky-canvas');

    var currentPosterDataUrl = '';
    var currentMode = 'split';

    function showToast(text) {
      if (!toastContainer) return;
      var el = document.createElement('div');
      el.className = 'toast-msg';
      el.textContent = text;
      toastContainer.appendChild(el);
      global.setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 3000);
    }

    function openPosterModal(plane, actionLabel) {
      try {
        currentPosterDataUrl = WPSPlane.Poster.generate(plane, actionLabel);
        posterPreviewImg.src = currentPosterDataUrl;
        posterModal.classList.remove('hidden');
      } catch (e) {
        showToast('海报生成失败，请重试');
      }
    }

    function updateSoundButtons() {
      var muted = WPSPlane.Sound.isMuted();
      topSoundLabel.textContent = muted ? '已静音' : '音效开';
      topSoundBtn.classList.toggle('muted', muted);
    }

    var engine = WPSPlane.CanvasEngine.create(skyCanvas, {
      onPlaneClick: function (plane) {
        screenView.openDetailModal(plane);
      }
    });

    var screenView = WPSPlane.ScreenView.create({
      engine: engine,
      onToast: showToast,
      onOpenPoster: openPosterModal,
      onSoundChanged: updateSoundButtons
    });

    var mobileView = WPSPlane.MobileView.create({
      onToast: showToast,
      onOpenPoster: openPosterModal
    });

    function setMode(mode) {
      if (mode !== 'split' && mode !== 'screen' && mode !== 'mobile') {
        mode = 'split';
      }
      currentMode = mode;
      appRoot.setAttribute('data-mode', mode);
      for (var k in modeButtons) {
        if (Object.prototype.hasOwnProperty.call(modeButtons, k)) {
          modeButtons[k].classList.toggle('active', k === mode);
        }
      }
      global.setTimeout(function () {
        engine.resize();
      }, 30);
    }

    var initialMode = global.innerWidth >= 960 ? 'split' : 'mobile';
    try {
      var params = new URLSearchParams(global.location.search);
      var mParam = params.get('mode');
      if (mParam === 'split' || mParam === 'screen' || mParam === 'mobile') {
        initialMode = mParam;
      }
    } catch (e) {}
    setMode(initialMode);

    modeButtons.split.addEventListener('click', function () { setMode('split'); });
    modeButtons.screen.addEventListener('click', function () { setMode('screen'); });
    modeButtons.mobile.addEventListener('click', function () { setMode('mobile'); });

    topSoundBtn.addEventListener('click', function () {
      WPSPlane.Sound.toggleMute();
      updateSoundButtons();
      screenView.updateSoundLabel();
    });
    updateSoundButtons();

    topTutorialBtn.addEventListener('click', function () {
      if (WPSPlane.Manual && tutorialManualBody) {
        WPSPlane.Manual.mount({
          bodyEl: tutorialManualBody,
          tabsEl: tutorialManualTabs,
          onToast: showToast
        });
      }
      tutorialModal.classList.remove('hidden');
      if (tutorialManualBody) tutorialManualBody.scrollTop = 0;
    });
    closeTutorialBtn.addEventListener('click', function () {
      tutorialModal.classList.add('hidden');
    });
    tutorialModal.addEventListener('click', function (e) {
      if (e.target === tutorialModal) {
        tutorialModal.classList.add('hidden');
      }
    });

    topHighlightsBtn.addEventListener('click', function () {
      highlightsModal.classList.remove('hidden');
    });
    closeHighlightsBtn.addEventListener('click', function () {
      highlightsModal.classList.add('hidden');
    });

    closePosterBtn.addEventListener('click', function () {
      posterModal.classList.add('hidden');
    });
    btnDownloadPoster.addEventListener('click', function () {
      if (!currentPosterDataUrl) return;
      var a = document.createElement('a');
      a.href = currentPosterDataUrl;
      a.download = 'wps-2026-paper-plane-' + Date.now() + '.png';
      a.click();
      showToast('高清纪念海报已开始下载');
    });

    WPSPlane.Store.subscribe(function (evt) {
      screenView.handleStoreEvent(evt);
      mobileView.handleStoreEvent(evt);
    });

    // Keyboard shortcuts for host presentation (also guarded by 5s rate limit for C)
    global.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Escape') {
        if (WPSPlane.Manual && WPSPlane.Manual.closeLightbox()) {
          return;
        }
        document.getElementById('lottery-modal').classList.add('hidden');
        document.getElementById('plane-detail-modal').classList.add('hidden');
        document.getElementById('qr-modal').classList.add('hidden');
        posterModal.classList.add('hidden');
        highlightsModal.classList.add('hidden');
        tutorialModal.classList.add('hidden');
        engine.setVortexMode(false);
      } else if (e.key === 'c' || e.key === 'C') {
        if (currentMode !== 'mobile') {
          screenView.triggerGlobalCheers();
        }
      } else if (e.key === 'l' || e.key === 'L') {
        if (currentMode !== 'mobile') {
          screenView.openLotteryModal();
        }
      } else if (e.key === 'f' || e.key === 'F') {
        var rootEl = document.documentElement;
        if (!document.fullscreenElement && rootEl.requestFullscreen) {
          rootEl.requestFullscreen().catch(function () {});
        } else if (document.exitFullscreen) {
          document.exitFullscreen().catch(function () {});
        }
      }
    });

    // 仿真热场循环：使用不同种类卡通飞机在曲线航线上起飞
    var simTickCount = 0;
    global.setInterval(function () {
      var st = WPSPlane.Store.getState();
      if (!st.simulationEnabled || currentMode === 'mobile' || document.hidden) return;
      simTickCount++;

      var venues = WPSPlane.DATA.VENUES;
      var fromV = venues[Math.floor(Math.random() * venues.length)];
      var toV = venues[Math.floor(Math.random() * venues.length)];

      if (simTickCount % 3 === 0 && st.planes.length > 0) {
        var sample = st.planes[Math.floor(Math.random() * Math.min(12, st.planes.length))];
        WPSPlane.Store.cheersPlane(sample.id, fromV.id, fromV.city + '小伙伴');
      } else {
        var cats = ['wish', 'meme', 'buddy', 'lucky'];
        var cat = cats[Math.floor(Math.random() * cats.length)];
        var pool = WPSPlane.DATA.INSPIRATIONS[cat];
        var msg = pool[Math.floor(Math.random() * pool.length)];
        var nick = WPSPlane.DATA.NICKNAMES[Math.floor(Math.random() * WPSPlane.DATA.NICKNAMES.length)];
        var allTypes = WPSPlane.DATA.AIRCRAFT_TYPES;
        var randomAc = allTypes[Math.floor(Math.random() * allTypes.length)];
        WPSPlane.Store.launchPlane({
          author: nick,
          venueId: fromV.id,
          targetVenueId: fromV.id === toV.id ? 'all' : toV.id,
          category: cat,
          aircraftId: randomAc.id,
          message: msg,
          isSimulated: true
        });
      }
    }, 5200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
