// 3D-здание кондитерской: модель из Blender, а свет, надписи, часы и камера живут здесь
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {TI} from './generated.js';
import {rnd} from './cake.js';
import {load} from './models.js';
import {spring, smooth, near, quality, weak} from './motion.js';
import {SP, FL, rub} from './data.js';

const TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)');
const W = 6.4, D = 4.6, H = 4.6, F = D / 2;                    // ширина, глубина, высота, плоскость фасада

// ---------- текстуры ----------
function canvas(w, h, draw, {repeat, color = true} = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
const grain = (g, w, h, n, r, a = .1) => { for (let i = 0; i < n; i++) { g.fillStyle = r() > .5 ? `rgba(255,255,255,${r() * a})` : `rgba(40,10,30,${r() * a})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); } };
const wood = (a, b) => canvas(512, 512, (g, w, h) => { const r = rnd(5); g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { g.strokeStyle = b; g.globalAlpha = .08 + r() * .22; g.lineWidth = 1 + r() * 3; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 16 - 8, w * .6, y + r() * 16 - 8, w, y); g.stroke(); } }, {repeat: [1, 1]});

// собираем по частям и отдаём браузеру время, чтобы страница не подвисала
let slice = 0; const rest = async () => { if (performance.now() - slice > 6) { await new Promise(r => setTimeout(r)); slice = performance.now(); } };

export async function createShop(host, onReady) {
  const model = await load('shop'); await rest();
  const renderer = new THREE.WebGLRenderer({antialias: !weak, alpha: true});
  const Q = quality(renderer); renderer.shadowMap.enabled = true; renderer.shadowMap.type = weak ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .95;
  const el = renderer.domElement; host.append(el);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
  await rest(); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .36; pm.dispose();
  const sun = new THREE.DirectionalLight('#ffe7cf', 1.9); sun.position.set(-6, 9, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, {left: -7, right: 7, top: 7, bottom: -5, far: 30});
  const sky = new THREE.HemisphereLight('#a9bbff', '#5b3a55', .6), back = new THREE.DirectionalLight('#b7c4ff', .8); back.position.set(6, 5, -8);
  const lamp = new THREE.PointLight('#ffc983', 16, 6, 1.6); lamp.position.set(-.7, 2.75, .7);
  const lamp2 = new THREE.PointLight('#ffc983', 6, 4, 1.7); lamp2.position.set(1.9, 2.6, .9); scene.add(sun, sky, back);

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: .7, ...o}), gloss = (color, {clearcoat = .7, ...o} = {}) => weak ? new THREE.MeshStandardMaterial({color, roughness: .3, ...o}) : new THREE.MeshPhysicalMaterial({color, roughness: .3, clearcoat, ...o});
  await rest();
  const M = {                                                     // краски, тени в щелях и оттенки кирпича записаны в цвет вершин модели
    plaster: mat('#fff', {roughness: .85, map: canvas(256, 1024, (g, w, h) => {      // стена зала: розовые панели, рейка, кремовый верх
      const y = m => h - m / H * h; g.fillStyle = '#ffeed6'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7ddc0'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 26, y(1.08)); g.fillStyle = '#ee9db4'; g.fillRect(0, y(1.02), w, h); g.strokeStyle = '#d97f9a'; g.lineWidth = 4; for (let i = 0; i < 2; i++) g.strokeRect(i * 128 + 16, y(.9), 96, y(.28) - y(.9)); g.fillStyle = '#fffaf3'; g.fillRect(0, y(1.08), w, y(1.0) - y(1.08)); g.fillRect(0, y(.24), w, h);
    }, {repeat: [1, -1 / H]})}),
    brick: mat('#fff', {roughness: .85}), matte: mat('#fff', {roughness: .88}), satin: mat('#fff', {roughness: .5}), candy: gloss('#fff', {roughness: .34, clearcoat: .6}), metal: mat('#fff', {metalness: 1, roughness: .3, envMapIntensity: 2.2}), dark: mat('#fff', {metalness: .5, roughness: .5}),
    cloth: mat('#fff', {roughness: .92, side: THREE.DoubleSide}), leaf: mat('#fff', {roughness: .72, side: THREE.DoubleSide}), wood: mat('#fff', {map: wood('#b9793f', '#5d3212'), roughness: .55}),
    glass: new THREE.MeshStandardMaterial({color: '#dfe9ff', transparent: true, opacity: .16, roughness: .03, metalness: .1, envMapIntensity: 2.6, depthWrite: false, side: THREE.DoubleSide}),
    glow: mat('#fff3d8', {emissive: '#ffcf85', emissiveIntensity: 2.4}), ember: mat('#ff9a3c', {emissive: '#ff7a1c', emissiveIntensity: .75}), screen: mat('#59d8e6', {emissive: '#2aa7c4', emissiveIntensity: .5})
  };
  M.plaster.map.offset.y = 1 / H;                                    // в файле модели развёртка идёт сверху вниз
  for (const k in M) M[k].vertexColors = !['glass', 'glow', 'ember', 'screen'].includes(k);
  await rest();
  const world = new THREE.Group(), lid = model.getObjectByName('lid'), leaf = model.getObjectByName('leaf'); scene.add(world); world.add(...model.getObjectByName('world').children, lid, lamp, lamp2); lid.attach(leaf);   // lid снимается, leaf — створка двери
  world.traverse(o => { if (!o.isMesh) return; const n = o.material.name; o.material = M[n]; o.castShadow = n !== 'glass' && n !== 'glow'; o.receiveShadow = n !== 'glass'; });
  const add = (g, m, x = 0, y = 0, z = 0, p = world) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; p.add(o); return o; };
  const group = (x, y, z, ry = 0, p = world) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
  await rest();

  // ---------- таблички с иконками Tabler ----------
  add(new THREE.BoxGeometry(1.02, .015, .42), mat('#fff', {map: canvas(512, 210, (g, w, h) => { g.fillStyle = '#7b2747'; g.fillRect(0, 0, w, h); grain(g, w, h, 5000, rnd(3), .3); g.strokeStyle = '#ffd9a0'; g.lineWidth = 8; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = '#ffe3b8'; g.font = "600 64px Commissioner,sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Заходите!', w / 2, h / 2 + 4); }), roughness: 1}), 2.1, .135, F + .32);
  const plate = (w, h, px, draw, m = {}) => { const t = canvas(w * px, h * px, (g, W, H) => { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, W, H); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#fff', {map: t, roughness: .5, ...m})); };
  const ti = (g, n, x, y, s, c) => { g.save(); g.fillStyle = c; g.font = `${s}px "tabler-icons"`; g.fillText(TI[n], x, y); g.restore(); }, txt = (g, s, x, y, z, c, w = 600, f = 'Commissioner,sans-serif') => { g.fillStyle = c; g.font = `${w} ${z}px ${f}`; g.fillText(s, x, y); };
  { const o = plate(.62, .4, 600, (g, w, h) => { g.fillStyle = '#fffaf3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d92c60'; g.lineWidth = 10; g.strokeRect(13, 13, w - 26, h - 26); txt(g, 'Открыто', w / 2, h * .34, 72, '#1d2678'); ti(g, 'clock', w * .2, h * .69, 58, '#d92c60'); txt(g, '10:00–20:00', w * .59, h * .7, 43, '#1d2678', 500); }); o.position.set(2.1, 1.95, F - .04); lid.add(o); leaf.updateWorldMatrix(true, true); leaf.attach(o); const b = o.clone(); b.rotation.y = Math.PI; b.position.z -= .004; leaf.add(b); }
  { const g = group(2.97, 2.35, F + .03, 0, lid); const o = plate(.32, .32, 600, (c, w, h) => { c.fillStyle = '#1d2678'; c.fillRect(0, 0, w, h); txt(c, '7', w / 2, h * .42, 120, '#fff', 400, "'Yeseva One',serif"); txt(c, 'Бисквитный пер.', w / 2, h * .84, 21, '#fff'); }); o.position.z = .019; g.add(o); }
  { // меловой штендер
    const g = group(1.0, 0, 3.75, -.22), art = (c, w, h) => { c.fillStyle = '#27302f'; c.fillRect(0, 0, w, h); grain(c, w, h, 3000, rnd(9), .12); ti(c, 'cake', w / 2, h * .25, 170, '#ffd24d'); txt(c, 'Торты', w / 2, h * .52, 84, '#fff', 400, "'Yeseva One',serif"); txt(c, 'на заказ', w / 2, h * .66, 54, '#ffc2d4'); ti(c, 'heart', w * .3, h * .85, 52, '#ff7aa8'); ti(c, 'gift', w * .5, h * .85, 52, '#59d8e6'); ti(c, 'heart', w * .7, h * .85, 52, '#ff7aa8'); };
    for (const s of [1, -1]) { const q = new THREE.Group(); q.position.set(0, .56, s * .16); q.rotation.set(-s * .2, 0, 0); g.add(q); const o = plate(.62, .96, 500, art); o.position.z = s * .027; if (s < 0) o.rotation.y = Math.PI; o.receiveShadow = true; q.add(o); } }

  { // меню над полками
    const o = plate(1.72, .8, 560, (g, w, h) => { g.fillStyle = '#27302f'; g.fillRect(0, 0, w, h); grain(g, w, h, 5000, rnd(4), .1); txt(g, 'Меню', w / 2, 58, 72, '#ffd24d', 400, "'Yeseva One',serif"); ti(g, 'cake', w / 2 - 150, 58, 60, '#ff7aa8'); ti(g, 'cookie', w / 2 + 150, 58, 60, '#ff7aa8');
      [[SP, 'Бисквит, за кг'], [FL, 'Начинка, за кг']].forEach(([l, n], k) => { const x = k * w / 2 + 40, e = x + w / 2 - 80; g.textAlign = 'left'; txt(g, n, x, 132, 38, '#ffc2d4'); l.forEach((v, i) => { g.textAlign = 'left'; txt(g, v.n, x, 190 + i * 52, 34, '#fff', 500); g.textAlign = 'right'; txt(g, v.p ? '+' + rub(v.p) : 'в цене', e, 190 + i * 52, 32, '#ffd24d', 500); }); }); }, {roughness: .9});
    o.position.set(.38, 2.8, -2.0); world.add(o);
    // часы над чёрным ходом показывают время визита
    const c = group(1.82, 2.86, -2.03), t = new Date(), ink = mat('#1d2678'); for (const [a, l, w] of [[(t.getHours() % 12 + t.getMinutes() / 60) / 12 * TAU, .1, .016], [t.getMinutes() / 60 * TAU, .15, .01]]) add(new THREE.BoxGeometry(w, l, .004), ink, Math.sin(a) * l / 2, Math.cos(a) * l / 2, .032, c).rotation.z = -a;
  }
  for (const [x, z, a, n, c, b, t] of [[-2.94, -1.0, 1, 'coffee', '#ffd24d', '#1d2678', 'Кофе'], [2.94, -1.25, -1, 'heart', '#d92c60', '#ffe3d2', 'С любовью'], [2.94, 1.3, -1, 'cake', '#fff', '#d92c60', 'Ярус']]) {   // постеры со значками Tabler
    const g = group(x, 1.95, z, a * Math.PI / 2); const o = plate(.47, .65, 500, (k, w, h) => { k.fillStyle = b; k.fillRect(0, 0, w, h); ti(k, n, w / 2, h * .42, 165, c); txt(k, t, w / 2, h * .82, 40, c, 400, "'Yeseva One',serif"); }); o.position.z = .017; g.add(o); }
  await rest();

  if (!weak) { const l = new THREE.PointLight('#ffc983', 5, 4.5, 1.6); l.position.set(-4.15, 2.7, 4.05); world.add(l); }     // фонарь
  const G0 = -2.65; world.position.y = G0;

  // ---------- камера и управление ----------
  // walk: 0 — снаружи, 1 — внутри; up: 0 — здание собрано, 1 — крыша и фасад сняты
  const controls = new OrbitControls(camera, el); Object.assign(controls, {enableDamping: true, enablePan: false, enableZoom: false, minPolarAngle: .45, maxPolarAngle: 1.62, rotateSpeed: .8});
  const HOME = {theta: -.42, phi: 1.36}, OPEN = {theta: -.3, phi: 1.02}, sph = new THREE.Spherical(1, HOME.phi, HOME.theta - (calm.matches ? 0 : 1)); camera.position.setFromSpherical(sph).multiplyScalar(20);
  const V = (x, y, z) => new THREE.Vector3(x, y + G0, z), SPOTS = [[V(1.75, 1.65, 1.15), V(-.9, 1.12, -1.3)], [V(-.25, 1.62, .78), V(-.3, 1.0, -1)], [V(1.65, 1.62, -1.2), V(-2.4, 1.15, -1.1)], [V(-2.72, 1.62, 1.22), V(.2, .85, -.9)]].map(([p, t]) => { const d = t.clone().sub(p).normalize(); return {p, yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y)}; });
  const gate = new THREE.Spherical().setFromVector3(V(2.1, 1.65, 6.3)), door0 = V(2.1, 1.5, 2.3), P = new THREE.Vector3(), L = new THREE.Vector3(), eye = {p: SPOTS[0].p.clone(), v: new THREE.Vector3(), yaw: SPOTS[0].yaw, pitch: SPOTS[0].pitch, vy: 0, vp: 0, ty: SPOTS[0].yaw, tp: SPOTS[0].pitch, to: SPOTS[0].p};
  let mode = 'out', walk = 0, up = 0, open = 0, vo = 0, goal = {...HOME}, vT = 0, vP = 0, vD = 0, vZ = 0, zoom = 1, near1 = 1, dist = 20, shown = 0, dirty = true, seen = false, last = 0, w0 = 1, turning = false;
  const lens = (f, a) => { camera.fov = f; camera.aspect = a; camera.updateProjectionMatrix(); };
  controls.addEventListener('start', () => { goal = null; vT = vP = 0; }); controls.addEventListener('change', () => { dirty = true; });
  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w * 1.08, h, false); w0 = w * 1.08 / h; const t = Math.tan(15 * Math.PI / 180); dist = Math.max(4.1 / t, 5.75 / t / (w / h)) + 2.6; if (!shown) shown = dist; paint(); }
  function paint() {
    const out = 30, a = smooth(walk / .6), b = smooth((walk - .42) / .58);
    if (walk === 0) { sph.radius = shown; camera.position.setFromSpherical(sph); L.set(0, 0, 0); }
    else {                                                     // подлёт к двери по дуге, затем прямо в зал
      const g = gate; P.setFromSphericalCoords(shown + (g.radius - shown) * a, sph.phi + (g.phi - sph.phi) * a, sph.theta + near(g.theta - sph.theta) * a); camera.position.copy(P.lerp(eye.p, b));
      const c = Math.cos(eye.pitch) * 3; L.set(0, 0, 0).lerp(door0, a).lerp(P.set(eye.p.x - Math.sin(eye.yaw) * c, eye.p.y + Math.sin(eye.pitch) * 3, eye.p.z - Math.cos(eye.yaw) * c), b);
    }
    lens(out + (64 / near1 - out) * b, w0); camera.lookAt(L); renderer.render(scene, camera); dirty = false;
  }
  function tick(now) {
    if (!seen) return; requestAnimationFrame(tick); const gap = (now - last) / 1000, dt = Math.min(.1, gap), still = calm.matches; last = now;
    // крыша с фасадом и проход внутрь: каждое движение можно развернуть на полпути
    const wantUp = mode === 'open' && walk === 0 ? 1 : 0, wantIn = mode === 'in' && up < .3 ? 1 : 0;
    if (up !== wantUp) { up = still ? wantUp : up < wantUp ? Math.min(1, up + dt / 1.7) : Math.max(0, up - dt / 1.5); lid.position.y = smooth(up) * 9; lid.visible = up < 1; host.classList.toggle('lift', up > 0 && up < 1); renderer.shadowMap.needsUpdate = dirty = true; }
    if (walk !== wantIn && (wantIn || open > .75 || walk < .9 || still)) { walk = still ? wantIn : walk < wantIn ? Math.min(1, walk + dt / 3.6) : Math.max(0, walk - dt / 3); dirty = true; if (walk === 1) { Object.assign(sph, HOME); goal = null; vT = vP = 0; } }
    const wide = wantIn ? (walk > .12 && walk < 1 ? 1 : 0) : walk > .3 ? 1 : 0; if (Math.abs(open - wide) + Math.abs(vo) > .001) { if (still) open = wide; else [open, vo] = spring(open, vo, wide, 5, dt); leaf.rotation.y = -1.45 * open; dirty = true; }
    controls.enabled = walk === 0;
    if (walk === 0) {
      controls.dampingFactor = 1 - Math.exp(-dt * 9); controls.update(dt); sph.setFromVector3(camera.position);
      if (goal) { const to = sph.theta + near(goal.theta - sph.theta); if (still) { sph.theta = to; sph.phi = goal.phi; goal = null; } else { const w = turning ? 5.5 : 2.2; [sph.theta, vT] = spring(sph.theta, vT, to, w, dt); [sph.phi, vP] = spring(sph.phi, vP, goal.phi, w, dt); if (Math.abs(to - sph.theta) + Math.abs(goal.phi - sph.phi) < .0008 && Math.abs(vT) < .004) goal = null; } dirty = true; }
      const want = dist / zoom * (mode === 'open' ? 1.06 : 1); if (Math.abs(want - shown) + Math.abs(vD) > .003) { if (still) shown = want; else [shown, vD] = spring(shown, vD, want, 6, dt); dirty = true; }
    } else {
      const e = eye; if (Math.abs(near(e.ty - e.yaw)) + Math.abs(e.tp - e.pitch) + Math.abs(e.vy) + Math.abs(e.vp) > .0004) { const w = grab ? 22 : 7; [e.yaw, e.vy] = spring(e.yaw, e.vy, e.ty, w, dt); [e.pitch, e.vp] = spring(e.pitch, e.vp, e.tp, w, dt); dirty = true; }
      if (e.p.distanceTo(e.to) + e.v.length() > .001) { for (const k of 'xyz') [e.p[k], e.v[k]] = still ? [e.to[k], 0] : spring(e.p[k], e.v[k], e.to[k], 2.6, dt); dirty = true; }
      const z = Math.min(1.8, zoom); if (Math.abs(near1 - z) + Math.abs(vZ) > .001) { [near1, vZ] = spring(near1, vZ, z, 7, dt); dirty = true; }
    }
    if (!dirty) { if (Q.rest()) paint(); return; }
    Q.move(gap); paint();
  }
  // внутри тянем сам зал: он едет за пальцем
  let grab = null; const tilt = v => Math.max(-.75, Math.min(.6, v));
  el.addEventListener('pointerdown', e => { if (walk < 1 || e.button) return; grab = {id: e.pointerId, x: e.clientX, y: e.clientY, vx: 0, vy: 0, t: e.timeStamp}; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!grab || e.pointerId !== grab.id) return; const k = camera.fov / 64 * .0042, dx = (e.clientX - grab.x) * k, dy = (e.clientY - grab.y) * k, t = Math.max(1, e.timeStamp - grab.t); eye.ty += dx; eye.tp = tilt(eye.tp + dy); Object.assign(grab, {x: e.clientX, y: e.clientY, vx: grab.vx * .6 + dx / t * .4, vy: grab.vy * .6 + dy / t * .4, t: e.timeStamp}); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { if (!grab || e.pointerId !== grab.id) return; if (e.timeStamp - grab.t < 60) { const f = v => Math.max(-.35, Math.min(.35, v * 130)); eye.ty += f(grab.vx); eye.tp = tilt(eye.tp + f(grab.vy)); } grab = null; });
  const stand = i => { const s = SPOTS[i]; eye.to = s.p; eye.ty = eye.yaw + near(s.yaw - eye.yaw); eye.tp = s.pitch; zoom = 1; dirty = true; };

  // шейдеры и текстуры готовим заранее, чтобы первый кадр не дёргал страницу
  try { await renderer.compileAsync(scene, camera); } catch {}
  { const T = new Set(); scene.traverse(o => { for (const m of [o.material].flat()) for (const k of ['map', 'bumpMap']) if (m?.[k]) T.add(m[k]); }); for (const t of T) { await rest(); renderer.initTexture(t); } }
  await rest(); renderer.shadowMap.needsUpdate = true; resize(); new ResizeObserver(resize).observe(host);
  new IntersectionObserver(l => { const on = l[l.length - 1].isIntersecting; if (on && !seen) { last = performance.now(); dirty = true; requestAnimationFrame(tick); } seen = on; }).observe(host);
  onReady?.();
  return {
    bench(n = 40) { const g = renderer.getContext(), p = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { renderer.render(scene, camera); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); } return (performance.now() - t) / n; },   // мс на кадр
    info: () => ({...renderer.info.render}), state: () => ({mode, walk, up, open, ratio: Q.ratio, slow: Q.slow}),
    mode(m) { if (m === mode) return; if (m === 'in' && walk === 0) { const s = SPOTS[0]; eye.p.copy(s.p); eye.to = s.p; eye.v.set(0, 0, 0); eye.yaw = eye.ty = s.yaw; eye.pitch = eye.tp = s.pitch; eye.vy = eye.vp = 0; near1 = 1; } mode = m; zoom = 1; turning = false; if (m !== 'in') goal = {...(m === 'open' ? OPEN : HOME)}; dirty = true; },
    spot: stand,
    turn(dx, dy) { if (mode === 'in') { eye.ty -= dx; eye.tp = tilt(eye.tp - dy); return; } const c = goal && turning ? goal : new THREE.Spherical().setFromVector3(camera.position); turning = true; goal = {theta: c.theta + dx, phi: Math.max(.45, Math.min(1.62, c.phi + dy))}; },
    zoom(d) { zoom = Math.max(mode === 'in' ? .9 : .8, Math.min(2.4, zoom + d)); dirty = true; }, reset() { if (mode === 'in') return stand(SPOTS.findIndex(s => s.p === eye.to)); zoom = 1; turning = true; goal = {...(mode === 'open' ? OPEN : HOME)}; dirty = true; },
    angle: () => { const c = new THREE.Spherical().setFromVector3(camera.position); return [c.theta, c.phi]; }
  };
}
