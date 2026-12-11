import * as THREE from 'three';
import { PALETTE as C } from './palette.js';
import { toonMaterial, toonMesh, SHARED } from './toon.js';
import { loft, superEllipsoid, facePatch } from './geo.js';
import { paintFace, DEFAULT_FACE, FACE_W, FACE_H, FACE_HALF_W, FACE_HALF_H } from './face.js';

// Размеры (м). Рост ≈ 1.92. Лево персонажа = +X, лицо смотрит в +Z.
export const DIM = {
  hipsY: 0.90, chestY: 0.07, neckY: 0.50, headY: 0.075, shoulderX: 0.29, shoulderY: 0.31,
  upperArm: 0.30, foreArm: 0.27, thigh: 0.41, shin: 0.40, hipX: 0.125,
  head: { rx: 0.092, ry: 0.140, rz: 0.108, k: 0.62 },
};

const G = (name) => { const g = new THREE.Group(); g.name = name; return g; };
const add = (parent, child, x = 0, y = 0, z = 0) => { child.position.set(x, y, z); parent.add(child); return child; };

// ---------- GLSL-поверхности ----------
const SK = {
  // торс: синее трико / кожа. Локальные координаты chest: y=0 талия, +z спереди
  torso: /* glsl */`
    vec4 surface(vec3 p, vec3 n, vec2 uv){
      float ax = abs(p.x); float blue = 1.0; float mul = 1.0;
      if(p.z > 0.0){ if(p.y > 0.19 + 10.0*ax*ax) blue = 0.0; if(ax > 0.30 - max(0.0,p.y-0.15)*0.32 && p.y > 0.10) blue = 0.0; }
      else { float inner = 0.0; if(p.y > 0.27 + 16.0*ax*ax) blue = 0.0; float outer = 0.30 - max(0.0,p.y-0.15)*0.32; if(ax > outer && p.y>0.09) blue = 0.0; }
      g_m2 = blue;
      // линии под грудью и пресс
      if(blue < 0.5 && p.z>0.0){ float c = abs(p.y - (0.30 - 2.2*ax*ax*0.0 - 0.0) - 0.0); float L = abs(p.y-(0.22+0.5*ax) ); if(L<0.004 && ax>0.02 && ax<0.26) mul=0.78; if(ax<0.004 && p.y>0.10 && p.y<0.36) mul=0.8; }
      if(blue > 0.5 && p.z>0.0){ float L = abs(p.y-(0.16+0.4*ax)); if(L<0.003 && ax>0.03&&ax<0.2) mul=0.8; }
      return vec4(vec3(mul),1.0);
    }`,
  armUpper: /* glsl */`
    vec4 surface(vec3 p, vec3 n, vec2 uv){
      float mul=1.0;
      // мышечная линия трицепса/дельты
      float l = abs(p.x*0.0 + p.z - (0.012 + 0.0*p.y)); 
      if(p.y<-0.04 && p.y>-0.24 && l<0.004 && p.x<0.0) mul=0.62;
      // веснушки/мел-точки
      float d = vn(p.xy*90.0+p.z*70.0);
      if(d>0.93 && p.y<-0.05 && p.y>-0.24) { g_m2=1.0; }
      return vec4(vec3(mul),1.0);
    }`,
  foreArm: /* glsl */`
    vec4 surface(vec3 p, vec3 n, vec2 uv){
      float edge = -0.10 - 0.05*vn(p.xz*28.0+vec2(3.0,1.0)) - 0.03*vn(p.xz*60.0);
      if(p.y < edge) g_m2 = 1.0;
      float d = vn(p.xy*110.0+p.z*80.0);
      if(d>0.94 && p.y>-0.12) g_m2 = 1.0;
      return vec4(1.0);
    }`,
  shorts: /* glsl */`
    vec4 surface(vec3 p, vec3 n, vec2 uv){
      g_m2 = 0.0; float mul=1.0;
      if(p.y < HEM + 0.014 && p.y > HEM + 0.001) g_m2 = 1.0;
      return vec4(vec3(mul),1.0);
    }`,
  hair: /* glsl */`
    vec4 surface(vec3 p, vec3 n, vec2 uv){
      // низ волос: срез линии роста (спереди высоко, сзади низко)
      float hl = mix(0.098, -0.045, smoothstep(0.02,-0.06,p.z));
      hl += 0.02*smoothstep(0.05,0.085,abs(p.x));            // виски
      if(p.y < hl) discard;
      float mul = 1.0;
      float blob = smoothstep(0.0,1.0, (p.y-0.06)*20.0) * smoothstep(0.02,-0.06, p.x);
      { float d = length(vec2((p.x+0.035)*1.3, (p.y-0.10)*1.4)); if(p.z>0.0 && d<0.06) g_m2 = smoothstep(0.062,0.058,d); }
      return vec4(vec3(mul),1.0);
    }`,
  beard: /* glsl */`
    vec4 surface(vec3 p, vec3 n, vec2 uv){
      // верхняя граница бороды: под носом спереди, к ушам поднимается (бакенбарды)
      float side = smoothstep(0.04,0.088,abs(p.x));
      float cut = mix(-0.020, 0.030, side);
      if(p.z < -0.02 && p.y > -0.02) discard;               // сзади борода не закрывает затылок (там волосы/шея)
      if(p.y > cut) discard;
      float mul=1.0; g_m2=0.0;
      if(p.y < -0.12 && p.z>0.0) g_m2 = 1.0;
      return vec4(vec3(mul),1.0);
    }`,
  shoe: /* glsl */`
    vec4 surface(vec3 p, vec3 n, vec2 uv){
      g_m2=0.0;
      // синяя полоска сбоку
      float s = abs(p.x); if(s>0.05 && s<0.06 && p.y>-0.01) g_m2=1.0;
      return vec4(1.0);
    }`,
};

