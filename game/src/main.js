// Moonkey Heist — one sharp loop: steal the key, slip past vision cones
// using cover and pebble lures, reach the exit. Three floors, then a score.
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const keys = {};
let audio = null;

const sounds = {
  tone(freq, dur, vol, type) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = type || "sine"; osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
      osc.connect(gain).connect(audio.destination);
      osc.start(); osc.stop(audio.currentTime + dur);
    } catch (e) { /* sound is decoration; the game must never crash on it */ }
  },
  step(vol) { this.tone(90, 0.07, vol, "triangle"); },
  pebble() { this.tone(720, 0.09, 0.12, "square"); },
  key() { this.tone(880, 0.16, 0.14); setTimeout(() => this.tone(1320, 0.2, 0.12), 110); },
  alarm() { this.tone(220, 0.35, 0.18, "sawtooth"); },
  win() { [660, 880, 1100].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 0.13), i * 130)); }
};

const game = {
  levelIndex: 0, time: 0, hasKey: false, pebbles: 3, pebble: null,
  message: "", subMessage: "", caught: 0, startedAt: performance.now(),
  player: { x: 0, y: 0, angle: 0, sneaking: false }, guards: []
};

function loadLevel(index) {
  const level = LEVELS[index];
  game.levelIndex = index;
  game.hasKey = false;
  game.pebbles = 3;
  game.pebble = null;
  game.message = "";
  game.player.x = level.start[0];
  game.player.y = level.start[1];
  game.guards = level.guards.map(makeGuard);
}

function collides(x, y, cover) {
  if (x < 18 || x > 942 || y < 62 || y > 582) return true;
  for (const r of cover) {
    if (x > r[0] - 13 && x < r[0] + r[2] + 13 && y > r[1] - 13 && y < r[1] + r[3] + 13) return true;
  }
  return false;
}

function throwPebble(x, y) {
  if (game.pebbles <= 0 || game.message) return;
  game.pebbles -= 1;
  game.pebble = { x, y, life: 3.2 };
  sounds.pebble();
  // Only guards in earshot investigate: the lure is a tool, not a cheat.
  for (const guard of game.guards) {
    if (Math.hypot(guard.x - x, guard.y - y) < 300 && guard.state !== "alarm") {
      guard.lure = [x, y];
      guard.wait = 0;
    }
  }
}

canvas.addEventListener("click", event => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * 960 / rect.width;
  const y = (event.clientY - rect.top) * 600 / rect.height;
  throwPebble(x, y);
});
window.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === "r") loadLevel(game.levelIndex);
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
});
window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });

function update(dt) {
  game.time += dt;
  if (game.message) return;
  const level = LEVELS[game.levelIndex];
  const cover = level.walls.concat(level.crates);
  const player = game.player;
  player.sneaking = !!(keys["shift"]);
  let dx = 0, dy = 0;
  if (keys["a"] || keys["arrowleft"]) dx -= 1;
  if (keys["d"] || keys["arrowright"]) dx += 1;
  if (keys["w"] || keys["arrowup"]) dy -= 1;
  if (keys["s"] || keys["arrowdown"]) dy += 1;
  const len = Math.hypot(dx, dy) || 1;
  const speed = player.sneaking ? 92 : 172;
  if (dx || dy) {
    player.angle = Math.atan2(dy, dx);
    const nx = player.x + dx / len * speed * dt;
    const ny = player.y + dy / len * speed * dt;
    if (!collides(nx, player.y, cover)) player.x = nx;
    if (!collides(player.x, ny, cover)) player.y = ny;
    // Running near a guard is heard; sneaking is silent but slow.
    if (!player.sneaking) {
      for (const guard of game.guards) {
        const d = Math.hypot(guard.x - player.x, guard.y - player.y);
        if (d < 92) guard.alert = Math.min(1, guard.alert + dt * 0.55 * (1 - d / 92));
      }
    }
  }

  for (const guard of game.guards) {
    const wasAlarm = guard.state === "alarm";
    updateGuard(guard, player, cover, dt, sounds);
    if (guard.state === "alarm" && !wasAlarm) sounds.alarm();
    if (Math.hypot(guard.x - player.x, guard.y - player.y) < 27) {
      game.caught += 1;
      game.message = "CAUGHT! The museum wakes up.";
      game.subMessage = "Press R to try this floor again — watch the cones, use the crates.";
      sounds.alarm();
      return;
    }
  }

  if (game.pebble) {
    game.pebble.life -= dt;
    if (game.pebble.life <= 0) game.pebble = null;
  }
  if (!game.hasKey && Math.hypot(player.x - level.key[0], player.y - level.key[1]) < 30) {
    game.hasKey = true;
    sounds.key();
  }
  if (game.hasKey && Math.hypot(player.x - level.exit[0], player.y - level.exit[1]) < 36) {
    if (game.levelIndex < LEVELS.length - 1) {
      const next = game.levelIndex + 1;
      loadLevel(next);
      game.message = "Floor cleared unseen!";
      game.subMessage = LEVELS[next].name + " — press R when ready, or wait…";
      setTimeout(() => { game.message = ""; }, 2200);
      sounds.win();
    } else {
      const secs = Math.round((performance.now() - game.startedAt) / 1000);
      game.message = "🌙 MOONKEY STOLEN — you vanish!";
      game.subMessage = "Time " + secs + "s · caught " + game.caught + "× · press R to play again";
      sounds.win();
    }
  }
}

// Demo pose for screenshots: ?shot=1 stages a readable mid-heist moment
// using the real game state, so screenshots are honest renders.
if (new URLSearchParams(location.search).has("shot")) {
  const shotLevel = Math.min(2, Number(new URLSearchParams(location.search).get("shot")) || 0);
  loadLevel(shotLevel);
  game.player.x = 395; game.player.y = 520; game.player.angle = -0.5;
  game.hasKey = false;
  game.guards[0].x = 500; game.guards[0].y = 150; game.guards[0].angle = 2.6; game.guards[0].alert = 0.42;
  game.guards[1].x = 820; game.guards[1].y = 300; game.guards[1].angle = 3.4;
  game.pebble = { x: 610, y: 250, life: 3 };
} else {
  loadLevel(0);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
