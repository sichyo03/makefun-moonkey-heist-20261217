"use strict";
/* MOONKEY HEIST — levels.js
   Six hand-built museum galleries. Every wall, crate, patrol route,
   camera, laser, door, gem and painting is placed by hand below.
   Coordinates are in the 1280x800 logical playfield. The top 58px
   are reserved for the HUD, so gallery floors start at y=58. */
window.MK = window.MK || {};

MK.WORLD_W = 1280;
MK.WORLD_H = 800;
MK.HUD_H = 58;

function rect(x, y, w, h, kind) {
  return { x: x, y: y, w: w, h: h, kind: kind || "wall" };
}
function crate(x, y) {
  return { x: x, y: y, w: 46, h: 46, kind: "crate" };
}
function caseBox(x, y, w, h) {
  return { x: x, y: y, w: w, h: h, kind: "case" };
}
function statue(x, y) {
  return { x: x, y: y, w: 44, h: 44, kind: "statue" };
}
function plant(x, y) {
  return { x: x, y: y, r: 20 };
}
function gem(x, y, value) {
  return { x: x, y: y, value: value || 150, taken: false, hue: (x * 7 + y * 13) % 360 };
}
function patrol(points, speed, pause) {
  return {
    points: points,
    speed: speed || 62,
    pause: pause === undefined ? 1.1 : pause
  };
}
function cameraUnit(x, y, baseAngle, sweep, speed, range) {
  return {
    x: x,
    y: y,
    baseAngle: baseAngle,
    sweep: sweep,
    speed: speed,
    range: range || 250,
    angle: baseAngle,
    phase: (x + y) % 6.28,
    disabledUntil: 0,
    seesPlayer: false
  };
}
function laserBeam(x1, y1, x2, y2, period, offset) {
  return {
    x1: x1,
    y1: y1,
    x2: x2,
    y2: y2,
    period: period || 4.2,
    offset: offset || 0,
    on: true,
    trippedFlash: 0
  };
}
function lockedDoor(x, y, w, h) {
  return { x: x, y: y, w: w, h: h, kind: "door", locked: true, openAmount: 0 };
}
function painting(x, y, w, h, seed) {
  return { x: x, y: y, w: w, h: h, seed: seed };
}
function carpet(x, y, w, h) {
  return { x: x, y: y, w: w, h: h };
}

/* Border walls shared by every gallery, with the HUD strip on top. */
function borderWalls() {
  return [
    rect(0, 58, 1280, 22, "wall"),
    rect(0, 778, 1280, 22, "wall"),
    rect(0, 58, 22, 742, "wall"),
    rect(1258, 58, 22, 742, "wall")
  ];
}

