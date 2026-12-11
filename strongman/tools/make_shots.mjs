// Генерирует shots.json «как в референсах»: node tools/make_shots.mjs > tools/shots_ref.json
const S = (name, ref, w, h, cam, state, extra = {}) => ({ name, ref, w, h, cam, state, ...extra });
const shots = [
  S('213_stand_stern', '16_kadr213', 650, 905, { pos: [0, 1.0, 3.5], look: [0, 1.18, 0], fov: 30 }, { pose: 'stern', emotion: 'stern', look: { pitch: 6 }, t: 0.2, blink: false }),
  S('222_laugh_close', '17_kadr222', 650, 955, { pos: [0, 1.62, 1.35], look: [0, 1.55, 0], fov: 30 }, { pose: 'idle', emotion: 'laugh', t: 0.2, blink: false }),
  S('223_joy_tilt', '18_kadr223', 900, 1080, { pos: [0.1, 1.68, 0.95], look: [0, 1.66, 0], fov: 30 }, { pose: 'idle', emotion: 'joy', look: { yaw: 18, roll: -12, pitch: -4 }, gaze: { x: 0.2, y: -0.3 }, t: 0.2, blink: false }),
  S('025_arms_wide', '02_kadr25', 1100, 880, { pos: [0, 1.2, 4.0], look: [0, 1.25, 0], fov: 30 }, { pose: 'armsWide', emotion: 'shout', t: 0.2, blink: false }),
  S('028_back_walk', '04_kadr28', 650, 980, { pos: [0, 1.15, 3.6], look: [0, 1.0, 0], fov: 30 }, { pose: 'idle', walk: { speed: 0.4, phase: 0.2 }, t: 0.2 }, { rootRot: Math.PI }),
  S('162_back_stand', '12_kadr162', 650, 830, { pos: [0, 1.2, 3.0], look: [0, 1.3, 0], fov: 30 }, { pose: 'idle', t: 0.2 }, { rootRot: Math.PI }),
  S('229_profile', '19_kadr229', 720, 1030, { pos: [0, 1.15, 3.9], look: [0, 1.2, 0], fov: 30 }, { pose: 'idle', emotion: 'smug', t: 0.2, blink: false }, { rootRot: -Math.PI / 2 }),
  S('197_flex', '14_kadr197', 750, 780, { pos: [0, 1.25, 4.4], look: [0, 1.25, 0], fov: 30 }, { pose: 'flex', emotion: 'shout', t: 0.2, blink: false }),
  S('193_run', '13_kadr193', 800, 1030, { pos: [0.6, 0.9, 4.2], look: [0, 1.0, 0], fov: 30 }, { pose: 'fistsChest', emotion: 'grit', walk: { speed: 1, phase: 0.15 }, t: 0.2, blink: false }),
  S('036_clasped', '08_kadr36', 575, 580, { pos: [0, 1.4, 2.6], look: [0, 1.3, 0], fov: 30 }, { pose: 'clasped', emotion: 'worry', t: 0.2, blink: false }),
  S('035_bow_lean', '07_kadr35', 950, 805, { pos: [0, 1.0, 4.0], look: [0, 0.95, 0], fov: 30 }, { pose: 'bowLean', emotion: 'tired', t: 0.2, blink: false }, { rootRot: Math.PI / 2 }),
  S('029_crouch', '05_kadr29', 850, 1080, { pos: [0, 0.35, 3.0], look: [0, 0.4, 0], fov: 30 }, { pose: 'crouch', t: 0.2 }, { rootRot: -Math.PI / 2 }),
];
console.log(JSON.stringify(shots, null, 1));
