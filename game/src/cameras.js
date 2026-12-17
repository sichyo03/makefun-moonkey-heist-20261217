"use strict";
/* MOONKEY HEIST — cameras.js
   Security cameras sweep their cones back and forth and feed the
   detection meter; an EMP pulse blinds them for a few seconds.
   Laser tripwires toggle on a rhythm and trip the alarm if crossed
   while live. Both systems are pure functions of mission time, so
   a patient thief can always find the safe beat. */
window.MK = window.MK || {};

MK.Cameras = (function () {
  var G = MK.Geom;
  var CAM_FOV = 0.72;
  var EMP_DISABLE_SECONDS = 7;

  function cameraAngleAt(cam, time) {
    return cam.baseAngle + Math.sin(time * cam.speed + cam.phase) * cam.sweep;
  }

  function isDisabled(cam, time) {
    return time < cam.disabledUntil;
  }

  function disableAllCameras(state, seconds) {
    var count = 0;
    state.mission.cameras.forEach(function (cam) {
      cam.disabledUntil = state.time + (seconds || EMP_DISABLE_SECONDS);
      cam.seesPlayer = false;
      count += 1;
    });
    return count;
  }

  function cameraVisibility(cam, state, solids) {
    if (isDisabled(cam, state.time)) return 0;
    var player = state.player;
    var d = G.dist(cam.x, cam.y, player.x, player.y);
    if (d > cam.range) return 0;
    if (player.inSmoke && d > 70) return 0;
    var toPlayer = G.angleTo(cam.x, cam.y, player.x, player.y);
    if (Math.abs(G.angleDiff(toPlayer, cam.angle)) > CAM_FOV / 2) return 0;
    if (!G.hasLineOfSight(cam.x, cam.y, player.x, player.y, solids)) return 0;
    var strength = 0.3 + (1 - d / cam.range) * 0.9;
    if (player.crouching) strength *= player.nearCrate ? 0.3 : 0.6;
    if (player.sneaking) strength *= 0.75;
    if (!player.moving) strength *= 0.8;
    if (player.inSmoke) strength *= 0.35;
    return G.clamp(strength, 0, 1.1);
  }

  function updateCameras(state, dt, solids) {
    var strongest = 0;
    state.mission.cameras.forEach(function (cam) {
      cam.angle = cameraAngleAt(cam, state.time);
      cam.visibility = cameraVisibility(cam, state, solids);
      cam.seesPlayer = cam.visibility > 0.02;
      if (cam.visibility > strongest) strongest = cam.visibility;
      if (cam.seesPlayer) {
        cam.trackTimer = (cam.trackTimer || 0) + dt;
      } else {
        cam.trackTimer = 0;
      }
    });
    return strongest;
  }

  function anyCameraSees(state) {
    return state.mission.cameras.some(function (cam) {
      return cam.seesPlayer;
    });
  }

  function disabledCount(state) {
    var count = 0;
    state.mission.cameras.forEach(function (cam) {
      if (isDisabled(cam, state.time)) count += 1;
    });
    return count;
  }

  function secondsLeftDisabled(cam, time) {
    return Math.max(0, cam.disabledUntil - time);
  }

  return {
    CAM_FOV: CAM_FOV,
    EMP_DISABLE_SECONDS: EMP_DISABLE_SECONDS,
    cameraAngleAt: cameraAngleAt,
    isDisabled: isDisabled,
    disableAllCameras: disableAllCameras,
    updateCameras: updateCameras,
    anyCameraSees: anyCameraSees,
    disabledCount: disabledCount,
    secondsLeftDisabled: secondsLeftDisabled
  };
})();

MK.Lasers = (function () {
  var G = MK.Geom;
  var TRIP_DISTANCE = 13;
  var DUTY = 0.62;

  /* A beam is live for DUTY of its period, dark for the rest.
     The last 0.35s before switching, it flickers as a warning. */
  function laserPhase(laser, time) {
    var cycle = (time + laser.offset) % laser.period;
    return cycle / laser.period;
  }

  function isLaserOn(laser, time) {
    return laserPhase(laser, time) < DUTY;
  }

  function isLaserFlickering(laser, time) {
    var phase = laserPhase(laser, time);
    var cycle = (time + laser.offset) % laser.period;
    var untilToggle = phase < DUTY
      ? laser.period * DUTY - cycle
      : laser.period - cycle;
    return untilToggle < 0.35;
  }

  function updateLasers(state, dt) {
    var tripped = null;
    state.mission.lasers.forEach(function (laser) {
      laser.on = isLaserOn(laser, state.time);
      laser.flicker = isLaserFlickering(laser, state.time);
      if (laser.trippedFlash > 0) laser.trippedFlash -= dt;
      if (!laser.on) return;
      if (state.player.crouching && state.player.nearCrate) return;
      var d = G.distanceToSegment(
        state.player.x, state.player.y,
        laser.x1, laser.y1, laser.x2, laser.y2
      );
      if (d < TRIP_DISTANCE && state.laserCooldown <= 0) {
        laser.trippedFlash = 0.8;
        tripped = laser;
      }
    });
    return tripped;
  }

  function liveCount(state) {
    var count = 0;
    state.mission.lasers.forEach(function (laser) {
      if (laser.on) count += 1;
    });
    return count;
  }

  function nextDarkBeat(laser, time) {
    var cycle = (time + laser.offset) % laser.period;
    var darkStart = laser.period * DUTY;
    if (cycle < darkStart) return darkStart - cycle;
    return 0;
  }

  return {
    TRIP_DISTANCE: TRIP_DISTANCE,
    isLaserOn: isLaserOn,
    isLaserFlickering: isLaserFlickering,
    updateLasers: updateLasers,
    liveCount: liveCount,
    nextDarkBeat: nextDarkBeat
  };
})();

/* Locked doors: opened by carrying the brass keycard into range.
   The door slides open over half a second and stays open. */
MK.Doors = (function () {
  var G = MK.Geom;
  var UNLOCK_RANGE = 62;

  function updateDoors(state, dt) {
    var events = [];
    state.mission.doors.forEach(function (door) {
      var cx = door.x + door.w / 2;
      var cy = door.y + door.h / 2;
      var d = G.dist(cx, cy, state.player.x, state.player.y);
      if (door.locked && d < UNLOCK_RANGE) {
        if (state.player.hasKeycard) {
          door.locked = false;
          events.push({ type: "unlocked", door: door });
        } else if (!door.warnedAt || state.time - door.warnedAt > 2.5) {
          door.warnedAt = state.time;
          events.push({ type: "needs-keycard", door: door });
        }
      }
      if (!door.locked && door.openAmount < 1) {
        door.openAmount = Math.min(1, door.openAmount + dt * 1.8);
      }
    });
    return events;
  }

  function lockedCount(state) {
    var count = 0;
    state.mission.doors.forEach(function (door) {
      if (door.locked) count += 1;
    });
    return count;
  }

  return {
    UNLOCK_RANGE: UNLOCK_RANGE,
    updateDoors: updateDoors,
    lockedCount: lockedCount
  };
})();