MK.MISSIONS = [
  {
    id: 1,
    name: "Gallery I — The Marble Atrium",
    shortName: "Marble Atrium",
    objective: "Steal the golden Moonkey from the central plinth, then slip out the green EXIT.",
    briefing: "Two sleepy guards, plenty of marble. Learn the shadows: Shift to sneak, C to crouch behind crates.",
    parTime: 75,
    floorTint: "#2b2b3d",
    carpetTint: "#6e1423",
    start: { x: 90, y: 700 },
    moonkey: { x: 640, y: 360 },
    exit: { x: 1160, y: 120, w: 74, h: 56 },
    tools: { pebbles: 4, smoke: 2, emp: 1 },
    walls: borderWalls().concat([
      rect(300, 80, 26, 300),
      rect(300, 520, 26, 180),
      rect(954, 80, 26, 300),
      rect(954, 520, 26, 180),
      rect(470, 250, 340, 24),
      rect(470, 560, 340, 24)
    ]),
    crates: [
      crate(180, 300),
      crate(180, 356),
      crate(1050, 430),
      crate(1050, 486),
      crate(520, 640),
      crate(730, 150)
    ],
    cases: [
      caseBox(520, 330, 240, 64),
      caseBox(120, 140, 120, 44),
      caseBox(1040, 640, 130, 44)
    ],
    statues: [
      statue(430, 130),
      statue(810, 640),
      statue(120, 560)
    ],
    plants: [
      plant(80, 140),
      plant(1200, 720),
      plant(640, 700),
      plant(390, 700)
    ],
    carpets: [
      carpet(430, 300, 420, 230),
      carpet(60, 640, 300, 90),
      carpet(1010, 100, 220, 120)
    ],
    paintings: [
      painting(90, 84, 150, 14, 3),
      painting(1040, 84, 150, 14, 7),
      painting(26, 300, 14, 170, 11),
      painting(1240, 330, 14, 170, 5),
      painting(560, 84, 160, 14, 9)
    ],
    guards: [
      patrol([[420, 180], [860, 180], [860, 470], [420, 470]], 58, 1.4),
      patrol([[150, 640], [150, 220], [240, 220], [240, 640]], 52, 1.0)
    ],
    cameras: [],
    lasers: [],
    doors: [],
    keycard: null,
    loot: [
      gem(150, 160, 150),
      gem(1110, 660, 150),
      gem(640, 140, 250)
    ]
  },
  {
    id: 2,
    name: "Gallery II — Hall of Paintings",
    shortName: "Hall of Paintings",
    objective: "Cross the portrait hall, take the Moonkey, and leave unseen past the sweeping camera.",
    briefing: "A camera watches the east wing. Time its sweep, or burn an EMP charge with E.",
    parTime: 95,
    floorTint: "#2e2a38",
    carpetTint: "#5d1030",
    start: { x: 90, y: 140 },
    moonkey: { x: 1120, y: 660 },
    exit: { x: 70, y: 690, w: 74, h: 56 },
    tools: { pebbles: 5, smoke: 2, emp: 2 },
    walls: borderWalls().concat([
      rect(380, 80, 26, 430),
      rect(380, 640, 26, 138),
      rect(760, 220, 26, 430),
      rect(760, 80, 26, 60),
      rect(406, 380, 354, 24),
      rect(900, 380, 358, 24)
    ]),
    crates: [
      crate(520, 180),
      crate(520, 236),
      crate(980, 180),
      crate(180, 470),
      crate(860, 560),
      crate(620, 640)
    ],
    cases: [
      caseBox(1030, 620, 170, 70),
      caseBox(120, 300, 150, 46),
      caseBox(470, 520, 170, 46)
    ],
    statues: [
      statue(240, 140),
      statue(560, 300),
      statue(1080, 470)
    ],
    plants: [
      plant(90, 730),
      plant(700, 140),
      plant(1180, 140),
      plant(460, 720)
    ],
    carpets: [
      carpet(60, 100, 280, 560),
      carpet(830, 430, 400, 300),
      carpet(430, 110, 300, 240)
    ],
    paintings: [
      painting(60, 84, 260, 14, 13),
      painting(450, 84, 260, 14, 17),
      painting(850, 84, 320, 14, 19),
      painting(26, 420, 14, 200, 23),
      painting(1240, 180, 14, 160, 29)
    ],
    guards: [
      patrol([[180, 200], [180, 600], [300, 600], [300, 200]], 60, 1.2),
      patrol([[500, 300], [680, 300], [680, 140], [500, 140]], 66, 0.9),
      patrol([[900, 300], [1160, 300], [1160, 520], [900, 520]], 62, 1.1)
    ],
    cameras: [
      cameraUnit(786, 404, 0.5, 0.85, 0.55, 270),
      cameraUnit(406, 404, 2.6, 0.7, 0.7, 240)
    ],
    lasers: [],
    doors: [],
    keycard: null,
    loot: [
      gem(300, 130, 150),
      gem(690, 700, 200),
      gem(1150, 150, 250),
      gem(140, 660, 150)
    ]
  },
  {
    id: 3,
    name: "Gallery III — The Laser Vault",
    shortName: "Laser Vault",
    objective: "Thread the toggling laser tripwires, lift the Moonkey, and vanish through the EXIT.",
    briefing: "Lasers blink on a rhythm. Crossing a live beam trips the alarm — wait for the dark beat.",
    parTime: 110,
    floorTint: "#262b36",
    carpetTint: "#123a4a",
    start: { x: 90, y: 700 },
    moonkey: { x: 640, y: 170 },
    exit: { x: 1160, y: 690, w: 74, h: 56 },
    tools: { pebbles: 5, smoke: 3, emp: 2 },
    walls: borderWalls().concat([
      rect(320, 80, 26, 360),
      rect(320, 580, 26, 198),
      rect(934, 80, 26, 360),
      rect(934, 580, 26, 198),
      rect(346, 440, 588, 24),
      rect(520, 250, 240, 22)
    ]),
    crates: [
      crate(170, 320),
      crate(170, 376),
      crate(1060, 320),
      crate(1060, 376),
      crate(470, 620),
      crate(770, 620),
      crate(600, 330)
    ],
    cases: [
      caseBox(545, 130, 190, 66),
      caseBox(110, 130, 140, 46),
      caseBox(1030, 130, 140, 46)
    ],
    statues: [
      statue(440, 140),
      statue(800, 140),
      statue(620, 660)
    ],
    plants: [
      plant(80, 120),
      plant(1200, 120),
      plant(640, 730),
      plant(180, 720)
    ],
    carpets: [
      carpet(400, 100, 480, 320),
      carpet(60, 620, 1160, 110)
    ],
    paintings: [
      painting(80, 84, 180, 14, 31),
      painting(1020, 84, 180, 14, 37),
      painting(26, 480, 14, 170, 41),
      painting(1240, 480, 14, 170, 43)
    ],
    guards: [
      patrol([[430, 520], [850, 520], [850, 680], [430, 680]], 68, 0.8),
      patrol([[180, 220], [180, 560], [260, 560], [260, 220]], 62, 1.0),
      patrol([[1020, 220], [1100, 220], [1100, 560], [1020, 560]], 62, 1.0),
      patrol([[460, 320], [820, 320]], 72, 1.6)
    ],
    cameras: [
      cameraUnit(640, 80, Math.PI / 2, 0.65, 0.6, 260)
    ],
    lasers: [
      laserBeam(346, 510, 934, 510, 4.4, 0),
      laserBeam(320, 510, 320, 580, 3.8, 1.2),
      laserBeam(960, 510, 960, 580, 3.8, 2.4),
      laserBeam(520, 272, 520, 440, 5.0, 0.6),
      laserBeam(760, 272, 760, 440, 5.0, 3.1)
    ],
    doors: [],
    keycard: null,
    loot: [
      gem(170, 150, 200),
      gem(1110, 150, 200),
      gem(640, 390, 300),
      gem(120, 720, 150)
    ]
  },
  {
    id: 4,
    name: "Gallery IV — The Keycard Wing",
    shortName: "Keycard Wing",
    objective: "Steal the brass keycard, unlock the vault door, take the Moonkey, reach the EXIT.",
    briefing: "The vault door only opens for a keycard. The card sits in the guarded south office.",
    parTime: 130,
    floorTint: "#302a30",
    carpetTint: "#6e1423",
    start: { x: 90, y: 140 },
    moonkey: { x: 1120, y: 160 },
    exit: { x: 70, y: 690, w: 74, h: 56 },
    tools: { pebbles: 6, smoke: 3, emp: 2 },
    walls: borderWalls().concat([
      rect(640, 80, 26, 300),
      rect(640, 452, 26, 326),
      rect(666, 380, 420, 24),
      rect(300, 380, 26, 300),
      rect(300, 80, 26, 170)
    ]),
    crates: [
      crate(450, 160),
      crate(450, 216),
      crate(820, 560),
      crate(820, 616),
      crate(150, 520),
      crate(1050, 500)
    ],
    cases: [
      caseBox(1030, 120, 180, 70),
      caseBox(120, 300, 150, 46),
      caseBox(430, 560, 180, 46)
    ],
    statues: [
      statue(520, 640),
      statue(760, 160),
      statue(180, 640)
    ],
    plants: [
      plant(1180, 720),
      plant(560, 120),
      plant(90, 430),
      plant(980, 320)
    ],
    carpets: [
      carpet(700, 110, 520, 240),
      carpet(60, 100, 220, 620),
      carpet(700, 440, 520, 300)
    ],
    paintings: [
      painting(700, 84, 300, 14, 47),
      painting(60, 84, 200, 14, 53),
      painting(1240, 460, 14, 200, 59),
      painting(360, 84, 220, 14, 61)
    ],
    guards: [
      patrol([[420, 300], [560, 300], [560, 140], [420, 140]], 66, 0.9),
      patrol([[420, 660], [580, 660], [580, 500], [420, 500]], 70, 0.8),
      patrol([[760, 520], [1140, 520], [1140, 700], [760, 700]], 64, 1.0),
      patrol([[180, 200], [180, 620]], 58, 1.4)
    ],
    cameras: [
      cameraUnit(666, 404, 0.4, 0.8, 0.65, 260),
      cameraUnit(326, 404, 2.9, 0.6, 0.8, 230)
    ],
    lasers: [
      laserBeam(666, 300, 666, 380, 4.6, 1.0)
    ],
    doors: [
      lockedDoor(640, 380, 26, 72)
    ],
    keycard: { x: 500, y: 700 },
    loot: [
      gem(1150, 330, 250),
      gem(140, 150, 150),
      gem(1150, 710, 200),
      gem(470, 450, 200)
    ]
  },
  {
    id: 5,
    name: "Gallery V — Statue Garden",
    shortName: "Statue Garden",
    objective: "Weave between the statues, claim the Moonkey at the fountain, exit north-east.",
    briefing: "Five guards, two cameras, long sight-lines. Pebbles and smoke earn their keep here.",
    parTime: 145,
    floorTint: "#26302c",
    carpetTint: "#274d2d",
    start: { x: 90, y: 700 },
    moonkey: { x: 640, y: 430 },
    exit: { x: 1160, y: 110, w: 74, h: 56 },
    tools: { pebbles: 7, smoke: 4, emp: 3 },
    walls: borderWalls().concat([
      rect(300, 200, 200, 24),
      rect(780, 200, 200, 24),
      rect(300, 620, 200, 24),
      rect(780, 620, 200, 24),
      rect(180, 380, 24, 200),
      rect(1076, 380, 24, 200)
    ]),
    crates: [
      crate(420, 300),
      crate(820, 300),
      crate(420, 520),
      crate(820, 520),
      crate(150, 180),
      crate(1080, 640)
    ],
    cases: [
      caseBox(545, 395, 190, 70),
      caseBox(90, 300, 60, 130),
      caseBox(1130, 300, 60, 130)
    ],
    statues: [
      statue(360, 120),
      statue(880, 120),
      statue(360, 690),
      statue(880, 690),
      statue(618, 150),
      statue(618, 660)
    ],
    plants: [
      plant(120, 130),
      plant(1160, 730),
      plant(640, 300),
      plant(640, 580),
      plant(260, 460),
      plant(1020, 460)
    ],
    carpets: [
      carpet(440, 260, 400, 340),
      carpet(60, 660, 300, 90),
      carpet(1010, 90, 220, 120)
    ],
    paintings: [
      painting(80, 84, 220, 14, 67),
      painting(980, 84, 140, 14, 71),
      painting(26, 600, 14, 150, 73),
      painting(1240, 600, 14, 150, 79)
    ],
    guards: [
      patrol([[260, 140], [1020, 140]], 70, 1.2),
      patrol([[260, 720], [1020, 720]], 70, 1.2),
      patrol([[420, 430], [420, 300], [860, 300], [860, 430]], 64, 0.9),
      patrol([[150, 300], [150, 620], [260, 620], [260, 300]], 60, 1.0),
      patrol([[1130, 620], [1130, 300], [1020, 300], [1020, 620]], 60, 1.0)
    ],
    cameras: [
      cameraUnit(640, 80, Math.PI / 2, 0.9, 0.5, 280),
      cameraUnit(640, 778, -Math.PI / 2, 0.9, 0.55, 280)
    ],
    lasers: [
      laserBeam(500, 224, 500, 380, 4.8, 0.4),
      laserBeam(780, 224, 780, 380, 4.8, 2.8)
    ],
    doors: [],
    keycard: null,
    loot: [
      gem(120, 120, 200),
      gem(1160, 720, 200),
      gem(640, 120, 300),
      gem(640, 730, 300),
      gem(120, 460, 150)
    ]
  },
  {
    id: 6,
    name: "Gallery VI — The Moonkey Vault",
    shortName: "Moonkey Vault",
    objective: "The final vault: keycard, lasers, cameras and six guards between you and the Moonkey.",
    briefing: "Everything the museum has, at once. Ghosts only. Bring every trick you learned.",
    parTime: 180,
    floorTint: "#241f33",
    carpetTint: "#4a0f2e",
    start: { x: 90, y: 700 },
    moonkey: { x: 640, y: 150 },
    exit: { x: 1160, y: 690, w: 74, h: 56 },
    tools: { pebbles: 8, smoke: 4, emp: 3 },
    walls: borderWalls().concat([
      rect(400, 80, 26, 280),
      rect(400, 500, 26, 278),
      rect(854, 80, 26, 280),
      rect(854, 500, 26, 278),
      rect(426, 360, 140, 24),
      rect(714, 360, 140, 24),
      rect(426, 620, 428, 24),
      rect(560, 220, 160, 22)
    ]),
    crates: [
      crate(200, 300),
      crate(200, 356),
      crate(1030, 300),
      crate(1030, 356),
      crate(520, 470),
      crate(720, 470),
      crate(600, 700)
    ],
    cases: [
      caseBox(545, 112, 190, 66),
      caseBox(100, 130, 150, 46),
      caseBox(1030, 130, 150, 46),
      caseBox(540, 540, 200, 46)
    ],
    statues: [
      statue(480, 130),
      statue(760, 130),
      statue(480, 700),
      statue(760, 700)
    ],
    plants: [
      plant(80, 120),
      plant(1200, 120),
      plant(1200, 730),
      plant(640, 430)
    ],
    carpets: [
      carpet(450, 100, 380, 240),
      carpet(450, 400, 380, 200),
      carpet(60, 620, 1160, 110)
    ],
    paintings: [
      painting(70, 84, 240, 14, 83),
      painting(970, 84, 240, 14, 89),
      painting(26, 460, 14, 180, 97),
      painting(1240, 460, 14, 180, 101),
      painting(520, 84, 240, 14, 103)
    ],
    guards: [
      patrol([[180, 220], [180, 580], [300, 580], [300, 220]], 68, 0.8),
      patrol([[1080, 220], [980, 220], [980, 580], [1080, 580]], 68, 0.8),
      patrol([[480, 300], [800, 300]], 76, 1.0),
      patrol([[480, 560], [800, 560], [800, 430], [480, 430]], 70, 0.7),
      patrol([[300, 700], [980, 700]], 74, 0.9),
      patrol([[520, 150], [760, 150]], 60, 1.8)
    ],
    cameras: [
      cameraUnit(426, 384, 0.3, 0.85, 0.7, 270),
      cameraUnit(854, 384, 2.8, 0.85, 0.7, 270),
      cameraUnit(640, 80, Math.PI / 2, 0.6, 0.85, 250)
    ],
    lasers: [
      laserBeam(426, 500, 426, 620, 4.2, 0),
      laserBeam(854, 500, 854, 620, 4.2, 2.1),
      laserBeam(560, 242, 560, 360, 5.2, 1.3),
      laserBeam(720, 242, 720, 360, 5.2, 3.9),
      laserBeam(426, 700, 854, 700, 3.6, 0.7)
    ],
    doors: [
      lockedDoor(400, 360, 26, 140),
      lockedDoor(854, 360, 26, 140)
    ],
    keycard: { x: 175, y: 150 },
    loot: [
      gem(175, 700, 200),
      gem(1105, 700, 200),
      gem(640, 490, 350),
      gem(1105, 150, 300),
      gem(175, 430, 200)
    ]
  }
];

