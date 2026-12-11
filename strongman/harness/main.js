import * as THREE from 'three';
import { Strongman } from '/src/strongman.js';
import { SHARED } from '/src/toon.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
renderer.setClearColor(0x9fb4c8, 1);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
const sm = new Strongman();
scene.add(sm.root);

window.SM = {
  THREE, sm, scene, camera, renderer,
  /** spec: {w,h, cam:{pos:[x,y,z], look:[x,y,z], fov}, bg, t, state:{...}} */
  render(spec) {
    const w = spec.w ?? 900, h = spec.h ?? 1000, pr = spec.pixelRatio ?? 1;
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
    SHARED.uRes.value.set(w * pr, h * pr);
    SHARED.uOutline.value = (spec.outlinePx ?? h * 0.0052) * pr;
    renderer.setClearColor(spec.bg ?? 0x9fb4c8, 1);
    camera.aspect = w / h; camera.fov = spec.cam?.fov ?? 30;
    camera.position.set(...(spec.cam?.pos ?? [0, 1.1, 6])); camera.lookAt(...(spec.cam?.look ?? [0, 1.0, 0])); camera.updateProjectionMatrix();
    const st = { ...(spec.state ?? {}) }; if (spec.rootRot != null) st.turn = (spec.rootRot * 180) / Math.PI;
    sm.evaluate(st);
    renderer.render(scene, camera);
    return true;
  },
};
window.SM_READY = true;
