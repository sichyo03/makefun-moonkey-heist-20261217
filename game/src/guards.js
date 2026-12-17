"use strict";
/* MOONKEY HEIST — guards.js
   Geometry helpers plus the guard brain: patrol routes with pauses,
   suspicious glances (?), investigating noises and pebbles, full
   alarm chase (!), searching the last-seen spot, then returning to
   the route. Vision cones are raycast against walls and crates so
   cover genuinely clips what a guard can see. */
window.MK = window.MK || {};

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */
MK.Geom = (function () {
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function dist(ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function angleTo(ax, ay, bx, by) {
    return Math.atan2(by - ay, bx - ax);
  }

  function angleDiff(a, b) {
    var d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function lerpAngle(a, b, t) {
    return a + angleDiff(b, a) * clamp(t, 0, 1);
  }

  function pointInRect(x, y, r, pad) {
    var p = pad || 0;
    return x >= r.x - p && x <= r.x + r.w + p &&
           y >= r.y - p && y <= r.y + r.h + p;
  }

  function circleHitsRect(x, y, radius, r) {
    var cx = clamp(x, r.x, r.x + r.w);
    var cy = clamp(y, r.y, r.y + r.h);
    var dx = x - cx;
    var dy = y - cy;
    return dx * dx + dy * dy < radius * radius;
  }

  function collides(x, y, radius, solids) {
    for (var i = 0; i < solids.length; i++) {
      if (circleHitsRect(x, y, radius, solids[i])) return true;
    }
    return false;
  }

  /* Axis-separated movement gives clean wall sliding for everyone. */
  function moveCircle(entity, dx, dy, radius, solids) {
    if (!collides(entity.x + dx, entity.y, radius, solids)) {
      entity.x += dx;
    }
    if (!collides(entity.x, entity.y + dy, radius, solids)) {
      entity.y += dy;
    }
    entity.x = clamp(entity.x, 34, MK.WORLD_W - 34);
    entity.y = clamp(entity.y, MK.HUD_H + 34, MK.WORLD_H - 34);
  }

  /* Segment vs rectangle (slab test) for line-of-sight checks. */
  function segmentHitsRect(x1, y1, x2, y2, r) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var tMin = 0;
    var tMax = 1;
    if (Math.abs(dx) < 0.0001) {
      if (x1 < r.x || x1 > r.x + r.w) return false;
    } else {
      var tx1 = (r.x - x1) / dx;
      var tx2 = (r.x + r.w - x1) / dx;
      tMin = Math.max(tMin, Math.min(tx1, tx2));
      tMax = Math.min(tMax, Math.max(tx1, tx2));
      if (tMin > tMax) return false;
    }
    if (Math.abs(dy) < 0.0001) {
      if (y1 < r.y || y1 > r.y + r.h) return false;
    } else {
      var ty1 = (r.y - y1) / dy;
      var ty2 = (r.y + r.h - y1) / dy;
      tMin = Math.max(tMin, Math.min(ty1, ty2));
      tMax = Math.min(tMax, Math.max(ty1, ty2));
      if (tMin > tMax) return false;
    }
    return tMax > 0.02 && tMin < 0.98;
  }

  function hasLineOfSight(x1, y1, x2, y2, solids) {
    for (var i = 0; i < solids.length; i++) {
      if (segmentHitsRect(x1, y1, x2, y2, solids[i])) return false;
    }
    return true;
  }

  /* Distance along a ray until it hits any solid rectangle. */
  function raycast(x, y, angle, maxDist, solids) {
    var dx = Math.cos(angle);
    var dy = Math.sin(angle);
    var best = maxDist;
    for (var i = 0; i < solids.length; i++) {
      var r = solids[i];
      var tMin = 0;
      var tMax = best;
      var ok = true;
      if (Math.abs(dx) < 0.0001) {
        if (x < r.x || x > r.x + r.w) ok = false;
      } else {
        var tx1 = (r.x - x) / dx;
        var tx2 = (r.x + r.w - x) / dx;
        tMin = Math.max(tMin, Math.min(tx1, tx2));
        tMax = Math.min(tMax, Math.max(tx1, tx2));
        if (tMin > tMax) ok = false;
      }
      if (ok) {
        if (Math.abs(dy) < 0.0001) {
          if (y < r.y || y > r.y + r.h) ok = false;
        } else {
          var ty1 = (r.y - y) / dy;
          var ty2 = (r.y + r.h - y) / dy;
          tMin = Math.max(tMin, Math.min(ty1, ty2));
          tMax = Math.min(tMax, Math.max(ty1, ty2));
          if (tMin > tMax) ok = false;
        }
      }
      if (ok && tMin > 0.5 && tMin < best) best = tMin;
    }
    return best;
  }

  /* Polygon of a vision cone, clipped by walls and crates. */
  function visionPolygon(x, y, angle, fov, range, solids) {
    var points = [{ x: x, y: y }];
    var rays = 26;
    for (var i = 0; i <= rays; i++) {
      var a = angle - fov / 2 + (fov * i) / rays;
      var d = raycast(x, y, a, range, solids);
      points.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d });
    }
    return points;
  }

  function distanceToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    var t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = clamp(t, 0, 1);
    return dist(px, py, x1 + dx * t, y1 + dy * t);
  }

  return {
    clamp: clamp,
    dist: dist,
    angleTo: angleTo,
    angleDiff: angleDiff,
    lerpAngle: lerpAngle,
    pointInRect: pointInRect,
    circleHitsRect: circleHitsRect,
    collides: collides,
    moveCircle: moveCircle,
    segmentHitsRect: segmentHitsRect,
    hasLineOfSight: hasLineOfSight,
    raycast: raycast,
    visionPolygon: visionPolygon,
    distanceToSegment: distanceToSegment
  };
})();

