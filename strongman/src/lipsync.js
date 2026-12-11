// Липсинк: текст (рус/англ) → дорожка визем; амплитуда → рот; сэмплирование дорожки
const MAP = {
  а: 'A', я: 'A', е: 'E', э: 'E', и: 'I', ы: 'I', о: 'O', ё: 'O', у: 'U', ю: 'U',
  м: 'M', б: 'M', п: 'M', ф: 'F', в: 'F', л: 'L', н: 'L', т: 'L', д: 'L', р: 'L',
  с: 'S', з: 'S', ц: 'S', ш: 'S', щ: 'S', ж: 'S', ч: 'S', к: 'K', г: 'K', х: 'K', й: 'K',
  a: 'A', e: 'E', i: 'I', o: 'O', u: 'U', y: 'I', m: 'M', b: 'M', p: 'M', f: 'F', v: 'F', l: 'L', n: 'L', t: 'L', d: 'L', r: 'L',
  s: 'S', z: 'S', c: 'S', j: 'S', k: 'K', g: 'K', h: 'K', w: 'U', q: 'K', x: 'S',
};
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

/** Равномерно раскладывает буквы текста по времени (гласные длиннее). Возвращает [{t, v}] */
export function textToVisemes(text, start = 0, dur = 2) {
  const letters = [...text.toLowerCase()].filter((ch) => /[a-zа-яё\s,.!?-]/.test(ch));
  const items = letters.map((ch) => {
    if (/[\s]/.test(ch)) return { v: 'X', w: 0.5 };
    if (/[,.!?-]/.test(ch)) return { v: 'X', w: 1.4 };
    const v = MAP[ch] ?? 'K'; return { v, w: VOWELS.has(v) ? 1.6 : 0.8 };
  });
  const total = items.reduce((s, i) => s + i.w, 0) || 1;
  const track = []; let t = start;
  for (const it of items) { track.push({ t, v: it.v }); t += (it.w / total) * dur; }
  track.push({ t: start + dur, v: 'X' });
  return track;
}

/** Огибающая громкости (массив 0..1 с шагом fps) → track с чередованием гласных (чтобы рот не просто «хлопал») */
export function ampToVisemes(env, fps = 30, start = 0) {
  const seq = ['A', 'E', 'O', 'I', 'A', 'U'];
  const track = []; let n = 0, prevOpen = false;
  env.forEach((a, i) => {
    const open = a > 0.12;
    if (open && !prevOpen) n++;
    track.push({ t: start + i / fps, v: open ? seq[(n + Math.floor(i / 5)) % seq.length] : 'X', amp: a });
    prevOpen = open;
  });
  return track;
}

/** Параметры рта в момент t. Возвращает null, если дорожка закончилась. */
export function sampleTrack(track, t, VISEMES) {
  if (!track.length || t < track[0].t - 0.05) return null;
  const last = track[track.length - 1];
  if (t > last.t + 0.2) return null;
  let i = 0; while (i < track.length - 1 && track[i + 1].t <= t) i++;
  const a = track[i], b = track[Math.min(i + 1, track.length - 1)];
  const span = Math.max(1e-3, b.t - a.t), k = Math.min(1, (t - a.t) / span);
  const va = VISEMES[a.v] ?? VISEMES.X, vb = VISEMES[b.v] ?? VISEMES.X;
  const s = Math.min(1, Math.max(0, (k - 0.35) / 0.65)); // переход к следующей виземе во второй половине (коартикуляция)
  const amp = a.amp ?? 1;
  const out = {};
  for (const key of ['open', 'wide', 'round', 'teeth', 'tongue']) out[key] = (va[key] + (vb[key] - va[key]) * s) * (key === 'open' ? (0.5 + 0.5 * amp) : 1);
  out.weight = t > last.t ? Math.max(0, 1 - (t - last.t) / 0.2) : 1;
  return out;
}
