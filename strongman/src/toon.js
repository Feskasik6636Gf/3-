import * as THREE from 'three';
import { PALETTE } from './palette.js';

// ---- общие uniform'ы (один раз на сцену) ----
export const SHARED = {
  uLightDir: { value: new THREE.Vector3(-0.55, 0.75, 0.55).normalize() }, // свет сверху-слева-спереди, как в референсах
  uRes:      { value: new THREE.Vector2(1080, 1080) },
  uOutline:  { value: 3.0 },                       // толщина обводки в пикселях
  uOutlineCol:{ value: new THREE.Color(PALETTE.outline) },
  uTint:     { value: new THREE.Color(1, 1, 1) },  // цветокор под локацию
  uRim:      { value: 0.10 },
};

const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
`;

/**
 * Тун-материал: 3 ступени света (свет / тень / глубокая тень), цветная тень, лёгкий обод.
 * surface — GLSL-код: vec4 surface(vec3 p, vec3 n, vec2 uv) → rgb базовый цвет, a — прозрачность.
 */
export function toonMaterial({ base, shade, deep, base2, shade2, deep2, surface, uniforms = {}, transparent = false, side = THREE.FrontSide, bias = 0 }) {
  const b = new THREE.Color(base);
  const s = new THREE.Color(shade ?? base).multiplyScalar(1);
  const d = new THREE.Color(deep ?? shade ?? base);
  if (!shade) { s.copy(b).multiply(new THREE.Color(0.72, 0.64, 0.78)); }
  if (!deep)  { d.copy(b).multiply(new THREE.Color(0.50, 0.42, 0.58)); }
  const mk = (c, c1, c2) => c ? new THREE.Color(c) : null;
  const b2 = base2 ? new THREE.Color(base2) : b.clone();
  const s2 = shade2 ? new THREE.Color(shade2) : b2.clone().multiply(new THREE.Color(0.72, 0.64, 0.78));
  const d2 = deep2 ? new THREE.Color(deep2) : b2.clone().multiply(new THREE.Color(0.50, 0.42, 0.58));
  const mat = new THREE.ShaderMaterial({
    transparent, side,
    uniforms: {
      ...SHARED,
      uBase: { value: b }, uShade: { value: s }, uDeep: { value: d }, uBase2: { value: b2 }, uShade2: { value: s2 }, uDeep2: { value: d2 },
      uBias: { value: bias },
      ...uniforms,
    },
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vP; varying vec3 vPw; varying vec2 vUv; varying vec3 vV;
      void main(){
        vP = position; vUv = uv;
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position,1.0); vPw = w.xyz;
        vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uBase,uShade,uDeep,uBase2,uShade2,uDeep2,uLightDir,uTint; float g_m2 = 0.0; uniform float uBias,uRim;
      varying vec3 vN; varying vec3 vP; varying vec3 vPw; varying vec2 vUv; varying vec3 vV;
      ${NOISE}
      ${surface ?? 'vec4 surface(vec3 p, vec3 n, vec2 uv){ return vec4(1.0); }'}
      void main(){
        vec3 n = normalize(vN); if(!gl_FrontFacing) n=-n;
        vec4 sf = surface(vP, n, vUv);
        if(sf.a < 0.01) discard;
        float ndl = dot(n, normalize(uLightDir)) + uBias;
        float lit  = smoothstep(0.04, 0.08, ndl);
        float deep = smoothstep(-0.62, -0.58, ndl);
        // sf.rgb — множитель к базовому цвету (белый = обычный)
        vec3 cLit = mix(uBase,uBase2,g_m2)*sf.rgb, cSh = mix(uShade,uShade2,g_m2)*sf.rgb, cDp = mix(uDeep,uDeep2,g_m2)*sf.rgb;
        vec3 col = mix(cDp, mix(cSh, cLit, lit), deep);
        float rim = pow(1.0 - clamp(dot(n, normalize(vV)),0.,1.), 3.0) * uRim * lit;
        col += rim;
        gl_FragColor = vec4(col * uTint, sf.a);
        #include <colorspace_fragment>
      }`,
  });
  return mat;
}

export function outlineMaterial(extra = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { ...SHARED, uScale: { value: 1 }, ...extra },
    vertexShader: /* glsl */`
      uniform vec2 uRes; uniform float uOutline, uScale;
      void main(){
        vec4 clip = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        vec3 nv = normalize(normalMatrix * normal);
        vec2 off = (projectionMatrix * vec4(nv,0.0)).xy;
        float l = length(off); off = l>1e-5 ? off/l : vec2(0.);
        clip.xy += off * vec2(2.0/uRes.x, 2.0/uRes.y) * uOutline * uScale * clip.w;
        gl_Position = clip;
      }`,
    fragmentShader: `uniform vec3 uOutlineCol; void main(){ gl_FragColor = vec4(uOutlineCol,1.0);
 #include <colorspace_fragment>
 }`,
  });
}

/** Меш + контур (контур — дочерний меш с той же геометрией) */
export function toonMesh(geo, mat, { outline = 1, name = '' } = {}) {
  const m = new THREE.Mesh(geo, mat); m.name = name;
  if (outline > 0) {
    const o = new THREE.Mesh(geo, outlineMaterial({}));
    o.material.uniforms.uScale.value = outline;
    o.name = name + '_outline'; o.renderOrder = -1;
    m.add(o);
  }
  return m;
}
