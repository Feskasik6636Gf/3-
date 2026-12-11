// Библиотека поз, эмоций и визем. Углы — градусы [x,y,z]. Лево персонажа = +X.
// Соглашения: ua/th z+ = в сторону от тела; ua x− = вперёд; fa x− = сгиб локтя вперёд; fa z+ (при ua z≈90) = предплечье вверх;
// spine/chest/neck/head x+ = наклон вперёд/вниз; shin x+ = сгиб колена.

const sym = (o) => { const r = {}; for (const k in o) { r[k + 'L'] = o[k]; r[k + 'R'] = o[k]; } return r; };

export const POSES = {
  idle: { ...sym({ ua: [0, 0, 11], fa: [-10, 0, 0], th: [0, 0, 3] }), fistL: 0.5, fistR: 0.5, head: [4, 0, 0], neck: [2, 0, 0], chest: [2, 0, 0] },
  stern: { ...sym({ ua: [0, 0, 14], fa: [-6, 0, 0], th: [0, 0, 5] }), fistL: 0.8, fistR: 0.8, head: [10, 0, 0], neck: [6, 0, 0], chest: [4, 0, 0] },
  armsWide: { ...sym({ ua: [-8, 0, 112], fa: [-12, 0, 0], th: [0, 0, 4] }), fistL: 0, fistR: 0, spreadL: 1, spreadR: 1, head: [-14, 0, 0], neck: [-6, 0, 0], chest: [-8, 0, 0], spine: [-4, 0, 0] },
  flex: { ...sym({ ua: [0, 0, 88], fa: [0, 0, 100], th: [0, 0, 6] }), fistL: 1, fistR: 1, head: [-8, 0, 0], chest: [-5, 0, 0] },
  fistsChest: { ...sym({ ua: [-35, 0, 22], fa: [-115, 0, 0], th: [0, 0, 3] }), fistL: 1, fistR: 1, head: [6, 0, 0], chest: [8, 0, 0] },
  clasped: { ...sym({ ua: [-30, 0, 8], fa: [-85, 0, 0], th: [0, 0, 3] }), faL: [-85, 0, -40], faR: [-85, 0, -40], fistL: 0.7, fistR: 0.7, spine: [14, 0, 0], chest: [10, 0, 0], head: [-6, 0, 0] },
  stretch: { ...sym({ ua: [-78, 0, -18], fa: [-8, 0, -20], th: [0, 0, 4] }), fistL: 0, fistR: 0, spreadL: 0.3, spreadR: 0.3, head: [-4, 0, 0] },
  bowLean: { ...sym({ ua: [-25, 0, 8], fa: [-40, 0, 0], th: [-48, 0, 4], shin: [75, 0, 0], foot: [-30, 0, 0] }), spine: [30, 0, 0], chest: [28, 0, 0], neck: [-18, 0, 0], head: [-22, 0, 0], hipsY: -0.26, hipsZ: -0.1, fistL: 0.6, fistR: 0.6 },
  crouch: { ...sym({ ua: [-20, 0, 10], fa: [-30, 0, 0], th: [-80, 0, 8], shin: [115, 0, 0], foot: [-35, 0, 0] }), spine: [32, 0, 0], chest: [10, 0, 0], head: [-18, 0, 0], hipsY: -0.40, hipsZ: -0.10, fistL: 0.6, fistR: 0.6 },
  lift: { ...sym({ ua: [-72, 0, 10], fa: [-70, 0, 0], th: [0, 0, 4] }), fistL: 0.9, fistR: 0.9, chest: [-4, 0, 0], head: [2, 0, 0] },
  hipsHands: { ...sym({ ua: [10, 0, 35], fa: [-10, 0, -70], th: [0, 0, 5] }), fistL: 0.6, fistR: 0.6, head: [3, 0, 0] },
  point: { uaL: [-85, 0, 8], faL: [-5, 0, 0], uaR: [0, 0, 11], faR: [-10, 0, 0], fistL: 0.9, fistR: 0.5, head: [0, -8, 0], thL: [0, 0, 3], thR: [0, 0, 3] },
  shrug: { ...sym({ ua: [0, 0, 22], fa: [-60, 0, 0], th: [0, 0, 3] }), fistL: 0, fistR: 0, spreadL: 0.8, spreadR: 0.8, head: [0, 0, 6], chest: [0, 0, 0] },
};

