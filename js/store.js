(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});
  var STORAGE_KEY = 'wps_plane_2026_v1';
  var RATELIMIT_KEY = 'wps_plane_ratelimit_v1';
  var CHANNEL_NAME = 'wps-paper-plane-2026';

  var tabId = 'tab-' + Math.random().toString(36).slice(2, 10);
  var channel = null;
  var listeners = [];
  var state = null;

  // ==================== 前端高可用限频保护（默认 5 秒冷却） ====================
  var DEFAULT_COOLDOWN_MS = 5000;
  var cooldownTimestamps = {};
  var cooldownTimers = {};

  function loadRateLimits() {
    try {
      var raw = global.sessionStorage.getItem(RATELIMIT_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          cooldownTimestamps = parsed;
        }
      }
    } catch (e) {
      cooldownTimestamps = {};
    }
  }

  function saveRateLimits() {
    try {
      global.sessionStorage.setItem(RATELIMIT_KEY, JSON.stringify(cooldownTimestamps));
    } catch (e) {}
  }

  function checkRateLimit(actionKey, cooldownMs) {
    var ms = typeof cooldownMs === 'number' ? cooldownMs : DEFAULT_COOLDOWN_MS;
    var last = cooldownTimestamps[actionKey] || 0;
    var elapsed = Date.now() - last;
    if (elapsed < ms) {
      var rem = ms - elapsed;
      return {
        allowed: false,
        remainingMs: rem,
        remainingSec: Math.max(1, Math.ceil(rem / 1000))
      };
    }
    return { allowed: true, remainingMs: 0, remainingSec: 0 };
  }

  function consumeRateLimit(actionKey, cooldownMs) {
    var status = checkRateLimit(actionKey, cooldownMs);
    if (!status.allowed) return status;
    cooldownTimestamps[actionKey] = Date.now();
    saveRateLimits();
    return { allowed: true, remainingMs: 0, remainingSec: 0 };
  }

  function watchCooldown(actionKey, cooldownMs, onTick, onDone) {
    var ms = typeof cooldownMs === 'number' ? cooldownMs : DEFAULT_COOLDOWN_MS;
    if (cooldownTimers[actionKey]) {
      global.clearInterval(cooldownTimers[actionKey]);
      delete cooldownTimers[actionKey];
    }

    function update() {
      var st = checkRateLimit(actionKey, ms);
      if (!st.allowed) {
        if (typeof onTick === 'function') onTick(st.remainingSec, st.remainingMs);
      } else {
        if (cooldownTimers[actionKey]) {
          global.clearInterval(cooldownTimers[actionKey]);
          delete cooldownTimers[actionKey];
        }
        if (typeof onDone === 'function') onDone();
      }
    }

    update();
    if (!checkRateLimit(actionKey, ms).allowed) {
      cooldownTimers[actionKey] = global.setInterval(update, 200);
    }
  }

  function clearAllRateLimits() {
    cooldownTimestamps = {};
    saveRateLimits();
    for (var k in cooldownTimers) {
      if (Object.prototype.hasOwnProperty.call(cooldownTimers, k)) {
        global.clearInterval(cooldownTimers[k]);
        delete cooldownTimers[k];
      }
    }
  }

  loadRateLimits();

  // ==================== 状态与数据同步 ====================
  function cloneSeedPlanes() {
    var seeds = WPSPlane.DATA.SEED_PLANES;
    var list = [];
    for (var i = 0; i < seeds.length; i++) {
      var p = seeds[i];
      list.push({
        id: p.id,
        author: p.author,
        venueId: p.venueId,
        targetVenueId: p.targetVenueId,
        category: p.category,
        aircraftId: p.aircraftId || WPSPlane.DATA.getAircraftForPlane(p).id,
        message: p.message,
        cheers: p.cheers || 0,
        createdAt: p.createdAt || Date.now()
      });
    }
    return list;
  }

  function pickRandomNickname() {
    var list = WPSPlane.DATA.NICKNAMES;
    return list[Math.floor(Math.random() * list.length)];
  }

  function createDefaultState() {
    var seedPlanes = cloneSeedPlanes();
    var totalCheers = 128;
    for (var i = 0; i < seedPlanes.length; i++) {
      totalCheers += seedPlanes[i].cheers || 0;
    }
    return {
      planes: seedPlanes,
      cheersCount: totalCheers,
      lotteryWinners: [],
      currentVenueId: 'wuhan',
      userNickname: pickRandomNickname(),
      myLaunchedIds: [],
      myCaughtIds: [],
      simulationEnabled: true
    };
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.planes) || parsed.planes.length === 0) {
        return createDefaultState();
      }
      return {
        planes: parsed.planes,
        cheersCount: typeof parsed.cheersCount === 'number' ? parsed.cheersCount : 168,
        lotteryWinners: Array.isArray(parsed.lotteryWinners) ? parsed.lotteryWinners : [],
        currentVenueId: parsed.currentVenueId || 'wuhan',
        userNickname: parsed.userNickname || pickRandomNickname(),
        myLaunchedIds: Array.isArray(parsed.myLaunchedIds) ? parsed.myLaunchedIds : [],
        myCaughtIds: Array.isArray(parsed.myCaughtIds) ? parsed.myCaughtIds : [],
        simulationEnabled: parsed.simulationEnabled !== false
      };
    } catch (e) {
      return createDefaultState();
    }
  }

  function persistState() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function notify(eventType, payload) {
    var evt = { type: eventType, payload: payload || null, state: state };
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](evt);
      } catch (e) {}
    }
  }

  /**
   * 生产环境多维表格同步扩展点（syncAdapter）：
   * 前端为静态 H5 网页，正式接入 Comate 轻应用与多维表格时，
   * 可在此处替换/叠加多维表格写入与轮询增量拉取，支持 PC 与移动端跨设备同屏。
   */
  function broadcast(eventType, payload) {
    persistState();
    var msg = {
      senderTabId: tabId,
      type: eventType,
      payload: payload || null,
      timestamp: Date.now()
    };
    if (channel) {
      try {
        channel.postMessage(msg);
      } catch (e) {}
    }
  }

  function handleIncomingSync(msg) {
    if (!msg || msg.senderTabId === tabId) return;
    state = loadState();
    notify(msg.type || 'state:sync', msg.payload);
  }

  function init() {
    state = loadState();
    persistState();

    if (typeof global.BroadcastChannel === 'function') {
      try {
        channel = new global.BroadcastChannel(CHANNEL_NAME);
        channel.onmessage = function (e) {
          handleIncomingSync(e.data);
        };
      } catch (e) {
        channel = null;
      }
    }

    global.addEventListener('storage', function (e) {
      if (e.key === STORAGE_KEY) {
        state = loadState();
        notify('state:sync', null);
      }
    });

    try {
      var params = new URLSearchParams(global.location.search);
      var venueParam = params.get('venue');
      if (venueParam) {
        var found = WPSPlane.DATA.VENUES.some(function (v) { return v.id === venueParam; });
        if (found) {
          state.currentVenueId = venueParam;
          persistState();
        }
      }
    } catch (e) {}

    return state;
  }

  function getState() {
    if (!state) init();
    return state;
  }

  function subscribe(fn) {
    if (typeof fn === 'function') listeners.push(fn);
    return function unsubscribe() {
      listeners = listeners.filter(function (item) { return item !== fn; });
    };
  }

  function setUserIdentity(venueId, nickname) {
    var changed = false;
    if (venueId && venueId !== state.currentVenueId) {
      state.currentVenueId = venueId;
      changed = true;
    }
    if (typeof nickname === 'string' && nickname.trim() && nickname.trim() !== state.userNickname) {
      state.userNickname = nickname.trim().slice(0, 12);
      changed = true;
    }
    if (changed) {
      broadcast('identity:updated', { venueId: state.currentVenueId, nickname: state.userNickname });
      notify('identity:updated', null);
    }
  }

  function setSimulationEnabled(enabled) {
    state.simulationEnabled = !!enabled;
    broadcast('sim:toggled', { enabled: state.simulationEnabled });
    notify('sim:toggled', { enabled: state.simulationEnabled });
  }

  function launchPlane(payload) {
    var p = payload || {};
    var message = String(p.message || '').trim().slice(0, 80);
    if (!message) return null;

    var cat = WPSPlane.DATA.getCategoryById(p.category || 'wish');
    var aircraftId = p.aircraftId;
    if (!aircraftId) {
      var variants = cat.aircraftVariants || [cat.aircraftId || 'blue-jet'];
      aircraftId = variants[Math.floor(Math.random() * variants.length)];
    }

    var plane = {
      id: 'plane-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      author: String(p.author || state.userNickname || '匿名飞侠').trim().slice(0, 12),
      venueId: p.venueId || state.currentVenueId || 'wuhan',
      targetVenueId: p.targetVenueId || 'all',
      category: p.category || 'wish',
      aircraftId: aircraftId,
      message: message,
      cheers: 0,
      createdAt: Date.now(),
      isSimulated: !!p.isSimulated
    };

    state.planes.unshift(plane);
    if (state.planes.length > 180) {
      state.planes = state.planes.slice(0, 180);
    }

    if (!p.isSimulated) {
      state.myLaunchedIds.unshift(plane.id);
      if (state.myLaunchedIds.length > 50) {
        state.myLaunchedIds = state.myLaunchedIds.slice(0, 50);
      }
    }

    broadcast('plane:launched', { plane: plane });
    notify('plane:launched', { plane: plane });
    return plane;
  }

  function catchRandomPlane(currentVenueId) {
    var myVenue = currentVenueId || state.currentVenueId;
    var caughtSet = {};
    for (var i = 0; i < state.myCaughtIds.length; i++) {
      caughtSet[state.myCaughtIds[i]] = true;
    }
    var launchedSet = {};
    for (var j = 0; j < state.myLaunchedIds.length; j++) {
      launchedSet[state.myLaunchedIds[j]] = true;
    }

    var pool = state.planes.filter(function (p) {
      return p.venueId !== myVenue && !caughtSet[p.id] && !launchedSet[p.id];
    });
    if (pool.length === 0) {
      pool = state.planes.filter(function (p) {
        return p.venueId !== myVenue && !launchedSet[p.id];
      });
    }
    if (pool.length === 0) {
      pool = state.planes.slice();
    }

    var picked = pool[Math.floor(Math.random() * pool.length)];
    if (!picked) return null;

    if (!caughtSet[picked.id]) {
      state.myCaughtIds.unshift(picked.id);
      if (state.myCaughtIds.length > 50) {
        state.myCaughtIds = state.myCaughtIds.slice(0, 50);
      }
      persistState();
    }
    notify('plane:caught', { plane: picked });
    return picked;
  }

  function cheersPlane(planeId, fromVenueId, fromAuthor) {
    var target = null;
    for (var i = 0; i < state.planes.length; i++) {
      if (state.planes[i].id === planeId) {
        state.planes[i].cheers = (state.planes[i].cheers || 0) + 1;
        target = state.planes[i];
        break;
      }
    }
    state.cheersCount += 1;

    var payload = {
      planeId: planeId,
      plane: target,
      fromVenueId: fromVenueId || state.currentVenueId,
      toVenueId: target ? target.venueId : 'all',
      fromAuthor: fromAuthor || state.userNickname
    };
    broadcast('cheers:triggered', payload);
    notify('cheers:triggered', payload);
    return target;
  }

  function triggerGlobalCheers(fromVenueId) {
    state.cheersCount += 5;
    var payload = {
      global: true,
      fromVenueId: fromVenueId || state.currentVenueId,
      toVenueId: 'all',
      fromAuthor: '全场主持人'
    };
    broadcast('cheers:triggered', payload);
    notify('cheers:triggered', payload);
  }

  function sendReplyBarrage(text, fromVenueId, fromAuthor) {
    var clean = String(text || '').trim().slice(0, 40);
    if (!clean) return;
    var payload = {
      text: clean,
      fromVenueId: fromVenueId || state.currentVenueId,
      fromAuthor: fromAuthor || state.userNickname
    };
    broadcast('barrage:reply', payload);
    notify('barrage:reply', payload);
  }

  function drawLottery(count, venueFilter) {
    var n = Math.max(1, Math.min(5, Number(count) || 1));
    var wonSet = {};
    for (var i = 0; i < state.lotteryWinners.length; i++) {
      wonSet[state.lotteryWinners[i].id] = true;
    }

    var candidates = state.planes.filter(function (p) {
      var venueMatch = !venueFilter || venueFilter === 'all' || p.venueId === venueFilter;
      return venueMatch && !wonSet[p.id];
    });

    if (candidates.length === 0) {
      return [];
    }

    var copy = candidates.slice();
    for (var j = copy.length - 1; j > 0; j--) {
      var r = Math.floor(Math.random() * (j + 1));
      var tmp = copy[j];
      copy[j] = copy[r];
      copy[r] = tmp;
    }

    var winners = copy.slice(0, n);
    for (var k = 0; k < winners.length; k++) {
      state.lotteryWinners.unshift({
        id: winners[k].id,
        author: winners[k].author,
        venueId: winners[k].venueId,
        category: winners[k].category,
        aircraftId: winners[k].aircraftId,
        message: winners[k].message,
        wonAt: Date.now()
      });
    }

    broadcast('lottery:won', { winners: winners });
    notify('lottery:won', { winners: winners });
    return winners;
  }

  function clearLotteryWinners() {
    state.lotteryWinners = [];
    broadcast('lottery:cleared', null);
    notify('lottery:cleared', null);
  }

  function resetDemo() {
    state = createDefaultState();
    clearAllRateLimits();
    broadcast('state:reset', null);
    notify('state:reset', null);
    return state;
  }

  function encodeSharePlane(plane) {
    try {
      var minimal = {
        a: plane.author,
        v: plane.venueId,
        t: plane.targetVenueId,
        c: plane.category,
        k: plane.aircraftId || '',
        m: plane.message,
        h: plane.cheers || 0
      };
      var json = JSON.stringify(minimal);
      var bytes = new TextEncoder().encode(json);
      var bin = '';
      for (var i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i]);
      }
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) {
      return '';
    }
  }

  function decodeSharePlaneFromURL() {
    try {
      var params = new URLSearchParams(global.location.search);
      var token = params.get('plane');
      if (!token) return null;
      var b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      var json = new TextDecoder().decode(bytes);
      var obj = JSON.parse(json);
      if (!obj || !obj.m) return null;
      return {
        id: 'shared-' + Date.now().toString(36),
        author: obj.a || '远方同事',
        venueId: obj.v || 'zhuhai',
        targetVenueId: obj.t || 'all',
        category: obj.c || 'wish',
        aircraftId: obj.k || undefined,
        message: obj.m,
        cheers: obj.h || 1,
        createdAt: Date.now()
      };
    } catch (e) {
      return null;
    }
  }

  function getPlaneById(id) {
    for (var i = 0; i < state.planes.length; i++) {
      if (state.planes[i].id === id) return state.planes[i];
    }
    return null;
  }

  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  function importJSON(rawText) {
    var parsed = JSON.parse(rawText);
    if (!parsed || !Array.isArray(parsed.planes) || parsed.planes.length === 0) {
      throw new Error('无效的纸飞机存档数据');
    }
    state.planes = parsed.planes.slice(0, 180);
    if (typeof parsed.cheersCount === 'number') state.cheersCount = parsed.cheersCount;
    if (Array.isArray(parsed.lotteryWinners)) state.lotteryWinners = parsed.lotteryWinners;
    broadcast('state:sync', null);
    notify('state:sync', null);
    return state;
  }

  WPSPlane.RateLimit = {
    DEFAULT_MS: DEFAULT_COOLDOWN_MS,
    check: checkRateLimit,
    consume: consumeRateLimit,
    watch: watchCooldown,
    clearAll: clearAllRateLimits
  };

  WPSPlane.Store = {
    init: init,
    getState: getState,
    subscribe: subscribe,
    setUserIdentity: setUserIdentity,
    setSimulationEnabled: setSimulationEnabled,
    launchPlane: launchPlane,
    catchRandomPlane: catchRandomPlane,
    cheersPlane: cheersPlane,
    triggerGlobalCheers: triggerGlobalCheers,
    sendReplyBarrage: sendReplyBarrage,
    drawLottery: drawLottery,
    clearLotteryWinners: clearLotteryWinners,
    resetDemo: resetDemo,
    encodeSharePlane: encodeSharePlane,
    decodeSharePlaneFromURL: decodeSharePlaneFromURL,
    getPlaneById: getPlaneById,
    pickRandomNickname: pickRandomNickname,
    exportJSON: exportJSON,
    importJSON: importJSON
  };
})(window);
