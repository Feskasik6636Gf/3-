// Наборы для просмотра: поз (полный рост) и эмоций (крупный план). node tools/make_sheets.mjs
import fs from 'node:fs';
const poses = ['idle', 'stern', 'armsWide', 'flex', 'fistsChest', 'clasped', 'stretch', 'bowLean', 'crouch', 'lift', 'hipsHands', 'point', 'shrug'];
const emos = ['neutral', 'stern', 'laugh', 'shout', 'grit', 'smug', 'joy', 'surprise', 'sad', 'angry', 'worry', 'tired', 'sideEye'];
const A = poses.map((p) => ({ name: `pose_${p}`, w: 420, h: 560, cam: { pos: [0, 1.0, 5.2], look: [0, 0.95, 0], fov: 30 }, state: { pose: p, emotion: p === 'armsWide' || p === 'flex' ? 'shout' : p === 'crouch' || p === 'bowLean' ? 'grit' : 'neutral', t: 0.2, blink: false }, pixelRatio: 1 }));
const B = emos.map((e) => ({ name: `emo_${e}`, w: 420, h: 420, cam: { pos: [0.05, 1.67, 1.0], look: [0, 1.66, 0], fov: 30 }, state: { pose: 'idle', emotion: e, look: { yaw: 8, pitch: 0 }, t: 0.2, blink: false } }));
const W = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map((ph, i) => ({ name: `walk_${i}`, w: 300, h: 560, cam: { pos: [3.2, 1.0, 3.2], look: [0, 0.95, 0], fov: 30 }, state: { pose: 'idle', walk: { speed: 0.35, phase: ph }, emotion: 'stern', t: 0.2, blink: false } }));
const R = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map((ph, i) => ({ name: `run_${i}`, w: 300, h: 560, cam: { pos: [3.4, 1.0, 3.0], look: [0, 0.95, 0], fov: 30 }, state: { pose: 'fistsChest', walk: { speed: 1, phase: ph }, emotion: 'grit', t: 0.2, blink: false } }));
const V = ['X', 'A', 'E', 'I', 'O', 'U', 'M', 'F', 'L', 'S'].map((v) => ({ name: `vis_${v}`, w: 300, h: 300, cam: { pos: [0.0, 1.67, 0.9], look: [0, 1.66, 0], fov: 30 }, state: { pose: 'idle', emotion: 'neutral', t: 0.2, blink: false, speech: { track: [{ t: 0, v }, { t: 1, v }], t: 0.5 } } }));
fs.writeFileSync('tools/shots_sheets.json', JSON.stringify([...A, ...B, ...W, ...R, ...V], null, 1));
