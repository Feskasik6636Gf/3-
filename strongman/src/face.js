import { PALETTE as C } from './palette.js';

// Холст лица: 1024×1160 px = 0.30×0.34 м (3413 px/м), центр = центр головы. Рисуем в метрах.
export const FACE_W = 1024, FACE_H = 1582, FACE_HALF_W = 0.11, FACE_HALF_H = 0.17;
const PXM = 1024 / 0.22;
const SX = 0.68; // ширина лица (рисуем по «широким» координатам и сжимаем по X)

export const DEFAULT_FACE = {
  // брови: y — подъём, tilt — наклон (+ = внутренние концы вниз, злость), arch — изгиб
  browL: { y: 0, tilt: 0, arch: 0.4 }, browR: { y: 0, tilt: 0, arch: 0.4 },
  lidL: 1, lidR: 1,           // открытость глаз 0..1 (0 закрыт)
  squintL: 0, squintR: 0,     // прищур снизу (улыбка глазами)
  gazeX: 0, gazeY: 0,         // -1..1
  mouth: { open: 0.0, wide: 0.5, smile: 0.2, teeth: 0.0, tongue: 0.0, round: 0 },
  lines: 0.0,                 // носогубные складки/морщинки 0..1
  sweat: 0,
};

const dark = '#2A1618';

function path(ctx, pts, close) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
}
function curve(ctx, a, c, b) { ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]); }

