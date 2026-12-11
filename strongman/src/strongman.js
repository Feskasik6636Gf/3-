import * as THREE from 'three';
import { buildStrongman, DIM } from './build.js';
import { POSES, EMOTIONS, VISEMES, mergeFace } from './library.js';
import { textToVisemes, sampleTrack } from './lipsync.js';

const D = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

// кости, у которых вращение применяется БЕЗ зеркала на правой стороне (корни зеркальных цепочек)
const MIRROR_ROT = new Set(['thR']);

/**
 * Strongman — персонаж «Штангист».
 * Детерминированный: evaluate(state) полностью задаёт кадр (удобно для Remotion: t = frame/fps).
 *
 * state = {
 *   t,                       // время, сек (для моргания/дыхания/ходьбы)
 *   pose, poseB, blend,      // имя позы (см. POSES), вторая поза и смесь 0..1
 *   walk: {speed, phase},    // ходьба: speed 0..1 (0 — стоит, 1 — бег), phase в циклах
 *   emotion, emotionB, emotionBlend, // имя эмоции (см. EMOTIONS)
 *   look: {yaw, pitch, roll},// поворот головы, градусы
 *   gaze: {x, y},            // взгляд -1..1
 *   speech: {track, t} | {text, start, dur, t} | {amp},  // липсинк
 *   blink: true|false,       // авто-моргание (по умолчанию true)
 *   turn: градусы            // поворот всего тела вокруг Y
 * }
 */
export class Strongman {
  constructor() {
    const b = buildStrongman();
    this.root = b.root; this.bones = b.bones; this._face = b.face; this._redraw = b.redrawFace; this.mats = b.mats;
    this._base = {};
    this._lastFaceKey = '';
    this.root.traverse((o) => { if (o.name) this._base[o.name] = o.rotation.clone(); });
  }

  _poseValue(name) { return POSES[name] ?? POSES.idle; }

  _applyPose(P, t, walkState) {
    const B = this.bones;
    // сбросить вращения
    for (const k in B) { const o = B[k]; if (o?.isObject3D) o.rotation.set(0, 0, 0); }
    B.handL.scale.setScalar(1.3); B.handR.scale.setScalar(1.3);
    B.hips.position.set(0, DIM.hipsY + (P.hipsY ?? 0), P.hipsZ ?? 0);
    const set = (name, v) => { const o = B[name]; if (!o || !v) return; let [x, y, z] = v; if (name.endsWith('R') && MIRROR_ROT.has(name)) { y = -y; z = -z; } o.rotation.set(x * D, y * D, z * D); };
    for (const key in P) {
      if (['hipsY', 'hipsZ', 'fistL', 'fistR', 'spreadL', 'spreadR'].includes(key)) continue;
      set(key, P[key]);
    }
    // кулаки / раскрытые ладони
    for (const side of ['L', 'R']) {
      const fist = P['fist' + side] ?? 0.35, spread = P['spread' + side] ?? 0;
      const fs = B['fingers' + side];
      fs.forEach(([a, b], i) => {
        a.rotation.z = -(fist * 1.5 - 0.0) * 0.9 + 0.08; b.rotation.z = -(fist * 1.75);
        a.rotation.x = (i - 1.5) * spread * 0.18;
      });
      const [t1, t2] = B['thumb' + side];
      t1.rotation.z = 0.5 - fist * 0.75; t1.rotation.x = -fist * 0.45; t2.rotation.z = -fist * 0.9;
    }
  }

  evaluate(s = {}) {
    const t = s.t ?? 0;
    const B = this.bones;
    // ---- поза ----
    let P = this._poseValue(s.pose ?? 'idle');
    if (s.poseB) P = blendPose(P, this._poseValue(s.poseB), ease(Math.min(1, Math.max(0, s.blend ?? 0))));
    this._applyPose(P, t);

    // ---- дыхание ----
    const br = Math.sin(t * 2.2) * 0.5 + 0.5;
    B.chest.scale.set(1 + br * 0.012, 1 + br * 0.008, 1 + br * 0.015);
    B.chest.rotation.x += -br * 0.012;

    // ---- ходьба/бег ----
    if (s.walk && s.walk.speed > 0.001) this._applyWalk(s.walk.speed, s.walk.phase ?? t * 0.9);

    // ---- голова ----
    const L = s.look ?? {};
    B.neck.rotation.x += (L.pitch ?? 0) * D * 0.4; B.neck.rotation.y += (L.yaw ?? 0) * D * 0.45; B.neck.rotation.z += (L.roll ?? 0) * D * 0.4;
    B.head.rotation.x += (L.pitch ?? 0) * D * 0.6; B.head.rotation.y += (L.yaw ?? 0) * D * 0.55; B.head.rotation.z += (L.roll ?? 0) * D * 0.6;
    this.root.rotation.y = (s.turn ?? 0) * D;

    // ---- лицо ----
    let F = EMOTIONS[s.emotion ?? 'neutral'] ?? EMOTIONS.neutral;
    F = mergeFace(EMOTIONS.neutral, F, 1);
    if (s.emotionB) F = mergeFace(F, mergeFace(EMOTIONS.neutral, EMOTIONS[s.emotionB] ?? {}, 1), s.emotionBlend ?? 0.5);
    F = JSON.parse(JSON.stringify(F));
    if (s.gaze) { F.gazeX = s.gaze.x ?? 0; F.gazeY = s.gaze.y ?? 0; }
    // моргание
    if (s.blink !== false) {
      const k = blinkAmount(t);
      F.lidL *= 1 - k; F.lidR *= 1 - k;
    }
    // липсинк
    if (s.speech) {
      const v = this._visemeAt(s.speech);
      if (v) {
        const m = F.mouth, w = v.weight ?? 1;
        for (const key of ['open', 'wide', 'round', 'teeth', 'tongue']) m[key] = lerp(m[key] ?? 0, v[key] ?? 0, w);
        m.smile = lerp(m.smile, v.smile ?? m.smile, 0.3);
      }
    }
    const key = JSON.stringify(F);
    if (key !== this._lastFaceKey) { Object.assign(this._face, F); this._redraw(); this._lastFaceKey = key; }
    return this;
  }

