// Guard brains: learnable patrols, a detection meter that forgives a
// near miss, pebble distraction, and footsteps you can hear coming.
function makeGuard(spec) {
  return {
    x: spec.path[0][0], y: spec.path[0][1], path: spec.path,
    speed: spec.speed, target: 1, wait: 0, angle: 0,
    alert: 0, state: "patrol", lure: null, stepTimer: 0
  };
}

function segmentHitsRect(x1, y1, x2, y2, r) {
  // Sample the sight line; cover blocks vision, so cones stop at crates.
  const steps = 28;
  for (let i = 1; i < steps; i++) {
    const t = i / steps, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    if (x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3]) return true;
  }
  return false;
}

function guardSeesPlayer(guard, player, cover) {
  const dx = player.x - guard.x, dy = player.y - guard.y;
  const dist = Math.hypot(dx, dy);
  const range = player.sneaking ? 165 : 215;
  if (dist > range) return 0;
  let diff = Math.atan2(dy, dx) - guard.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) > 0.62 && dist > 42) return 0;
  for (const rect of cover) {
    if (segmentHitsRect(guard.x, guard.y, player.x, player.y, rect)) return 0;
  }
  // Closer and more central means the meter fills faster: readable risk.
  return (1 - dist / range) * (1.25 - Math.abs(diff));
}

function updateGuard(guard, player, cover, dt, sounds) {
  const seen = guardSeesPlayer(guard, player, cover);
  if (seen > 0) {
    guard.alert = Math.min(1, guard.alert + seen * dt * 1.15);
    guard.state = guard.alert > 0.45 ? "suspicious" : "patrol";
    if (guard.alert >= 1) guard.state = "alarm";
  } else {
    // Recovery: break line of sight and the meter drains — a second chance.
    guard.alert = Math.max(0, guard.alert - dt * 0.28);
    if (guard.state === "suspicious" && guard.alert < 0.15) guard.state = "patrol";
  }

  let tx, ty, speed = guard.speed;
  if (guard.state === "alarm") {
    tx = player.x; ty = player.y; speed = 128;
  } else if (guard.lure) {
    tx = guard.lure[0]; ty = guard.lure[1]; speed = 92;
    if (Math.hypot(tx - guard.x, ty - guard.y) < 18) {
      guard.wait += dt;
      guard.angle += dt * 1.7; // look around the pebble landing spot
      if (guard.wait > 2.2) { guard.lure = null; guard.wait = 0; }
      return;
    }
  } else {
    const point = guard.path[guard.target];
    tx = point[0]; ty = point[1];
    if (Math.hypot(tx - guard.x, ty - guard.y) < 10) {
      guard.wait += dt;
      if (guard.wait > 0.9) {
        guard.wait = 0;
        guard.target = (guard.target + 1) % guard.path.length;
      }
      return;
    }
  }

  const dx = tx - guard.x, dy = ty - guard.y, dist = Math.hypot(dx, dy) || 1;
  const wanted = Math.atan2(dy, dx);
  let turn = wanted - guard.angle;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  guard.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, turn));
  guard.x += (dx / dist) * speed * dt;
  guard.y += (dy / dist) * speed * dt;

  // Footsteps: volume by distance tells you a guard is near, even off-cone.
  guard.stepTimer -= dt;
  if (guard.stepTimer <= 0) {
    guard.stepTimer = 0.42;
    const near = Math.max(0, 1 - Math.hypot(player.x - guard.x, player.y - guard.y) / 330);
    if (near > 0.05) sounds.step(near * 0.16);
  }
}