export function paintFace(ctx, f) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, FACE_W, FACE_H);
  // метры → пиксели (ось y вверх)
  ctx.setTransform(PXM * SX, 0, 0, -PXM, FACE_W / 2, FACE_H / 2);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const lw = (m) => { ctx.lineWidth = m; };

  // ---------- лоб/щёки: морщины ----------
  ctx.strokeStyle = 'rgba(122,60,60,0.55)'; lw(0.0016);
  const raise = Math.max(0, (f.browL.y + f.browR.y) * 0.5);
  for (let i = 0; i < 3; i++) {
    const y = 0.105 + i * 0.014 + raise * 0.01;
    ctx.beginPath(); ctx.moveTo(-0.045, y); ctx.quadraticCurveTo(0, y + 0.004, 0.045, y); ctx.globalAlpha = 0.25 + raise * 1.2 + (i === 0 ? 0.2 : 0); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // ---------- тени (ключевой свет слева → мягкая тень справа, как в референсе) ----------
  ctx.fillStyle = 'rgba(150,92,92,0.32)';
  ctx.beginPath(); ctx.moveTo(0.040, 0.040); ctx.quadraticCurveTo(0.100, 0.030, 0.118, -0.030); ctx.lineTo(0.104, -0.062); ctx.quadraticCurveTo(0.070, -0.026, 0.048, -0.020); ctx.quadraticCurveTo(0.046, 0.016, 0.040, 0.040); ctx.fill();
  // ---------- глаза ----------
  for (const s of [1, -1]) {
    const lid = s > 0 ? f.lidL : f.lidR, sq = s > 0 ? f.squintL : f.squintR;
    const ex = 0.054 * s, ey = 0.026;
    const w = 0.026, h = 0.0150 * Math.max(0.02, lid) * (1 - sq * 0.35);
    // кожа вокруг: тёмные мешки
    ctx.strokeStyle = 'rgba(150,92,84,0.75)'; lw(0.0018);
    ctx.beginPath(); ctx.moveTo(ex - w * 0.9, ey - 0.014 - sq * 0.004); ctx.quadraticCurveTo(ex, ey - 0.020 + sq * 0.006, ex + w * 0.9, ey - 0.012 - sq * 0.004); ctx.stroke();
    // лучики у внешнего угла
    ctx.strokeStyle = 'rgba(122,70,70,0.7)'; lw(0.0013);
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(ex + s * (w + 0.002), ey + 0.002 - k * 0.004); ctx.lineTo(ex + s * (w + 0.010 + sq * 0.004), ey + 0.006 - k * 0.006 + 0.002); ctx.stroke(); }
    // белок
    const topY = ey + h * (1.0 + sq * 0.2), botY = ey - h * (0.9 - sq * 0.35);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(ex - w, ey); ctx.quadraticCurveTo(ex, topY + h * 0.9, ex + w, ey - 0.001); ctx.quadraticCurveTo(ex, botY - h * 0.6, ex - w, ey); ctx.closePath();
    ctx.fillStyle = '#EDE6DD'; ctx.fill(); ctx.clip();
    // радужка
    const ix = ex + f.gazeX * w * 0.45 * (s > 0 ? 1 : 1), iy = ey + f.gazeY * h * 0.5, ir = 0.0105;
    ctx.beginPath(); ctx.ellipse(ix, iy, ir / SX, ir, 0, 0, Math.PI * 2); ctx.fillStyle = C.iris; ctx.fill();
    ctx.beginPath(); ctx.ellipse(ix, iy, ir * 0.48 / SX, ir * 0.48, 0, 0, Math.PI * 2); ctx.fillStyle = '#1B2430'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(ix - ir * 0.3 / SX, iy + ir * 0.3, ir * 0.18 / SX, ir * 0.18, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    // тень от века
    ctx.fillStyle = 'rgba(120,70,70,0.35)'; ctx.fillRect(ex - w, ey + h * 0.2, w * 2, h * 1.5);
    ctx.restore();
    // верхнее веко (толстая линия) и нижнее
    ctx.strokeStyle = dark; lw(0.0030);
    ctx.beginPath(); ctx.moveTo(ex - w - 0.002, ey - 0.001); ctx.quadraticCurveTo(ex, topY + h * 0.9, ex + w + 0.002, ey - 0.002); ctx.stroke();
    lw(0.0014); ctx.strokeStyle = 'rgba(60,25,28,0.8)';
    ctx.beginPath(); ctx.moveTo(ex - w, ey); ctx.quadraticCurveTo(ex, botY - h * 0.6, ex + w, ey - 0.001); ctx.stroke();
  }

  // ---------- брови ----------
  for (const s of [1, -1]) {
    const b = s > 0 ? f.browL : f.browR;
    const ix = 0.012 * s, ox = 0.088 * s;               // внутренний / внешний конец
    const baseY = 0.056 + b.y * 0.020;
    const iy = baseY - b.tilt * 0.012, oy = baseY + 0.004 + b.tilt * 0.008 - 0.004;
    const my = (iy + oy) / 2 + 0.010 * b.arch;
    const th = 0.0135;
    ctx.beginPath();
    ctx.moveTo(ix, iy - th * 0.5);
    ctx.quadraticCurveTo((ix + ox) / 2, my + th, ox, oy);
    ctx.quadraticCurveTo((ix + ox) / 2, my - th * 0.4, ix, iy - th * 0.5 - 0.003);
    ctx.closePath();
    ctx.fillStyle = C.brow; ctx.fill();
    ctx.strokeStyle = 'rgba(58,22,24,0.85)'; lw(0.0013); ctx.stroke();
  }

  // ---------- нос (тени; объём делает 3D-нос) ----------
  ctx.fillStyle = 'rgba(162,105,96,0.85)';
  ctx.beginPath(); ctx.moveTo(-0.020, -0.030); ctx.quadraticCurveTo(0, -0.040, 0.020, -0.030); ctx.quadraticCurveTo(0.010, -0.018, 0, -0.020); ctx.quadraticCurveTo(-0.010, -0.018, -0.020, -0.030); ctx.fill();
  ctx.strokeStyle = 'rgba(60,25,28,0.8)'; lw(0.0016);
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(0.011 * s, -0.026); ctx.quadraticCurveTo(0.019 * s, -0.031, 0.021 * s, -0.022); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(130,78,72,0.8)'; lw(0.0018);
  ctx.beginPath(); ctx.moveTo(-0.020, 0.030); ctx.quadraticCurveTo(-0.014, -0.005, -0.024, -0.022); ctx.stroke();

  // ---------- носогубные складки ----------
  if (f.lines > 0.02) {
    ctx.strokeStyle = `rgba(98,50,48,${0.35 + 0.5 * f.lines})`; lw(0.0018);
    for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(0.030 * s, -0.012); ctx.quadraticCurveTo(0.050 * s, -0.035, 0.050 * s + 0.004 * s, -0.060); ctx.stroke(); }
  }

  // ---------- усы + рот ----------
  const m = f.mouth;
  const cy = -0.082 - m.open * 0.004;
  const halfW = 0.026 + m.wide * 0.040;
  const lift = m.smile * 0.016;
  const openH = m.open * 0.052;
  // усы
  ctx.beginPath();
  ctx.moveTo(-0.060, -0.030); ctx.quadraticCurveTo(0, -0.022, 0.060, -0.030);
  ctx.quadraticCurveTo(0.070, -0.045, halfW + 0.012, cy + lift + 0.008);
  ctx.lineTo(-halfW - 0.012, cy + lift + 0.008);
  ctx.quadraticCurveTo(-0.070, -0.045, -0.060, -0.030);
  ctx.closePath();
  ctx.fillStyle = C.beard; ctx.fill();
  ctx.strokeStyle = 'rgba(60,16,25,0.55)'; lw(0.0022); ctx.beginPath(); ctx.moveTo(-0.060, -0.032); ctx.quadraticCurveTo(0, -0.026, 0.060, -0.032); ctx.stroke();

  // губы / открытый рот
  const topEdge = (x) => { // верхняя линия (низ усов)
    const t = Math.abs(x) / halfW; return cy + lift * t * t * 1.2 + 0.004 * (1 - t);
  };
  const N = 18;
  const top = [], bot = [];
  for (let i = 0; i <= N; i++) {
    const x = -halfW + (2 * halfW * i) / N, t = Math.abs(x) / halfW;
    top.push([x, topEdge(x) + (1 - t * t) * 0.004]);
    const sag = (1 - t * t) * openH * (m.round ? 1.0 : 1.0);
    bot.push([x, topEdge(x) + 0.0 - sag - (m.open < 0.05 ? 0.0015 : 0)]);
  }
  ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]);
  for (const p of top) ctx.lineTo(p[0], p[1]);
  for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
  ctx.closePath();
  if (m.open > 0.04) {
    ctx.fillStyle = C.mouthIn; ctx.fill();
    ctx.save(); ctx.clip();
    if (m.tongue > 0) { ctx.fillStyle = C.tongue; ctx.beginPath(); ctx.ellipse(0, cy - openH * 0.95, halfW * 0.55, openH * 0.38 * m.tongue + 0.002, 0, 0, Math.PI * 2); ctx.fill(); }
    if (m.teeth > 0) {
      ctx.fillStyle = C.teeth;
      const th = Math.min(openH * 0.55, 0.020) * (0.5 + 0.5 * m.teeth);
      ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1] + 0.004);
      for (const p of top) ctx.lineTo(p[0], p[1] + 0.001);
      for (let i = N; i >= 0; i--) ctx.lineTo(top[i][0], top[i][1] - th * (1 - Math.pow(Math.abs(top[i][0]) / halfW, 3) * 0.5));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,100,90,0.8)'; lw(0.0009);
      for (let i = -4; i <= 4; i++) { const x = (i / 4.5) * halfW * 0.85; ctx.beginPath(); ctx.moveTo(x, topEdge(x) + 0.001); ctx.lineTo(x, topEdge(x) - th * 0.95); ctx.stroke(); }
      if (m.teeth > 0.6 && openH > 0.03) { // нижние зубы
        ctx.fillStyle = C.teeth; ctx.beginPath(); ctx.moveTo(bot[3][0], bot[3][1]); for (let i = 3; i <= N - 3; i++) ctx.lineTo(bot[i][0], bot[i][1]); for (let i = N - 3; i >= 3; i--) ctx.lineTo(bot[i][0], bot[i][1] + 0.008); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    ctx.strokeStyle = C.outline; lw(0.0026);
    ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]); for (const p of top) ctx.lineTo(p[0], p[1]); for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]); ctx.closePath(); ctx.stroke();
    // нижняя губа (бликом)
    ctx.strokeStyle = 'rgba(150,70,80,0.55)'; lw(0.003);
    ctx.beginPath(); ctx.moveTo(bot[4][0], bot[4][1] - 0.004); for (let i = 4; i <= N - 4; i++) ctx.lineTo(bot[i][0], bot[i][1] - 0.004); ctx.stroke();
  } else {
    ctx.strokeStyle = C.outline; lw(0.0030);
    ctx.beginPath(); ctx.moveTo(-halfW, cy + lift); ctx.quadraticCurveTo(0, cy - 0.006 - lift * 0.4, halfW, cy + lift); ctx.stroke();
  }

  if (f.sweat > 0.01) { // капли пота на лбу
    ctx.fillStyle = `rgba(235,240,255,${0.8 * f.sweat})`;
    for (const [x, y] of [[-0.075, 0.100], [0.082, 0.085], [0.03, 0.12]]) { ctx.beginPath(); ctx.ellipse(x, y, 0.004, 0.006, 0, 0, Math.PI * 2); ctx.fill(); }
  }
}
