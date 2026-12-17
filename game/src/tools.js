"use strict";
/* MOONKEY HEIST — tools.js
   The thief's kit: thrown pebbles that lure guards (mouse click),
   smoke bombs that break line of sight (Q), EMP pulses that blind
   cameras (E), plus the noise rings running feet throw off and the
   particle system every effect shares. */
window.MK = window.MK || {};

MK.Tools = (function () {
  var G = MK.Geom;

  var PEBBLE_RANGE = 340;
  var PEBBLE_LURE_RADIUS = 260;
  var PEBBLE_FLIGHT_TIME = 0.42;
  var SMOKE_RADIUS = 96;
  var SMOKE_LIFE = 5.5;
  var EMP_RADIUS = 9999;
  var RUN_NOISE_RADIUS = 150;
  var WALK_NOISE_RADIUS = 62;

  function createToolkit(mission) {
    return {
      pebbles: mission.tools.pebbles,
      smoke: mission.tools.smoke,
      emp: mission.tools.emp,
      pebblesInFlight: [],
      smokeClouds: [],
      noiseRings: [],
      empWaves: [],
      particles: [],
      floaters: []
    };
  }

  /* ---------------- Particles ---------------- */
  function spawnParticles(tools, x, y, count, options) {
    var opts = options || {};
    for (var i = 0; i < count; i++) {
      var angle = Math.random() * Math.PI * 2;
      var speed = (opts.speed || 70) * (0.35 + Math.random() * 0.9);
      tools.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed + (opts.vx || 0),
        vy: Math.sin(angle) * speed + (opts.vy || 0),
        life: 0,
        maxLife: (opts.life || 0.7) * (0.6 + Math.random() * 0.8),
        size: (opts.size || 3) * (0.6 + Math.random() * 0.9),
        color: opts.color || "#ffd94a",
        gravity: opts.gravity || 0,
        drag: opts.drag || 2.2,
        shape: opts.shape || "circle"
      });
    }
    if (tools.particles.length > 420) {
      tools.particles.splice(0, tools.particles.length - 420);
    }
  }

  function spawnSparkle(tools, x, y, color) {
    spawnParticles(tools, x, y, 16, {
      color: color || "#ffe98a",
      speed: 85,
      life: 0.8,
      size: 3.2,
      shape: "spark"
    });
  }

  function spawnDust(tools, x, y, count) {
    spawnParticles(tools, x, y, count || 6, {
      color: "rgba(200,190,170,0.55)",
      speed: 34,
      life: 0.9,
      size: 5,
      drag: 1.4
    });
  }

  function addFloater(tools, x, y, text, color) {
    tools.floaters.push({
      x: x,
      y: y,
      text: text,
      color: color || "#ffd94a",
      life: 0,
      maxLife: 1.5
    });
  }

  function updateParticles(tools, dt) {
    tools.particles = tools.particles.filter(function (p) {
      p.life += dt;
      if (p.life >= p.maxLife) return false;
      p.vy += p.gravity * dt;
      var dragFactor = Math.max(0, 1 - p.drag * dt);
      p.vx *= dragFactor;
      p.vy *= dragFactor;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return true;
    });
    tools.floaters = tools.floaters.filter(function (f) {
      f.life += dt;
      f.y -= 34 * dt;
      return f.life < f.maxLife;
    });
  }

  /* ---------------- Pebbles ---------------- */
  function throwPebble(state, targetX, targetY) {
    var tools = state.tools;
    if (tools.pebbles <= 0) {
      addFloater(tools, state.player.x, state.player.y - 34, "NO PEBBLES", "#ff9a7a");
      return false;
    }
    var player = state.player;
    var d = G.dist(player.x, player.y, targetX, targetY);
    var tx = targetX;
    var ty = targetY;
    if (d > PEBBLE_RANGE) {
      var a = G.angleTo(player.x, player.y, targetX, targetY);
      tx = player.x + Math.cos(a) * PEBBLE_RANGE;
      ty = player.y + Math.sin(a) * PEBBLE_RANGE;
    }
    ty = G.clamp(ty, MK.HUD_H + 30, MK.WORLD_H - 30);
    tx = G.clamp(tx, 30, MK.WORLD_W - 30);
    tools.pebbles -= 1;
    tools.pebblesInFlight.push({
      fromX: player.x,
      fromY: player.y - 8,
      toX: tx,
      toY: ty,
      t: 0,
      duration: PEBBLE_FLIGHT_TIME
    });
    player.angle = G.angleTo(player.x, player.y, tx, ty);
    MK.Audio.pebbleThrow();
    return true;
  }

  function updatePebbles(state, dt) {
    var tools = state.tools;
    var landed = [];
    tools.pebblesInFlight = tools.pebblesInFlight.filter(function (pebble) {
      pebble.t += dt / pebble.duration;
      if (pebble.t >= 1) {
        landed.push(pebble);
        return false;
      }
      return true;
    });
    landed.forEach(function (pebble) {
      MK.Audio.pebbleLand();
      spawnDust(tools, pebble.toX, pebble.toY, 8);
      tools.noiseRings.push({
        x: pebble.toX,
        y: pebble.toY,
        radius: 8,
        maxRadius: PEBBLE_LURE_RADIUS,
        life: 0,
        color: "rgba(255,217,74,",
        width: 2.5
      });
      var pulled = MK.Guards.distract(
        state, pebble.toX, pebble.toY, PEBBLE_LURE_RADIUS, false
      );
      if (pulled > 0) {
        addFloater(tools, pebble.toX, pebble.toY - 26, "?", "#ffe98a");
      }
    });
  }

  function pebblePosition(pebble) {
    var t = pebble.t;
    return {
      x: pebble.fromX + (pebble.toX - pebble.fromX) * t,
      y: pebble.fromY + (pebble.toY - pebble.fromY) * t -
        Math.sin(t * Math.PI) * 46
    };
  }

  /* ---------------- Smoke ---------------- */
  function dropSmoke(state) {
    var tools = state.tools;
    if (tools.smoke <= 0) {
      addFloater(tools, state.player.x, state.player.y - 34, "NO SMOKE", "#ff9a7a");
      return false;
    }
    tools.smoke -= 1;
    tools.smokeClouds.push({
      x: state.player.x,
      y: state.player.y,
      radius: 26,
      maxRadius: SMOKE_RADIUS,
      life: 0,
      maxLife: SMOKE_LIFE,
      seed: Math.random() * 100
    });
    spawnParticles(tools, state.player.x, state.player.y, 26, {
      color: "rgba(190,195,220,0.7)",
      speed: 120,
      life: 1.1,
      size: 9,
      drag: 2.6
    });
    MK.Audio.smokePop();
    return true;
  }

  function updateSmoke(state, dt) {
    var tools = state.tools;
    tools.smokeClouds = tools.smokeClouds.filter(function (cloud) {
      cloud.life += dt;
      var grow = Math.min(1, cloud.life / 0.55);
      cloud.radius = 26 + (cloud.maxRadius - 26) * grow;
      return cloud.life < cloud.maxLife;
    });
    var inSmoke = false;
    tools.smokeClouds.forEach(function (cloud) {
      var d = G.dist(cloud.x, cloud.y, state.player.x, state.player.y);
      if (d < cloud.radius * 0.92) inSmoke = true;
    });
    state.player.inSmoke = inSmoke;
  }

  function pointInSmoke(tools, x, y) {
    for (var i = 0; i < tools.smokeClouds.length; i++) {
      var cloud = tools.smokeClouds[i];
      if (G.dist(cloud.x, cloud.y, x, y) < cloud.radius) return true;
    }
    return false;
  }

  /* ---------------- EMP ---------------- */
  function fireEmp(state) {
    var tools = state.tools;
    if (tools.emp <= 0) {
      addFloater(tools, state.player.x, state.player.y - 34, "NO EMP", "#ff9a7a");
      return false;
    }
    tools.emp -= 1;
    var blinded = MK.Cameras.disableAllCameras(
      state, MK.Cameras.EMP_DISABLE_SECONDS
    );
    tools.empWaves.push({
      x: state.player.x,
      y: state.player.y,
      radius: 20,
      life: 0,
      maxLife: 0.85
    });
    spawnParticles(tools, state.player.x, state.player.y, 30, {
      color: "#7ae7ff",
      speed: 240,
      life: 0.55,
      size: 2.6,
      shape: "spark",
      drag: 1.6
    });
    MK.Audio.empZap();
    addFloater(
      tools, state.player.x, state.player.y - 38,
      blinded > 0 ? "CAMERAS BLIND " + MK.Cameras.EMP_DISABLE_SECONDS + "s"
                  : "EMP — NO CAMERAS HERE",
      "#7ae7ff"
    );
    return true;
  }

  function updateEmpWaves(tools, dt) {
    tools.empWaves = tools.empWaves.filter(function (wave) {
      wave.life += dt;
      wave.radius = 20 + (wave.life / wave.maxLife) * 560;
      return wave.life < wave.maxLife;
    });
  }

  /* ---------------- Footstep noise ---------------- */
  function emitNoise(state, radius, color) {
    state.tools.noiseRings.push({
      x: state.player.x,
      y: state.player.y,
      radius: 10,
      maxRadius: radius,
      life: 0,
      color: color || "rgba(255,255,255,",
      width: 2
    });
    MK.Guards.hearNoise(state, state.player.x, state.player.y, radius);
  }

  function updateNoiseRings(tools, dt) {
    tools.noiseRings = tools.noiseRings.filter(function (ring) {
      ring.life += dt;
      ring.radius += (ring.maxRadius / 0.75) * dt;
      return ring.radius < ring.maxRadius;
    });
  }

  function updateTools(state, dt) {
    updatePebbles(state, dt);
    updateSmoke(state, dt);
    updateEmpWaves(state.tools, dt);
    updateNoiseRings(state.tools, dt);
    updateParticles(state.tools, dt);
  }

  return {
    PEBBLE_RANGE: PEBBLE_RANGE,
    PEBBLE_LURE_RADIUS: PEBBLE_LURE_RADIUS,
    SMOKE_RADIUS: SMOKE_RADIUS,
    RUN_NOISE_RADIUS: RUN_NOISE_RADIUS,
    WALK_NOISE_RADIUS: WALK_NOISE_RADIUS,
    createToolkit: createToolkit,
    throwPebble: throwPebble,
    pebblePosition: pebblePosition,
    dropSmoke: dropSmoke,
    fireEmp: fireEmp,
    emitNoise: emitNoise,
    pointInSmoke: pointInSmoke,
    spawnParticles: spawnParticles,
    spawnSparkle: spawnSparkle,
    spawnDust: spawnDust,
    addFloater: addFloater,
    updateTools: updateTools
  };
})();
