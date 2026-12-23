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
