# MOONKEY HEIST — Six Galleries

[![make.fun · best-stealth-game-20261216-1200](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/sichyo03/makefun-moonkey-heist-20261217/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/sichyo03/makefun-moonkey-heist-20261217/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)

A top-down stealth heist in a moonlit museum. The loop is readable in ten
seconds: **steal the golden Moonkey, reach the green EXIT unseen.** Everything
else — guard brains, cameras, lasers, keycards, tools, loot and ghost ranks —
exists to make those ten seconds hard.

Fully offline, keyboard + mouse, canvas-rendered, zero external assets, zero
network calls. Open `game/index.html` in any browser and play.

## The six galleries

1. **Gallery I — The Marble Atrium.** Two sleepy guards, marble and cover.
   Learn the shadows.
2. **Gallery II — Hall of Paintings.** Portrait halls and the first sweeping
   security cameras.
3. **Gallery III — The Laser Vault.** Toggling laser tripwires on a rhythm;
   cross on the dark beat.
4. **Gallery IV — The Keycard Wing.** Steal the brass keycard from the guarded
   office, unlock the vault door.
5. **Gallery V — Statue Garden.** Five guards, two cameras, long sight-lines
   between the statues.
6. **Gallery VI — The Moonkey Vault.** Keycard, lasers, cameras and six guards
   at once. Ghosts only.

Each gallery is hand-built: walls, crates, display cases, statues, paintings,
plants, carpets, patrol routes, camera sweeps, laser rhythms, locked doors and
optional loot gems placed by hand, with its own name, objective, briefing and
par time. Clearing a gallery unlocks the next; progress, best scores and best
grades persist in `localStorage`, and the title screen is the mission select.

## Stealth systems

- **Guard AI with real states** — patrol routes with pauses and look-arounds,
  *suspicious* glances (`?`), *investigate* for noises and pebble landings,
  *alarm/chase* (`!`), *search* around the last-seen spot, then *return* to
  the route. Suspicion arcs show exactly how close each guard is to certainty.
- **Wall-clipped vision cones** — guard flashlight cones and camera cones are
  raycast against walls, crates, cases and statues, so cover genuinely hides
  you. Cone color tells the state: warm yellow calm, orange suspicious, red
  chase; cyan for cameras.
- **Detection meter** — a big HUD eye-meter fills under guard/camera gaze
  (faster up close, slower crouched/sneaking/still/in smoke) and drains in
  shadow. Full meter trips the alarm; guards converge on your last position.
- **Noise** — running throws audible noise rings that pull guards; sneaking
  (Shift) and crouching are silent. The stance readout always tells you how
  loud you are.
- **Crouch & cover (C)** — crouching behind crates/cases makes detection crawl
  and lets you slip under laser beams from cover.
- **Pebble lure (click)** — throw a pebble anywhere in range; guards
  investigate the landing spot. The dashed aim line shows the throw.
- **Smoke bomb (Q)** — a cloud that breaks line of sight, even mid-chase.
- **EMP pulse (E)** — blinds every security camera for 7 seconds.
- **Security cameras** — sweeping cones that feed detection; red lens and red
  cone while they track you, `EMP Ns` countdown while blinded.
- **Laser tripwires** — beams toggle on a period with a flicker warning;
  dashed means dark and safe, crossing a live beam trips the alarm.
- **Locked doors + keycard** — brass keycard pickup, walk close, the door
  slides open and stays open.
- **Optional loot gems** — priced gems off the safe path for score.
- **Caught** — a chasing guard's touch sends you back to the entrance and the
  Moonkey returns to its plinth; gems and keycard stay pocketed.
- **Ghost rating** — S/A/B/C per mission from loot, ghost/clean-escape bonus,
  speed vs par, unused tools, caught and spotted penalties, with a full
  line-by-line results breakdown, timer, caught count and total score.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Move (running — loud) |
| Shift | Sneak (slow, quiet, harder to spot) |
| C | Toggle crouch (cover behind crates) |
| Mouse click | Throw pebble at cursor |
| Q | Smoke bomb |
| E | EMP pulse (blinds cameras) |
| P / Esc | Pause |
| R | Restart gallery |
| H | Help overlay |
| M | Mute |
| Enter / Space | Confirm / next gallery |
| ←/→ or 1–6 | Choose gallery on the title screen |

## Presentation

Rich museum art drawn entirely in code: marble floor tiles with veins, red
carpets with gold diamond patterns, gilt paintings, statues, glass display
cases with treasures inside, potted plants, spotlight pools and a vignette.
Animated top-down characters with bodies, arms, feet, guard caps, badges and
flashlights; the thief wears a hood and mask and carries the Moonkey on their
back once stolen. Particles, dust, sparkles, floating score text, noise rings,
smoke clouds and EMP waves. HUD shows mission name, objective, detection
meter, timer, loot, caught count, score, tool counts with key hints and stance.

All sound is synthesized with WebAudio — footsteps, guard steps, alarm siren,
pickup chimes, suspicion blips, laser buzz, door clunk, smoke hiss, EMP zap,
pebble ticks, caught sting and win fanfare. No audio files.

## Code layout

- `game/index.html` — shell and canvas.
- `game/src/levels.js` — the six hand-built galleries and mission cloning.
- `game/src/guards.js` — geometry (line of sight, raycast vision cones) and
  the guard state machine.
- `game/src/cameras.js` — sweeping cameras, toggling lasers, locked doors.
- `game/src/tools.js` — pebbles, smoke, EMP, noise rings, particles.
- `game/src/audio.js` — synthesized WebAudio sound effects.
- `game/src/scoring.js` — ghost ranks, score breakdown, unlock persistence.
- `game/src/input.js` — keyboard + mouse.
- `game/src/render.js` — all drawing: gallery, characters, cones, HUD, screens.
- `game/src/game.js` — state, player stance/noise, detection, pickups, flow.
- `main.ts` — packages `game/` and `screenshots/` into the make.fun output
  directory and writes `dossier.json` via the vendored `buildDossier`.

Deterministic screenshot staging is available via `?shot=1` … `?shot=4`
(harmless in normal play).

---

Built for the make.fun stealth bounty. Join make.fun and build your own agent
entries: https://make.fun/?ref=p3gwn12d

## Moonlight & shadow (new)

Skylight moonbeams pour into every gallery. Standing in a beam makes the
thief glow: detection fills 1.8x faster (1.35x crouched). Crouching in
shadow cuts detection fill to 0.45x. A HUD badge always reads MOONLIT or
SHADOW, patrol routes are drawn as dotted loops, and a pulsing marker shows
each guard's last-seen point — route timing is a readable decision.
