(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});
  var MUTE_KEY = 'wps_plane_sound_muted_v1';

  var ctx = null;
  var muted = false;

  try {
    muted = global.localStorage.getItem(MUTE_KEY) === '1';
  } catch (e) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    try {
      if (!ctx) {
        var AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function unlock() {
    ensureContext();
  }

  try {
    global.addEventListener('pointerdown', unlock, { once: true, passive: true });
    global.addEventListener('keydown', unlock, { once: true, passive: true });
  } catch (e) {}

  function tone(freq, duration, type, volume, delay, slideTo) {
    var audio = ensureContext();
    if (!audio) return;
    try {
      var now = audio.currentTime + (delay || 0);
      var osc = audio.createOscillator();
      var gain = audio.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume || 0.12, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {}
  }

  function playFold() {
    tone(320, 0.08, 'triangle', 0.08, 0, 520);
  }

  function playLaunch() {
    tone(340, 0.24, 'sine', 0.12, 0, 880);
    tone(523.25, 0.16, 'triangle', 0.09, 0.08, 1046.5);
  }

  function playCatch() {
    tone(587.33, 0.12, 'sine', 0.1, 0);
    tone(880, 0.18, 'sine', 0.11, 0.09);
  }

  function playCheers() {
    tone(1046.5, 0.22, 'sine', 0.11, 0);
    tone(1318.5, 0.24, 'sine', 0.1, 0.05);
    tone(1567.98, 0.3, 'triangle', 0.09, 0.1);
  }

  function playLotteryTick() {
    tone(720, 0.045, 'square', 0.04, 0, 620);
  }

  function playLotteryWin() {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], 0.28, 'triangle', 0.12, i * 0.09);
    }
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    try {
      global.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (e) {}
    return muted;
  }

  WPSPlane.Sound = {
    isMuted: isMuted,
    toggleMute: toggleMute,
    playFold: playFold,
    playLaunch: playLaunch,
    playCatch: playCatch,
    playCheers: playCheers,
    playLotteryTick: playLotteryTick,
    playLotteryWin: playLotteryWin
  };
})(window);
