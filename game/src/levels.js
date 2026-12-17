// Three hand-built museum floors. Walls and crates are cover: they block
// guard vision cones, so every route is a timing puzzle you can read.
const LEVELS = [
  {
    name: "Gallery One — learn the cones",
    start: [70, 520], key: [860, 90], exit: [880, 520],
    walls: [[220,120,26,300],[470,220,26,300],[700,80,26,280]],
    crates: [[330,420,90,54],[560,120,90,54],[120,220,90,54],[760,400,90,54]],
    guards: [
      { path: [[330,150],[620,150]], speed: 62 },
      { path: [[820,430],[820,180]], speed: 56 },
      { path: [[140,120],[140,360]], speed: 50 }
    ]
  },
  {
    name: "Vault Wing — cross patrols",
    start: [70,90], key: [480,300], exit: [880,520],
    walls: [[200,200,300,26],[460,380,300,26],[200,380,26,160],[730,80,26,220]],
    crates: [[120,300,90,54],[600,180,90,54],[330,470,90,54],[820,330,90,54]],
    guards: [
      { path: [[300,120],[300,330]], speed: 70 },
      { path: [[650,500],[650,260]], speed: 66 },
      { path: [[120,520],[430,520]], speed: 60 },
      { path: [[860,120],[560,120]], speed: 58 }
    ]
  },
  {
    name: "Moon Vault — the last heist",
    start: [480,540], key: [480,80], exit: [880,540],
    walls: [[150,150,260,26],[550,150,260,26],[150,400,260,26],[550,400,260,26],[467,220,26,170]],
    crates: [[90,270,90,54],[780,270,90,54],[330,300,90,54],[560,300,90,54]],
    guards: [
      { path: [[200,90],[760,90]], speed: 74 },
      { path: [[120,300],[120,500]], speed: 66 },
      { path: [[840,500],[840,300]], speed: 66 },
      { path: [[300,470],[660,470]], speed: 70 },
      { path: [[480,180],[480,360]], speed: 52 }
    ]
  }
];
