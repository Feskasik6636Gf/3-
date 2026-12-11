// Адаптер для Remotion (НЕ прогонялся в проекте Remotion — проверен только сам движок через Playwright).
// Использование: <Strongman state={(t) => ({ pose: 'idle', emotion: 'joy', t })} width={1080} height={1920} cam={{pos:[0,1.2,5], look:[0,1.05,0], fov:30}} />
import React, { useEffect, useRef } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { Strongman as SM } from '../src/strongman.js';
import { SHARED } from '../src/toon.js';

export const Strongman: React.FC<{ state: (t: number) => any; width?: number; height?: number; cam?: any; bg?: number | null }> = ({ state, width, height, cam, bg = null }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame(); const { fps, width: vw, height: vh } = useVideoConfig();
  const W = width ?? vw, H = height ?? vh;
  const ctx = useRef<any>(null);
  useEffect(() => {
    if (!ctx.current) {
      const renderer = new THREE.WebGLRenderer({ canvas: ref.current!, antialias: true, alpha: bg == null, preserveDrawingBuffer: true });
      const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 100); const sm = new SM(); scene.add(sm.root);
      ctx.current = { renderer, scene, camera, sm };
    }
    const { renderer, scene, camera, sm } = ctx.current;
    renderer.setSize(W, H, false); SHARED.uRes.value.set(W, H); SHARED.uOutline.value = H * 0.0052;
    if (bg != null) renderer.setClearColor(bg, 1); else renderer.setClearColor(0x000000, 0);
    camera.aspect = W / H; camera.fov = cam?.fov ?? 30; camera.position.set(...(cam?.pos ?? [0, 1.15, 5])); camera.lookAt(...(cam?.look ?? [0, 1.05, 0])); camera.updateProjectionMatrix();
    sm.evaluate(state(frame / fps)); renderer.render(scene, camera);
  }, [frame, W, H]);
  return <canvas ref={ref} width={W} height={H} style={{ width: W, height: H }} />;
};
