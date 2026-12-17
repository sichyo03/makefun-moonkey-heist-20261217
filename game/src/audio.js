"use strict";
/* MOONKEY HEIST — audio.js
   Fully synthesized WebAudio: footsteps, alarm, pickup chime, sting,
   pebble tick, smoke hiss, EMP zap, laser buzz, door clunk, UI clicks.
   No audio files, no network. The context is created lazily on the
   first user gesture so browsers never block it. */
window.MK = window.MK || {};

MK.Audio = (function () {
  var ctx = null;
  var master = null;
  var muted = false;
  var alarmNodes = null;
  var lastStepAt = 0;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function now() {
    return ctx ? ctx.currentTime : 0;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensureContext()) return;
    var t0 = now() + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, filterFreq, type, delay) {
    if (!ensureContext()) return;
    var t0 = now() + (delay || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = type || "lowpass";
    filter.frequency.value = filterFreq || 800;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  function footstep(running, sneaking) {
    if (!ctx) return;
    var t = performance.now();
    var gap = running ? 210 : sneaking ? 520 : 330;
    if (t - lastStepAt < gap) return;
    lastStepAt = t;
    var vol = running ? 0.16 : sneaking ? 0.03 : 0.08;
    noiseBurst(0.07, vol, running ? 500 : 340, "lowpass");
    tone(running ? 82 : 64, 0.06, "sine", vol * 0.7, 40);
  }

  function guardStep() {
    if (!ctx) return;
    noiseBurst(0.05, 0.035, 420, "lowpass");
  }

  function pickup() {
    tone(880, 0.14, "sine", 0.22);
    tone(1318, 0.2, "sine", 0.22, null, 0.09);
    tone(1760, 0.32, "triangle", 0.18, null, 0.18);
  }

  function gemPickup() {
    tone(1568, 0.1, "triangle", 0.18);
    tone(2093, 0.16, "triangle", 0.16, null, 0.06);
  }

  function keycardPickup() {
    tone(660, 0.1, "square", 0.08);
    tone(990, 0.14, "square", 0.08, null, 0.09);
  }

  function pebbleThrow() {
    noiseBurst(0.16, 0.06, 2400, "bandpass");
  }

  function pebbleLand() {
    tone(1900, 0.05, "triangle", 0.14, 900);
    noiseBurst(0.05, 0.1, 3000, "highpass");
    tone(1400, 0.04, "triangle", 0.08, 800, 0.09);
  }

  function smokePop() {
    noiseBurst(0.7, 0.22, 900, "lowpass");
    tone(180, 0.35, "sine", 0.1, 60);
  }

  function empZap() {
    tone(2400, 0.4, "sawtooth", 0.12, 120);
    noiseBurst(0.3, 0.14, 5000, "highpass");
    tone(120, 0.5, "sine", 0.2, 45, 0.05);
  }

  function laserTrip() {
    tone(2200, 0.18, "square", 0.12, 2200);
    tone(2200, 0.18, "square", 0.12, 2200, 0.22);
  }

  function doorUnlock() {
    tone(392, 0.12, "square", 0.1);
    tone(587, 0.16, "square", 0.1, null, 0.11);
    noiseBurst(0.25, 0.12, 300, "lowpass", 0.2);
  }

  function doorLocked() {
    tone(196, 0.14, "square", 0.1);
    tone(185, 0.18, "square", 0.1, null, 0.14);
  }

  function suspicious() {
    tone(740, 0.12, "triangle", 0.12, 880);
  }

  function sting() {
    tone(110, 0.7, "sawtooth", 0.2, 55);
    tone(116.5, 0.7, "sawtooth", 0.18, 58);
    tone(880, 0.35, "square", 0.1, 440);
    noiseBurst(0.4, 0.12, 1200, "bandpass");
  }

  function caught() {
    sting();
    tone(65, 1.0, "sine", 0.3, 32, 0.1);
  }

  function winFanfare() {
    var notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach(function (freq, i) {
      tone(freq, 0.34, "triangle", 0.2, null, i * 0.14);
    });
    tone(1319, 0.7, "sine", 0.18, null, 0.9);
  }

  function uiClick() {
    tone(1047, 0.06, "triangle", 0.1);
  }

  function uiMove() {
    tone(784, 0.05, "triangle", 0.07);
  }

  function startAlarm() {
    if (!ensureContext() || alarmNodes) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    var lfo = ctx.createOscillator();
    var lfoGain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = 720;
    lfo.type = "sine";
    lfo.frequency.value = 0.9;
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.setValueAtTime(0.0001, now());
    gain.gain.exponentialRampToValueAtTime(0.07, now() + 0.2);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    lfo.start();
    alarmNodes = { osc: osc, lfo: lfo, gain: gain };
  }

  function stopAlarm() {
    if (!alarmNodes || !ctx) return;
    var nodes = alarmNodes;
    alarmNodes = null;
    nodes.gain.gain.exponentialRampToValueAtTime(0.0001, now() + 0.25);
    setTimeout(function () {
      try { nodes.osc.stop(); } catch (e) { /* already stopped */ }
      try { nodes.lfo.stop(); } catch (e) { /* already stopped */ }
    }, 320);
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function unlock() {
    ensureContext();
  }

  return {
    unlock: unlock,
    footstep: footstep,
    guardStep: guardStep,
    pickup: pickup,
    gemPickup: gemPickup,
    keycardPickup: keycardPickup,
    pebbleThrow: pebbleThrow,
    pebbleLand: pebbleLand,
    smokePop: smokePop,
    empZap: empZap,
    laserTrip: laserTrip,
    doorUnlock: doorUnlock,
    doorLocked: doorLocked,
    suspicious: suspicious,
    sting: sting,
    caught: caught,
    winFanfare: winFanfare,
    uiClick: uiClick,
    uiMove: uiMove,
    startAlarm: startAlarm,
    stopAlarm: stopAlarm,
    toggleMute: toggleMute,
    isMuted: isMuted
  };
})();