  _visemeAt(sp) {
    if (sp.amp != null) { const a = Math.min(1, Math.max(0, sp.amp)); return { open: a * 0.85, wide: 0.45, round: 0, teeth: a > 0.4 ? 0.6 : 0.2, tongue: a * 0.3, weight: 1 }; }
    let track = sp.track;
    if (!track && sp.text) { track = sp._cache ??= textToVisemes(sp.text, sp.start ?? 0, sp.dur ?? 2); }
    if (!track) return null;
    const tt = sp.t ?? 0;
    return sampleTrack(track, tt, VISEMES);
  }

  _applyWalk(speed, phase) {
    const B = this.bones;
    const run = Math.max(0, (speed - 0.5) * 2);                  // 0 — шаг, 1 — бег
    const A = lerp(26, 55, run) * (0.4 + 0.6 * Math.min(1, speed * 2));
    const ph = phase * Math.PI * 2;
    const s = Math.sin(ph), c = Math.cos(ph);
    const addR = (name, x = 0, y = 0, z = 0) => { const o = B[name]; o.rotation.x += x * D; o.rotation.y += y * D; o.rotation.z += z * D; };
    // ноги
    for (const [side, sg] of [['L', 1], ['R', -1]]) {
      const ps = Math.sin(ph + (sg < 0 ? Math.PI : 0)), pc = Math.cos(ph + (sg < 0 ? Math.PI : 0));
      addR('th' + side, -A * ps, 0, 0);
      const knee = (lerp(12, 80, run)) * Math.max(0, pc) + (lerp(6, 14, run));
      addR('shin' + side, knee * (1 - 0.3 * Math.max(0, ps)), 0, 0);
      addR('foot' + side, -knee * 0.25 + 8 * Math.max(0, -ps), 0, 0);
      // руки в противофазе
      addR('ua' + side, A * 0.9 * ps * (sg > 0 ? 1 : 1), 0, 0);
      addR('fa' + side, -(lerp(10, 80, run)) - 12 * Math.max(0, -ps), 0, 0);
    }
    B.hips.position.y += -Math.abs(c) * lerp(0.025, 0.06, run) + 0.01;
    B.hips.rotation.y += s * 6 * D * (1 - run * 0.5);
    B.spine.rotation.y += -s * 8 * D; B.spine.rotation.x += lerp(2, 14, run) * D;
    B.chest.rotation.z += c * 2 * D; B.head.rotation.y += s * 3 * D;
    B.hips.position.x = s * 0.01;
  }
}

function blendPose(A, Bp, t) {
  const out = {};
  const keys = new Set([...Object.keys(A), ...Object.keys(Bp)]);
  for (const k of keys) {
    const a = A[k], b = Bp[k];
    if (Array.isArray(a ?? b)) { const aa = a ?? POSES.idle[k] ?? [0, 0, 0], bb = b ?? POSES.idle[k] ?? [0, 0, 0]; out[k] = aa.map((v, i) => lerp(v, bb[i], t)); }
    else out[k] = lerp(a ?? POSES.idle[k] ?? 0, b ?? POSES.idle[k] ?? 0, t);
  }
  return out;
}

// детерминированное моргание: раз в ~3.4 с, длительность 0.16 с
function blinkAmount(t) {
  const period = 3.4, d = 0.16;
  const n = Math.floor(t / period), jitter = (Math.sin(n * 12.9898) * 43758.5453 % 1 + 1) % 1;
  const start = n * period + jitter * 2.2 + 0.3, x = (t - start) / d;
  if (x < 0 || x > 1) return 0;
  return x < 0.4 ? x / 0.4 : 1 - (x - 0.4) / 0.6;
}