/* ------------------------------------------------------------------ */
/* Guards                                                              */
/* ------------------------------------------------------------------ */
MK.Guards = (function () {
  var G = MK.Geom;

  var VIEW_RANGE = 245;
  var VIEW_FOV = 1.18;
  var CHASE_SPEED = 152;
  var INVESTIGATE_SPEED = 96;
  var SEARCH_SPEED = 84;
  var TOUCH_RADIUS = 30;

  function createGuard(spec, index) {
    var first = spec.points[0];
    var second = spec.points[1 % spec.points.length];
    return {
      index: index,
      x: first[0],
      y: first[1],
      angle: G.angleTo(first[0], first[1], second[0], second[1]),
      patrol: spec.points,
      patrolSpeed: spec.speed,
      pauseTime: spec.pause,
      waypoint: 1 % spec.points.length,
      pauseTimer: 0,
      state: "patrol",
      suspicion: 0,
      seesPlayer: false,
      visibility: 0,
      lastSeenX: 0,
      lastSeenY: 0,
      loseTimer: 0,
      investigateX: 0,
      investigateY: 0,
      lookTimer: 0,
      lookBaseAngle: 0,
      searchTimer: 0,
      searchSeed: index * 2.39,
      walkPhase: index * 1.7,
      moving: false,
      stuckTimer: 0,
      lastX: first[0],
      lastY: first[1],
      icon: "",
      iconTimer: 0,
      stepTimer: Math.random() * 0.4,
      radius: 15
    };
  }

  function createGuards(mission) {
    return mission.guards.map(function (spec, i) {
      return createGuard(spec, i);
    });
  }

  /* How strongly this guard currently sees the player, 0..1.
     Crouching, sneaking, stillness and smoke all shrink the value;
     point-blank range overrides almost everything. */
  function computeVisibility(guard, state, solids) {
    var player = state.player;
    var d = G.dist(guard.x, guard.y, player.x, player.y);
    if (d > VIEW_RANGE) return 0;
    if (player.inSmoke && d > 64) return 0;
    var toPlayer = G.angleTo(guard.x, guard.y, player.x, player.y);
    var facing = Math.abs(G.angleDiff(toPlayer, guard.angle));
    var peripheral = d < 52;
    if (facing > VIEW_FOV / 2 && !peripheral) return 0;
    if (!G.hasLineOfSight(guard.x, guard.y, player.x, player.y, solids)) {
      return 0;
    }
    var strength = 1 - d / VIEW_RANGE;
    strength = 0.25 + strength * 0.95;
    if (facing > VIEW_FOV / 3) strength *= 0.55;
    if (player.crouching) strength *= player.nearCrate ? 0.28 : 0.55;
    if (player.sneaking) strength *= 0.7;
    if (!player.moving) strength *= 0.75;
    if (player.running) strength *= 1.25;
    if (player.inSmoke) strength *= 0.3;
    if (d < 56) strength = Math.max(strength, 0.95);
    return G.clamp(strength, 0, 1.2);
  }

  function setIcon(guard, icon, seconds) {
    guard.icon = icon;
    guard.iconTimer = seconds;
  }

  function startInvestigate(guard, x, y, fromNoise) {
    if (guard.state === "chase") return;
    guard.state = "investigate";
    guard.investigateX = x;
    guard.investigateY = y;
    guard.lookTimer = 0;
    setIcon(guard, "?", 1.6);
    if (fromNoise) MK.Audio.suspicious();
  }

  function startChase(guard, state) {
    var wasChasing = guard.state === "chase";
    guard.state = "chase";
    guard.suspicion = 1;
    guard.lastSeenX = state.player.x;
    guard.lastSeenY = state.player.y;
    guard.loseTimer = 0;
    setIcon(guard, "!", 1.8);
    if (!wasChasing && state.onGuardSpotted) state.onGuardSpotted(guard);
  }

  function startSearch(guard) {
    guard.state = "search";
    guard.searchTimer = 4.5;
    guard.suspicion = Math.max(guard.suspicion, 0.55);
    setIcon(guard, "?", 2.2);
  }

  function returnToPatrol(guard) {
    guard.state = "return";
    guard.suspicion = Math.min(guard.suspicion, 0.3);
    var best = 0;
    var bestDist = Infinity;
    guard.patrol.forEach(function (point, i) {
      var d = G.dist(guard.x, guard.y, point[0], point[1]);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    guard.waypoint = best;
  }

  /* Move toward a point; returns true on arrival. Handles the
     simple stuck case by giving up after a while. */
  function moveToward(guard, tx, ty, speed, dt, solids) {
    var d = G.dist(guard.x, guard.y, tx, ty);
    if (d < 10) {
      guard.moving = false;
      return true;
    }
    var targetAngle = G.angleTo(guard.x, guard.y, tx, ty);
    guard.angle = G.lerpAngle(guard.angle, targetAngle, dt * 7);
    var step = Math.min(d, speed * dt);
    var beforeX = guard.x;
    var beforeY = guard.y;
    G.moveCircle(
      guard,
      Math.cos(targetAngle) * step,
      Math.sin(targetAngle) * step,
      guard.radius,
      solids
    );
    var moved = G.dist(beforeX, beforeY, guard.x, guard.y);
    guard.moving = moved > 0.05;
    if (guard.moving) {
      guard.walkPhase += dt * speed * 0.075;
      guard.stuckTimer = 0;
    } else {
      guard.stuckTimer += dt;
      /* Nudge sideways around the obstacle that is blocking us. */
      var side = guard.index % 2 === 0 ? 1 : -1;
      G.moveCircle(
        guard,
        Math.cos(targetAngle + side * Math.PI / 2) * speed * dt * 0.8,
        Math.sin(targetAngle + side * Math.PI / 2) * speed * dt * 0.8,
        guard.radius,
        solids
      );
    }
    return d < 14;
  }

  function lookAround(guard, dt, sweep) {
    guard.moving = false;
    guard.lookTimer += dt;
    guard.angle = guard.lookBaseAngle +
      Math.sin(guard.lookTimer * 1.9) * (sweep || 0.85);
  }

  function updatePatrol(guard, dt, solids) {
    if (guard.pauseTimer > 0) {
      guard.pauseTimer -= dt;
      guard.moving = false;
      guard.angle = guard.lookBaseAngle +
        Math.sin((guard.pauseTime - guard.pauseTimer) * 1.4) * 0.55;
      return;
    }
    var point = guard.patrol[guard.waypoint];
    if (moveToward(guard, point[0], point[1], guard.patrolSpeed, dt, solids)) {
      guard.waypoint = (guard.waypoint + 1) % guard.patrol.length;
      guard.pauseTimer = guard.pauseTime;
      guard.lookBaseAngle = guard.angle;
    }
  }

  function updateSuspicious(guard, dt, state) {
    guard.moving = false;
    var toPlayer = G.angleTo(guard.x, guard.y, state.player.x, state.player.y);
    guard.angle = G.lerpAngle(guard.angle, toPlayer, dt * 5);
    if (guard.suspicion <= 0.05) {
      returnToPatrol(guard);
    }
  }

  function updateInvestigate(guard, dt, solids) {
    var arrived = moveToward(
      guard, guard.investigateX, guard.investigateY,
      INVESTIGATE_SPEED, dt, solids
    );
    if (arrived || guard.stuckTimer > 2.2) {
      if (guard.lookTimer === 0) guard.lookBaseAngle = guard.angle;
      lookAround(guard, dt, 0.95);
      if (guard.lookTimer > 2.4) {
        guard.lookTimer = 0;
        returnToPatrol(guard);
      }
    }
  }

  function updateChase(guard, dt, state, solids) {
    if (guard.seesPlayer) {
      guard.lastSeenX = state.player.x;
      guard.lastSeenY = state.player.y;
      guard.loseTimer = 0;
    } else {
      guard.loseTimer += dt;
    }
    var arrived = moveToward(
      guard, guard.lastSeenX, guard.lastSeenY, CHASE_SPEED, dt, solids
    );
    if (!guard.seesPlayer && (arrived || guard.loseTimer > 3.2)) {
      startSearch(guard);
    }
  }

  function updateSearch(guard, dt, solids) {
    guard.searchTimer -= dt;
    var t = 4.5 - guard.searchTimer;
    var wanderX = guard.lastSeenX + Math.cos(guard.searchSeed + t * 0.9) * 78;
    var wanderY = guard.lastSeenY + Math.sin(guard.searchSeed * 1.7 + t * 1.15) * 58;
    moveToward(guard, wanderX, wanderY, SEARCH_SPEED, dt, solids);
    if (guard.searchTimer <= 0) {
      returnToPatrol(guard);
    }
  }

  function updateReturn(guard, dt, solids) {
    var point = guard.patrol[guard.waypoint];
    if (moveToward(guard, point[0], point[1], INVESTIGATE_SPEED, dt, solids) ||
        guard.stuckTimer > 2.6) {
      guard.state = "patrol";
      guard.pauseTimer = 0.4;
      guard.lookBaseAngle = guard.angle;
      guard.stuckTimer = 0;
    }
  }

  function updateGuard(guard, dt, state, solids) {
    guard.visibility = computeVisibility(guard, state, solids);
    guard.seesPlayer = guard.visibility > 0.02;

    if (guard.iconTimer > 0) {
      guard.iconTimer -= dt;
      if (guard.iconTimer <= 0) guard.icon = "";
    }

    if (guard.seesPlayer) {
      var fillRate = 0.55 + guard.visibility * 1.5;
      guard.suspicion = Math.min(1, guard.suspicion + fillRate * dt);
      if (guard.suspicion >= 1 && guard.state !== "chase") {
        startChase(guard, state);
      } else if (guard.suspicion > 0.32 &&
                 (guard.state === "patrol" || guard.state === "return")) {
        guard.state = "suspicious";
        setIcon(guard, "?", 1.4);
        MK.Audio.suspicious();
      }
    } else {
      var drain = guard.state === "chase" ? 0.05 : 0.22;
      guard.suspicion = Math.max(0, guard.suspicion - drain * dt);
    }

    switch (guard.state) {
      case "patrol":
        updatePatrol(guard, dt, solids);
        break;
      case "suspicious":
        updateSuspicious(guard, dt, state);
        break;
      case "investigate":
        updateInvestigate(guard, dt, solids);
        break;
      case "chase":
        updateChase(guard, dt, state, solids);
        break;
      case "search":
        updateSearch(guard, dt, solids);
        break;
      case "return":
        updateReturn(guard, dt, solids);
        break;
      default:
        guard.state = "patrol";
        break;
    }

    if (guard.moving) {
      guard.stepTimer -= dt;
      if (guard.stepTimer <= 0) {
        guard.stepTimer = 0.42;
        var d = G.dist(guard.x, guard.y, state.player.x, state.player.y);
        if (d < 260) MK.Audio.guardStep();
      }
    }
  }

  function updateGuards(state, dt, solids) {
    state.guards.forEach(function (guard) {
      updateGuard(guard, dt, state, solids);
    });
  }

  /* Pebble landings and running footsteps pull nearby guards. */
  function distract(state, x, y, radius, fromNoise) {
    var pulled = 0;
    state.guards.forEach(function (guard) {
      if (guard.state === "chase") return;
      var d = G.dist(guard.x, guard.y, x, y);
      if (d <= radius) {
        startInvestigate(guard, x, y, fromNoise);
        guard.suspicion = Math.max(guard.suspicion, 0.35);
        pulled += 1;
      }
    });
    return pulled;
  }

  function hearNoise(state, x, y, radius) {
    return distract(state, x, y, radius, true);
  }

  /* Alarm: every guard converges on the last known position. */
  function raiseAlarm(state, x, y) {
    state.guards.forEach(function (guard) {
      guard.lastSeenX = x;
      guard.lastSeenY = y;
      if (guard.state !== "chase") {
        guard.state = "search";
        guard.searchTimer = 6;
        guard.suspicion = Math.max(guard.suspicion, 0.7);
        setIcon(guard, "!", 2);
      }
    });
  }

  function anyChasing(state) {
    return state.guards.some(function (g) { return g.state === "chase"; });
  }

  function maxSuspicion(state) {
    var max = 0;
    state.guards.forEach(function (g) {
      if (g.suspicion > max) max = g.suspicion;
    });
    return max;
  }

  function touchingPlayer(state) {
    for (var i = 0; i < state.guards.length; i++) {
      var g = state.guards[i];
      var d = G.dist(g.x, g.y, state.player.x, state.player.y);
      if (d < TOUCH_RADIUS && (g.state === "chase" || g.seesPlayer)) {
        return g;
      }
    }
    return null;
  }

  function resetGuards(state) {
    state.guards = createGuards(state.mission);
  }

  return {
    VIEW_RANGE: VIEW_RANGE,
    VIEW_FOV: VIEW_FOV,
    createGuards: createGuards,
    updateGuards: updateGuards,
    distract: distract,
    hearNoise: hearNoise,
    raiseAlarm: raiseAlarm,
    anyChasing: anyChasing,
    maxSuspicion: maxSuspicion,
    touchingPlayer: touchingPlayer,
    resetGuards: resetGuards,
    startChase: startChase,
    startInvestigate: startInvestigate
  };
})();