// лицо: brow{y,tilt,arch}, lid, squint, gaze, mouth{open,wide,smile,teeth,tongue,round}, lines, sweat
export const EMOTIONS = {
  neutral: { browL: { y: 0, tilt: 0, arch: 0.4 }, browR: { y: 0, tilt: 0, arch: 0.4 }, lidL: 1, lidR: 1, squintL: 0, squintR: 0, gazeX: 0, gazeY: 0, mouth: { open: 0, wide: 0.5, smile: 0.1, teeth: 0, tongue: 0, round: 0 }, lines: 0, sweat: 0 },
  stern: { browL: { y: -0.3, tilt: 0.4 }, browR: { y: -0.3, tilt: 0.4 }, lidL: 0.82, lidR: 0.82, gazeY: -0.3, mouth: { open: 0, wide: 0.55, smile: -0.1 }, lines: 0.2 },
  laugh: { browL: { y: 0.5, tilt: -0.1 }, browR: { y: 0.5, tilt: -0.1 }, lidL: 0.9, lidR: 0.9, squintL: 0.5, squintR: 0.5, mouth: { open: 0.8, wide: 0.95, smile: 1, teeth: 1, tongue: 0.5 }, lines: 1 },
  shout: { browL: { y: 0.6, tilt: 0.2 }, browR: { y: 0.6, tilt: 0.2 }, lidL: 1, lidR: 1, mouth: { open: 0.95, wide: 0.7, smile: 0.4, teeth: 0.7, tongue: 0.6 }, lines: 0.6 },
  grit: { browL: { y: -0.4, tilt: 0.9 }, browR: { y: -0.4, tilt: 0.9 }, lidL: 0.5, lidR: 0.5, squintL: 0.4, squintR: 0.4, mouth: { open: 0.28, wide: 1, smile: -0.15, teeth: 1, tongue: 0 }, lines: 0.9, sweat: 1 },
  smug: { browL: { y: 0.2, tilt: -0.1 }, browR: { y: 0.2, tilt: -0.1 }, lidL: 0.05, lidR: 0.05, mouth: { open: 0, wide: 0.6, smile: 0.5 }, lines: 0.3 },
  joy: { browL: { y: 0.3 }, browR: { y: 0.3 }, lidL: 0.9, lidR: 0.9, squintL: 0.45, squintR: 0.45, mouth: { open: 0.1, wide: 0.9, smile: 1, teeth: 1 }, lines: 0.8 },
  surprise: { browL: { y: 1, tilt: -0.2, arch: 0.8 }, browR: { y: 1, tilt: -0.2, arch: 0.8 }, lidL: 1, lidR: 1, mouth: { open: 0.65, wide: 0.1, smile: 0, round: 1, teeth: 0 }, lines: 0 },
  sad: { browL: { y: 0.2, tilt: -0.9 }, browR: { y: 0.2, tilt: -0.9 }, lidL: 0.7, lidR: 0.7, gazeY: -0.4, mouth: { open: 0, wide: 0.4, smile: -0.9 }, lines: 0.5 },
  angry: { browL: { y: -0.5, tilt: 1 }, browR: { y: -0.5, tilt: 1 }, lidL: 0.75, lidR: 0.75, mouth: { open: 0.4, wide: 0.9, smile: -0.4, teeth: 1 }, lines: 0.9 },
  worry: { browL: { y: 0.3, tilt: -0.6 }, browR: { y: 0.3, tilt: -0.6 }, lidL: 0.95, lidR: 0.95, gazeX: 0.8, mouth: { open: 0.2, wide: 0.7, smile: -0.1, teeth: 0.6 }, lines: 0.4 },
  tired: { browL: { y: -0.2, tilt: -0.2 }, browR: { y: -0.2, tilt: -0.2 }, lidL: 0.45, lidR: 0.45, gazeY: -0.3, mouth: { open: 0.15, wide: 0.5, smile: -0.3 }, lines: 0.5, sweat: 0.7 },
  sideEye: { browL: { y: 0.1, tilt: 0.2 }, browR: { y: 0.1, tilt: 0.2 }, lidL: 0.8, lidR: 0.8, gazeX: 1, mouth: { open: 0, smile: 0.2 } },
};

export const VISEMES = {
  X: { open: 0.0, wide: 0.5, round: 0, teeth: 0, tongue: 0 },       // тишина
  A: { open: 0.85, wide: 0.55, round: 0, teeth: 0.35, tongue: 0.3 }, // а я
  E: { open: 0.5, wide: 0.9, round: 0, teeth: 0.9, tongue: 0.2 },    // е э
  I: { open: 0.28, wide: 1.0, round: 0, teeth: 1, tongue: 0.1 },     // и ы
  O: { open: 0.65, wide: 0.15, round: 1, teeth: 0, tongue: 0.2 },    // о ё
  U: { open: 0.32, wide: 0.0, round: 1, teeth: 0, tongue: 0 },       // у ю
  M: { open: 0.0, wide: 0.45, round: 0, teeth: 0, tongue: 0 },       // м б п
  F: { open: 0.14, wide: 0.6, round: 0, teeth: 0.9, tongue: 0 },     // ф в
  L: { open: 0.32, wide: 0.6, round: 0, teeth: 0.7, tongue: 0.9 },   // л н т д р
  S: { open: 0.14, wide: 0.8, round: 0, teeth: 1, tongue: 0 },       // с з ц ш щ ж ч
  K: { open: 0.35, wide: 0.55, round: 0, teeth: 0.3, tongue: 0.4 },  // к г х й
};

export function mergeFace(base, over, w = 1) {
  const out = JSON.parse(JSON.stringify(base));
  const rec = (o, b) => {
    for (const k in b) {
      if (b[k] && typeof b[k] === 'object') { o[k] = o[k] && typeof o[k] === 'object' ? o[k] : {}; rec(o[k], b[k]); }
      else if (typeof b[k] === 'number') o[k] = (o[k] ?? 0) + (b[k] - (o[k] ?? 0)) * w;
    }
  };
  rec(out, over);
  return out;
}
