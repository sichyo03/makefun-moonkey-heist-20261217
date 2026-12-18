/* Moonlight & shadow: skylight beams pour into every gallery.
   Standing in a moonbeam makes the thief glow — guards and cameras
   fill detection 1.8x faster. Crouching in shadow (outside every
   beam, near cover) cuts detection fill to 0.45x. The HUD badge
   reads MOONLIT / SHADOW so the player always knows which rule is
   active. Patrol routes are drawn as dotted loops and a pulsing
   marker shows each guard's last-seen point, so route timing is a
   readable decision instead of a guess. */
window.MK = window.MK || {};

MK.Moonlight = (function () {
  "use strict";

  /* Deterministic beam layout per gallery index: three slanted
     skylight shafts, shifted by gallery so each room reads new. */
  function beamsForGallery(index) {
    var shift = (index % 3) * 90 - 90;
    return [
      { x: 300 + shift, y: 96, w: 150, h: 560, slant: 70 },
      { x: 640 - shift, y: 96, w: 170, h: 600, slant: -60 },
      { x: 980 + shift, y: 96, w: 140, h: 540, slant: 55 }
    ];
  }

  function pointInBeam(beam, x, y) {
    if (y < beam.y || y > beam.y + beam.h) return false;
    var t = (y - beam.y) / beam.h;
    var left = beam.x + beam.slant * t;
    return x >= left && x <= left + beam.w;
  }

  function lightAt(state, x, y) {
    var beams = beamsForGallery(state.missionIndex || 0);
    for (var i = 0; i < beams.length; i++) {
      if (pointInBeam(beams[i], x, y)) return "moonlit";
    }
    return "shadow";
  }

  /* Detection multiplier the game loop applies every frame. */
  function detectionMultiplier(state) {
    var lit = lightAt(state, state.player.x, state.player.y);
    state.lightState = lit;
    if (lit === "moonlit") return state.player.crouching ? 1.35 : 1.8;
    return state.player.crouching ? 0.45 : 0.8;
  }

  function drawBeams(ctx, state) {
    var beams = beamsForGallery(state.missionIndex || 0);
    ctx.save();
    beams.forEach(function (beam) {
      var grad = ctx.createLinearGradient(beam.x, beam.y, beam.x, beam.y + beam.h);
      grad.addColorStop(0, "rgba(190,215,255,0.16)");
      grad.addColorStop(1, "rgba(190,215,255,0.05)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(beam.x, beam.y);
      ctx.lineTo(beam.x + beam.w, beam.y);
      ctx.lineTo(beam.x + beam.w + beam.slant, beam.y + beam.h);
      ctx.lineTo(beam.x + beam.slant, beam.y + beam.h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(210,230,255,0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
    /* Dust motes drifting in the shafts. */
    ctx.fillStyle = "rgba(230,242,255,0.75)";
    for (var i = 0; i < 42; i++) {
      var beam = beams[i % beams.length];
      var yy = beam.y + ((i * 137 + state.time * 14) % beam.h);
      var t = (yy - beam.y) / beam.h;
      var xx = beam.x + beam.slant * t + ((i * 53) % beam.w);
      ctx.beginPath();
      ctx.arc(xx, yy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* Dotted patrol loops + last-seen markers: route timing made visible. */
  function drawPatrolRoutes(ctx, state) {
    ctx.save();
    state.guards.forEach(function (guard) {
      var pts = guard.patrol || guard.waypoints || [];
      if (pts.length > 1) {
        ctx.strokeStyle = "rgba(255,214,140,0.45)";
        ctx.lineWidth = 2;
        ctx.setLineDash([2, 9]);
        ctx.beginPath();
        pts.forEach(function (p, i) {
          if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        });
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
        pts.forEach(function (p) {
          ctx.fillStyle = "rgba(255,214,140,0.8)";
          ctx.beginPath();
          ctx.arc(p[0], p[1], 3, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      if (guard.lastSeenX !== undefined && guard.suspicion > 0.15) {
        var pulse = 8 + Math.sin(state.time * 6) * 3;
        ctx.strokeStyle = "rgba(255,110,90,0.9)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(guard.lastSeenX, guard.lastSeenY, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,110,90,0.95)";
        ctx.font = "bold 13px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("last seen", guard.lastSeenX, guard.lastSeenY - pulse - 5);
      }
    });
    ctx.restore();
  }

  /* HUD badge: MOONLIT (danger) or SHADOW (safe), top centre. */
  function drawLightBadge(ctx, state) {
    var lit = state.lightState || lightAt(state, state.player.x, state.player.y);
    var label = lit === "moonlit" ? "☀ MOONLIT — detection fast" : "☾ SHADOW — detection slow";
    ctx.save();
    ctx.font = "bold 17px Georgia, serif";
    var w = ctx.measureText(label).width + 34;
    var x = 640 - w / 2;
    ctx.fillStyle = lit === "moonlit" ? "rgba(90,40,20,0.88)" : "rgba(16,34,52,0.88)";
    ctx.strokeStyle = lit === "moonlit" ? "#ffb37a" : "#8fd0ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(64, 92, w, 30, 15);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lit === "moonlit" ? "#ffd9ae" : "#cfeaff";
    ctx.textAlign = "center";
    ctx.fillText(label, 64 + w / 2, 113);
    ctx.restore();
  }

  function drawOverlay(ctx, state) {
    drawBeams(ctx, state);
    drawPatrolRoutes(ctx, state);
    drawLightBadge(ctx, state);
  }

  return {
    beamsForGallery: beamsForGallery,
    lightAt: lightAt,
    detectionMultiplier: detectionMultiplier,
    drawOverlay: drawOverlay
  };
})();
