# Strongman — библиотека персонажа (Three.js)

Движок + риг + эмоции + липсинк для персонажа-штангиста по референсам из `refs/`.
Спецификация, цвета и пропорции — в [`docs/CHARACTER_SPEC.md`](docs/CHARACTER_SPEC.md).

## Установка
```bash
cd strongman && npm install
```

## Использование (Three.js)
```js
import * as THREE from 'three';
import { Strongman } from './src/strongman.js';
import { SHARED } from './src/toon.js';

const sm = new Strongman();           // персонаж; sm.root — Object3D, ноги стоят на y=0
scene.add(sm.root);
SHARED.uRes.value.set(width, height); // для обводки постоянной толщины в пикселях
SHARED.uOutline.value = height * 0.0052;

// каждый кадр (детерминированно, t — секунды):
sm.evaluate({
  t,
  pose: 'stern', poseB: 'armsWide', blend: 0.5,        // позы
  walk: { speed: 0.4, phase: t * 0.9 },                // ходьба/бег
  emotion: 'joy', emotionB: 'laugh', emotionBlend: 0.3,
  look: { yaw: 15, pitch: -5, roll: 3 }, gaze: { x: 0.3, y: 0 },
  speech: { text: 'Привет, друзья!', start: 1.0, dur: 1.6, t },   // липсинк по тексту
  turn: 30,                                            // поворот тела, градусы
});
```

### Липсинк
- по тексту (рус/англ): `speech: { text, start, dur, t }`
- по дорожке визем: `speech: { track: [{t:0, v:'A'}, {t:0.1, v:'M'}, …], t }` (виземы: X A E I O U M F L S K)
- по громкости: `speech: { amp: 0..1 }` или `ampToVisemes(envelope, fps)` из `src/lipsync.js`

### Remotion
`remotion/Strongman.tsx` — тонкая обёртка (`state(t)` → кадр). **Не проверял внутри проекта Remotion** — сам движок проверен через Playwright.

## Рендер
```bash
node tools/render.mjs tools/shots_ref.json out/ref_run     # кадры «как в референсах»
python3 tools/compare.py out/ref_run refs out/compare      # референс | рендер
node tools/render_video.mjs out/demo.mp4 1280 720 24       # демо-ролик
```
На GitHub: workflow `Render Strongman` (запускается при push в `strongman/**` или вручную), результаты — в артефакте `strongman-render`.

## Структура
`src/` — build.js (модель/риг), toon.js (шейдер+обводка), face.js (лицо), library.js (позы/эмоции/виземы), lipsync.js, strongman.js (API) · `harness/` — страница рендера · `tools/` — рендер/сравнение · `refs/` — референсы · `docs/` — спецификация.

## Какие кадры нужны, чтобы довести до 1-в-1
1. **Лицо строго в профиль и в 3/4 (слева и справа)** — минимум 3 кадра с разной эмоцией.
2. **Анфас без наклона, крупно**, спокойное лицо + 4–5 кадров ртом на звуки А, О, У, И, М (для точных визем).
3. **Закрытые глаза, прищур, подмигивание, поднятая бровь** — по одному кадру.
4. **Спина и 3/4 сзади в рост**, плюс **вид спереди/сбоку/сзади в T-позе** (идеально — на нейтральном фоне).
5. **Кисти крупно**: кулак, открытая ладонь, указательный, большой палец вверх.
6. **Ходьба и бег сбоку** (хотя бы 4 кадра цикла) и **бег в анфас**.
7. **Реквизит**: штанга/гантель целиком, кожаные лямки (кадр 193), если нужны.
8. **Исходное видео целиком** — с него можно снять поцикловую анимацию.
