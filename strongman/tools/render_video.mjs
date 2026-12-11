// Рендер видео по таймлайну: node tools/render_video.mjs out/demo.mp4 [w h fps]
import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
import { stateAt, DURATION } from './demo_timeline.mjs';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require(process.env.PW_PATH ?? 'playwright')); } catch { ({ chromium } = require(execSync('npm root -g').toString().trim() + '/playwright')); }
const [outFile = 'out/demo.mp4', W = 960, H = 540, FPS = 24] = [process.argv[2], +process.argv[3] || 960, +process.argv[4] || 540, +process.argv[5] || 24];
const dir = path.join(path.dirname(outFile), 'frames_' + path.basename(outFile, '.mp4')); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const port = 5700 + Math.floor(Math.random() * 200); const srv = await serve(port);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 300)));
await page.goto(`http://localhost:${port}/`); await page.waitForFunction('window.SM_READY === true');
const N = Math.round(DURATION * FPS);
for (let i = 0; i < N; i++) {
  const t = i / FPS; const st = stateAt(t);
  const camZ = 5.2 - 1.2 * Math.min(1, t / 9);
  const spec = { w: W, h: H, bg: 0xaec4d8, cam: { pos: [0, 1.15, camZ], look: [0, 1.05, 0], fov: 30 }, state: st };
  await page.evaluate((s) => window.SM.render(s), spec);
  const el = await page.$('canvas'); await el.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.png`) });
  if (i % 24 === 0) console.log('frame', i, '/', N);
}
await browser.close(); srv.close();
execSync(`ffmpeg -y -loglevel error -framerate ${FPS} -i ${dir}/f%04d.png -c:v libx264 -pix_fmt yuv420p -crf 20 ${outFile}`);
console.log('video', outFile);