/* Deep-clone a mission so a restart gets pristine guards, loot and doors. */
MK.cloneMission = function (index) {
  var src = MK.MISSIONS[index];
  var copy = JSON.parse(JSON.stringify(src));
  copy.cameras.forEach(function (cam) {
    cam.disabledUntil = 0;
    cam.seesPlayer = false;
    cam.angle = cam.baseAngle;
  });
  copy.lasers.forEach(function (laser) {
    laser.on = true;
    laser.trippedFlash = 0;
  });
  copy.loot.forEach(function (g) { g.taken = false; });
  copy.doors.forEach(function (d) { d.locked = true; d.openAmount = 0; });
  return copy;
};

/* All solid rectangles that block movement and sight. */
MK.solidRects = function (mission) {
  var solids = [];
  mission.walls.forEach(function (r) { solids.push(r); });
  mission.crates.forEach(function (r) { solids.push(r); });
  mission.cases.forEach(function (r) { solids.push(r); });
  mission.statues.forEach(function (r) { solids.push(r); });
  mission.doors.forEach(function (d) {
    if (d.locked || d.openAmount < 0.85) solids.push(d);
  });
  return solids;
};

/* Sight blockers are the same solids, minus nothing: crates hide you. */
MK.sightRects = function (mission) {
  return MK.solidRects(mission);
};

MK.missionCount = function () {
  return MK.MISSIONS.length;
};

MK.missionTitle = function (index) {
  return MK.MISSIONS[index].name;
};

MK.totalLootValue = function (mission) {
  var total = 0;
  mission.loot.forEach(function (g) { total += g.value; });
  return total;
};
