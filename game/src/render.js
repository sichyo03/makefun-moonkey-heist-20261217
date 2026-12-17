// Rendering: dark museum floor, readable cover, translucent vision cones
// that turn amber then red, and a HUD that always shows the one objective.
function drawCone(ctx, guard, cover) {
  const range = 215, spread = 0.62, rays = 26;
  ctx.beginPath();
  ctx.moveTo(guard.x, guard.y);
  for (let i = 0; i <= rays; i++) {
    const a = guard.angle - spread + (2 * spread * i) / rays;
    let end = range;
    // Clip each ray at the first cover it hits, so safe shadows are visible.
    for (let d = 14; d < range; d += 10) {
      const x = guard.x + Math.cos(a) * d, y = guard.y + Math.sin(a) * d;
      let blocked = false;
      for (const r of cover) {
        if (x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3]) blocked = true;
      }
      if (blocked) { end = d; break; }
    }
    ctx.lineTo(guard.x + Math.cos(a) * end, guard.y + Math.sin(a) * end);
  }
  ctx.closePath();
  const heat = guard.alert;
  ctx.fillStyle = heat > 0.65 ? "rgba(255,70,60,0.48)"
    : heat > 0.25 ? "rgba(255,170,40,0.44)" : "rgba(255,225,120,0.34)";
  ctx.fill();
}

function drawPerson(ctx, x, y, angle, body, hat) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(3, 6, 15, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2c99a";
  ctx.beginPath(); ctx.arc(3, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.arc(1, 0, 9, Math.PI * 0.6, Math.PI * 1.55); ctx.fill();
  ctx.fillRect(6, -3, 10, 6); // nose / cap brim shows facing at a glance
  ctx.restore();
}

function drawScene(ctx, game) {
  const level = LEVELS[game.levelIndex];
  const cover = level.walls.concat(level.crates);
  ctx.fillStyle = "#141b33"; ctx.fillRect(0, 0, 960, 600);
  // Checker floor tiles and a soft moonlight pool around the key.
  for (let x = 0; x < 960; x += 60) for (let y = 0; y < 600; y += 60) {
    if (((x + y) / 60) % 2 === 0) { ctx.fillStyle = "#182040"; ctx.fillRect(x, y, 60, 60); }
  }
  const glow = ctx.createRadialGradient(level.key[0], level.key[1], 8, level.key[0], level.key[1], 150);
  glow.addColorStop(0, "rgba(255,215,110,0.35)"); glow.addColorStop(1, "rgba(255,215,110,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 960, 600);

  // Exit door: green and labelled, the goal reads in one second.
  ctx.fillStyle = game.hasKey ? "#1fbf75" : "#31584a";
  ctx.fillRect(level.exit[0] - 34, level.exit[1] - 34, 68, 68);
  ctx.strokeStyle = "#b9ffd9"; ctx.lineWidth = 3;
  ctx.strokeRect(level.exit[0] - 34, level.exit[1] - 34, 68, 68);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 17px system-ui"; ctx.textAlign = "center";
  ctx.fillText("EXIT", level.exit[0], level.exit[1] + 6);

  if (!game.hasKey) {
    ctx.font = "34px system-ui";
    ctx.fillText("🗝️", level.key[0], level.key[1] + 12);
    ctx.font = "bold 13px system-ui"; ctx.fillStyle = "#ffe28a";
    ctx.fillText("MOONKEY", level.key[0], level.key[1] + 34);
  }

  for (const guard of game.guards) drawCone(ctx, guard, cover);

  // Cover: pale stone walls, warm crates — both obviously hide you.
  for (const r of level.walls) {
    ctx.fillStyle = "#8d99c4"; ctx.fillRect(r[0], r[1], r[2], r[3]);
    ctx.fillStyle = "#aeb9dd"; ctx.fillRect(r[0], r[1], r[2], 6);
  }
  for (const r of level.crates) {
    ctx.fillStyle = "#9a6a35"; ctx.fillRect(r[0], r[1], r[2], r[3]);
    ctx.strokeStyle = "#6f4a20"; ctx.lineWidth = 3; ctx.strokeRect(r[0] + 3, r[1] + 3, r[2] - 6, r[3] - 6);
    ctx.beginPath(); ctx.moveTo(r[0], r[1]); ctx.lineTo(r[0] + r[2], r[1] + r[3]);
    ctx.moveTo(r[0] + r[2], r[1]); ctx.lineTo(r[0], r[1] + r[3]); ctx.stroke();
  }

  if (game.pebble) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(game.pebble.x, game.pebble.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath(); ctx.arc(game.pebble.x, game.pebble.y, 12 + (game.time % 0.6) * 26, 0, Math.PI * 2); ctx.stroke();
  }

  for (const guard of game.guards) {
    drawPerson(ctx, guard.x, guard.y, guard.angle, "#3156c9", "#16265e");
    ctx.font = "bold 20px system-ui"; ctx.textAlign = "center";
    if (guard.state === "alarm") { ctx.fillStyle = "#ff5040"; ctx.fillText("!", guard.x, guard.y - 24); }
    else if (guard.alert > 0.25) { ctx.fillStyle = "#ffb02e"; ctx.fillText("?", guard.x, guard.y - 24); }
    if (guard.alert > 0.02) {
      ctx.fillStyle = "#0b1020"; ctx.fillRect(guard.x - 20, guard.y - 38, 40, 6);
      ctx.fillStyle = guard.alert > 0.65 ? "#ff5040" : "#ffb02e";
      ctx.fillRect(guard.x - 20, guard.y - 38, 40 * guard.alert, 6);
    }
  }
  drawPerson(ctx, game.player.x, game.player.y, game.player.angle,
    game.player.sneaking ? "#2e8f6e" : "#37c98a", "#123f2e");
  if (game.hasKey) { ctx.font = "20px system-ui"; ctx.fillText("🗝️", game.player.x + 16, game.player.y - 14); }

  // HUD: objective, level, pebbles, and the loudest detection meter.
  ctx.fillStyle = "rgba(8,12,28,0.88)"; ctx.fillRect(0, 0, 960, 46);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 17px system-ui"; ctx.textAlign = "left";
  const objective = game.hasKey ? "Objective: reach the green EXIT unseen"
    : "Objective: steal the golden MOONKEY";
  ctx.fillText(objective, 16, 29);
  ctx.textAlign = "right";
  ctx.fillText(level.name + "  ·  pebbles " + game.pebbles, 944, 29);
  const worst = Math.max(0, ...game.guards.map(g => g.alert));
  if (worst > 0.02) {
    ctx.fillStyle = "#0b1020"; ctx.fillRect(380, 52, 200, 12);
    ctx.fillStyle = worst > 0.65 ? "#ff5040" : "#ffb02e";
    ctx.fillRect(380, 52, 200 * worst, 12);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center";
    ctx.fillText("DETECTION", 480, 62);
  }

  if (game.message) {
    ctx.fillStyle = "rgba(8,12,28,0.82)"; ctx.fillRect(180, 240, 600, 110);
    ctx.strokeStyle = "#ffe28a"; ctx.strokeRect(180, 240, 600, 110);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 30px system-ui"; ctx.textAlign = "center";
    ctx.fillText(game.message, 480, 292);
    ctx.font = "16px system-ui"; ctx.fillStyle = "#aeb8dd";
    ctx.fillText(game.subMessage || "", 480, 322);
  }
}
