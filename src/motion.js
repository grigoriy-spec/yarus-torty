// общие вещи для плавности: пружина без рывка на старте и подстройка чёткости под скорость компьютера

// критически затухающая пружина: результат не зависит от частоты кадров
export function spring(x, v, to, w, dt) { const d = x - to, e = Math.exp(-w * dt), t = (v + w * d) * dt; return [to + (d + t) * e, (v - w * t) * e]; }
export const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
export const near = a => Math.atan2(Math.sin(a), Math.cos(a));      // кратчайший поворот

// Браузер рисует 3D без видеокарты? Тогда включаем лёгкий режим: торт не вращается сам, а в движении картинка мельче. Стоит остановиться, и чёткость полная.
export const weak = (() => { try { const g = document.createElement('canvas').getContext('webgl2', {failIfMajorPerformanceCaveat: true}); if (!g) return true; const x = g.getExtension('WEBGL_debug_renderer_info'), n = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n); } catch { return true; } })();

// Рисуем с запасом чёткости. Если кадров мало, убираем только запас: ниже чёткости экрана не опускаемся.
// Если от этого не стало быстрее, значит дело не в 3D, и чёткость возвращается.
// Смотрим на типичный кадр, а не на средний: заминка при загрузке не должна портить картинку. Стало быстро — чёткость возвращается.
export function quality(renderer) {
  const dpr = Math.min(devicePixelRatio, 2), full = Math.min(2, dpr * (weak ? 1.25 : 1.5)), floor = Math.max(1, dpr * .75);
  let low = weak ? .5 : full, now = full, D = [], good = 0, tries = 0, still = 0, slow = false;
  const use = r => { if (Math.abs(r - now) > .01) { now = r; renderer.setPixelRatio(r); } }; renderer.setPixelRatio(full);
  return {
    move(dt) {
      still = 0; use(low); if (weak || dt > 1.5) return; D.push(dt); if (D.length < 40 && (D.length < 9 || D.reduce((a, b) => a + b) < 1.5)) return;
      const mid = D.sort((a, b) => a - b)[D.length >> 1]; D = []; slow = mid > 1 / 20;
      if (mid > 1 / 45) { good = 0; low = Math.max(floor, low * .8); } else if (low < full && mid < 1 / 55 && ++good > 2 && tries < 3) { good = 0; tries++; low = Math.min(full, low / .8); }
    },
    rest() { D = []; if (now < full && ++still > 8) { use(full); return true; } return false; },
    get slow() { return slow; }, get ratio() { return now; }
  };
}

// у края не упираемся в стену: чем дальше тянут, тем сильнее сопротивление (формула резинки Apple)
export const soft = (v, lo, hi, dim) => { const f = o => o * dim * .55 / (dim + .55 * o); return v < lo ? lo - f(lo - v) : v > hi ? hi + f(v - hi) : v; };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Вращение пальцем или мышью: предмет идёт точно за рукой, после отпускания продолжает с той же скоростью, а за краем мягко возвращается.
export function orbit(el, o) {
  const GLIDE = 4.2, s = {theta: o.theta, phi: o.phi, vt: 0, vp: 0, held: false, pinching: false}, F = new Map(); let id = null, raw = 0, trail = [], span0 = 0;
  const span = () => { const [a, b] = [...F.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const drop = fling => {
    if (!s.held) return; s.held = false; id = null; const a = trail[0], b = trail.at(-1), t = b.t - a.t, k = 2 * Math.PI * o.speed / el.clientHeight * 1000;
    if (fling && t > 8 && !o.still()) { s.vt = clamp(-(b.x - a.x) / t * k, -9, 9); s.vp = clamp(-(b.y - a.y) / t * k, -6, 6); } if (o.still()) s.phi = clamp(s.phi, o.lo, o.hi); o.move();
  };
  el.addEventListener('pointerdown', e => {
    if (e.button) return; F.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch {}
    if (F.size === 2) { drop(false); s.pinching = true; span0 = span(); return; }
    if (F.size > 1 || !o.on()) return; id = e.pointerId; s.held = true; s.vt = s.vp = 0; raw = s.phi; trail = [{x: e.clientX, y: e.clientY, t: e.timeStamp}]; o.start();
  });
  el.addEventListener('pointermove', e => {
    const was = F.get(e.pointerId); if (!was) return; F.set(e.pointerId, [e.clientX, e.clientY]);
    if (s.pinching) { if (F.size === 2) { const d = span(); if (span0) o.pinch(d / span0); span0 = d; } return; }
    if (e.pointerId !== id) return; const k = 2 * Math.PI * o.speed / el.clientHeight;
    s.theta -= (e.clientX - was[0]) * k; raw -= (e.clientY - was[1]) * k; s.phi = soft(raw, o.lo, o.hi, .7);
    trail.push({x: e.clientX, y: e.clientY, t: e.timeStamp}); while (trail.length > 2 && e.timeStamp - trail[0].t > 90) trail.shift(); o.move();
  });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => {
    if (!F.delete(e.pointerId)) return; if (s.pinching) { if (F.size < 2) { s.pinching = false; o.pinchEnd(); } return; }
    if (e.pointerId === id) drop(n === 'pointerup' && e.timeStamp - trail.at(-1).t < 60);
  });
  // скольжение после отпускания; drift — спокойное вращение, к которому всё сходится
  s.glide = (dt, drift = 0) => {
    const e = Math.exp(-dt * GLIDE), a = s.theta, b = s.phi; s.theta += drift * dt + (s.vt - drift) * (1 - e) / GLIDE; s.vt = drift + (s.vt - drift) * e;
    const end = s.phi + s.vp / GLIDE, to = clamp(end, o.lo, o.hi); if (end !== to) [s.phi, s.vp] = spring(s.phi, s.vp, to, 9, dt); else { s.phi += s.vp * (1 - e) / GLIDE; s.vp *= e; }
    if (Math.abs(s.vt) < .002 && !drift) s.vt = 0; if (Math.abs(s.vp) < .002) { s.vp = 0; if (Math.abs(s.phi - to) < .001) s.phi = to; } return Math.abs(s.theta - a) + Math.abs(s.phi - b) > 1e-6;
  };
  return s;
}
