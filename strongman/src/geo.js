import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Лофт по эллиптическим сечениям. rings: [{y,a,b,cx,cz}] (a — полуось по X, b — по Z). Концы закрываются. */
export function loft(rings, seg = 40) {
  const R = rings, n = R.length, W = seg + 1, pos = [], idx = [];
  for (const r of R) for (let j = 0; j <= seg; j++) {
    const t = (j / seg) * Math.PI * 2;
    pos.push((r.cx ?? 0) + Math.sin(t) * r.a, r.y, (r.cz ?? 0) + Math.cos(t) * r.b);
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  for (const [row, flip] of [[0, true], [n - 1, false]]) {
    const c = pos.length / 3; pos.push(R[row].cx ?? 0, R[row].y, R[row].cz ?? 0);
    for (let j = 0; j < seg; j++) { const a = row * W + j, b = a + 1; flip ? idx.push(c, a, b) : idx.push(c, b, a); }
  }
  // ориентация: объём должен быть положительным
  let vol = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const [i0, i1, i2] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const ax = pos[i0], ay = pos[i0 + 1], az = pos[i0 + 2], bx = pos[i1], by = pos[i1 + 1], bz = pos[i1 + 2], cx = pos[i2], cy = pos[i2 + 1], cz = pos[i2 + 2];
    vol += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  if (vol < 0) for (let t = 0; t < idx.length; t += 3) { const x = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = x; }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g = mergeVertices(g, 1e-5);
  g.computeVertexNormals();
  return g;
}

/** Суперэллипсоид (скруглённая коробка): k<1 — квадратнее */
export function superEllipsoid(rx, ry, rz, k = 0.7, { ky = k, wSeg = 40, hSeg = 28, mod } = {}) {
  let g = new THREE.SphereGeometry(1, wSeg, hSeg);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const p = g.attributes.position;
  const f = (t, kk) => Math.sign(t) * Math.pow(Math.abs(t), kk);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let X = rx * f(x, k), Y = ry * f(y, ky), Z = rz * f(z, k);
    if (mod) { const o = mod(X, Y, Z, x, y, z); X = o[0]; Y = o[1]; Z = o[2]; }
    p.setXYZ(i, X, Y, Z);
  }
  g = mergeVertices(g, 1e-5);
  g.computeVertexNormals();
  return g;
}

/** Плоская проекция лица на переднюю часть головы (для декаля лица) */
export function facePatch(rx, ry, rz, k, halfW, halfH, uvW = halfW, uvH = halfH, zFn = null, nx = 72, ny = 72) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / ny;
    const x = (u - 0.5) * 2 * halfW, y = (0.5 - v) * 2 * halfH;
    let dx = Math.sign(x) * Math.pow(Math.min(Math.abs(x) / rx, 1), 1 / k);
    let dy = Math.sign(y) * Math.pow(Math.min(Math.abs(y) / ry, 1), 1 / k);
    const rr = Math.max(0, 1 - dx * dx - dy * dy);
    const z = zFn ? zFn(x, y) : rz * Math.pow(Math.sqrt(rr), k);
    pos.push(x, y, z); uv.push(0.5 + x / (2 * uvW), 0.5 + y / (2 * uvH));
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
