// Рендер кадров: node tools/render.mjs shots.json out_dir
// shots.json: [{name, w, h, pixelRatio, cam:{pos,look,fov}, state:{...}, rootRot, bg}]
import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
const require = createRequire(import.meta.url);
let chromium; const G = process.env.PW_PATH; try { ({ chromium } = require(G ?? 'playwright')); } catch { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }

const [shotsFile, outDir] = [process.argv[2], process.argv[3] ?? 'out'];
const shots = JSON.parse(fs.readFileSync(shotsFile, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const port = 5200 + Math.floor(Math.random() * 500);
const srv = await serve(port);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage();
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('[browser]', m.type(), m.text().slice(0, 400)); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 500)));
await page.goto(`http://localhost:${port}/`);
await page.waitForFunction('window.SM_READY === true', null, { timeout: 60000 });
for (const s of shots) {
  await page.evaluate((spec) => window.SM.render(spec), s);
  const el = await page.$('canvas');
  await el.screenshot({ path: path.join(outDir, `${s.name}.png`) });
  console.log('ok', s.name);
}
await browser.close(); srv.close();
