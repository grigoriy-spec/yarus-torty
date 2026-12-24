import {SP, FL, CO, DE, MIN, by, rub, pl, calc, raw, dur, when, readyAt, variants, closest, pack, unpack, IDEAS} from './data.js';
import {createCake} from './cake.js';
import {createShop} from './shop.js';
import {weak} from './motion.js';


const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)');
const LOW = 2000, HIGH = 33000, pad2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`, inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const FIRST = {step: 0, min: 10000, max: 20000, day: inDays(5), hour: 12, guests: 28, tiers: 3, sponge: 'choc', fill: 'cherry', coat: 'pink', decor: ['berry', 'flower'], text: 'Аня, 7 лет'};
const DOT = {berry: '#d4163f', flower: '#ff7f73', drip: '#6b3a24', bead: '#e2ac45'};
// у каждого шага свой вопрос и ракурс камеры
const STEPS = [
  {n: 'Дата и цена', q: 'Когда праздник и какой бюджет?', id: 'plan', cam: [.12, 1.28]},
  {n: 'Размер', id: 'size', q: 'Сколько будет гостей?', cam: [.12, 1.28]},
  {n: 'Бисквит', q: 'Какой испечём бисквит?', cam: [.3, 1.12], list: SP, key: 'sponge'},
  {n: 'Начинка', q: 'Что положим внутрь?', cam: [.42, 1.2], list: FL, key: 'fill'},
  {n: 'Покрытие', q: 'Какого цвета торт?', cam: [-.7, 1.25], list: CO, key: 'coat'},
  {n: 'Декор', q: 'Чем украсим?', cam: [-.35, .82], list: DE, key: 'decor'},
  {n: 'Надпись', id: 'word', q: 'Что напишем?', cam: [0, 1.38]}
];
let s = {...FIRST}, cake = null;
try {
  const o = JSON.parse(localStorage.getItem('yarus') || '{}'), has = (l, v) => l.some(x => x.id === v);
  if (has(SP, o.sponge) && has(FL, o.fill) && has(CO, o.coat) && MIN[o.tiers] <= o.guests && o.guests <= 60 && Array.isArray(o.decor))
    s = {step: STEPS[o.step] ? o.step : 0, guests: o.guests, tiers: o.tiers, sponge: o.sponge, fill: o.fill, coat: o.coat, decor: o.decor.filter(d => has(DE, d)), text: String(o.text || '').slice(0, 18),
      min: FIRST.min, max: FIRST.max, day: FIRST.day, hour: FIRST.hour};
  if (o.min >= LOW && o.max <= HIGH && o.max - o.min >= 1000) Object.assign(s, {min: o.min, max: o.max});
  if (/^\d{4}-\d\d-\d\d$/.test(o.day) && o.day >= inDays(0) && o.day <= inDays(180) && o.hour >= 10 && o.hour <= 20) Object.assign(s, {day: o.day, hour: o.hour});
} catch {}

const icon = n => `<i class="ti ti-${n}" aria-hidden="true"></i>`;

const LAST = STEPS.length - 1;
const need = () => { const [y, m, d] = s.day.split('-').map(Number); return new Date(y, m - 1, d, s.hour); };
const fits = k => k.price >= s.min && k.price <= s.max && readyAt(k.hours) <= need();
let pt, due = 0; const bake = () => { if (!due) due = requestAnimationFrame(() => { due = 0; cake?.build(s); }); };   // не чаще раза за кадр
function set(o, rebuild = true) { Object.assign(s, o); draw(); clearTimeout(pt); pt = setTimeout(pattern, 250); if (rebuild) bake(); try { localStorage.setItem('yarus', JSON.stringify(s)); } catch {} }
function go(n) {
  const was = s.step; set({step: Math.max(0, Math.min(LAST, n))}, false); cake?.look(...STEPS[s.step].cam);
  const d = Math.sign(s.step - was) * 26, st = STEPS[s.step], box = $(st.id || 'list'); if (d) enter([$('q'), ...(st.id === 'size' ? [box] : box.children)], `translateX(${d}px)`);
}
// плавное появление: двигаем только сдвиг и прозрачность, их считает видеокарта
function enter(list, from = 'translateY(18px)', wait = 0) { if (!calm.matches) list.forEach((e, i) => e.animate([{opacity: 0, transform: from}, {opacity: 1, transform: 'none'}], {duration: 460, delay: wait + Math.min(i, 8) * 40, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards'})); }
// меняем только то, что изменилось, поэтому цвета карточек перетекают
function morph(a, html) { const t = document.createElement('template'); t.innerHTML = html; sync(a, t.content); }
function sync(a, b) {
  const x = [...a.childNodes], y = [...b.childNodes]; if (x.length !== y.length || x.some((n, i) => n.nodeName !== y[i].nodeName)) return a.replaceChildren(...y);
  x.forEach((n, i) => { const m = y[i]; if (n.nodeType === 3) { if (n.data !== m.data) n.data = m.data; return; } for (const k of n.getAttributeNames()) if (!m.hasAttribute(k)) n.removeAttribute(k); for (const k of m.getAttributeNames()) if (n.getAttribute(k) !== m.getAttribute(k)) n.setAttribute(k, m.getAttribute(k)); sync(n, m); });
}
let cost = null, aim = null, run = 0;
function count(to) {                                 // цена перебегает к новому значению
  if (to === aim) return; aim = to; cancelAnimationFrame(run); if (cost === null || calm.matches) { cost = to; $('price').textContent = rub(to); return; }
  const from = cost, t0 = performance.now(); run = requestAnimationFrame(function f(t) { const u = Math.min(1, Math.max(0, (t - t0) / 420)); cost = from + (to - from) * (1 - (1 - u) ** 3); $('price').textContent = rub(u < 1 ? Math.round(cost / 10) * 10 : to); if (u < 1) run = requestAnimationFrame(f); });
}
function guests(g) { g = Math.max(4, Math.min(60, g)); let t = s.tiers; while (MIN[t] > g) t--; set({guests: g, tiers: t}); }

function draw() {
  const k = calc(s), st = STEPS[s.step], f = document.activeElement?.dataset?.f;
  $('q').textContent = st.q;
  count(k.price); $('kg').textContent = `${k.kgT}, ${k.guestsT}`;
  $('time').textContent = k.timeT; $('ready').textContent = k.readyT; $('need').textContent = when(need());
  // бюджет и срок
  const over = k.price > s.max, under = k.price < s.min, gap = Math.round((need() - k.at) / 36e5), late = gap < 0;
  say('money', !over && !under, over ? 'Выше бюджета на ' + rub(k.price - s.max) : under ? 'До вашего минимума ещё ' + rub(s.min - k.price) : 'В вашем бюджете');
  say('term', !late, late ? 'Не успеваем: не хватает ' + dur(-gap) : gap ? 'Успеваем, запас ' + dur(gap) : 'Успеваем точно к сроку');
  $('fit').hidden = !(over || under || late); $('nofit').textContent = '';
  const all = st.id === 'plan' ? variants(s).map(v => v[1].price) : null;
  if (all) $('span').textContent = `Для ${s.guests} ${pl(s.guests, 'гостя', 'гостей', 'гостей')} торты стоят от ${rub(all.reduce((a, b) => Math.min(a, b)))} до ${rub(all.reduce((a, b) => Math.max(a, b)))}`;
  $('lo').value = s.min; $('hi').value = s.max; $('loT').textContent = rub(s.min); $('hiT').textContent = rub(s.max);
  $('lo').setAttribute('aria-valuetext', rub(s.min)); $('hi').setAttribute('aria-valuetext', rub(s.max));
  const pc = v => (v - LOW) / (HIGH - LOW) * 100; $('rail').style.setProperty('--a', pc(s.min) + '%'); $('rail').style.setProperty('--b', pc(s.max) + '%');
  $('day').min = inDays(0); $('day').max = inDays(180); if ($('day').value !== s.day && document.activeElement !== $('day')) $('day').value = s.day; $('hour').value = s.hour;
  morph($('steps'), STEPS.map((x, i) => `<button type="button" data-f="s${i}" data-go="${i}" class="${i <= s.step ? 'on' : ''}" ${i === s.step ? 'aria-current="step"' : ''}>${x.n}</button>`).join(''));
  $('plan').hidden = st.id !== 'plan'; $('size').hidden = st.id !== 'size'; $('word').hidden = st.id !== 'word'; $('list').hidden = !st.list;
  $('g').value = s.guests; $('gl').textContent = k.guestsT; if ($('t').value !== s.text) $('t').value = s.text;
  morph($('tiers'), [1, 2, 3].map(n => `<button type="button" class="card" data-f="t${n}" data-tier="${n}" aria-pressed="${s.tiers === n}"><b>${n} ${pl(n, 'ярус', 'яруса', 'ярусов')}</b><small>от ${MIN[n]} гостей</small></button>`).join(''));
  if ($('list').dataset.k !== (st.key || '')) { $('list').dataset.k = st.key || ''; $('list').replaceChildren(); }
  if (st.list) morph($('list'), st.list.map(o => {
    const on = st.key === 'decor' ? s.decor.includes(o.id) : s[st.key] === o.id, per = st.list === SP || st.list === FL,
      t = on ? null : raw({...s, [st.key]: st.key === 'decor' ? [...s.decor, o.id] : o.id}), bad = !t ? '' : t.price > s.max ? 'выйдет за бюджет' : readyAt(t.hours) > need() ? 'не успеем к сроку' : '';
    return `<button type="button" class="card" data-f="o${o.id}" data-o="${o.id}" aria-pressed="${on}"><i style="background:${o.c || DOT[o.id]}"></i><span><b>${o.n}</b><small>${o.p ? '+' + rub(o.p) + (per ? ' за кг' : '') : 'входит в цену'}</small>${bad ? `<small class="bad">${bad}</small>` : ''}</span></button>`; }).join(''));
  $('back').disabled = s.step === 0; $('nextT').textContent = s.step === LAST ? 'Оформить' : 'Дальше: ' + STEPS[s.step + 1].n.toLowerCase();
  if (f) document.querySelector(`[data-f="${f}"]`)?.focus({preventScroll: true});
}

function say(id, ok, text) { const e = $(id); e.className = 'state ' + (ok ? 'ok' : 'warn'); e.innerHTML = icon(ok ? 'circle-check' : 'alert-triangle') + '<span></span>'; e.lastChild.textContent = text; }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) go(+d.go);
  else if (d.tier) set({tiers: +d.tier, guests: Math.max(s.guests, MIN[d.tier])});
  else if (d.o) { const k = STEPS[s.step].key; set({[k]: k === 'decor' ? (s.decor.includes(d.o) ? s.decor.filter(x => x !== d.o) : [...s.decor, d.o]) : d.o}); }
  else if (d.turn) cake?.turn(...d.turn.split(',').map(Number));
  else if (d.zoom) cake?.zoom(+d.zoom);
  else if (d.st) shop?.turn(...d.st.split(',').map(Number));
  else if (d.sz) shop?.zoom(+d.sz);
  else if (d.idea) { take(IDEAS[d.idea]); location.hash = 'tort'; }
});
$('g').addEventListener('input', e => guests(+e.target.value));
$('lo').addEventListener('input', e => set({min: Math.min(+e.target.value, s.max - 1000)}, false));
$('hi').addEventListener('input', e => set({max: Math.max(+e.target.value, s.min + 1000)}, false));
$('day').addEventListener('change', e => { const v = e.target.value; if (v && v >= inDays(0) && v <= inDays(180)) set({day: v}, false); else e.target.value = s.day; });
$('day').addEventListener('blur', e => { e.target.value = s.day; });
$('hour').addEventListener('change', e => set({hour: +e.target.value}, false));
$('fit').onclick = () => {
  const v = closest(s, fits); if (v) return set({tiers: v.tiers, sponge: v.sponge, fill: v.fill, coat: v.coat, decor: v.decor});
  const l = variants(s).map(x => x[1]), soon = readyAt(l.reduce((a, b) => Math.min(a, b.hours), 1e9)), cheap = l.reduce((a, b) => Math.min(a, b.price), 1e9);
  $('nofit').textContent = soon > need() ? 'К этой дате не успеть. Раньше всего: ' + when(soon) : cheap > s.max ? `На ${s.guests} ${pl(s.guests, 'гостя', 'гостей', 'гостей')} нужно от ${rub(cheap)}` : 'Такого торта нет. Расширьте бюджет, измените дату или число гостей';
};
$('t').addEventListener('input', e => set({text: e.target.value}));
$('t').addEventListener('keydown', e => { if (e.key === 'Enter') finish(); });
$('back').onclick = () => go(s.step - 1);
$('next').onclick = () => s.step === LAST ? finish() : go(s.step + 1);
$('view0').onclick = () => cake?.reset();
$('again').onclick = () => { set({...FIRST, decor: [...FIRST.decor]}); go(0); };
$('luck').onclick = () => {
  // случайный торт, который проходит по бюджету и сроку
  const any = l => l[Math.floor(Math.random() * l.length)]; let v;
  for (let i = 0; i < 400; i++) { const t = any([1, 2, 3]), dec = DE.filter(() => Math.random() > .5).map(x => x.id);
    v = {tiers: t, guests: MIN[t] + 2 * Math.floor(Math.random() * (61 - MIN[t]) / 2), sponge: any(SP).id, fill: any(FL).id, coat: any(CO).id, decor: dec.length ? dec : ['berry']}; if (fits(raw({...s, ...v}))) break; }
  set(v);
};
$('stage').addEventListener('keydown', e => { const m = {ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2]}[e.key]; if (m && e.target === $('stage')) { e.preventDefault(); cake?.turn(...m); } });

// ---------- заказ ----------
function finish() {
  const k = calc(s), dl = [['Размер', `${s.tiers} ${pl(s.tiers, 'ярус', 'яруса', 'ярусов')}, ${k.kgT}, ${k.guestsT}`], ['Бисквит', by(SP, s.sponge).n], ['Начинка', by(FL, s.fill).n], ['Покрытие', by(CO, s.coat).n], ['Декор', s.decor.map(d => by(DE, d).n.toLowerCase()).join(', ') || 'без декора'], ['Надпись', s.text.trim() || 'без надписи'], ['Бюджет', `${rub(s.min)} – ${rub(s.max)}`], ['Нужен вам', when(need())], ['Будет готов', k.readyT], ['Где забрать', 'Казань, Бисквитный переулок, 7']], late = k.at > need();
  $('sum').replaceChildren(...dl.map(([a, b]) => { const r = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; r.append(t, v); return r; }));
  $('total').textContent = k.priceT; $('h2').textContent = 'Проверьте заказ'; $('ok').hidden = late; $('redo').hidden = !late; $('note').textContent = late ? 'К выбранной дате торт не будет готов. Выберите дату позже или упростите торт.' : (k.price > s.max ? 'Торт дороже вашего бюджета на ' + rub(k.price - s.max) + '. ' : '') + 'Это демонстрационный проект: заказ никуда не отправится.'; $('share').hidden = false; $('link').hidden = true; $('shareT').textContent = 'Скопировать ссылку на торт'; $('dlg').showModal(); $('h2').focus();
}
$('close').onclick = () => $('dlg').close();
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
$('redo').onclick = () => { $('dlg').close(); go(0); };
$('ok').onclick = () => { $('h2').textContent = 'Торт собран!'; $('ok').hidden = true; $('note').textContent = 'В настоящем магазине здесь началась бы оплата. А пока отправьте торт другу: по ссылке он откроется таким же.'; $('h2').focus(); salute(); };
// ссылка, по которой откроется этот же торт
const HOME = 'https://claude.ai/artifact/J3PdxQFwkvMDUu7xjAinaU';
$('share').onclick = async () => {
  let base = location.href.split('#')[0]; try { if (window.top !== window) base = HOME; } catch { base = HOME; }
  const url = base + '#' + pack({...s, text: s.text.trim()}); $('link').value = url; $('link').hidden = false;
  try { await navigator.clipboard.writeText(url); $('shareT').textContent = 'Ссылка скопирована'; } catch { $('shareT').textContent = 'Скопируйте ссылку ниже'; $('link').focus(); $('link').select(); }
};
// готовые идеи
$('ideaList').innerHTML = IDEAS.map((i, n) => { const k = calc({...i, text: ''}); return `<article><img src="${i.id}.webp" width="560" height="560" loading="lazy" decoding="async" alt="Торт «${i.n}»: ${i.d.toLowerCase()}"><h3>${i.n}</h3><p>${i.d}</p><p class="cost2"><b>${k.priceT}</b> ${k.guestsT}, ${k.kgT}</p><button type="button" data-idea="${n}" aria-label="Открыть в 3D торт «${i.n}»">Открыть в 3D${icon('arrow-right')}</button></article>`; }).join('');
function take(o) {                                   // берём торт целиком и раздвигаем бюджет, если он не вмещается
  const v = {guests: o.guests, tiers: o.tiers, sponge: o.sponge, fill: o.fill, coat: o.coat, decor: [...o.decor], text: o.text || ''}, p = raw(v).price;
  set({...v, step: 0, min: Math.max(LOW, Math.min(s.min, Math.floor(p / 1000) * 1000)), max: Math.min(HIGH, Math.max(s.max, Math.ceil(p / 1000) * 1000))});
}

// ---------- узоры: конфетти и фейерверки ----------
const COL = ['#ffd24d', '#ff7aa8', '#59d8e6', '#ff9c4a', '#ffffff', '#b8f07a'];
let drawn = '';
function pattern() {
  const home = !$('home').hidden, stage = $(home ? 'stage0' : 'stage');
  const w = innerWidth, h = Math.max(innerHeight, (home ? $('home') : document.querySelector('main')).offsetHeight); let x = 90210; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  const busy = [...document.querySelectorAll('[data-clear]')].filter(e => e.offsetParent).map(e => { const b = e.getBoundingClientRect(); return [b.left - 18, b.top + scrollY - 14, b.right + 18, b.bottom + scrollY + 14]; });
  const free = (a, b, m = 0) => !busy.some(z => a > z[0] - m && a < z[2] + m && b > z[1] - m && b < z[3] + m);
  let out = '', fire = '';
  const S = stage.getBoundingClientRect(), cy = S.top + scrollY, big = w > 900;
  const burst = (cx, cy, R, n, c, c2, i) => { let d = '', dots = ''; for (let k = 0; k < n; k++) { const a = k / n * 6.2832 + .1, q = k % 2 ? .74 : 1, X = Math.cos(a), Y = Math.sin(a), p = u => (cx + X * R * q * u).toFixed(1) + ' ' + (cy + Y * R * q * u).toFixed(1); d += `M${p(.3)}L${p(.62)}M${p(.7)}L${p(.86)}`; dots += `<circle cx="${(cx + X * R * q).toFixed(1)}" cy="${(cy + Y * R * q).toFixed(1)}" r="${(R * .026 + 1).toFixed(1)}"/>`; } const e = Math.ceil(R * 1.1); return `<svg class="burst" fill="none" viewBox="${cx - e} ${cy - e} ${e * 2} ${e * 2}" style="left:${(cx - e).toFixed(0)}px;top:${(cy - e).toFixed(0)}px;width:${e * 2}px;height:${e * 2}px;animation-delay:${-i * 1.7}s"><path d="${d}" stroke="${c}" stroke-width="${(R * .022 + 1).toFixed(1)}" stroke-linecap="round"/><g fill="${c2}">${dots}</g></svg>`; };
  const B = home ? (big ? [[-.98, .1, 70, 18], [.06, .14, 84, 18], [.93, .2, 100, 20], [.1, .86, 74, 18], [.95, .84, 64, 16], [-.35, .93, 58, 16]].map(([a, b, R, n]) => [(S.left + a * S.width) / w, b, R, n]) : [[.12, .16, 44, 14], [.89, .24, 52, 16], [.9, .84, 40, 14], [.1, .8, 42, 14]]) : big ? [[.29, .16, 105, 20], [.71, .1, 84, 18], [.335, .72, 62, 16], [.69, .82, 92, 20], [.06, .12, 60, 16], [.955, .16, 78, 18], [.13, .9, 74, 18], [.93, .88, 56, 14]] : [[.13, .14, 46, 14], [.88, .2, 54, 16], [.9, .84, 40, 14], [.1, .8, 44, 14]];
  const circles = B.map(([a, b, R, n], i) => { const X = a * w, Y = cy + b * S.height; if (!free(X, Y, R * .8)) return; fire += burst(X, Y, R, n, COL[i % 6], COL[(i + 2) % 6], i); return [X, Y, R + 12]; }).filter(Boolean);
  for (let i = 0, N = Math.round(w * h / 5200); i < N; i++) {
    const a = r() * w, b = r() * h, c = COL[Math.floor(r() * 6)], t = r(), rot = Math.floor(r() * 360), z = .7 + r() * .7;
    if (!free(a, b) || circles.some(q => Math.hypot(a - q[0], b - q[1]) < q[2])) continue;
    const g = t < .34 ? `<rect x="-3" y="-7" width="6" height="14" rx="1.5" fill="${c}"/>` : t < .56 ? `<circle r="4" fill="${c}"/>` : t < .8 ? `<path d="M-14 0q4.7-9 9.4 0t9.4 0t9.4 0" stroke="${c}" stroke-width="3" stroke-linecap="round"/>` : `<path d="M0-7L6 5H-6Z" fill="${c}"/>`;
    out += `<g transform="translate(${a.toFixed(0)} ${b.toFixed(0)}) rotate(${rot}) scale(${z.toFixed(2)})">${g}</g>`;
  }
  const v = $('party'), all = `<svg fill="none" viewBox="0 0 ${w} ${h}" style="height:${h}px">${out}</svg>${fire}`; if (all !== drawn) { drawn = all; v.style.height = h + 'px'; v.innerHTML = all; }   // узор не трогаем, если ничего не сдвинулось
}
function salute() {                                  // залп конфетти после заказа
  if (calm.matches) return; const c = $('boom'), g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; c.hidden = false;
  const P = Array.from({length: 190}, (_, i) => { const l = i % 2, a = (l ? -2.2 : -.95) + (Math.random() - .5) * .8, v = 9 + Math.random() * 15; return {x: l ? c.width : 0, y: c.height * .85, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, c: COL[i % 6]}; });
  let n = 0; (function f() { g.clearRect(0, 0, c.width, c.height); for (const p of P) { p.vy += .3; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += .15; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.r * 1.7)); g.fillStyle = p.c; g.fillRect(-5, -8, 10, 16); g.restore(); } if (++n < 170) requestAnimationFrame(f); else c.hidden = true; })();
}

// ---------- главная и конструктор ----------
document.body.classList.toggle('weak', weak);
let started = false;
function route() {
  const gift = unpack(location.hash.slice(1)); if (gift) { take(gift); try { history.replaceState(null, '', '#tort'); } catch {} }
  const build = gift || /^#tort\b/.test(location.hash) ? true : false, was = $('home').hidden, main = document.querySelector('main');
  const V = $('view'), old = V.getBoundingClientRect(), seen = started && old.width && old.bottom > 60 && old.top < innerHeight - 60;
  $('home').hidden = build; main.hidden = !build; document.title = build ? 'Соберите торт — «Ярус»' : 'Кондитерская «Ярус»'; $('dlg').open && $('dlg').close();
  $(build ? 'stage' : 'stage0').prepend($('view'));      // один и тот же 3D-торт на обеих страницах
  if (build) cake?.look(...STEPS[s.step].cam); else cake?.show();
  if (was !== build || !location.hash) scrollTo({top: 0, behavior: was !== build ? 'instant' : 'auto'});
  if (!build && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: was !== build ? 'instant' : 'auto'});
  pattern();
  if (was !== build || !started) {                      // торт перелетает на новое место, остальное мягко проявляется
    enter(build ? [...main.children].filter(e => e.id !== 'stage') : [...document.querySelectorAll('.lead>*')], 'translateY(18px)', started ? 90 : 0);
    const r = V.getBoundingClientRect(); if (seen && r.width && !calm.matches && scrollY < 10) V.animate([{transform: `translate(${old.left + old.width / 2 - r.left - r.width / 2}px,${old.top + old.height / 2 - r.top - r.height / 2}px) scale(${old.height / r.height})`}, {transform: 'none'}], {duration: 700, easing: 'cubic-bezier(.3,.7,.15,1)'});
  }
  started = true;
}
addEventListener('hashchange', route);

// ---------- 3D-здание: строим, когда до контактов уже недалеко ----------
let shop = null, asked = false;
async function raise() {
  if (asked) return; asked = true; near.disconnect();
  await Promise.allSettled(['40px tabler-icons', '600 40px Commissioner', "400 40px 'Yeseva One'"].map(f => document.fonts.load(f, f.includes('tabler') ? '\uf00f' : 'Ярус')));
  try { shop = await createShop($('shop'), () => { const f = $('flat'); f.style.opacity = 0; setTimeout(() => f.remove(), 500); $('shop').classList.add('on'); }); } catch (e) { console.error(e); $('shopui').hidden = true; }
}
const near = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) raise(); }, {rootMargin: '900px'});
near.observe($('shop')); if (!weak) setTimeout(() => (window.requestIdleCallback || setTimeout)(raise, {timeout: 3000}), 2500);   // заранее, пока посетитель читает первый экран
$('shop0').onclick = () => shop?.reset();
const HINT = {out: 'Покрутите здание', open: 'Крыша и фасад сняты, крутите', in: 'Осмотритесь: тяните в стороны'};
$('modes').onclick = e => { const b = e.target.closest('button'); if (!b || !shop) return; const m = b.dataset.mode; shop.mode(m); view(m); };
$('spots').onclick = e => { const b = e.target.closest('button'); if (!b || !shop) return; shop.spot(+b.dataset.spot); mark('spots', b); };
function mark(id, b) { for (const x of $(id).children) x.setAttribute('aria-pressed', x === b); }
function view(m) { mark('modes', document.querySelector(`[data-mode=${m}]`)); $('shop').classList.toggle('in', m === 'in'); $('hintT').textContent = HINT[m]; const was = $('spots').hidden; $('spots').hidden = m !== 'in'; if (m === 'in' && was) { mark('spots', $('spots').children[0]); enter([...$('spots').children], 'translateY(10px)'); } }
$('shop').addEventListener('keydown', e => { const m = {ArrowLeft: [-.35, 0], ArrowRight: [.35, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2]}[e.key]; if (m && shop) { e.preventDefault(); shop.turn(...m); } });

// ---------- запуск ----------
draw(); pattern();
try { cake = createCake($('view'), () => {}); cake.build(s); cake.ready.catch(noCake).finally(() => { $('wait').hidden = true; }); document.fonts?.load('600 20px Commissioner', 'Аня').then(() => cake.build(s)).catch(() => {}); }
catch (e) { noCake(e); }
function noCake(e) { console.error(e); $('fail').hidden = false; $('wait').hidden = true; document.querySelector('.look').hidden = true; }
route();
let tm; addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(pattern, 120); }); document.fonts?.ready.then(pattern);
window.yarus = {cake, get shop() { return shop; }, get state() { return s; }};
setInterval(draw, 60000); // срок готовности считается от текущего времени
