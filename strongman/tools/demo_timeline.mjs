// Демо-таймлайн: состояние персонажа в момент t (сек). Детерминированно — годится и для Remotion.
export const DURATION = 9;
export const SPEECH = 'Привет, друзья! Это мой штангист. Смотрите, как он ходит, шутит и поднимает вес!';
const ease = (x) => x * x * (3 - 2 * x);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function stateAt(t) {
  const s = { t, pose: 'idle', emotion: 'neutral', look: {}, gaze: {} };
  // 0–2.5: идёт к камере, серьёзный
  if (t < 2.5) { s.pose = 'stern'; s.emotion = 'stern'; s.walk = { speed: 0.4, phase: t * 0.9 }; s.look = { yaw: 20 * Math.sin(t * 1.2) * 0.4 }; s.turn = 30 * (1 - ease(t / 2.5)); }
  // 2.5–6.5: стоит, широко разводит руки и говорит (липсинк по тексту)
  else if (t < 6.5) {
    const k = ease(clamp((t - 2.5) / 0.6));
    s.pose = 'stern'; s.poseB = 'armsWide'; s.blend = k; s.emotion = 'joy'; s.emotionB = 'laugh'; s.emotionBlend = 0.5 + 0.5 * Math.sin(t * 3) * 0.5;
    s.speech = { text: SPEECH, start: 2.7, dur: 3.6, t };
    s.look = { yaw: 6 * Math.sin(t * 1.6), pitch: -6 * k, roll: 3 * Math.sin(t * 2.1) };
  }
  // 6.5–9: поза «сила» и довольная улыбка
  else { const k = ease(clamp((t - 6.5) / 0.5)); s.pose = 'armsWide'; s.poseB = 'flex'; s.blend = k; s.emotion = 'laugh'; s.emotionB = 'smug'; s.emotionBlend = clamp((t - 8) / 0.5); s.look = { pitch: -4 }; }
  return s;
}
