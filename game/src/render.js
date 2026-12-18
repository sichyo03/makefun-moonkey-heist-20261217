"use strict";
/* MOONKEY HEIST — render.js
   All drawing: marble floors, red carpets, gilt paintings, statues,
   display cases, plants and spotlights; guards and cameras with
   wall-clipped vision cones; animated top-down characters with
   bodies, hats and flashlights; smoke, particles, noise rings,
   vignette; HUD with objective, tools, loot, timer and the big
   detection meter; title, help, pause and results screens. */
window.MK = window.MK || {};

MK.Render = (function () {
  var G = MK.Geom;
  var W = MK.WORLD_W;
  var H = MK.WORLD_H;

  var COLORS = {
    gold: "#ffd94a",
    goldDark: "#b8860b",
    cream: "#f4e9c8",
    ink: "#141126",
    panel: "rgba(16,14,36,0.92)",
    green: "#2eff8a",
    red: "#ff4455",
    cyan: "#7ae7ff"
  };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || "bold") + " " + size + "px Georgia, serif";
    ctx.textAlign = align || "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color || COLORS.cream;
    ctx.fillText(str, x, y);
  }

  function shadowText(ctx, str, x, y, size, color, align) {
    ctx.font = "bold " + size + "px Georgia, serif";
    ctx.textAlign = align || "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillText(str, x + 3, y + 3);
    ctx.fillStyle = color || COLORS.cream;
    ctx.fillText(str, x, y);
  }

  /* ---------------- Gallery floor & decor ---------------- */
  function drawFloor(ctx, mission, time) {
    ctx.fillStyle = mission.floorTint;
    ctx.fillRect(0, MK.HUD_H, W, H - MK.HUD_H);
    var tile = 64;
    for (var y = MK.HUD_H; y < H; y += tile) {
      for (var x = 0; x < W; x += tile) {
        var checker = ((x / tile) + Math.floor((y - MK.HUD_H) / tile)) % 2 === 0;
        ctx.fillStyle = checker ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.10)";
        ctx.fillRect(x, y, tile, tile);
        ctx.strokeStyle = "rgba(0,0,0,0.28)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);
      }
    }
    /* Marble veins: deterministic pseudo-random strokes per tile. */
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1.4;
    for (var i = 0; i < 90; i++) {
      var vx = (i * 173) % W;
      var vy = MK.HUD_H + ((i * 269) % (H - MK.HUD_H));
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.quadraticCurveTo(vx + 22, vy + 9, vx + 48, vy + 4);
      ctx.stroke();
    }
    mission.carpets.forEach(function (carpetRect) {
      drawCarpet(ctx, carpetRect, mission.carpetTint);
    });
    drawSpotlightPools(ctx, mission, time);
  }

  function drawCarpet(ctx, r, tint) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(r.x + 5, r.y + 6, r.w, r.h);
    ctx.fillStyle = tint;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = COLORS.goldDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(r.x + 7, r.y + 7, r.w - 14, r.h - 14);
    ctx.strokeStyle = "rgba(255,217,74,0.35)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(r.x + 16, r.y + 16, r.w - 32, r.h - 32);
    ctx.fillStyle = "rgba(255,217,74,0.20)";
    var step = 56;
    for (var x = r.x + 34; x < r.x + r.w - 20; x += step) {
      for (var y = r.y + 34; y < r.y + r.h - 20; y += step) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-6, -6, 12, 12);
        ctx.restore();
      }
    }
  }

  function drawSpotlightPools(ctx, mission, time) {
    var spots = [
      { x: mission.moonkey.x, y: mission.moonkey.y, r: 150 },
      { x: W / 2, y: 430, r: 210 },
      { x: 220, y: 200, r: 130 },
      { x: 1060, y: 620, r: 140 }
    ];
    spots.forEach(function (spot, i) {
      var flicker = 0.9 + Math.sin(time * 2.1 + i * 1.7) * 0.05;
      var grad = ctx.createRadialGradient(spot.x, spot.y, 8, spot.x, spot.y, spot.r);
      grad.addColorStop(0, "rgba(255,236,170," + (0.20 * flicker) + ")");
      grad.addColorStop(1, "rgba(255,236,170,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, spot.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawPainting(ctx, p) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(p.x + 3, p.y + 4, p.w, p.h);
    var grad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
    grad.addColorStop(0, "#8a6a1f");
    grad.addColorStop(0.5, "#e8c85a");
    grad.addColorStop(1, "#8a6a1f");
    ctx.fillStyle = grad;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    var hues = [210, 350, 150, 40, 275, 190];
    var hue = hues[p.seed % hues.length];
    ctx.fillStyle = "hsl(" + hue + ",45%,32%)";
    var inset = Math.min(5, p.w / 4, p.h / 4);
    ctx.fillRect(p.x + inset, p.y + inset, p.w - inset * 2, p.h - inset * 2);
    ctx.fillStyle = "hsla(" + ((hue + 60) % 360) + ",70%,65%,0.8)";
    if (p.w > p.h) {
      ctx.beginPath();
      ctx.arc(p.x + p.w * 0.3, p.y + p.h / 2, p.h * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x + p.w * 0.68, p.y + p.h / 2, p.h * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2, p.y + p.h * 0.32, p.w * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2, p.y + p.h * 0.68, p.w * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWall(ctx, r) {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(r.x + 4, r.y + 6, r.w, r.h);
    var grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    grad.addColorStop(0, "#4a4368");
    grad.addColorStop(0.18, "#373154");
    grad.addColorStop(1, "#241f3d");
    ctx.fillStyle = grad;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#6a5f96";
    if (r.w >= r.h) {
      ctx.fillRect(r.x, r.y, r.w, 4);
    } else {
      ctx.fillRect(r.x, r.y, 4, r.h);
    }
    ctx.strokeStyle = "rgba(255,217,74,0.28)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    /* Stone block seams. */
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1;
    var step = 44;
    if (r.w > r.h) {
      for (var x = r.x + step; x < r.x + r.w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, r.y + 3);
        ctx.lineTo(x, r.y + r.h - 3);
        ctx.stroke();
      }
    } else {
      for (var y = r.y + step; y < r.y + r.h; y += step) {
        ctx.beginPath();
        ctx.moveTo(r.x + 3, y);
        ctx.lineTo(r.x + r.w - 3, y);
        ctx.stroke();
      }
    }
  }

  function drawCrate(ctx, r) {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(r.x + 5, r.y + 7, r.w, r.h);
    var grad = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
    grad.addColorStop(0, "#9a6b35");
    grad.addColorStop(1, "#6e4a22");
    ctx.fillStyle = grad;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = "#4a2f14";
    ctx.lineWidth = 3;
    ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    ctx.beginPath();
    ctx.moveTo(r.x + 3, r.y + 3);
    ctx.lineTo(r.x + r.w - 3, r.y + r.h - 3);
    ctx.moveTo(r.x + r.w - 3, r.y + 3);
    ctx.lineTo(r.x + 3, r.y + r.h - 3);
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,230,180,0.20)";
    ctx.fillRect(r.x + 3, r.y + 3, r.w - 6, 6);
  }

  function drawCase(ctx, r, time) {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(r.x + 5, r.y + 7, r.w, r.h);
    ctx.fillStyle = "#3a2c18";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#57431f";
    ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
    var grad = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
    grad.addColorStop(0, "rgba(170,230,255,0.34)");
    grad.addColorStop(0.5, "rgba(170,230,255,0.10)");
    grad.addColorStop(1, "rgba(170,230,255,0.28)");
    ctx.fillStyle = grad;
    ctx.fillRect(r.x + 7, r.y + 7, r.w - 14, r.h - 14);
    ctx.strokeStyle = COLORS.goldDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    /* Little treasures inside the glass. */
    var count = Math.max(2, Math.floor(r.w / 52));
    for (var i = 0; i < count; i++) {
      var gx = r.x + (r.w * (i + 0.5)) / count;
      var gy = r.y + r.h / 2 + Math.sin(time * 2 + i * 2.1) * 1.5;
      drawGemShape(ctx, gx, gy, 9, (i * 70 + r.x) % 360);
    }
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x + 14, r.y + r.h - 10);
    ctx.lineTo(r.x + r.w * 0.45, r.y + 10);
    ctx.stroke();
  }

  function drawStatue(ctx, r) {
    var cx = r.x + r.w / 2;
    var cy = r.y + r.h / 2;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.ellipse(cx + 5, cy + 9, 25, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#55506e";
    ctx.fillRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
    ctx.strokeStyle = "#8d86ad";
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
    var grad = ctx.createRadialGradient(cx - 6, cy - 8, 3, cx, cy, 22);
    grad.addColorStop(0, "#e8e4f2");
    grad.addColorStop(1, "#8d86ad");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#cfc9e0";
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(70,64,100,0.7)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy + 10);
    ctx.quadraticCurveTo(cx, cy - 2, cx + 13, cy + 10);
    ctx.stroke();
  }

  function drawPlant(ctx, plantDef, time) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(plantDef.x + 4, plantDef.y + 8, 20, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a4a26";
    ctx.beginPath();
    ctx.arc(plantDef.x, plantDef.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#4a2c14";
    ctx.lineWidth = 2;
    ctx.stroke();
    for (var i = 0; i < 9; i++) {
      var a = (i / 9) * Math.PI * 2 + Math.sin(time * 0.8 + i) * 0.05;
      var len = 19 + (i % 3) * 5;
      ctx.strokeStyle = i % 2 ? "#2e7d46" : "#3fa35c";
      ctx.lineWidth = 4.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(plantDef.x, plantDef.y);
      ctx.quadraticCurveTo(
        plantDef.x + Math.cos(a) * len * 0.6,
        plantDef.y + Math.sin(a) * len * 0.6 - 3,
        plantDef.x + Math.cos(a) * len,
        plantDef.y + Math.sin(a) * len
      );
      ctx.stroke();
    }
  }

  /* ---------------- Pickups & exit ---------------- */
  function drawGemShape(ctx, x, y, size, hue) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.78, -size * 0.25);
    ctx.lineTo(size * 0.45, size);
    ctx.lineTo(-size * 0.45, size);
    ctx.lineTo(-size * 0.78, -size * 0.25);
    ctx.closePath();
    ctx.fillStyle = "hsl(" + hue + ",85%,58%)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-size * 0.78, -size * 0.25);
    ctx.lineTo(size * 0.78, -size * 0.25);
    ctx.moveTo(0, -size);
    ctx.lineTo(0, size);
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.stroke();
    ctx.restore();
  }

  function drawLoot(ctx, mission, time) {
    mission.loot.forEach(function (g) {
      if (g.taken) return;
      var bob = Math.sin(time * 3 + g.x * 0.05) * 3;
      var glow = ctx.createRadialGradient(g.x, g.y + bob, 2, g.x, g.y + bob, 30);
      glow.addColorStop(0, "hsla(" + g.hue + ",90%,65%,0.5)");
      glow.addColorStop(1, "hsla(" + g.hue + ",90%,65%,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(g.x, g.y + bob, 30, 0, Math.PI * 2);
      ctx.fill();
      drawGemShape(ctx, g.x, g.y + bob, 12, g.hue);
      text(ctx, String(g.value), g.x, g.y + 24, 11, "rgba(244,233,200,0.85)", "center");
    });
  }

  function drawKeycard(ctx, mission, state, time) {
    if (!mission.keycard || state.player.hasKeycard) return;
    var k = mission.keycard;
    var bob = Math.sin(time * 3.4) * 3;
    var glow = ctx.createRadialGradient(k.x, k.y + bob, 2, k.x, k.y + bob, 36);
    glow.addColorStop(0, "rgba(255,217,74,0.55)");
    glow.addColorStop(1, "rgba(255,217,74,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(k.x, k.y + bob, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(k.x, k.y + bob);
    ctx.rotate(-0.28);
    roundRect(ctx, -19, -12, 38, 24, 4);
    ctx.fillStyle = "#e8b93a";
    ctx.fill();
    ctx.strokeStyle = "#8a6410";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#5a4208";
    ctx.fillRect(-19, -5, 38, 6);
    ctx.beginPath();
    ctx.arc(11, 5, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#fff3c4";
    ctx.fill();
    ctx.restore();
    shadowText(ctx, "KEYCARD", k.x, k.y + 28, 12, COLORS.gold, "center");
  }

  function drawMoonkeyShape(ctx, x, y, scale, angle, glowStrength) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || 0);
    ctx.scale(scale, scale);
    if (glowStrength) {
      var glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 52);
      glow.addColorStop(0, "rgba(255,217,74," + glowStrength + ")");
      glow.addColorStop(1, "rgba(255,217,74,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    /* Round key bow with a crescent moon inside it. */
    ctx.beginPath();
    ctx.arc(-17, 0, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(-19, 0, 9.5, Math.PI * 0.42, Math.PI * 1.58);
    ctx.quadraticCurveTo(-11, 0, -19, 9.5 * Math.sin(Math.PI * 0.42) * -1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(34, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(24, 13);
    ctx.moveTo(34, 0);
    ctx.lineTo(34, 17);
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath();
    ctx.arc(2, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMoonkey(ctx, mission, state, time) {
    if (state.player.hasMoonkey) return;
    var m = mission.moonkey;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.ellipse(m.x + 4, m.y + 24, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4a4368";
    roundRect(ctx, m.x - 30, m.y + 8, 60, 18, 4);
    ctx.fill();
    ctx.strokeStyle = COLORS.goldDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    var bob = Math.sin(time * 2.4) * 4;
    drawMoonkeyShape(ctx, m.x, m.y - 8 + bob, 1.05, Math.sin(time * 0.9) * 0.16, 0.55);
    shadowText(ctx, "★ MOONKEY ★", m.x, m.y - 48 + bob, 15, COLORS.gold, "center");
  }

  function drawExit(ctx, mission, state, time) {
    var e = mission.exit;
    var ready = state.player.hasMoonkey;
    var pulse = 0.5 + Math.sin(time * 4) * 0.5;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(e.x + 4, e.y + 6, e.w, e.h);
    var grad = ctx.createLinearGradient(e.x, e.y, e.x, e.y + e.h);
    if (ready) {
      grad.addColorStop(0, "#1d9e57");
      grad.addColorStop(1, "#0c5c30");
    } else {
      grad.addColorStop(0, "#2c5c40");
      grad.addColorStop(1, "#173626");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.strokeStyle = ready ? COLORS.green : "#57a878";
    ctx.lineWidth = ready ? 3.5 : 2.5;
    ctx.strokeRect(e.x + 2, e.y + 2, e.w - 4, e.h - 4);
    if (ready) {
      ctx.strokeStyle = "rgba(46,255,138," + (0.35 + pulse * 0.5) + ")";
      ctx.lineWidth = 3;
      ctx.strokeRect(e.x - 5 - pulse * 4, e.y - 5 - pulse * 4,
        e.w + 10 + pulse * 8, e.h + 10 + pulse * 8);
    }
    shadowText(ctx, "EXIT →", e.x + e.w / 2, e.y + e.h / 2 - 8, 17,
      ready ? "#d8ffe9" : "#bfe8cf", "center");
    text(ctx, ready ? "ESCAPE!" : "get Moonkey", e.x + e.w / 2,
      e.y + e.h / 2 + 15, 10.5, ready ? "#d8ffe9" : "rgba(216,255,233,0.75)", "center");
  }

  function drawDoor(ctx, door, state, time) {
    var slide = door.openAmount;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(door.x + 3, door.y + 5, door.w, door.h);
    var vertical = door.h >= door.w;
    var drawW = vertical ? door.w : door.w * (1 - slide * 0.92);
    var drawH = vertical ? door.h * (1 - slide * 0.92) : door.h;
    var grad = ctx.createLinearGradient(door.x, door.y, door.x + door.w, door.y + door.h);
    grad.addColorStop(0, door.locked ? "#7a4a16" : "#5c7a3a");
    grad.addColorStop(1, door.locked ? "#4a2c0c" : "#3a5224");
    ctx.fillStyle = grad;
    ctx.fillRect(door.x, door.y, Math.max(4, drawW), Math.max(4, drawH));
    ctx.strokeStyle = door.locked ? COLORS.gold : COLORS.green;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(door.x + 1, door.y + 1,
      Math.max(3, drawW - 2), Math.max(3, drawH - 2));
    var cx = door.x + door.w / 2;
    var cy = door.y + door.h / 2;
    if (door.locked) {
      var blink = Math.sin(time * 5) > 0;
      ctx.fillStyle = blink ? COLORS.red : "#8a1f2a";
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 5, 0, Math.PI * 2);
      ctx.fill();
      shadowText(ctx, "🔒", cx, cy + 10, 17, COLORS.gold, "center");
      if (!state.player.hasKeycard) {
        text(ctx, "KEYCARD", cx, cy + 30, 10, "rgba(255,217,74,0.9)", "center");
      }
    } else {
      shadowText(ctx, "OPEN", cx, cy, 11, "#d8ffe9", "center");
    }
  }

  function drawLasers(ctx, mission, time) {
    mission.lasers.forEach(function (laser) {
      /* Emitter posts. */
      [ [laser.x1, laser.y1], [laser.x2, laser.y2] ].forEach(function (pt) {
        ctx.fillStyle = "#2a2a3a";
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#8d86ad";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = laser.on ? COLORS.red : "#5c2430";
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 3.6, 0, Math.PI * 2);
        ctx.fill();
      });
      if (laser.on) {
        var flickerAlpha = laser.flicker && Math.sin(time * 42) > 0 ? 0.35 : 1;
        ctx.save();
        ctx.globalAlpha = flickerAlpha;
        ctx.strokeStyle = "rgba(255,68,85,0.30)";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(laser.x1, laser.y1);
        ctx.lineTo(laser.x2, laser.y2);
        ctx.stroke();
        ctx.strokeStyle = "#ff2233";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(laser.x1, laser.y1);
        ctx.lineTo(laser.x2, laser.y2);
        ctx.stroke();
        ctx.strokeStyle = "#ffe3e6";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(laser.x1, laser.y1);
        ctx.lineTo(laser.x2, laser.y2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.strokeStyle = "rgba(255,68,85,0.20)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 9]);
        ctx.beginPath();
        ctx.moveTo(laser.x1, laser.y1);
        ctx.lineTo(laser.x2, laser.y2);
        ctx.stroke();
        ctx.restore();
      }
      if (laser.trippedFlash > 0) {
        ctx.fillStyle = "rgba(255,68,85," + laser.trippedFlash * 0.35 + ")";
        ctx.fillRect(0, MK.HUD_H, W, H - MK.HUD_H);
      }
    });
  }

  /* ---------------- Vision cones ---------------- */
  function drawCone(ctx, x, y, angle, fov, range, solids, colorStops) {
    var polygon = G.visionPolygon(x, y, angle, fov, range, solids);
    var grad = ctx.createRadialGradient(x, y, 10, x, y, range);
    colorStops.forEach(function (stop) {
      grad.addColorStop(stop[0], stop[1]);
    });
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(polygon[0].x, polygon[0].y);
    for (var i = 1; i < polygon.length; i++) {
      ctx.lineTo(polygon[i].x, polygon[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = colorStops[0][1];
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  function guardConeColors(guard) {
    if (guard.state === "chase") {
      return [[0, "rgba(255,60,60,0.50)"], [1, "rgba(255,60,60,0.06)"]];
    }
    if (guard.state === "suspicious" || guard.suspicion > 0.3) {
      return [[0, "rgba(255,160,40,0.54)"], [1, "rgba(255,160,40,0.07)"]];
    }
    return [[0, "rgba(255,232,150,0.48)"], [1, "rgba(255,232,150,0.06)"]];
  }

  function drawCameraCones(ctx, state, solids) {
    state.mission.cameras.forEach(function (cam) {
      if (MK.Cameras.isDisabled(cam, state.time)) return;
      var colors = cam.seesPlayer
        ? [[0, "rgba(255,60,60,0.48)"], [1, "rgba(255,60,60,0.05)"]]
        : [[0, "rgba(122,231,255,0.36)"], [1, "rgba(122,231,255,0.03)"]];
      drawCone(ctx, cam.x, cam.y, cam.angle, MK.Cameras.CAM_FOV,
        cam.range, solids, colors);
    });
  }

  function drawGuardCones(ctx, state, solids) {
    state.guards.forEach(function (guard) {
      drawCone(ctx, guard.x, guard.y, guard.angle, MK.Guards.VIEW_FOV,
        MK.Guards.VIEW_RANGE, solids, guardConeColors(guard));
    });
  }

  function drawCameraUnits(ctx, state) {
    state.mission.cameras.forEach(function (cam) {
      var disabled = MK.Cameras.isDisabled(cam, state.time);
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.beginPath();
      ctx.arc(cam.x + 3, cam.y + 5, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2a2a3a";
      ctx.beginPath();
      ctx.arc(cam.x, cam.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#8d86ad";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.translate(cam.x, cam.y);
      ctx.rotate(cam.angle);
      ctx.fillStyle = disabled ? "#555" : "#3d3d55";
      roundRect(ctx, -4, -8, 24, 16, 4);
      ctx.fill();
      ctx.strokeStyle = "#a8a2c4";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = disabled ? "#333" : (cam.seesPlayer ? COLORS.red : COLORS.cyan);
      ctx.beginPath();
      ctx.arc(15, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(16.5, -1.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (disabled) {
        var left = MK.Cameras.secondsLeftDisabled(cam, state.time);
        shadowText(ctx, "EMP " + left.toFixed(0) + "s", cam.x, cam.y - 26, 12,
          COLORS.cyan, "center");
        ctx.strokeStyle = COLORS.cyan;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cam.x - 10, cam.y - 10);
        ctx.lineTo(cam.x + 10, cam.y + 10);
        ctx.moveTo(cam.x + 10, cam.y - 10);
        ctx.lineTo(cam.x - 10, cam.y + 10);
        ctx.stroke();
      } else {
        var blink = Math.sin(state.time * 4 + cam.x) > 0.2;
        ctx.fillStyle = blink ? COLORS.red : "#6e1423";
        ctx.beginPath();
        ctx.arc(cam.x - 9, cam.y - 11, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  /* ---------------- Characters ---------------- */
  function drawCharacterShadow(ctx, x, y, scale) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 12 * scale, 17 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFeet(ctx, x, y, angle, walkPhase, moving, shoeColor, scale) {
    var swing = moving ? Math.sin(walkPhase) * 9 : 0;
    var perpX = Math.cos(angle + Math.PI / 2);
    var perpY = Math.sin(angle + Math.PI / 2);
    var fwdX = Math.cos(angle);
    var fwdY = Math.sin(angle);
    [-1, 1].forEach(function (side) {
      var footSwing = side * swing;
      var fx = x + perpX * side * 8 * scale + fwdX * footSwing * scale;
      var fy = y + perpY * side * 8 * scale + fwdY * footSwing * scale + 7 * scale;
      ctx.fillStyle = shoeColor;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 6 * scale, 4.4 * scale, angle, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawGuard(ctx, guard, time) {
    var scale = 1;
    drawCharacterShadow(ctx, guard.x, guard.y, scale);
    drawFeet(ctx, guard.x, guard.y, guard.angle, guard.walkPhase,
      guard.moving, "#14141f", scale);
    ctx.save();
    ctx.translate(guard.x, guard.y);
    ctx.rotate(guard.angle);
    var bob = guard.moving ? Math.abs(Math.sin(guard.walkPhase)) * 1.6 : 0;
    ctx.translate(0, -bob * 0.4);
    /* Arms, one holding the flashlight forward. */
    var armSwing = guard.moving ? Math.sin(guard.walkPhase) * 5 : 0;
    ctx.strokeStyle = "#232c4a";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(2, -13);
    ctx.lineTo(8 - armSwing, -21);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, 13);
    ctx.lineTo(17, 12);
    ctx.stroke();
    /* Flashlight in the forward hand. */
    ctx.fillStyle = "#c8c8d4";
    roundRect(ctx, 15, 8.5, 11, 7, 2);
    ctx.fill();
    ctx.fillStyle = "#ffe98a";
    ctx.beginPath();
    ctx.arc(26, 12, 3.6, 0, Math.PI * 2);
    ctx.fill();
    /* Torso: navy uniform with belt and badge. */
    var grad = ctx.createRadialGradient(-4, -5, 3, 0, 0, 19);
    grad.addColorStop(0, "#3a4a7d");
    grad.addColorStop(1, "#1d2748");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16.5, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#101830";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#14141f";
    ctx.fillRect(-13, -3.4, 9, 6.8);
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(8, -8, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "bold 5px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★", 8, -7.6);
    /* Head and peaked cap. */
    ctx.fillStyle = "#e8b98d";
    ctx.beginPath();
    ctx.arc(3, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1d2748";
    ctx.beginPath();
    ctx.arc(1.5, 0, 9.4, Math.PI * 0.55, Math.PI * 1.45);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(9.5, 0, 6, 8.6, 0, -Math.PI / 2, Math.PI / 2);
    ctx.fillStyle = "#141c36";
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(-7.5, -8.8, 3, 17.6);
    ctx.restore();
    /* Suspicion arc + ? / ! icon. */
    if (guard.suspicion > 0.04 && guard.state !== "chase") {
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.arc(guard.x, guard.y - 30, 10, Math.PI * 0.75, Math.PI * 2.25);
      ctx.stroke();
      ctx.strokeStyle = guard.suspicion > 0.65 ? COLORS.red : "#ffb347";
      ctx.beginPath();
      ctx.arc(guard.x, guard.y - 30, 10, Math.PI * 0.75,
        Math.PI * 0.75 + Math.PI * 1.5 * guard.suspicion);
      ctx.stroke();
    }
    if (guard.icon) {
      var bounce = Math.abs(Math.sin(time * 7)) * 5;
      var iconColor = guard.icon === "!" ? COLORS.red : "#ffb347";
      ctx.fillStyle = "rgba(10,8,24,0.85)";
      ctx.beginPath();
      ctx.arc(guard.x, guard.y - 44 - bounce, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = iconColor;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      shadowText(ctx, guard.icon, guard.x, guard.y - 43 - bounce, 19, iconColor, "center");
    }
  }

  function drawPlayer(ctx, state, time) {
    var player = state.player;
    var scale = player.crouching ? 0.82 : 1;
    drawCharacterShadow(ctx, player.x, player.y, scale);
    if (player.inSmoke) {
      ctx.strokeStyle = "rgba(190,195,220,0.65)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(player.x, player.y, 24, time * 2, time * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawFeet(ctx, player.x, player.y, player.angle, player.walkPhase,
      player.moving, "#0d2b26", scale);
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.scale(scale, scale);
    var bob = player.moving ? Math.abs(Math.sin(player.walkPhase)) * 1.8 : 0;
    ctx.translate(0, -bob * 0.4);
    /* Cloak / coat. */
    var grad = ctx.createRadialGradient(-4, -5, 3, 0, 0, 19);
    grad.addColorStop(0, "#1f7a6d");
    grad.addColorStop(1, "#0e4038");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 17, 15.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#082a24";
    ctx.lineWidth = 2;
    ctx.stroke();
    /* Arms. */
    var armSwing = player.moving ? Math.sin(player.walkPhase) * 5.5 : 0;
    ctx.strokeStyle = "#15594e";
    ctx.lineWidth = 7.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(2, -13);
    ctx.lineTo(9 - armSwing, -20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, 13);
    ctx.lineTo(9 + armSwing, 20);
    ctx.stroke();
    /* Satchel with loot sparkle. */
    ctx.fillStyle = "#6e4a22";
    roundRect(ctx, -16, 6, 11, 10, 3);
    ctx.fill();
    ctx.strokeStyle = "#4a2f14";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    /* Hooded head with mask band. */
    ctx.fillStyle = "#0e4038";
    ctx.beginPath();
    ctx.arc(2, 0, 10.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8b98d";
    ctx.beginPath();
    ctx.arc(5.5, 0, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#141126";
    ctx.fillRect(4.5, -7.4, 6.4, 14.8);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(9.4, -3.4, 1.7, 0, Math.PI * 2);
    ctx.arc(9.4, 3.4, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (player.hasMoonkey) {
      drawMoonkeyShape(ctx, player.x - 4, player.y - 30 +
        Math.sin(time * 3.2) * 2.5, 0.62, -0.5, 0.4);
    }
    if (player.hasKeycard) {
      ctx.save();
      ctx.translate(player.x + 18, player.y - 22);
      ctx.rotate(-0.3);
      roundRect(ctx, -10, -6.5, 20, 13, 3);
      ctx.fillStyle = "#e8b93a";
      ctx.fill();
      ctx.strokeStyle = "#8a6410";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
    /* Aim line for pebble throws. */
    var mouse = MK.Input.mousePosition();
    var aimDist = G.dist(player.x, player.y, mouse.x, mouse.y);
    if (state.tools.pebbles > 0 && aimDist > 42 && state.screen === "playing") {
      ctx.save();
      ctx.strokeStyle = "rgba(255,217,74,0.35)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 8]);
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      var capped = Math.min(aimDist, MK.Tools.PEBBLE_RANGE);
      var a = G.angleTo(player.x, player.y, mouse.x, mouse.y);
      ctx.lineTo(player.x + Math.cos(a) * capped, player.y + Math.sin(a) * capped);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255,217,74,0.75)";
      ctx.beginPath();
      ctx.arc(player.x + Math.cos(a) * capped, player.y + Math.sin(a) * capped,
        8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ---------------- Effects ---------------- */
  function drawSmoke(ctx, tools, time) {
    tools.smokeClouds.forEach(function (cloud) {
      var fadeIn = Math.min(1, cloud.life / 0.4);
      var fadeOut = Math.min(1, (cloud.maxLife - cloud.life) / 1.1);
      var alpha = 0.62 * fadeIn * fadeOut;
      for (var i = 0; i < 11; i++) {
        var a = cloud.seed + i * 2.4 + time * 0.35 * (i % 2 ? 1 : -1);
        var offset = cloud.radius * 0.42 * ((i % 4) / 3);
        var px = cloud.x + Math.cos(a) * offset;
        var py = cloud.y + Math.sin(a) * offset * 0.8;
        var pr = cloud.radius * (0.42 + (i % 3) * 0.14);
        var grad = ctx.createRadialGradient(px, py, 2, px, py, pr);
        grad.addColorStop(0, "rgba(205,210,232," + alpha + ")");
        grad.addColorStop(1, "rgba(205,210,232,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  function drawNoiseRings(ctx, tools) {
    tools.noiseRings.forEach(function (ring) {
      var fade = 1 - ring.radius / ring.maxRadius;
      ctx.strokeStyle = ring.color + (fade * 0.55) + ")";
      ctx.lineWidth = ring.width;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = ring.color + (fade * 0.3) + ")";
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  function drawEmpWaves(ctx, tools) {
    tools.empWaves.forEach(function (wave) {
      var fade = 1 - wave.life / wave.maxLife;
      ctx.strokeStyle = "rgba(122,231,255," + fade * 0.8 + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(122,231,255," + fade * 0.4 + ")";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius * 0.8, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  function drawPebbles(ctx, tools) {
    tools.pebblesInFlight.forEach(function (pebble) {
      var pos = MK.Tools.pebblePosition(pebble);
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(pebble.fromX + (pebble.toX - pebble.fromX) * pebble.t,
        pebble.fromY + (pebble.toY - pebble.fromY) * pebble.t + 6,
        6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d8d2c4";
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#8a8474";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });
  }

  function drawParticles(ctx, tools) {
    tools.particles.forEach(function (p) {
      var fade = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = p.color;
      if (p.shape === "spark") {
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.fillRect(-p.size * 1.8, -p.size * 0.32, p.size * 3.6, p.size * 0.64);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
    tools.floaters.forEach(function (f) {
      var fade = 1 - f.life / f.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fade * 1.6));
      shadowText(ctx, f.text, f.x, f.y, 16, f.color, "center");
      ctx.restore();
    });
  }

  function drawVignette(ctx, state) {
    var grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.86);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(2,2,12,0.55)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    if (state.alarm) {
      var pulse = 0.10 + Math.sin(state.time * 6) * 0.06;
      ctx.strokeStyle = "rgba(255,40,60," + (pulse + 0.12) + ")";
      ctx.lineWidth = 26;
      ctx.strokeRect(0, 0, W, H);
    } else if (state.detection > 0.55) {
      ctx.strokeStyle = "rgba(255,140,40," + (state.detection - 0.55) * 0.5 + ")";
      ctx.lineWidth = 20;
      ctx.strokeRect(0, 0, W, H);
    }
  }

  /* ---------------- HUD ---------------- */
  function drawDetectionMeter(ctx, state) {
    var x = W / 2 - 170;
    var y = 13;
    var w = 340;
    var h = 17;
    text(ctx, "👁 DETECTION", x - 12, y + h / 2, 13,
      state.detection > 0.6 ? COLORS.red : COLORS.cream, "right");
    roundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fill();
    ctx.strokeStyle = "rgba(244,233,200,0.55)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (state.detection > 0.005) {
      var grad = ctx.createLinearGradient(x, y, x + w, y);
      grad.addColorStop(0, "#ffb347");
      grad.addColorStop(0.6, "#ff7a2e");
      grad.addColorStop(1, "#ff2233");
      ctx.save();
      roundRect(ctx, x + 2, y + 2, (w - 4) * Math.min(1, state.detection), h - 4, 6);
      ctx.clip();
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }
    var label = state.alarm ? "ALARM!" :
      state.detection > 0.66 ? "SPOTTED!" :
      state.detection > 0.3 ? "SUSPICIOUS" :
      state.detection > 0.03 ? "SEEN…" : "HIDDEN";
    text(ctx, label, x + w + 12, y + h / 2, 13,
      state.alarm || state.detection > 0.66 ? COLORS.red :
      state.detection > 0.03 ? "#ffb347" : COLORS.green, "left");
  }

  function drawToolSlot(ctx, x, y, keyLabel, icon, count, active) {
    roundRect(ctx, x, y, 86, 34, 7);
    ctx.fillStyle = active ? "rgba(255,217,74,0.22)" : "rgba(0,0,0,0.5)";
    ctx.fill();
    ctx.strokeStyle = active ? COLORS.gold : "rgba(244,233,200,0.4)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, icon, x + 15, y + 17, 17, COLORS.cream, "center");
    text(ctx, "×" + count, x + 42, y + 17, 15,
      count > 0 ? COLORS.cream : "#ff9a7a", "center");
    ctx.fillStyle = "rgba(244,233,200,0.85)";
    roundRect(ctx, x + 62, y + 6, 19, 22, 4);
    ctx.fill();
    text(ctx, keyLabel, x + 71.5, y + 17.5, 12, COLORS.ink, "center");
  }

  function drawHud(ctx, state) {
    var mission = state.mission;
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(0, 0, W, MK.HUD_H);
    ctx.fillStyle = COLORS.goldDark;
    ctx.fillRect(0, MK.HUD_H - 2, W, 2);
    text(ctx, "☾ " + mission.name, 16, 17, 16.5, COLORS.gold, "left");
    var objective = state.player.hasMoonkey
      ? "Moonkey in hand — reach the green EXIT!"
      : mission.objective;
    ctx.font = "13px Georgia, serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(244,233,200,0.92)";
    var shown = objective;
    while (ctx.measureText(shown).width > 560 && shown.length > 12) {
      shown = shown.slice(0, -2);
    }
    if (shown !== objective) shown += "…";
    ctx.fillText("🎯 " + shown, 16, 42);
    drawDetectionMeter(ctx, state);
    /* Right cluster: timer, loot, caught, score. */
    var rx = W - 16;
    text(ctx, "⏱ " + MK.Scoring.formatTime(state.missionTime), rx, 16, 16,
      COLORS.cream, "right");
    text(ctx, "◆ " + state.stats.lootCount + "/" + mission.loot.length +
      "  (" + state.stats.lootValue + ")", rx - 96, 16, 15, "#9fe8ff", "right");
    text(ctx, "caught ×" + state.stats.caught, rx, 41, 13,
      state.stats.caught > 0 ? "#ff9a7a" : "rgba(244,233,200,0.8)", "right");
    text(ctx, "score " + MK.Scoring.formatScore(state.save.totalScore +
      state.stats.lootValue), rx - 96, 41, 13, COLORS.gold, "right");
    /* Tool slots bottom-left, stance bottom-right. */
    drawToolSlot(ctx, 14, H - 48, "F", "●", state.tools.pebbles, state.tools.pebbles > 0);
    drawToolSlot(ctx, 108, H - 48, "Q", "☁", state.tools.smoke, state.tools.smoke > 0);
    drawToolSlot(ctx, 202, H - 48, "E", "⚡", state.tools.emp, state.tools.emp > 0);
    var stance = state.player.inSmoke ? "IN SMOKE" :
      state.player.crouching ? (state.player.nearCrate ? "CROUCHED · COVER" : "CROUCHED") :
      state.player.sneaking && state.player.moving ? "SNEAKING · QUIET" :
      state.player.running ? "RUNNING · LOUD!" :
      state.player.moving ? "WALKING" : "STILL";
    var stanceColor = state.player.running ? "#ff9a7a" :
      state.player.inSmoke || state.player.crouching ? COLORS.cyan : COLORS.cream;
    roundRect(ctx, W - 236, H - 48, 222, 34, 7);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fill();
    ctx.strokeStyle = "rgba(244,233,200,0.4)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, stance, W - 125, H - 31, 14.5, stanceColor, "center");
    if (state.message && state.time < state.message.until && !state.alarm) {
      var msgW = Math.max(320, state.message.text.length * 9.5);
      roundRect(ctx, W / 2 - msgW / 2, H - 100, msgW, 38, 9);
      ctx.fillStyle = "rgba(10,8,24,0.88)";
      ctx.fill();
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      shadowText(ctx, state.message.text, W / 2, H - 81, 17,
        COLORS.cream, "center");
    }
    if (state.alarm) {
      shadowText(ctx, "🚨 ALARM — BREAK LINE OF SIGHT! 🚨", W / 2, 92, 21,
        COLORS.red, "center");
    }
  }

  /* ---------------- Screens ---------------- */
  function drawTitleBackdrop(ctx, time) {
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0b0a26");
    sky.addColorStop(0.55, "#1b1742");
    sky.addColorStop(1, "#0a0a18");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    for (var i = 0; i < 130; i++) {
      var sx = (i * 197) % W;
      var sy = (i * 131) % 430;
      var tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.6 + i * 1.3));
      ctx.fillStyle = "rgba(255,244,200," + tw * 0.85 + ")";
      ctx.fillRect(sx, sy, i % 7 === 0 ? 3 : 2, i % 7 === 0 ? 3 : 2);
    }
    /* The moon. */
    var moonGlow = ctx.createRadialGradient(1064, 128, 10, 1064, 128, 190);
    moonGlow.addColorStop(0, "rgba(255,236,170,0.5)");
    moonGlow.addColorStop(1, "rgba(255,236,170,0)");
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(1064, 128, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f7ead0";
    ctx.beginPath();
    ctx.arc(1064, 128, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e3d2ac";
    [[1040, 108, 13], [1086, 146, 10], [1062, 162, 7], [1096, 104, 6]].forEach(
      function (crater) {
        ctx.beginPath();
        ctx.arc(crater[0], crater[1], crater[2], 0, Math.PI * 2);
        ctx.fill();
      });
    /* Museum facade silhouette with columns and pediment. */
    ctx.fillStyle = "#171331";
    ctx.fillRect(120, 470, 1040, 330);
    ctx.beginPath();
    ctx.moveTo(80, 470);
    ctx.lineTo(640, 356);
    ctx.lineTo(1200, 470);
    ctx.closePath();
    ctx.fillStyle = "#1f1a42";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,217,74,0.5)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(80, 470);
    ctx.lineTo(640, 356);
    ctx.lineTo(1200, 470);
    ctx.stroke();
    drawMoonkeyShape(ctx, 640, 432, 0.9, 0, 0.35);
    for (var c = 0; c < 7; c++) {
      var cx = 190 + c * 150;
      var colGrad = ctx.createLinearGradient(cx, 470, cx + 54, 470);
      colGrad.addColorStop(0, "#241d4e");
      colGrad.addColorStop(0.5, "#372d6e");
      colGrad.addColorStop(1, "#1a1540");
      ctx.fillStyle = colGrad;
      ctx.fillRect(cx, 486, 54, 314);
      ctx.fillStyle = "#453a82";
      ctx.fillRect(cx - 6, 472, 66, 16);
      ctx.fillRect(cx - 6, 782, 66, 18);
    }
    /* Lit windows between columns. */
    for (var win = 0; win < 6; win++) {
      var wx = 262 + win * 150;
      var lit = 0.55 + Math.sin(time * 1.3 + win * 2.2) * 0.12;
      ctx.fillStyle = "rgba(255,205,110," + lit + ")";
      roundRect(ctx, wx, 540, 62, 150, 28);
      ctx.fill();
      ctx.strokeStyle = "rgba(20,16,38,0.8)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx + 31, 540);
      ctx.lineTo(wx + 31, 690);
      ctx.moveTo(wx, 615);
      ctx.lineTo(wx + 62, 615);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(4,4,14,0.55)";
    ctx.fillRect(0, 726, W, 74);
  }

  function drawTitle(ctx, state) {
    drawTitleBackdrop(ctx, state.time);
    shadowText(ctx, "MOONKEY HEIST", W / 2, 118, 86, COLORS.gold, "center");
    shadowText(ctx, "— S I X   G A L L E R I E S —", W / 2, 176, 27,
      COLORS.cream, "center");
    shadowText(ctx, "Steal the golden Moonkey. Reach the green EXIT. Stay unseen.",
      W / 2, 216, 20, "#cfc9e8", "center");
    drawMoonkeyShape(ctx, W / 2 - 8, 272, 1.5, Math.sin(state.time * 1.2) * 0.12, 0.6);
    /* Mission select cards. */
    var cardW = 188;
    var gap = 12;
    var totalW = cardW * 6 + gap * 5;
    var startX = W / 2 - totalW / 2;
    MK.MISSIONS.forEach(function (mission, i) {
      var x = startX + i * (cardW + gap);
      var y = 566;
      var unlocked = i < state.save.unlocked;
      var selected = i === state.selectedMission;
      roundRect(ctx, x, y, cardW, 118, 12);
      ctx.fillStyle = selected ? "rgba(58,47,20,0.96)" : "rgba(16,14,36,0.92)";
      ctx.fill();
      ctx.strokeStyle = selected ? COLORS.gold :
        unlocked ? "rgba(244,233,200,0.5)" : "rgba(140,140,160,0.35)";
      ctx.lineWidth = selected ? 3.4 : 1.8;
      ctx.stroke();
      text(ctx, "GALLERY " + ["I", "II", "III", "IV", "V", "VI"][i],
        x + cardW / 2, y + 22, 14, unlocked ? COLORS.gold : "#8a8aa0", "center");
      text(ctx, mission.shortName, x + cardW / 2, y + 46, 16.5,
        unlocked ? COLORS.cream : "#8a8aa0", "center");
      if (!unlocked) {
        shadowText(ctx, "🔒", x + cardW / 2, y + 82, 26, "#8a8aa0", "center");
        text(ctx, "clear previous", x + cardW / 2, y + 104, 11.5, "#8a8aa0", "center");
      } else {
        var grade = state.save.bestGrades[String(i)];
        var best = state.save.bestScores[String(i)];
        text(ctx, grade ? "best " + grade + " · " + MK.Scoring.formatScore(best)
                        : "not cleared yet",
          x + cardW / 2, y + 76, 13.5, grade ? COLORS.gold : "#b8b2d4", "center");
        text(ctx, "par " + MK.Scoring.formatTime(mission.parTime) +
          " · loot " + MK.totalLootValue(mission),
          x + cardW / 2, y + 98, 12, "#b8b2d4", "center");
      }
      text(ctx, String(i + 1), x + 16, y + 18, 13, "rgba(244,233,200,0.65)", "center");
    });
    var pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.save();
    ctx.globalAlpha = pulse;
    shadowText(ctx, "▶  ENTER — begin the heist      ←/→ or 1-6 — choose gallery      H — how to play",
      W / 2, 722, 19, COLORS.cream, "center");
    ctx.restore();
    text(ctx, "WASD move · Shift sneak (quiet) · run = loud · C crouch · click = pebble · Q smoke · E EMP · P pause · R restart",
      W / 2, 756, 15, "#a8a2c4", "center");
    if (state.save.totalScore > 0) {
      text(ctx, "Total score " + MK.Scoring.formatScore(state.save.totalScore) +
        " · galleries cleared " + state.save.missionsCleared,
        W / 2, 782, 14, COLORS.gold, "center");
    }
  }

  function drawHelp(ctx, state) {
    ctx.fillStyle = "rgba(4,4,14,0.72)";
    ctx.fillRect(0, 0, W, H);
    roundRect(ctx, W / 2 - 430, 66, 860, 668, 18);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    shadowText(ctx, "HOW TO STEAL A MOONKEY", W / 2, 112, 34, COLORS.gold, "center");
    var lines = [
      ["🎯 Goal", "Take the golden ★ MOONKEY, then reach the green EXIT. Gems are optional score."],
      ["🚶 Move", "WASD / arrows. Default pace is a run; the stance readout tells you how loud you are."],
      ["🏃 Run", "Running is fast but throws LOUD noise rings guards investigate. Speed or silence."],
      ["🤫 Sneak", "Hold Shift: slow and silent, and harder to spot. The ghost's best friend."],
      ["🧎 Crouch", "C toggles crouch. Behind a crate, detection crawls. Lasers skim over crouched cover."],
      ["👁 Vision", "Yellow cones are guard sight, clipped by walls/crates. ? = suspicious, ! = chase."],
      ["📷 Cameras", "Cyan cones sweep. They feed the detection meter; full meter trips the alarm."],
      ["🔴 Lasers", "Red beams toggle on a rhythm. Cross while dark (dashed) or trip the alarm."],
      ["🔒 Doors", "Locked doors need the brass KEYCARD — pick it up, walk close, it slides open."],
      ["● Pebble", "Click anywhere to throw: guards investigate the landing spot."],
      ["☁ Smoke (Q)", "A cloud that breaks line of sight. Vanish mid-chase."],
      ["⚡ EMP (E)", "Blinds every camera for 7 seconds."],
      ["👻 Ghost rank", "S = never seen, all loot, fast. Caught = back to the entrance, Moonkey dropped."],
      ["⏸ System", "P pause · R restart · H help · M mute · Esc back to title."]
    ];
    lines.forEach(function (line, i) {
      var y = 158 + i * 39;
      text(ctx, line[0], W / 2 - 398, y, 16.5, COLORS.gold, "left");
      ctx.font = "15.5px Georgia, serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = COLORS.cream;
      ctx.fillText(line[1], W / 2 - 252, y);
    });
    shadowText(ctx, "Press H or Esc to return", W / 2, 706, 17, "#b8b2d4", "center");
  }

  function drawPause(ctx, state) {
    ctx.fillStyle = "rgba(4,4,14,0.62)";
    ctx.fillRect(0, 0, W, H);
    roundRect(ctx, W / 2 - 260, H / 2 - 150, 520, 300, 18);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    shadowText(ctx, "⏸ PAUSED", W / 2, H / 2 - 92, 42, COLORS.gold, "center");
    text(ctx, state.mission.name, W / 2, H / 2 - 44, 18, COLORS.cream, "center");
    var rows = [
      "P / Esc — resume",
      "R — restart gallery",
      "H — how to play",
      "M — mute (" + (MK.Audio.isMuted() ? "off" : "on") + ")",
      "T — abandon to title"
    ];
    rows.forEach(function (row, i) {
      text(ctx, row, W / 2, H / 2 + 2 + i * 32, 17, "#cfc9e8", "center");
    });
  }

  function drawResults(ctx, state) {
    drawTitleBackdrop(ctx, state.time);
    ctx.fillStyle = "rgba(4,4,14,0.45)";
    ctx.fillRect(0, 0, W, H);
    var result = state.result;
    roundRect(ctx, W / 2 - 360, 78, 720, 620, 20);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    shadowText(ctx, result.ghost ? "👻 GHOST — NEVER SEEN" : "☾ MOONKEY STOLEN",
      W / 2, 132, 38, COLORS.gold, "center");
    text(ctx, state.mission.name + "  ·  " +
      MK.Scoring.formatTime(state.missionTime) +
      "  ·  caught ×" + state.stats.caught +
      "  ·  spotted ×" + state.stats.timesSpotted,
      W / 2, 172, 16.5, COLORS.cream, "center");
    drawMoonkeyShape(ctx, W / 2 - 210, 262, 1.25, -0.3, 0.5);
    shadowText(ctx, result.grade.grade, W / 2 + 60, 252, 104,
      result.grade.color, "center");
    shadowText(ctx, result.grade.label, W / 2 + 60, 318, 24,
      result.grade.color, "center");
    var y = 368;
    result.lines.forEach(function (line) {
      text(ctx, line.label, W / 2 - 300, y, 17, COLORS.cream, "left");
      text(ctx, (line.points >= 0 ? "+" : "") +
        MK.Scoring.formatScore(line.points),
        W / 2 + 300, y, 17,
        line.points >= 0 ? COLORS.green : COLORS.red, "right");
      y += 31;
    });
    ctx.strokeStyle = "rgba(255,217,74,0.6)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 300, y + 2);
    ctx.lineTo(W / 2 + 300, y + 2);
    ctx.stroke();
    text(ctx, "MISSION SCORE", W / 2 - 300, y + 30, 19, COLORS.gold, "left");
    text(ctx, MK.Scoring.formatScore(result.total), W / 2 + 300, y + 30, 24,
      COLORS.gold, "right");
    if (state.resultRecord && state.resultRecord.isNewBest) {
      shadowText(ctx, "★ NEW BEST ★", W / 2, y + 66, 18, COLORS.gold, "center");
    }
    var last = state.missionIndex >= MK.missionCount() - 1;
    shadowText(ctx, last
      ? "ENTER — title (all six galleries cleared!)"
      : "ENTER — next gallery      R — replay      Esc — title",
      W / 2, 662, 18, COLORS.cream, "center");
  }

  /* ---------------- Scene assembly ---------------- */
  function drawGallery(ctx, state) {
    var mission = state.mission;
    var solids = MK.solidRects(mission);
    drawFloor(ctx, mission, state.time);
    mission.paintings.forEach(function (p) { drawPainting(ctx, p); });
    drawExit(ctx, mission, state, state.time);
    drawLoot(ctx, mission, state.time);
    drawKeycard(ctx, mission, state, state.time);
    drawCameraCones(ctx, state, solids);
    drawGuardCones(ctx, state, solids);
    mission.cases.forEach(function (r) { drawCase(ctx, r, state.time); });
    mission.statues.forEach(function (r) { drawStatue(ctx, r); });
    mission.crates.forEach(function (r) { drawCrate(ctx, r); });
    mission.walls.forEach(function (r) { drawWall(ctx, r); });
    mission.doors.forEach(function (door) { drawDoor(ctx, door, state, state.time); });
    mission.plants.forEach(function (p) { drawPlant(ctx, p, state.time); });
    drawMoonkey(ctx, mission, state, state.time);
    drawLasers(ctx, mission, state.time);
    drawNoiseRings(ctx, state.tools);
    drawPebbles(ctx, state.tools);
    state.guards.forEach(function (guard) { drawGuard(ctx, guard, state.time); });
    drawPlayer(ctx, state, state.time);
    drawCameraUnits(ctx, state);
    drawSmoke(ctx, state.tools, state.time);
    drawEmpWaves(ctx, state.tools);
    drawParticles(ctx, state.tools);
    if (MK.Moonlight) MK.Moonlight.drawOverlay(ctx, state);
    drawVignette(ctx, state);
    drawHud(ctx, state);
  }

  function draw(ctx, state) {
    ctx.clearRect(0, 0, W, H);
    if (state.screen === "title") {
      drawTitle(ctx, state);
    } else if (state.screen === "results") {
      drawResults(ctx, state);
    } else {
      drawGallery(ctx, state);
      if (state.paused && !state.helpOpen) drawPause(ctx, state);
    }
    if (state.helpOpen) drawHelp(ctx, state);
  }

  return {
    draw: draw,
    drawGallery: drawGallery,
    drawTitle: drawTitle,
    drawHelp: drawHelp,
    drawResults: drawResults,
    drawMoonkeyShape: drawMoonkeyShape,
    COLORS: COLORS
  };
})();