function mat(base, shade, deep, surface, extra = {}) { return toonMaterial({ base, shade, deep, surface, ...extra }); }

/** Строит персонажа. Возвращает { root, bones, face, setFace, mats } */
export function buildStrongman() {
  const root = G('strongman');
  const bones = {};
  const B = (name, parent, x = 0, y = 0, z = 0) => { const g = G(name); bones[name] = g; add(parent, g, x, y, z); return g; };

  const skinM  = () => toonMaterial({ base: C.skin, shade: C.skinShade, deep: C.skinDeep });
  const mats = {};

  const hips = B('hips', root, 0, DIM.hipsY, 0);

  // ---------------- таз + шорты ----------------
  const pelvis = toonMesh(loft([
    { y: 0.075, a: 0.200, b: 0.152 }, { y: 0.02, a: 0.220, b: 0.160 }, { y: -0.08, a: 0.222, b: 0.168 }, { y: -0.14, a: 0.205, b: 0.16 }, { y: -0.17, a: 0.185, b: 0.15 },
  ]), mat(C.singlet, C.singletShade, null, SK.torso.replace(/[\s\S]*/, `vec4 surface(vec3 p, vec3 n, vec2 uv){ g_m2=0.0; return vec4(1.0);} `), { }), { outline: 1 });
  mats.pelvis = pelvis.material; add(hips, pelvis);

  // ремень
  const beltGeo = loft([{ y: 0.060, a: 0.226, b: 0.166 }, { y: 0.052, a: 0.238, b: 0.176 }, { y: -0.052, a: 0.242, b: 0.180 }, { y: -0.060, a: 0.232, b: 0.170 }], 48);
  const belt = toonMesh(beltGeo, mat(C.belt, C.beltShade, '#2A1A1D', `vec4 surface(vec3 p, vec3 n, vec2 uv){ float s = 1.0 - 0.18*step(0.5,fract(p.y*60.0))*0.0; return vec4(s);}`), { outline: 0.8 });
  add(hips, belt, 0, 0.0, 0);
  // пряжка (восьмиугольник)
  const buckle = toonMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 8), mat(C.buckle, '#8C8F9A', '#5D5F6B'), { outline: 0.7 });
  buckle.rotation.set(Math.PI / 2, 0, Math.PI / 8); add(hips, buckle, 0, 0.0, 0.188);
  const buckleHole = toonMesh(new THREE.CylinderGeometry(0.020, 0.020, 0.014, 8), mat('#3B282E', '#2A1A1D'), { outline: 0 });
  buckleHole.rotation.set(Math.PI / 2, 0, Math.PI / 8); add(hips, buckleHole, 0, 0.0, 0.1895);

  // ---------------- позвоночник/грудь ----------------
  const spine = B('spine', hips, 0, 0.0, 0);
  const chest = B('chest', spine, 0, DIM.chestY, 0);
  const torso = toonMesh(loft([
    { y: -0.07, a: 0.198, b: 0.150 }, { y: 0.05, a: 0.212, b: 0.158 }, { y: 0.14, a: 0.275, b: 0.184 },
    { y: 0.24, a: 0.318, b: 0.204 }, { y: 0.32, a: 0.345, b: 0.210 }, { y: 0.37, a: 0.335, b: 0.200 },
    { y: 0.41, a: 0.285, b: 0.182 }, { y: 0.45, a: 0.21, b: 0.150 }, { y: 0.48, a: 0.135, b: 0.112 }, { y: 0.505, a: 0.075, b: 0.075 },
  ], 56), mat(C.skin, C.skinShade, C.skinDeep, SK.torso, { base2: C.singlet, shade2: C.singletShade, deep2: '#14224F' }), { outline: 1.0 });
  mats.torso = torso.material; add(chest, torso);

  // шея
  const neck = B('neck', chest, 0, DIM.neckY, 0);
  add(neck, toonMesh(loft([{ y: -0.04, a: 0.095, b: 0.095 }, { y: 0.06, a: 0.088, b: 0.09 }, { y: 0.14, a: 0.085, b: 0.09 }], 28), skinM(), { outline: 1 }), 0, 0, -0.005);
  // ---------------- голова ----------------
  const head = B('head', neck, 0, 0.11, 0.012);
  const { rx, ry, rz, k } = DIM.head;
  const skullGeo = superEllipsoid(rx, ry, rz, k, { ky: 0.7 });
  const skull = toonMesh(skullGeo, skinM(), { outline: 1.0, name: 'skull' }); add(head, skull, 0, 0.075, 0);
  const headTop = G('headTop'); add(head, headTop, 0, 0.075, 0); // центр черепа
  // уши
  for (const s of [1, -1]) {
    const e = toonMesh(superEllipsoid(0.014, 0.034, 0.022, 0.8), skinM(), { outline: 1 });
    add(headTop, e, s * (rx + 0.004), -0.008, -0.012);
    const ei = toonMesh(superEllipsoid(0.007, 0.018, 0.012, 0.8), toonMaterial({ base: '#B07A66', shade: '#7D4B45' }), { outline: 0 });
    add(headTop, ei, s * (rx + 0.0165), -0.008, -0.004);
  }
  // нос (3D — даёт силуэт в профиль)
  const nose = toonMesh(superEllipsoid(0.019, 0.036, 0.026, 0.85, {}), skinM(), { outline: 0.9 });
  nose.rotation.x = 0.35; add(headTop, nose, 0, -0.030, rz - 0.010);
  const noseTip = toonMesh(superEllipsoid(0.020, 0.017, 0.019, 0.9), skinM(), { outline: 0.0 });
  add(headTop, noseTip, 0, -0.054, rz + 0.010);
  // волосы: плоская «площадка» с рваным верхом
  const hairGeo = superEllipsoid(rx * 1.07, ry * 1.12, rz * 1.07, 0.5, { ky: 0.26, mod: (X, Y, Z) => {
    if (Y > ry * 0.9) { const saw = (((X + Z * 0.6) * 150) % 1 + 1) % 1; Y += saw * 0.008 - 0.004; }
    return [X, Y + 0.012, Z];
  }, wSeg: 80, hSeg: 40 });
  const hair = toonMesh(hairGeo, mat(C.hair, C.hairShade, C.hairDeep, SK.hair, { base2: C.hairShade, shade2: C.hairDeep, deep2: '#2E1214' }), { outline: 1.0, name: 'hair' });
  add(headTop, hair);
  // борода
  const beardGeo = superEllipsoid(rx * 1.07, ry * 1.20, rz * 1.09, 0.62, { ky: 0.62, wSeg: 64, hSeg: 40, mod: (X, Y, Z) => [X, Y < 0 ? Y * 1.12 - 0.012 : Y, Z * (Y < 0 ? 1.0 : 1)] });
  beardGeo.translate(0, -0.004, 0);
  const beard = toonMesh(beardGeo, mat(C.beard, C.beardShade, C.beardDeep, SK.beard, { base2: C.beardShade, shade2: C.beardDeep, deep2: '#2A0B12' }), { outline: 1.0, name: 'beard' });
  add(headTop, beard, 0, 0, 0.0);
  // лицо-декаль
  const cv = document.createElement('canvas'); cv.width = FACE_W; cv.height = FACE_H;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true;
  const rc = new THREE.Raycaster(); const dummy = new THREE.MeshBasicMaterial();
  const mSkull = new THREE.Mesh(skullGeo, dummy), mBeard = new THREE.Mesh(beardGeo, dummy);
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const zFn = (x, y) => {
    let z = -1; const o = new THREE.Vector3(x, y, 1), d = new THREE.Vector3(0, 0, -1);
    rc.set(o, d);
    const h1 = rc.intersectObject(mSkull); if (h1.length) z = Math.max(z, h1[0].point.z);
    const cut = -0.020 + 0.050 * sstep(0.04, 0.088, Math.abs(x));
    if (y < cut - 0.003) { const h2 = rc.intersectObject(mBeard); if (h2.length) z = Math.max(z, h2[0].point.z); }
    return z < -0.5 ? 0 : z + 0.0025;
  };
  const faceGeo = facePatch(rx, ry, rz, k, rx * 1.12, ry * 1.12, FACE_HALF_W, FACE_HALF_H, zFn);
  const faceMat = toonMaterial({ base: '#FFFFFF', shade: '#BFA8B8', deep: '#8A7590', transparent: true, uniforms: { uMap: { value: tex } }, 
    surface: `uniform sampler2D uMap; vec4 surface(vec3 p, vec3 n, vec2 uv){ return texture2D(uMap, uv); }` });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat); faceMesh.renderOrder = 5; faceMesh.name = 'face';
  faceMat.depthWrite = false; faceMat.polygonOffset = true; faceMat.polygonOffsetFactor = -2;
  add(headTop, faceMesh, 0, 0, 0.0);

  // ---------------- руки (строим левую, правую зеркалим) ----------------
  const makeArm = (side) => {
    const s = side === 'L' ? 1 : -1;
    const sh = B('sh' + side, chest, s * DIM.shoulderX, DIM.shoulderY, 0);
    sh.scale.x = s;
    const delt = toonMesh(superEllipsoid(0.100, 0.105, 0.100, 0.85), skinM(), { outline: 1 }); add(sh, delt, -0.005, -0.02, 0);
    const ua = B('ua' + side, sh, 0, 0, 0);
    add(ua, toonMesh(loft([
      { y: 0.06, a: 0.104, b: 0.100 }, { y: -0.05, a: 0.116, b: 0.108 }, { y: -0.14, a: 0.106, b: 0.098 }, { y: -0.22, a: 0.086, b: 0.082 }, { y: -0.30, a: 0.070, b: 0.068 },
    ], 32), mat(C.skin, C.skinShade, C.skinDeep, SK.armUpper, { base2: C.chalk, shade2: '#C6AEB0', deep2: '#9A8294' }), { outline: 1.0 }));
    const fa = B('fa' + side, ua, 0, -DIM.upperArm, 0);
    add(fa, toonMesh(superEllipsoid(0.070, 0.070, 0.070, 0.9), skinM(), { outline: 1 }), 0, 0, 0); // локоть
    add(fa, toonMesh(loft([
      { y: 0.0, a: 0.068, b: 0.066 }, { y: -0.06, a: 0.080, b: 0.074 }, { y: -0.14, a: 0.070, b: 0.066 }, { y: -0.21, a: 0.054, b: 0.052 }, { y: -0.27, a: 0.046, b: 0.046 },
    ], 32), mat(C.skin, C.skinShade, C.skinDeep, SK.foreArm, { base2: C.chalk, shade2: '#C6AEB0', deep2: '#9A8294' }), { outline: 1.0 }));
    // золотой браслет
    add(fa, toonMesh(loft([{ y: -0.222, a: 0.056, b: 0.056 }, { y: -0.236, a: 0.060, b: 0.060 }, { y: -0.256, a: 0.060, b: 0.060 }, { y: -0.268, a: 0.055, b: 0.055 }], 28), mat(C.gold, C.goldShade, '#6E4D14'), { outline: 0.8 }));
    const hand = B('hand' + side, fa, 0, -DIM.foreArm, 0); hand.userData.scale = 1.3;
    const chalkM = () => toonMaterial({ base: C.chalk, shade: '#C6AEB0', deep: '#9A8294' });
    add(hand, toonMesh(loft([{ y: 0.01, a: 0.040, b: 0.024 }, { y: -0.04, a: 0.046, b: 0.027 }, { y: -0.09, a: 0.047, b: 0.026 }, { y: -0.105, a: 0.044, b: 0.022 }], 20), chalkM(), { outline: 1 }), 0, 0, 0);
    // пальцы
    const fingers = [];
    const flen = [0.040, 0.044, 0.042, 0.034];
    for (let i = 0; i < 4; i++) {
      const fx = 0.030 - i * 0.020;
      const f1 = B(`f${i}a${side}`, hand, fx, -0.098, 0.0);
      const fgeo1 = new THREE.CapsuleGeometry(0.0125, flen[i], 6, 10); fgeo1.translate(0, -flen[i] / 2, 0);
      add(f1, toonMesh(fgeo1, chalkM(), { outline: 0.9 }));
      const f2 = B(`f${i}b${side}`, f1, 0, -flen[i], 0);
      const fgeo2 = new THREE.CapsuleGeometry(0.0115, flen[i] * 0.8, 6, 10); fgeo2.translate(0, -flen[i] * 0.4, 0);
      add(f2, toonMesh(fgeo2, chalkM(), { outline: 0.9 }));
      fingers.push([f1, f2]);
    }
    const t1 = B('th1' + side, hand, 0.044, -0.030, 0.006); t1.rotation.z = 0.5;
    const tg = new THREE.CapsuleGeometry(0.0145, 0.035, 6, 10); tg.translate(0, -0.02, 0); add(t1, toonMesh(tg, chalkM(), { outline: 0.9 }));
    const t2 = B('th2' + side, t1, 0, -0.045, 0);
    const tg2 = new THREE.CapsuleGeometry(0.0125, 0.028, 6, 10); tg2.translate(0, -0.016, 0); add(t2, toonMesh(tg2, chalkM(), { outline: 0.9 }));
    bones['fingers' + side] = fingers; bones['thumb' + side] = [t1, t2];
    return sh;
  };
  makeArm('L'); makeArm('R');

  // ---------------- ноги ----------------
  const makeLeg = (side) => {
    const s = side === 'L' ? 1 : -1;
    const thRoot = B('th' + side, hips, s * DIM.hipX, -0.05, 0);   // вращается без зеркала
    const th = G('thMir' + side); th.scale.x = s; thRoot.add(th);   // внутри — зеркальная часть
    add(th, toonMesh(loft([
      { y: 0.04, a: 0.130, b: 0.130 }, { y: -0.08, a: 0.142, b: 0.140 }, { y: -0.22, a: 0.126, b: 0.122 }, { y: -0.32, a: 0.104, b: 0.100 }, { y: -0.41, a: 0.088, b: 0.088 },
    ], 36), skinM(), { outline: 1.0 }));
    // штанина шорт
    const hem = -0.20;
    add(th, toonMesh(loft([
      { y: 0.07, a: 0.146, b: 0.146 }, { y: -0.06, a: 0.152, b: 0.150 }, { y: hem + 0.03, a: 0.158, b: 0.154 }, { y: hem, a: 0.166, b: 0.160 },
    ], 36), mat(C.singlet, C.singletShade, '#14224F', SK.shorts.replace(/HEM/g, hem.toFixed(3)), { base2: C.trim, shade2: '#BEB4A6', deep2: '#8B8294' }), { outline: 1 }));
    const shin = B('shin' + side, th, 0, -DIM.thigh, 0);
    add(shin, toonMesh(superEllipsoid(0.09, 0.09, 0.09, 0.9), skinM(), { outline: 1 }));
    add(shin, toonMesh(loft([
      { y: 0.0, a: 0.088, b: 0.088 }, { y: -0.08, a: 0.092, b: 0.098 }, { y: -0.16, a: 0.086, b: 0.098, cz: -0.006 }, { y: -0.28, a: 0.062, b: 0.064 }, { y: -0.40, a: 0.050, b: 0.050 },
    ], 32), skinM(), { outline: 1.0 }));
    const foot = B('foot' + side, shin, 0, -DIM.shin, 0);
    // носок
    add(foot, toonMesh(loft([{ y: 0.0, a: 0.050, b: 0.050 }, { y: 0.085, a: 0.056, b: 0.056 }, { y: 0.15, a: 0.058, b: 0.058 }], 24), toonMaterial({ base: C.shoe, shade: C.shoeShade, deep: '#7B7596' }), { outline: 1 }), 0, -0.01, 0);
    // кроссовок
    const shoe = toonMesh(superEllipsoid(0.060, 0.050, 0.130, 0.75, { mod: (X, Y, Z) => [X, Y, Z + 0.07] }), mat(C.shoe, C.shoeShade, '#7B7596', SK.shoe, { base2: C.shoeAccent, shade2: '#1E3069', deep2: '#141F4B' }), { outline: 1 });
    add(foot, shoe, 0, -0.045, 0.0);
    const sole = toonMesh(superEllipsoid(0.063, 0.015, 0.138, 0.7, { mod: (X, Y, Z) => [X, Y, Z + 0.075] }), toonMaterial({ base: C.sole, shade: '#1A1620', deep: '#120F16' }), { outline: 0.8 });
    add(foot, sole, 0, -0.092, 0.0);
    return thRoot;
  };
  makeLeg('L'); makeLeg('R');

  // ---------------- лицо: обновление ----------------
  const face = JSON.parse(JSON.stringify(DEFAULT_FACE));
  const redraw = () => { paintFace(ctx, face); tex.needsUpdate = true; };
  redraw();

  return { root, bones, face, redrawFace: redraw, mats };
}
